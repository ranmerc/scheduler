// Turso credentials seam. Remembered credentials live in localStorage;
// session credentials live in sessionStorage (cleared when the tab closes).
// The database opens local-only until a URL is present.
const URL_KEY = "scheduler.turso.url";
const TOKEN_KEY = "scheduler.turso.token";

export type TursoCredentials = { url: string; token: string };

function read(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function write(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage unavailable (private mode / quota); sync stays local-only.
  }
}

function remove(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Ignore.
  }
}

export function getCredentials(): TursoCredentials | null {
  if (typeof window === "undefined") return null;
  const url = read(window.localStorage, URL_KEY) ?? read(window.sessionStorage, URL_KEY);
  if (!url) return null;
  const token =
    read(window.localStorage, TOKEN_KEY) ?? read(window.sessionStorage, TOKEN_KEY) ?? "";
  return { url, token };
}

export function setCredentials(url: string, token: string, remember: boolean): void {
  if (typeof window === "undefined") return;
  const persistent = window.localStorage;
  const session = window.sessionStorage;
  remove(persistent, URL_KEY);
  remove(persistent, TOKEN_KEY);
  remove(session, URL_KEY);
  remove(session, TOKEN_KEY);
  const target = remember ? persistent : session;
  write(target, URL_KEY, url.trim());
  write(target, TOKEN_KEY, token.trim());
}

export function clearCredentials(): void {
  if (typeof window === "undefined") return;
  remove(window.localStorage, URL_KEY);
  remove(window.localStorage, TOKEN_KEY);
  remove(window.sessionStorage, URL_KEY);
  remove(window.sessionStorage, TOKEN_KEY);
}

export function hasSyncUrl(): boolean {
  return getCredentials() !== null;
}

const SETUP_COMPLETED_KEY = "scheduler.setup.completed";

// First-visit gate: independent of credentials. Choosing local-only completes
// setup; disconnecting later must never clear this flag.
export function isSetupCompleted(): boolean {
  if (typeof window === "undefined") return false;
  return read(window.localStorage, SETUP_COMPLETED_KEY) === "1";
}

export function markSetupCompleted(): void {
  if (typeof window === "undefined") return;
  write(window.localStorage, SETUP_COMPLETED_KEY, "1");
}
