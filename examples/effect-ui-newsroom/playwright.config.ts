import { defineConfig, devices } from "@playwright/test";

/**
 * Chromium only, against the production build, on `localhost`.
 *
 * Three claims are only observable in a real browser: the attributes a cookie is stored with, the requests a page
 * makes and when (the fetch-free adoption window, the two `POST`s of the desk), and a back-forward cache restore
 * with its `pageshow`. The in-process suite (`vitest`, happy-dom) proves the same claims where a DOM is enough, and
 * this one proves them again where it is not.
 *
 * `localhost`, not `127.0.0.1`: the session cookies are `Secure`, the app is served over plain HTTP, and Chromium
 * treats `localhost` as a secure context, so it stores and sends a `Secure` cookie there. It would not on an
 * address.
 *
 * `node dist/server/main.js`, not a dev server: the build is what the claims are about (`pnpm build` runs first
 * in `check`), and a dev server would render through a different handler than the per-request one this example
 * exists to show. The suite runs with one worker, because every spec signs in through the same server's cookies,
 * and with no retries, so a flaky claim is a failing one.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: process.env["CI"] === "true",
  retries: 0,
  reporter: process.env["CI"] === "true" ? "line" : "list",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3221",
    trace: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node dist/server/main.js",
    url: "http://localhost:3221",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
