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
 * `node dist-e2e/server/main.js`, not a dev server: the build is what the claims are about (`pnpm build:e2e` runs
 * first in `check`: the production bundle plus the test handle, which `test/Bundle.test.ts` pins out of the
 * production one). It writes `dist-e2e/`, never `dist/`, so the handle cannot reach what `pnpm start` serves, and
 * a plain `pnpm build` cannot leave this suite waiting on a handle it lacks. A dev server would render through a different handler than the per-request one this
 * example exists to show. The suite runs with one worker, because the specs share one server process and its
 * `ArticleStore`, which a publish mutates, so they run one after another (Playwright already gives each test its
 * own cookie jar). There are no retries, so a flaky claim is a failing one.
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
  projects: [
    { name: "chromium", testIgnore: "**/dev/**", use: { ...devices["Desktop Chrome"] } },
    // The development build (DVPRE-04): `import.meta.env.DEV` is true only there, so the specs under `e2e/dev/` are the
    // only ones that see the gate registry handed to the dock and the eager pill. Its own port, its own server.
    {
      name: "development",
      testMatch: "dev/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3222" },
    },
  ],
  webServer: [
    {
      command: "node dist-e2e/server/main.js",
      url: "http://localhost:3221",
      // The server reads this variable through `Config`: production mounts only the decisions and diagnostics routes, and
      // the page's dock is the on-demand one, which draws nothing until the diagnostics route answers 200.
      env: { NODE_ENV: "production" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: "node dist-dev/server/main.js",
      url: "http://localhost:3222",
      env: { NODE_ENV: "development", PORT: "3222" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
