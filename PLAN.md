# Scheduler — Data Layer Plan

> **Status:** implemented in `ff07a29` (+ E2E suite `bb4d734`, review fixes
> `1d3377a`, `1e7b187`). Deviations from the original draft are noted inline:
> no seeding (DB starts empty), no delete UI/actions, discard does **not**
> delete the template (editors warn only), listing cards link to edit.
>
> **Apply layer (2026-12-14):** template-calendar apply flow implemented —
> `/schedule/apply` (month grid → day sheet → template picker → repeat),
> home page reads the DB, `data.json` deleted. `schedule_series` is part of
> the initial schema (`SCHEMA_VERSION = 1`), not a version-2 migration —
> pre-release, so there is no deployed database to migrate; the usual
> `user_version` gate still applies. Remove/apply is series-wise (no
> per-occurrence exception rows).
> Recurrence (none/daily/weekly/monthly/yearly, COUNT/UNTIL limits) lives in
> pure `src/db/recurrence.ts`; see `src/app/schedule/apply/FLOW.md`.
>
> **Turso Cloud sync (2026-12-16):** verified against the Turso test database
> (`libsql://…turso.io`) with multiple browser origins and a local-only →
> Turso upgrade. Changes made during verification: database open no longer
> blocks on a long-poll pull, startup sync pushes pending local WAL changes and
> pulls remote updates in the background, and the database screen reports
> syncing/pending state.
>
> **PWA (2026-12-16):** manifest + icons, production-only service worker
> registration, and build-time precache manifest (`scripts/build-sw.mjs`).
> The service worker caches the complete static export, serves HTML/RSC/assets
> offline, and handles Turbopack worker URL fragments. Verified offline cold
> start, deep links, client navigation, and local DB mutations (`tests/pwa.spec.ts`).

## Goal

Replace the hardcoded/in-memory schedule data with a real database for the
schedule/template routes:

- local-first SQLite in the browser, usable offline on the phone;
- Turso Cloud as the canonical server copy;
- static export (`output: "export"`) stays;
- one data access layer, no `LocalDB`/`TursoDB` class split.

## Stack

- Next.js 16.5.1, Turbopack default for `next dev` and `next build`.
- `@tursodatabase/sync-wasm@0.8.4` imported as
  `@tursodatabase/sync-wasm/turbopack`.
  - local SQLite-compatible database in WASM + OPFS;
  - official `push()` / `pull()` / `checkpoint()` / `stats()` sync;
  - last-push-wins conflict resolution;
  - optional remote URL/token → local-only until credentials exist.
- `@tanstack/react-query@5` for UI query caching and invalidation over the
  local SQL.
- No TanStack DB: the local database is already SQLite; a second store would be
  redundant.
- No custom outbox/tombstones: the local WAL/CDC is the durable outbox and
  Turso Sync handles deletes/conflicts.
- All tooling installed project-local. No global npm installs. No global
  `turso`/`sqld`.

## Spike findings (already verified)

A disposable clone was used; repo left clean.

| Check                                          | Result                                  |
| ---------------------------------------------- | --------------------------------------- |
| `next dev` / `next build` static export        | Pass with `/turbopack` import           |
| OPFS / SharedArrayBuffer / crossOriginIsolated | All available                           |
| `connect()`                                    | ~629ms                                  |
| OPFS persistence across reload                 | Verified (row count survived)           |
| PK + FK + `PRAGMA foreign_keys=ON`             | Enforced                                |
| `ON DELETE CASCADE`                            | Verified                                |
| Local-only `stats()`                           | Throws `sync is disabled`; must guard   |
| `prepare()`                                    | Async: `await db.prepare(...)`          |
| Sync push/pull against local sync server       | Verified across two clients             |
| Static export + sync across origins            | Verified                                |
| CORS to local sync server                      | Verified                                |
| Sync traffic (initial)                         | ~2–3KB sent, ~22–60KB received          |
| COOP/COEP in `next dev`                        | Works via `next.config.ts` headers      |
| COOP/COEP in static export                     | `headers()` ignored; host must set them |
| Second connection / second tab                 | Fails with OPFS access-handle error     |

Consequences:

- Use one module-level connection singleton; React StrictMode's double effect
  must not create a second connection.
- One tab per database. Detect `NoModificationAllowedError` and show
  “close other tabs” or use a Web Locks leader.
- `pull()` can return `false` on the initial bootstrap even though rows
  arrived. Refresh after connect as well as when `pull()` returns `true`.
- Guard `stats()` in local-only mode.

## Data model

Five tables. PKs and FKs are required; no CHECK/UNIQUE constraints — validation
is application-level (Zod). No `sort_order`. The two apply tables below are
part of the **initial** schema (`SCHEMA_VERSION = 1`): the app is pre-release,
so they are defined in the v1 batch rather than as a v2 migration. Any local
database created before this change must be reset (clear site data).

```sql
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,              -- #RRGGBB, uppercase
  created_at INTEGER NOT NULL,      -- epoch ms
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS blocks (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  start_minutes INTEGER NOT NULL,   -- 0..1439
  end_minutes INTEGER NOT NULL,     -- 1..1440
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS blocks_template_start
  ON blocks (template_id, start_minutes);
CREATE INDEX IF NOT EXISTS blocks_category ON blocks (category_id);
CREATE INDEX IF NOT EXISTS categories_created ON categories (created_at);
CREATE INDEX IF NOT EXISTS templates_created ON templates (created_at);
```

-- Apply layer (template calendar). Dates are local YYYY-MM-DD text.
CREATE TABLE IF NOT EXISTS schedule_series (
id TEXT PRIMARY KEY,
template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
start_date TEXT NOT NULL,
freq TEXT NOT NULL, -- none|daily|weekly|monthly|yearly
interval INTEGER NOT NULL,
weekday_mask INTEGER, -- bitmask over JS weekday, weekly
month_mode TEXT, -- day|weekday, monthly/yearly
month_weekday TEXT, -- "ordinal:weekday", monthly/yearly
until_date TEXT, -- UNTIL limit (exclusive with occurrences)
occurrences INTEGER, -- COUNT limit
created_at INTEGER NOT NULL,
updated_at INTEGER NOT NULL
);

- Apply order: effective template for a date = occurring series with latest
  `start_date` (ties: `created_at`, then `id`). Pure expansion in
  `src/db/recurrence.ts` (`occursOn`, `effectiveForDate`); no stored
  occurrences. Removal deletes the series, so all its occurrences go.
- Migrations stay version-gated (`PRAGMA user_version`): the batch runs only
  when the stored version is below `SCHEMA_VERSION`, then the version is
  written. Pre-release the apply tables live in the v1 batch; once shipped,
  schema changes get a real version bump.

- `color` stores arbitrary `#RRGGBB`, not a fixed palette key. The preset grid
  writes the ten design hexes; the custom picker writes arbitrary hex.
  Block text foreground = exact seeded pair when known, otherwise computed
  from luminance.
- `start_minutes` / `end_minutes`: minutes from midnight. `07:15 = 435`,
  `24:00 = 1440`.
- Category order: `ORDER BY created_at ASC, id ASC` (no seeding; the DB
  starts empty and categories append in creation order).
- Template listing meta is computed with a `LEFT JOIN` over blocks; not stored.
- `PRAGMA foreign_keys = ON` after connect.
- IDs: categories use a slug with collision suffix; templates/blocks use
  `crypto.randomUUID()`.

## Modules

```
src/db/
  types.ts          # row types
  schema.ts         # Zod schemas (field validation)
  migrations.ts     # ordered CREATE TABLE/INDEX statements
  client.ts         # singleton connect, PRAGMA, versioned migrate
  credentials.ts    # localStorage URL/token + warning state
  queries.ts        # list/get categories, templates, blocks
  mutations.ts      # create/update + requestPush()
  sync.ts           # push/pull/checkpoint loop, status, invalidation hook
src/components/
  providers.tsx     # DB provider + QueryClientProvider
```

The connection is created once:

```ts
const db = await connect({
  path: "scheduler.db",
  url: () => getCredentials()?.url ?? null,
  authToken: () => getCredentials()?.token ?? "",
  longPollTimeoutMs: 10_000,
});
await db.exec("PRAGMA foreign_keys = ON");
```

If the deferred `url` switch-on behavior is not reliable, saving credentials
triggers a page reload. This needs a quick verification during implementation.

## Sync lifecycle

- Every local mutation: execute SQL, invalidate affected React Query keys,
  schedule a debounced `push()` (~500ms).
- `pull()` on start, `online`, `visibilitychange`, and a modest interval.
  When it returns `true`, invalidate all DB queries.
- After connect, invalidate once (bootstrap `pull()` may return `false`).
- `checkpoint()` when `stats().mainWalSize` exceeds ~1MB and on idle.
- `stats()` only when a sync URL is configured; hide/disable in local-only mode.
- Conflict resolution is last-push-wins; single user, no manual merge UI.
- No seeding and no delete actions currently; Turso Sync propagates rows.
  (Deletes remain a non-goal — see below.)

## Routes and UI

- Categories listing: React Query read; create/edit via mutations.
- Category editor: `color` hex field + preset grid + custom picker; Zod
  validation; async save with duplicate-name error.
- Block editor: category options from DB; value is `categoryId`; swatch uses
  the category hex; `TimeBlock` uses hex + foreground resolver.
- Template new flow:
  1. name submit inserts the `templates` row (update name on revisit) and
     redirects to `/schedule/templates/edit?id=…`;
  2. each block create/edit writes `blocks` immediately;
  3. discard warnings live on the block/category editors only (dirty back);
     the creator back exits plainly and deletes nothing;
  4. no final submit.
- Templates listing reads rows + block meta; cards link to the edit page.
- Empty template left by closing the tab after step 1 is accepted.

## Credentials and Doop UI

Create the **Database & sync** screen in Doop before Turso code:

- mode: local-only / Turso;
- database URL + auth token;
- “Remember on this device” (`localStorage`) + plaintext-storage warning;
- test connection, sync now, last synced, pending/API stats, disconnect;
- export/import backup;
- OPFS/one-tab/secure-context diagnostics.

The app works local-only without credentials. Saving credentials enables sync.

## Runtime headers and origins

The WASM database requires cross-origin isolation:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

- `next dev`: `headers()` in `next.config.ts`.
- Static host: `public/_headers` (Cloudflare Pages/Netlify) or `vercel.json`.
  `headers()` is ignored with `output: "export"`, so the host must supply them.
- Next dev origin allowlist: add `*.trycloudflare.com` alongside the existing
  LAN IP.

## Phone testing

- OPFS/SharedArrayBuffer require a secure context; LAN HTTP will not work.
- Use a Cloudflare Quick Tunnel via `npm run dev-phone`
  (`cf tunnels quick-start http://localhost:3000`) → random HTTPS URL.
- `cf` is a **devDependency**; it downloads its own `cloudflared` binary on
  first use. No global install.
- Quick Tunnel needs no account or sign-in; it passes response headers and
  WebSockets. Limits: random hostname per run, 200 in-flight requests, no SSE.
- OPFS is per origin: a new tunnel hostname means a new empty local DB. Keep
  the tunnel alive for a session; with Turso sync, a new origin pulls remote
  state.
- Phone testing is deferred until the local layer is working.

## Dependencies to add

Project-local only:

- `@tursodatabase/sync-wasm@0.8.4`
- `@tanstack/react-query@5`
- dev: `cf` (deploy + Quick Tunnel)
- dev/optional: `turso` (local sync server for testing, no cloud account)

## Phases

1. **Foundation**: add dependencies; DB client singleton, migrations, seed,
   local-only mode; React Query provider.
2. **UI wiring**: categories CRUD, block/category selects, template
   create-on-name/per-block persistence, listing meta.
3. **Doop**: Database & sync screen.
4. **Turso sync (done 2026-12-16):** credentials, push/pull loop, checkpoint,
   status; verified against Turso Cloud (libsql URL) across two origins.
5. **PWA (done 2026-12-16):** manifest, install icons, service worker for
   offline cold start (HTTPS required).
6. **Apply layer (done 2026-12-14):** `/schedule/apply` month calendar,
   day sheet, template picker, repeat editor; home page reads effective
   template blocks from DB (`data.json` deleted); `schedule_series` is part
   of the initial v1 schema (series-wise apply/remove).

## Verification

- `npm run typecheck`, `npm run lint`, `npm run build`.
- Serve `out/` with COOP/COEP headers; confirm `crossOriginIsolated`.
- Local-only: create/edit category; reload; restart browser; data persists.
- Template: row created on name submit; blocks insert/update immediately.
- FK: invalid child rejected by `PRAGMA foreign_keys = ON`.
- Sync: two clients pull/push against the local sync server; then Turso Cloud.
- One-tab behavior: second tab shows a clear message, no crash.
- Phone via Quick Tunnel after desktop verification.

## Risks / open items

- `@tursodatabase/sync-wasm` is 0.8.x, pre-1.0. Pin versions; keep export.
- ~~Deferred sync URL (`url: () => …`) not exercised in the spike~~ Verified
  2026-12-16: a local-only database keeps its rows when Turso credentials are
  saved later; local rows push and remote rows pull without a page reload.
- One tab per DB; no multi-tab support.
- Static host must support custom response headers.
- OPFS storage is evictable; call `navigator.storage.persist()` and offer export.
- iOS/Safari support less proven than Android Chrome.
- Turso free plan is ample: 5GB storage, 500M reads, 10M writes,
  3GB monthly sync; this dataset is a few MB at most.

## Non-goals (this pass)

- ~~Home-page data migration (still `data.json`).~~ **Done 2026-12-14:** Home
  reads DB; `data.json` deleted.
- Template detail/edit UI, block delete UI, category delete UI.
- Multi-user auth.
- TanStack DB, IndexedDB collections, custom sync engine.
- Offline multi-tab editing.
