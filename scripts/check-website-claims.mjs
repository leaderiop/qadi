#!/usr/bin/env node
/**
 * Fails when the built website claims something its repository contradicts.
 *
 * It reads `apps/website/dist` and the facts (`scripts/lib/website-facts.mjs`) and does not
 * build: in `pnpm check` it runs after the site build (`node scripts/check-website-build.mjs`),
 * and run alone it reads whatever `dist/` exists, so rebuild with `pnpm website` first. Below
 * astro's Node floor the site build skips and leaves no `dist/`, so this gate states the same
 * skip and exits 0.
 *
 * Every API name the landing shows must be a root export of a public package. That check
 * reads the landing's source and the root surface `scripts/lib/public-surface.mjs` reads, so
 * it runs even where the site build is skipped.
 *
 * Until the playground's presets file exists the gate prints that it has no presets to check,
 * and once it exists, that no preset check is written yet: the notice is stated, never silent.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { tokenText } from "./lib/landing-samples.mjs";
import {
  LANDING_NAMES_SELF_CHECK,
  checkLandingNames,
  landingNames,
  runLandingNamesSelfCheck,
} from "./lib/landing-names.mjs";
import { surfaceOf, workspacePackages } from "./lib/public-surface.mjs";
import { CLAIMS_SELF_CHECK, checkClaims, runClaimsSelfCheck } from "./lib/website-claims.mjs";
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

// A banned word may stand on a page outside the docs only in a sentence that negates the claim.
// An entry is added only for such a sentence, and is the whole sentence as it renders, one per
// line: it is compared exactly, so it cannot shelter a different claim beside it.
const NEGATED_SENTENCES = Object.freeze(
  new Set([
    // /compliance/, under "What this explicitly is not": it disclaims the word it names.
    'Stated plainly rather than left implicit, because the gap between "wired and tested" and "compliant" is exactly the gap this page exists to be honest about.',
  ]),
);

// The fewest fact literals a real scan reads. The first real run read 12 (2026-12-05); the floor is set well
// below it and is revisited when the copy changes, so a scan that reads nothing cannot report agreement.
const CLAIM_FLOOR = 6;

const claimsMisjudged = runClaimsSelfCheck();
for (const label of claimsMisjudged) {
  console.error(
    `website-claims  [claims-self-check] planted case "${label}" was not judged as planted (${CLAIMS_SELF_CHECK.length} cases)`,
  );
}
if (claimsMisjudged.length > 0) process.exit(1);
console.log(`website-claims: self-check passed (${CLAIMS_SELF_CHECK.length} cases)`);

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

// Every API name the landing shows must be a root export of a public package, and each
// architecture scenario's last call must be one the hero sample makes. These read sources,
// not `dist/`, so they run before the stated skip and stay on every leg.
const landing = await import(pathToFileURL(join(ROOT, "apps/website/src/data/landing-content.js")).href);
const namesMisjudged = runLandingNamesSelfCheck();
for (const label of namesMisjudged) {
  console.error(
    `website-claims  [api-name] [names-self-check] planted case "${label}" was not judged as planted (${LANDING_NAMES_SELF_CHECK.length} cases)`,
  );
}
if (namesMisjudged.length > 0) process.exit(1);
console.log(`landing-names: self-check passed (${LANDING_NAMES_SELF_CHECK.length} cases)`);
const onUnsupported = (where, message) => {
  console.error(`website-claims  [api-name] ${where} ${message}`);
  process.exit(1);
};
const rootExports = new Set();
for (const pkg of workspacePackages(ROOT).filter((p) => !p.isPrivate)) {
  for (const name of surfaceOf(ROOT, pkg, onUnsupported).keys()) rootExports.add(name);
}
const nameItems = landingNames(landing);
const nameProblems = checkLandingNames({
  items: nameItems,
  exports: rootExports,
  packageNames: new Set(facts.packages.map((p) => p.name)),
  arch: landing.arch,
  heroText: landing.lines.map(tokenText).join("\n"),
});
for (const problem of nameProblems) console.error(`website-claims  [api-name] ${problem}`);
if (nameProblems.length > 0) process.exit(1);
console.log(`landing-names: ${nameItems.length} name(s) checked, ${landing.arch.length} arch scenario(s) agree`);

// The playground presets arrive in a later phase; until then the gate says it has nothing to check.
console.log(
  existsSync(join(ROOT, "apps/website/src/data/playground-presets.json"))
    ? "website-claims: [presets] presets file present, no preset check yet, skipped"
    : "website-claims: [presets] no presets file, skipped",
);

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
    pendingChanges: facts.pendingChanges,
    unreleasedDirs: facts.packages.filter((p) => !p.released).map((p) => p.dir),
  },
  allowList: NEGATED_SENTENCES,
  floor: CLAIM_FLOOR,
});
for (const problem of problems) console.error(`website-claims  ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(
  `website-claims: ${built.pages.size} page(s) scanned, ${literals} fact literal(s) agree with scripts/lib/website-facts.mjs (floor ${CLAIM_FLOOR}), ` +
    `${allowed} banned-phrase hit(s) allow-listed`,
);
