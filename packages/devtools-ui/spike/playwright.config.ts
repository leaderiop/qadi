import { defineConfig, devices } from "@playwright/test";

/** Chromium headless only: the criteria are measured on one browser. Never in a shared CI run. */
export default defineConfig({
  testDir: "./harness",
  testMatch: "measure.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  // Inside `spike/dist`, which is ignored, so a run leaves nothing to commit.
  outputDir: "./dist/test-results",
  timeout: 180_000,
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], headless: true } }],
});
