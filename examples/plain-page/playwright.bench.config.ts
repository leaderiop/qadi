import { defineConfig, devices } from "@playwright/test";

/**
 * The large-feed benchmark (ADR-QD-251): `bench/feed.measure.ts` against one build of the page on 3233.
 *
 * `QADI_BENCH_BUILD` chooses the build: `production` serves `dist` (`pnpm build`), `development` serves `dist-dev`
 * (`pnpm build:dev`). One worker, Chromium headless, no retries: a measurement taken twice is two measurements, and a scope
 * that fails is a miss the reader prints, never a rerun. The timeout holds one scope's page: the load, a 10-second live phase
 * and the interactions under a 4x CPU throttle, which ADR-QD-242 measured running well past the phase. Port 3233 is the
 * benchmark's; the plain page's e2e uses 3231 and 3232, and the server binds 127.0.0.1 (`vite.config.ts`).
 */
const BUILD = process.env["QADI_BENCH_BUILD"];
if (BUILD !== "production" && BUILD !== "development") {
  throw new Error(`QADI_BENCH_BUILD must be production or development, not ${String(BUILD)}`);
}
const OUT_DIR = BUILD === "development" ? "dist-dev" : "dist";

export default defineConfig({
  testDir: "./bench",
  testMatch: "feed.measure.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 300_000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:3233",
    headless: true,
    trace: "off",
  },
  webServer: {
    command: `pnpm exec vite preview --outDir ${OUT_DIR} --port 3233 --strictPort`,
    url: "http://127.0.0.1:3233",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
