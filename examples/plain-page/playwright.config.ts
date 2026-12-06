import { defineConfig, devices } from "@playwright/test";

/**
 * Chromium only, against the production build served by `vite preview` under the page's style policy.
 *
 * The four specs share one page, one server and one policy, and run one after another. There are no
 * retries, so a flaky claim is a failing one. Port 3231 is this example's; the Next.js newsroom uses 3211
 * and the Effect UI one 3221.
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
    baseURL: "http://127.0.0.1:3231",
    trace: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm exec vite preview",
    url: "http://127.0.0.1:3231",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
