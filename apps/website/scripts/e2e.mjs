#!/usr/bin/env node
/**
 * Installs Playwright's Chromium, Firefox and WebKit (with their system packages on CI only) and runs the website's Playwright suite
 * against its built `dist/`.
 *
 * `playwright test` serves `dist/` through `astro preview` (see `playwright.config.ts`), so the site is built
 * first; `pnpm check` does that before any suite (PLAY-01).
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL("..", import.meta.url));

// `--with-deps` runs apt and needs root, so only CI asks for it; `install` is a no-op when a browser is present.
// The cross-engine specs run in Firefox and WebKit as well as Chromium (SUX-04).
const install = process.env["CI"]
  ? ["install", "--with-deps", "chromium", "firefox", "webkit"]
  : ["install", "chromium", "firefox", "webkit"];

try {
  execFileSync("playwright", install, { cwd: HERE, stdio: "inherit" });
  execFileSync("playwright", ["test"], { cwd: HERE, stdio: "inherit" });
} catch (error) {
  // A spawn failure (`playwright` not on PATH) has no numeric status: say why instead of exiting silently.
  if (typeof error.status !== "number") console.error(`e2e: ${error.message}`);
  process.exit(typeof error.status === "number" ? error.status : 1);
}
