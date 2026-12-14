import { defineConfig } from "cf/config";

// Static site on Workers Static Assets (assets-only Worker, no script).
// Build output is deployed with `cf deploy ./out` after `next build`.
// `public/_headers` is copied into `out/` and applied to asset responses.
export default defineConfig({
  worker: {
    name: "scheduler",
    compatibilityDate: "2026-12-14",
    assets: {
      // Serve out/404.html for unmatched routes (Pages did this automatically).
      notFoundHandling: "404-page",
    },
  },
});
