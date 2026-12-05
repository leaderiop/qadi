#!/usr/bin/env node
/**
 * Fails when the built website claims something its repository contradicts.
 *
 * It reads `apps/website/dist` and the facts (`scripts/lib/website-facts.mjs`) and does not
 * build: in `pnpm check` it runs after the site build (`node scripts/check-website-build.mjs`),
 * and run alone it reads whatever `dist/` exists, so rebuild with `pnpm website` first. Below
 * astro's Node floor the site build skips and leaves no `dist/`, so this gate states the same
 * skip and exits 0.
 */
import { join } from "node:path";
import { checkClaims } from "./lib/website-claims.mjs";
import { readFacts } from "./lib/website-facts.mjs";
import {
  astroFloor,
  belowFloorNotice,
  readBuiltPages,
  RUNTIME_SELF_CHECK,
  runRuntimeSelfCheck,
  runtimeVersion,
} from "./lib/website-runtime.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const DIST = join(ROOT, "apps/website/dist");

const runtimeMisjudged = runRuntimeSelfCheck();
for (const label of runtimeMisjudged) {
  console.error(
    `website-claims  [runtime-self-check] planted case "${label}" was not judged as planted (${RUNTIME_SELF_CHECK.length} cases)`,
  );
}
if (runtimeMisjudged.length > 0) process.exit(1);
console.log(`website-runtime: self-check passed (${RUNTIME_SELF_CHECK.length} cases)`);

let facts;
try {
  facts = readFacts(ROOT);
} catch (error) {
  console.error(`website-claims  ${error.message}`);
  process.exit(1);
}

const floorResult = astroFloor(join(ROOT, "apps/website"));
if (floorResult.problem !== undefined) {
  console.error(`website-claims: ${floorResult.problem}`);
  process.exit(1);
}
const notice = belowFloorNotice({ runtime: runtimeVersion(), floor: floorResult.floor });
if (notice !== undefined) {
  console.log(`website-claims: ${notice}`);
  process.exit(0);
}

let built;
try {
  built = readBuiltPages(DIST);
} catch (error) {
  console.error(`website-claims  ${error.message}`);
  process.exit(1);
}

const { problems, literals, allowed } = checkClaims({
  pages: built.pages,
  facts: {
    version: facts.version,
    nodeFloor: facts.nodeFloor,
    packageCount: facts.packages.length,
    releasedCount: facts.packages.filter((p) => p.released).length,
    gateCount: facts.gateCount,
  },
  allowList: new Set(),
});
for (const problem of problems) console.error(`website-claims  ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(
  `website-claims: ${built.pages.size} page(s) scanned, ${literals} fact literal(s) agree with scripts/lib/website-facts.mjs, ` +
    `${allowed} banned-phrase hit(s) allow-listed`,
);
