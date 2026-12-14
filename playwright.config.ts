import { defineConfig, devices } from "@playwright/test";

// E2E runs against the production static export (out/), served by a tiny
// local static server (tests/serve.mjs) that sends the COOP/COEP headers
// from public/_headers. Dev mode is avoided: the Next dev overlay portal
// intercepts pointer events and blocks clicks in headless Chromium.
// Build first: npm run build. Playwright starts the server itself.
export default defineConfig({
  testDir: "./tests",
  // OPFS is per browser profile; fully-parallel workers can race on one
  // profile. Cap concurrency, keep tests independent (fresh context each).
  workers: 2,
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    viewport: { width: 412, height: 915 },
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 412, height: 915 } },
    },
  ],
  webServer: {
    command: "node tests/serve.mjs",
    url: "http://127.0.0.1:3100/schedule/templates",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
