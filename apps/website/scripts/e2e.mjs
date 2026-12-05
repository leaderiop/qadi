#!/usr/bin/env node
/**
 * Installs Playwright's Chromium and runs the website's Playwright suite against its built `dist/`.
 *
 * `playwright test` serves `dist/` through `astro preview` (see `playwright.config.ts`), so the site is built
 * first; `pnpm check` does that before any suite (PLAY-01).
 */
import { execFileSync } from "node:child_process";

const HERE = new URL("..", import.meta.url).pathname;

try {
  execFileSync("playwright", ["install", "--with-deps", "chromium"], { cwd: HERE, stdio: "inherit" });
  execFileSync("playwright", ["test"], { cwd: HERE, stdio: "inherit" });
} catch (error) {
  process.exit(typeof error.status === "number" ? error.status : 1);
}
