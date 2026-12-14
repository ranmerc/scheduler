"use client";

import { getCredentials, hasSyncUrl } from "./credentials";
import { ensureDb, getReadyDb, isAccessHandleError, type Db } from "./client";

export type SyncStatus = "idle" | "local-only" | "syncing" | "error" | "persistent-requested";

export type SyncSnapshot = {
  status: SyncStatus;
  lastPullAt: number | null;
  lastPushAt: number | null;
  pendingOps: number | null;
  mainWalSize: number | null;
  networkSentBytes: number | null;
  networkReceivedBytes: number | null;
  error: string | null;
  configured: boolean;
};

const CHECKPOINT_WAL_BYTES = 1024 * 1024;
const PULL_INTERVAL_MS = 60_000;

let snapshot: SyncSnapshot = {
  status: "idle",
  lastPullAt: null,
  lastPushAt: null,
  pendingOps: null,
  mainWalSize: null,
  networkSentBytes: null,
  networkReceivedBytes: null,
  error: null,
  configured: false,
};

const listeners = new Set<() => void>();
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let started = false;
let queryInvalidator: (() => void) | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function setSnapshot(patch: Partial<SyncSnapshot>): void {
  snapshot = { ...snapshot, ...patch };
  emit();
}

export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSyncSnapshot(): SyncSnapshot {
  return snapshot;
}

// Server/prerender snapshot: always the initial local-only state so SSR and
// the first client render match before startSyncLoop() runs.
const SERVER_SNAPSHOT: SyncSnapshot = {
  status: "idle",
  lastPullAt: null,
  lastPushAt: null,
  pendingOps: null,
  mainWalSize: null,
  networkSentBytes: null,
  networkReceivedBytes: null,
  error: null,
  configured: false,
};

export function getServerSyncSnapshot(): SyncSnapshot {
  return SERVER_SNAPSHOT;
}

export function setQueryInvalidator(fn: () => void): void {
  queryInvalidator = fn;
}

function invalidate(): void {
  queryInvalidator?.();
}

export interface SyncStats {
  cdcOperations: number;
  mainWalSize: number;
  revertWalSize: number;
  lastPullUnixTime: number;
  lastPushUnixTime: number | null;
  revision: string | null;
  networkSentBytes: number;
  networkReceivedBytes: number;
}

async function safeStats(db: Db): Promise<SyncStats | null> {
  if (!hasSyncUrl()) return null;
  try {
    return await db.stats();
  } catch {
    return null;
  }
}

export function requestPush(): void {
  if (!hasSyncUrl()) return;
  if (pushTimer) return;
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void pushNow();
  }, 500);
}

export async function pushNow(): Promise<void> {
  if (!hasSyncUrl()) return;
  const db = getReadyDb();
  if (!db) return;
  setSnapshot({ status: "syncing", error: null });
  try {
    await db.push();
    const stats = await safeStats(db);
    setSnapshot({
      status: "idle",
      lastPushAt: stats?.lastPushUnixTime ? stats.lastPushUnixTime * 1000 : Date.now(),
      pendingOps: stats?.cdcOperations ?? 0,
      mainWalSize: stats?.mainWalSize ?? null,
      networkSentBytes: stats?.networkSentBytes ?? null,
      networkReceivedBytes: stats?.networkReceivedBytes ?? null,
    });
    await maybeCheckpoint(db, stats);
  } catch (error) {
    setSnapshot({
      status: "error",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function pullNow(): Promise<boolean> {
  if (!hasSyncUrl()) return false;
  const db = getReadyDb();
  if (!db) return false;
  setSnapshot({ status: "syncing", error: null });
  try {
    const changed = await db.pull();
    const stats = await safeStats(db);
    setSnapshot({
      status: "idle",
      lastPullAt: stats ? stats.lastPullUnixTime * 1000 : Date.now(),
      pendingOps: stats?.cdcOperations ?? null,
      networkReceivedBytes: stats?.networkReceivedBytes ?? null,
    });
    // Bootstrap pull can return false even though remote rows arrived.
    invalidate();
    return changed;
  } catch (error) {
    setSnapshot({
      status: "error",
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

async function maybeCheckpoint(db: Db, stats: SyncStats | null): Promise<void> {
  if (!stats || stats.mainWalSize < CHECKPOINT_WAL_BYTES) return;
  try {
    await db.checkpoint();
  } catch {
    // Checkpoint is opportunistic; ignore failures.
  }
}

async function requestPersistence(): Promise<void> {
  try {
    const storage = navigator.storage;
    const already = await storage.persisted();
    if (!already) {
      const granted = await storage.persist();
      if (granted) {
        setSnapshot({ status: "persistent-requested" });
      }
    }
  } catch {
    // Persistence is a hint, not required for correctness.
  }
}

export async function startSyncLoop(): Promise<void> {
  if (started) return;
  started = true;
  setSnapshot({ configured: hasSyncUrl(), status: hasSyncUrl() ? "idle" : "local-only" });
  void requestPersistence();

  try {
    await ensureDb();
  } catch (error) {
    if (isAccessHandleError(error)) {
      setSnapshot({
        status: "error",
        error: "Another tab is using the local database. Close other Scheduler tabs and reload.",
      });
    } else {
      setSnapshot({
        status: "error",
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  // Refresh queries once after connect (bootstrap pull caveat), then loop.
  invalidate();
  const db = getReadyDb();
  if (db && hasSyncUrl()) {
    const stats = await safeStats(db);
    if (stats) {
      setSnapshot({
        pendingOps: stats.cdcOperations,
        mainWalSize: stats.mainWalSize,
        networkSentBytes: stats.networkSentBytes,
        networkReceivedBytes: stats.networkReceivedBytes,
        lastPullAt: stats.lastPullUnixTime ? stats.lastPullUnixTime * 1000 : null,
        lastPushAt: stats.lastPushUnixTime ? stats.lastPushUnixTime * 1000 : null,
      });
    }
  }

  if (typeof window !== "undefined") {
    window.addEventListener("online", () => void pullNow());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void pullNow();
    });
    window.setInterval(() => void pullNow(), PULL_INTERVAL_MS);
  }
}

export async function syncNow(): Promise<void> {
  await pushNow();
  await pullNow();
}

export function credentialsChanged(): void {
  setSnapshot({
    configured: hasSyncUrl(),
    status: hasSyncUrl() ? "idle" : "local-only",
    error: null,
  });
  if (hasSyncUrl()) {
    void pullNow();
  }
}

// Diagnostics for the Database & sync screen.
export function getDiagnostics(): {
  crossOriginIsolated: boolean;
  hasSharedArrayBuffer: boolean;
  hasOpfs: boolean;
  configured: boolean;
  urlHost: string | null;
} {
  const credentials = getCredentials();
  let urlHost: string | null = null;
  if (credentials) {
    try {
      urlHost = new URL(credentials.url).host;
    } catch {
      urlHost = credentials.url;
    }
  }
  return {
    crossOriginIsolated: typeof window !== "undefined" && window.crossOriginIsolated,
    hasSharedArrayBuffer: typeof SharedArrayBuffer !== "undefined",
    hasOpfs:
      typeof navigator !== "undefined" &&
      "storage" in navigator &&
      typeof navigator.storage.getDirectory === "function",
    configured: credentials !== null,
    urlHost,
  };
}
