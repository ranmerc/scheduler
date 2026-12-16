# scheduler

Mobile-first schedule and template manager. Local-first: data lives in the browser's OPFS through Turso `sync-wasm`, with optional Turso sync configured in-app. No backend.

**Stack:** Next.js 16 (static export), React 19, Mantine 9, TanStack Query, TypeScript.

Motion and feedback conventions (automatic route view transitions, in-page step/list animations, new-flow checklist) are documented in [MOTION.md](./MOTION.md).

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run dev-phone  # temporary HTTPS tunnel for phone testing (OPFS needs a secure context)
```

The database requires cross-origin isolation (`SharedArrayBuffer`): `next dev` gets COOP/COEP from `next.config.ts`, production from `public/_headers`. Without those headers the DB refuses to start.

## PWA / offline

- `src/app/manifest.ts` provides the web app manifest; icons live in `public/icons/`.
- Production builds register `public/sw.js` (`src/components/pwa-registration.tsx`); dev skips registration.
- `npm run build` runs `postbuild` (`scripts/build-sw.mjs`), which generates `out/precache-manifest.js` and versions `out/sw.js` with a content hash. The service worker precaches the complete static export and serves cached HTML/RSC/assets so routes and the local OPFS database cold-start offline.
- `public/_headers` marks `/sw.js` and `/precache-manifest.js` as no-cache; production hosting must serve the app over HTTPS for service workers.
- Use `npm run build` (not bare `next build`) so the precache manifest is generated. `tests/pwa.spec.ts` verifies offline cold start, routing, and local mutations.

## Scripts

- `npm run build` — static export to `out/` (+ PWA precache via `postbuild`)
- `npm run deploy` — build and deploy to Cloudflare Workers (static assets)
- `npm run test:e2e` — build and run Playwright
- `npm run typecheck` / `lint` / `format`

## Deploy on Cloudflare Workers

The app is a static export (`output: "export"` in `next.config.ts`) deployed as an assets-only Worker (Workers Static Assets) with `cf`. Worker name and static asset handling live in `cloudflare.config.ts`; `package.json` has `"type": "module"` so `cf` can load it.

```bash
npx cf auth login   # first time only
npm run deploy      # builds to out/ and deploys it
```

- First deploy creates the `scheduler` Worker; the site is served at `https://scheduler.<your-subdomain>.workers.dev`.
- `public/_headers` is copied into `out/_headers` and applied to static asset responses; it sets the COOP/COEP headers required for `SharedArrayBuffer` / cross-origin isolation.
- Verify a deployment: `curl -I https://scheduler.<your-subdomain>.workers.dev/` should include `cross-origin-opener-policy: same-origin` and `cross-origin-embedder-policy: require-corp`.
