#!/usr/bin/env node
/**
 * Runs the newsroom's Playwright suite on every runtime whose Node satisfies the server it
 * drives, and states the omission where it does not.
 *
 * The e2e server is an `@effect/platform-node` server, and that package declares its own
 * `engines.node` floor (`>=22.19.0` at 4.2.0), above the workspace's `>=22.12.0`. Below it the
 * server cannot answer: platform-node sets `strictContentLength`, and Node before 22.15 throws
 * `ERR_HTTP_CONTENT_LENGTH_MISMATCH` on every response whose length it was told. The workspace
 * floor is a claim about the published packages, none of which depends on platform-node, and
 * this example is private, so the floors may differ, exactly as `scripts/check-website-build.mjs`
 * lets the website's differ (ADR-QD-059). The floor is read from platform-node's own manifest,
 * and a matrix with no leg that satisfies it fails, so the skip can never be silent everywhere.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const HERE = new URL("..", import.meta.url).pathname;
const WORKFLOW = new URL("../../../.github/workflows/check.yml", import.meta.url).pathname;
const say = (message) => console.log(`e2e: ${message}`);
const die = (message) => {
  console.error(`e2e: ${message}`);
  process.exit(1);
};

const manifestPath = createRequire(import.meta.url).resolve("@effect/platform-node/package.json", {
  paths: [HERE],
});
const declared = JSON.parse(readFileSync(manifestPath, "utf8")).engines?.node;
const match = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(declared?.trim() ?? "");
if (match === null) {
  die(
    `@effect/platform-node's engines.node is ${JSON.stringify(declared)}; only a bare ` +
      ">=MAJOR.MINOR.PATCH is understood. Update this script deliberately.",
  );
}
const floor = match.slice(1).map(Number);
const floorText = `>=${floor.join(".")}`;

/** Whether a version, as integers, is at or above the floor. */
const satisfies = (version) => {
  for (let i = 0; i < 3; i++) {
    const difference = (version[i] ?? 0) - floor[i];
    if (difference !== 0) return difference > 0;
  }
  return true;
};

const matrix = /node-version:\s*\[([^\]]*)\]/.exec(readFileSync(WORKFLOW, "utf8"));
if (matrix === null) die(`${WORKFLOW} has no inline node-version: [...] array.`);
const legs = matrix[1]
  .split(",")
  .map((leg) => leg.trim().replace(/^["']|["']$/g, ""))
  .filter((leg) => leg.length > 0);
for (const leg of legs) {
  if (!/^\d+(\.\d+){0,2}$/.test(leg)) die(`check.yml's leg "${leg}" is not MAJOR[.MINOR[.PATCH]].`);
}
const running = legs.filter((leg) => satisfies(leg.split(".").map(Number)));
if (running.length === 0) {
  die(
    `no leg of check.yml (${legs.join(", ")}) satisfies @effect/platform-node's ${floorText}, ` +
      "so the suite would run nowhere.",
  );
}

if (!satisfies(process.versions.node.split(".").map(Number))) {
  say(
    `Node ${process.versions.node} is below @effect/platform-node's ${floorText} (read from its ` +
      `manifest); skipped here, run on the ${running.join(", ")} leg(s) of check.yml.`,
  );
  process.exit(0);
}

// The example's own link to `@playwright/test`'s bin, so `node scripts/e2e.mjs` runs outside pnpm, whose scripts put
// `node_modules/.bin` on `PATH` and a bare `node` does not.
const PLAYWRIGHT = join(HERE, "node_modules", ".bin", "playwright");
if (!existsSync(PLAYWRIGHT)) {
  die(`${PLAYWRIGHT} does not exist; run \`pnpm install\` at the repository root, which links @playwright/test's bin.`);
}

try {
  execFileSync(PLAYWRIGHT, ["install", "--with-deps", "chromium"], { cwd: HERE, stdio: "inherit" });
  execFileSync(PLAYWRIGHT, ["test"], { cwd: HERE, stdio: "inherit" });
} catch (error) {
  process.exit(typeof error.status === "number" ? error.status : 1);
}
