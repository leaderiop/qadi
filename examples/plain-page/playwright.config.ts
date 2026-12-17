import { defineConfig, devices } from "@playwright/test";

/**
 * Chromium only, against two builds of the page, each served by `vite preview` under the page's style policy.
 *
 * `production` runs every spec against the production build (`dist`) on 3231. `development` runs the journeys under
 * `e2e/journeys/` against the development build (`pnpm build:dev`, `dist-dev`) on 3232, where `#mount`, `#sandbox`,
 * `#timeTravel` and `#joins` resolve to their live modules and React's development checks are on (ADR-QD-251). Both
 * servers bind 127.0.0.1 and run the same policy and middleware, which holds no state between requests: every spec's backlog
 * and grants ride its own browser context's cookies. Two workers run spec files in parallel, each file's tests one after
 * another, so the two projects' runs overlap and the check's wall time is about the longer of the two. There are no
 * retries, so a flaky claim is a failing one. Ports 3231 and 3232 are this example's; the Next.js newsroom uses 3211 and
 * the Effect UI one 3221.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 2,
  forbidOnly: process.env["CI"] === "true",
  retries: 0,
  reporter: process.env["CI"] === "true" ? "line" : "list",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3231",
    trace: "off",
  },
  projects: [
    { name: "production", use: { ...devices["Desktop Chrome"] } },
    {
      name: "development",
      testMatch: "journeys/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:3232" },
    },
  ],
  webServer: [
    {
      command: "pnpm exec vite preview",
      url: "http://127.0.0.1:3231",
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: "pnpm exec vite preview --outDir dist-dev --port 3232 --strictPort",
      url: "http://127.0.0.1:3232",
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
