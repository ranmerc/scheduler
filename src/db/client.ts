"use client";

import type { Database } from "@tursodatabase/sync-wasm/turbopack";
import { getCredentials } from "./credentials";
import { MIGRATIONS, SCHEMA_VERSION } from "./migrations";
// The sync-wasm package creates a Worker at import time, which breaks static
// prerendering. Load it lazily inside getDb() (browser only).
export type Db = Database;

// The sync-wasm `prepare()` is typed `Promise<any>`; narrow once here.
export interface TypedStatement {
  all(...args: unknown[]): Promise<unknown>;
  get(...args: unknown[]): Promise<unknown>;
  run(...args: unknown[]): Promise<unknown>;
}

async function prepareTyped(db: Db, sql: string): Promise<TypedStatement> {
  const stmt: unknown = await db.prepare(sql);
  return stmt as TypedStatement;
}

// Typed wrappers: the underlying Statement methods return `any`, so narrow
// once here and keep call sites fully typed.
export async function queryAll<T>(db: Db, sql: string, ...args: unknown[]): Promise<T[]> {
  const stmt = await prepareTyped(db, sql);
  const rows = await stmt.all(...args);
  return rows as T[];
}

export async function queryGet<T>(db: Db, sql: string, ...args: unknown[]): Promise<T | null> {
  const stmt = await prepareTyped(db, sql);
  const row = await stmt.get(...args);
  return (row as T | undefined) ?? null;
}

export async function execute(db: Db, sql: string, ...args: unknown[]): Promise<void> {
  const stmt = await prepareTyped(db, sql);
  await stmt.run(...args);
}

let dbPromise: Promise<Db> | null = null;

export class DbUnavailableError extends Error {
  code = "DB_UNAVAILABLE";
  constructor(message: string) {
    super(message);
    this.name = "DbUnavailableError";
  }
}

// Why isolation is required + where COOP/COEP headers come from per
// environment: see the header comment in next.config.ts.
function assertIsolated(): void {
  if (typeof window === "undefined" || !window.crossOriginIsolated) {
    throw new DbUnavailableError(
      "This browser context is not cross-origin isolated (needs COOP/COEP over HTTPS). The local database cannot start.",
    );
  }
}

export async function getDb(): Promise<Db> {
  if (dbPromise) return dbPromise;
  assertIsolated();
  dbPromise = (async () => {
    // Dynamic import is required: sync-wasm creates a Worker at import time,
    // which throws during static prerender (Worker is not defined on server).
    const { connect } = await import("@tursodatabase/sync-wasm/turbopack");
    const db = await connect({
      path: "scheduler.db",
      url: () => getCredentials()?.url ?? null,
      authToken: () => Promise.resolve(getCredentials()?.token ?? ""),
      // Pulls must not block database open: with long polling the server can
      // hold /pull-updates for seconds. Queries read the local database
      // immediately; startSyncLoop() pulls in the background and invalidates.
      longPollTimeoutMs: 0,
      clientName: "scheduler",
    });
    try {
      await db.exec("PRAGMA foreign_keys = ON");
      const versionRow = await queryGet<{ user_version: number }>(db, "PRAGMA user_version").catch(
        () => null,
      );
      if ((versionRow?.user_version ?? 0) < SCHEMA_VERSION) {
        for (const sql of MIGRATIONS) {
          await db.exec(sql);
        }
        await db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      }
    } catch (error) {
      // Release the OPFS access handle, otherwise the next connect
      // falsely reports "another tab is using the database".
      await db.close().catch(() => undefined);
      throw error;
    }
    return db;
  })().catch((error: unknown) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
}

let readyDb: Db | null = null;

export async function ensureDb(): Promise<Db> {
  const db = await getDb();
  readyDb = db;
  return db;
}

export function getReadyDb(): Db | null {
  return readyDb;
}

export function isAccessHandleError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /another open Access Handle|NoModificationAllowedError/i.test(message);
}
