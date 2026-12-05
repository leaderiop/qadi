import { defineConfig, devices } from "@playwright/test";

/**
 * Chromium only, against `astro preview` of the production build, on `localhost`.
 *
 * The playground's claims are about what ships: a cold first decision through a real module worker, and a page
 * that runs under its own CSP (PLAY-01). Both depend on what the build emits, so the suite serves `dist/` and
 * never a dev server, which injects inline scripts and HMR sockets the CSP would have to allow for. `pnpm build`
 * runs first (`pnpm check` builds before any suite). One worker and no retries: the specs time a single page
 * and a flaky figure is a failing one.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: process.env["CI"] === "true",
  retries: 0,
  reporter: process.env["CI"] === "true" ? "line" : "list",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:4329",
    trace: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // `--ignore-lock` keeps the server in the foreground: without it Astro 7 detaches the preview when it detects an
    // agent environment, and Playwright then sees its server process exit.
    command: "pnpm exec astro preview --port 4329 --host localhost --ignore-lock",
    url: "http://localhost:4329/playground/",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
