import type { NextConfig } from "next";

// Cross-origin isolation (COOP/COEP) is REQUIRED by the Turso sync-wasm
// database engine: its worker uses SharedArrayBuffer, which browsers only
// expose to cross-origin-isolated pages (window.crossOriginIsolated).
// Without these headers the local database cannot start (see
// src/db/client.ts assertIsolated()).
//
// Where the headers actually come from, per environment:
// - `next dev`          -> headers() below (this file, development only).
// - Production (Cloudflare Pages) -> public/_headers (copied into out/).
// - E2E tests           -> tests/serve.mjs (mirrors public/_headers).
//
// NOTE: with `output: "export"`, headers() is IGNORED in production builds
// (hence Next's "headers will not automatically work" build warning) —
// do not "fix" the warning by removing headers(); prod isolation comes
// from public/_headers, not from this function.
const nextConfig: NextConfig = {
  reactCompiler: true,
  output: "export",
  // Cloudflare tunnel for testing on phone as OPFS only works on https
  allowedDevOrigins: ["*.trycloudflare.com"],
  headers() {
    if (process.env.NODE_ENV !== "development") return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
};

export default nextConfig;
