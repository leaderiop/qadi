#!/usr/bin/env node
/**
 * Type-checks the TypeScript examples embedded in apps/website's docs content.
 *
 * A sibling of scripts/check-doc-examples.mjs (spec/'s own checker), not an
 * extension of it — this walks a structurally different content shape (Astro
 * content collections, .md/.mdx frontmatter) and would muddy that file's
 * single-purpose doc comment if folded in. Both scripts share the same fence
 * convention and compile mechanics via scripts/lib/extract-code-fences.mjs,
 * so there is exactly one scratch-tsconfig/`paths`/compile implementation
 * between them, not two that can drift apart.
 *
 * Compiles under the workspace's own TypeScript 7.x (this script runs from
 * repo root against tsconfig.base.json), not apps/website's local 6.0.3 pin —
 * that pin exists for Astro/Starlight tooling lag, not for what a reader
 * experiences copying a snippet into their own project. A snippet's job is to
 * prove it compiles against what a consumer installs: the public packages
 * packed from this commit by the routine gate 14 (`node scripts/check-package-install.mjs`) packs with too
 * (scripts/lib/pack-sandbox.mjs, NPMD-03), each gate into its own sandbox, resolved
 * through their `exports` maps from `.website-doc-examples/node_modules` with an
 * empty `paths` map, and never through `paths` into any package's `src` tree. spec/'s
 * checker (`node scripts/check-doc-examples.mjs`, step 9) stays on the sources,
 * because `spec/` is normative for `main`. A pack problem fails this gate with
 * no fallback to the sources, and the planted src-only case below proves a name
 * the sources have but the packed declarations lack cannot compile here.
 *
 * It also runs the quickstart (`docs/index.mdx`) as its reader does (D-10): each tab's program is written to the file
 * its fence names inside the packed sandbox and run with the command the page shows, `process.execPath
 * --experimental-strip-types`, and what it prints must be what the page says it prints (`[quickstart-run]`). The
 * quickstart's `canReadTitle` must be the landing hero's (`[quickstart-hero]`, D-08).
 *
 * It also refuses a ```ts fence that holds an import (`[uncompiled-program]`, D-23): such a fence looks like a program and
 * nothing compiles it, so it is a ```typescript fence, or a fragment with no import, or a ```diff lang="ts" block.
 *
 * It also refuses a raw read of a decision result in a fence that imports
 * `@qadi/react`, `@qadi/core` or `@qadi/effect-ui`, through the same `refuseRawDecisionReads` the spec checker
 * runs (ARCH-14, ADR-QD-093): compiling cannot tell a stale allow from a
 * correct one.
 *
 * It also reads the website's facts (`scripts/lib/website-facts.mjs`) so a broken
 * source of one fails here on every run, including where the site build is skipped.
 */
import { cpSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { compileFencedExamples, compileScratch } from "./lib/extract-code-fences.mjs";
import {
  LANDING_SAMPLES_SELF_CHECK,
  compareLandingSamples,
  mirrorRegions,
  runLandingSamplesSelfCheck,
} from "./lib/landing-samples.mjs";
import {
  EXCERPT_REGION_SELF_CHECK,
  checkExcerptRegions,
  collectExampleFiles,
  runExcerptRegionSelfCheck,
} from "./lib/excerpt-regions.mjs";
import { PACK_SANDBOX_SELF_CHECK, packSandbox, runPackSandboxSelfCheck } from "./lib/pack-sandbox.mjs";
import {
  PACKAGE_PAGE_OPENING_SELF_CHECK,
  checkPackagePageOpenings,
  runPackagePageOpeningSelfCheck,
} from "./lib/package-page-opening.mjs";
import {
  QUICKSTART_HERO_SELF_CHECK,
  QUICKSTART_RUN_SELF_CHECK,
  heroStatementProblems,
  runQuickstart,
  runQuickstartHeroSelfCheck,
  runQuickstartSelfCheck,
} from "./lib/quickstart-run.mjs";
import { refuseRawDecisionReads } from "./lib/raw-decision-read.mjs";
import {
  UNCOMPILED_PROGRAM_SELF_CHECK,
  runUncompiledProgramSelfCheck,
  uncompiledPrograms,
} from "./lib/uncompiled-program.mjs";
import { FACTS_SELF_CHECK, readFacts, runFactsSelfCheck } from "./lib/website-facts.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const DOCS = join(ROOT, "apps/website/src/content/docs");
const SANDBOX = join(ROOT, ".website-doc-examples");

const collectContent = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...collectContent(full));
    else if (full.endsWith(".md") || full.endsWith(".mdx")) out.push(full);
  }
  return out;
};

let files;
try {
  files = collectContent(DOCS);
} catch (error) {
  if (error.code === "ENOENT") {
    // A missing directory is not "zero examples, all pass" — it means this
    // checker (`node scripts/check-website-doc-examples.mjs`) is not
    // checking what its own DoD-table row promises ("Every runnable example
    // in apps/website's docs content compiles"), which the docs directory
    // vanishing (moved, renamed, an Astro content-collection restructure)
    // would otherwise pass silently. Fail loud instead.
    console.error(
      `website-doc-examples: ${DOCS} does not exist. If apps/website/src/content/docs ` +
        `was intentionally removed or relocated, update this script's DOCS path ` +
        `(and its row in spec/process/definitions-of-done.md) rather than letting ` +
        `the gate report a false pass.`,
    );
    process.exit(1);
  }
  throw error;
}

const misbehaving = runFactsSelfCheck();
for (const label of misbehaving) {
  console.error(
    `website-facts  [facts-self-check] planted case "${label}" was not judged as planted (${FACTS_SELF_CHECK.length} cases)`,
  );
}
if (misbehaving.length > 0) process.exit(1);
console.log(`website-facts: self-check passed (${FACTS_SELF_CHECK.length} cases)`);

let facts;
try {
  facts = readFacts(ROOT);
  const released = facts.packages.filter((p) => p.released).length;
  console.log(
    `website-facts: ${facts.version}, ${facts.packages.length} package(s), ${released} on npm, ` +
      `Node ${facts.nodeFloor}, effect ${facts.effectPeer}, ${facts.gateCount} merge-gate step(s)`,
  );
} catch (error) {
  console.error(`website-facts: ${error.message}`);
  process.exit(1);
}

// A ```ts fence with an import is a program that nothing compiles (D-23): compile it as typescript, or show a fragment.
// Planted cases first, then the docs sources as read; it needs no packages, so it runs before the pack.
const uncompiledMisjudged = runUncompiledProgramSelfCheck();
for (const label of uncompiledMisjudged) {
  console.error(
    `website-doc-examples  [uncompiled-program] [self-check] planted case "${label}" was not judged as planted (${UNCOMPILED_PROGRAM_SELF_CHECK.length} cases)`,
  );
}
if (uncompiledMisjudged.length > 0) process.exit(1);
console.log(`website-doc-examples: [uncompiled-program] self-check passed (${UNCOMPILED_PROGRAM_SELF_CHECK.length} cases)`);
const uncompiled = uncompiledPrograms({ root: ROOT, files });
for (const problem of uncompiled.problems) console.error(`website-doc-examples  ${problem}`);
if (uncompiled.problems.length > 0) process.exit(1);
console.log(`website-doc-examples: [uncompiled-program] ${uncompiled.fences} \`\`\`ts fence(s) read, none holds an import`);

// Every package's overview page opens with its lede, its derived install block and a first example (D-27): the source's
// order, so the rule reads the MDX and not the build. Planted pages first, so a rule that stopped refusing fails here.
const openingMisjudged = runPackagePageOpeningSelfCheck();
for (const label of openingMisjudged) {
  console.error(
    `website-doc-examples  [package-page-opening] [self-check] planted case "${label}" was not judged as planted (${PACKAGE_PAGE_OPENING_SELF_CHECK.length} cases)`,
  );
}
if (openingMisjudged.length > 0) process.exit(1);
console.log(`website-doc-examples: [package-page-opening] self-check passed (${PACKAGE_PAGE_OPENING_SELF_CHECK.length} cases)`);
const openings = checkPackagePageOpenings({
  root: ROOT,
  packages: facts.packages,
  overview: readFileSync(join(ROOT, "spec/overview.md"), "utf8"),
});
for (const problem of openings.problems) console.error(`website-doc-examples  ${problem}`);
if (openings.problems.length > 0) process.exit(1);
console.log(`website-doc-examples: [package-page-opening] ${openings.pages} overview page(s) open with their lede, install block and first example`);

// The homepage's multi-line samples are rendered from tokens, so each has a compiled twin
// (`landing-samples.md`) whose marked region must be the rendered text exactly.
const sampleMisbehaving = runLandingSamplesSelfCheck();
for (const label of sampleMisbehaving) {
  console.error(
    `landing-samples  [samples-self-check] planted case "${label}" was not judged as planted (${LANDING_SAMPLES_SELF_CHECK.length} cases)`,
  );
}
if (sampleMisbehaving.length > 0) process.exit(1);
console.log(`landing-samples: self-check passed (${LANDING_SAMPLES_SELF_CHECK.length} cases)`);
const MIRROR = join(ROOT, "apps/website/src/data/landing-samples.md");
let mirrorText;
try {
  mirrorText = readFileSync(MIRROR, "utf8");
} catch (error) {
  console.error(`landing-samples  ${MIRROR} cannot be read: ${error.message}`);
  process.exit(1);
}
const landing = await import(pathToFileURL(join(ROOT, "apps/website/src/data/landing-content.js")).href);
const { lines: heroLines, rolesCode, promiseCode, surfaceCan, surfacePolicy, surfaceRoute, surfaceSql } = landing;
const samples = {
  hero: heroLines,
  roles: rolesCode,
  "surface-policy": surfacePolicy,
  "surface-route": surfaceRoute,
  "surface-can": surfaceCan,
  "surface-sql": surfaceSql,
  promise: promiseCode,
};
const sampleProblems = compareLandingSamples(mirrorText, samples);
for (const problem of sampleProblems) console.error(`landing-samples  ${problem}`);
if (sampleProblems.length > 0) process.exit(1);
console.log(`landing-samples: ${Object.keys(samples).length} sample(s) match`);
files.push(MIRROR);

// The walkthrough's excerpts are named regions of the example files (D-14, D-15): every `<Excerpt>` names a region that
// exists, and every `docs-excerpt` region under `examples/` is shown by a page. Planted cases first.
const excerptMisjudged = runExcerptRegionSelfCheck();
for (const label of excerptMisjudged) {
  console.error(
    `website-doc-examples  [excerpt-region] [self-check] planted case "${label}" was not judged as planted (${EXCERPT_REGION_SELF_CHECK.length} cases)`,
  );
}
if (excerptMisjudged.length > 0) process.exit(1);
console.log(`website-doc-examples: [excerpt-region] self-check passed (${EXCERPT_REGION_SELF_CHECK.length} cases)`);
const excerptCheck = checkExcerptRegions({
  docs: files.filter((file) => file !== MIRROR).map((path) => ({ path: relative(ROOT, path), source: readFileSync(path, "utf8") })),
  examples: collectExampleFiles(ROOT),
});
for (const problem of excerptCheck.problems) console.error(`website-doc-examples  ${problem}`);
if (excerptCheck.problems.length > 0) process.exit(1);
console.log(
  `website-doc-examples: [excerpt-region] ${excerptCheck.excerpts} excerpt(s) name ${excerptCheck.regions} region(s) of the example files, and every region is shown`,
);

// Before compiling: a fence that compiles can still render a stale allow, and
// that is the defect this checker once let through (ARCH-14 C5, ADR-QD-093).
refuseRawDecisionReads({ root: ROOT, files, label: "website-doc-examples" });

// The sandbox is wiped with `rmSync(recursive)`, so the guard that decides which paths may be wiped is planted
// against first: it must refuse the repository root, a top-level folder and a path outside it.
const sandboxMisjudged = runPackSandboxSelfCheck();
for (const label of sandboxMisjudged) {
  console.error(
    `website-doc-examples  [sandbox-self-check] planted case "${label}" was not judged as planted (${PACK_SANDBOX_SELF_CHECK.length} cases)`,
  );
}
if (sandboxMisjudged.length > 0) process.exit(1);
console.log(`pack-sandbox: self-check passed (${PACK_SANDBOX_SELF_CHECK.length} cases)`);

// The quickstart's judgments are planted against before the pack, so a regression fails fast: each case is a tiny
// program that needs no package, run in a scratch directory the pack below wipes.
const quickstartMisjudged = runQuickstartSelfCheck({ sandbox: SANDBOX, node: process.execPath });
for (const label of quickstartMisjudged) {
  console.error(
    `website-doc-examples  [quickstart-run] [self-check] planted case "${label}" was not judged as planted (${QUICKSTART_RUN_SELF_CHECK.length} cases)`,
  );
}
if (quickstartMisjudged.length > 0) process.exit(1);
console.log(`website-doc-examples: [quickstart-run] self-check passed (${QUICKSTART_RUN_SELF_CHECK.length} cases)`);
const heroMisjudged = runQuickstartHeroSelfCheck(ROOT);
for (const label of heroMisjudged) {
  console.error(
    `website-doc-examples  [quickstart-hero] [self-check] planted case "${label}" was not judged as planted (${QUICKSTART_HERO_SELF_CHECK.length} cases)`,
  );
}
if (heroMisjudged.length > 0) process.exit(1);
console.log(`website-doc-examples: [quickstart-hero] self-check passed (${QUICKSTART_HERO_SELF_CHECK.length} cases)`);

const packed = packSandbox({ root: ROOT, sandbox: SANDBOX });
for (const problem of packed.problems) console.error(`website-doc-examples  [pack] ${problem}`);
if (packed.problems.length > 0) process.exit(1);
console.log(
  `website-doc-examples: packed ${packed.installed.length} package(s) into .website-doc-examples/node_modules (pnpm build, pnpm pack, tar; offline)`,
);

/**
 * Proves the fences resolve to the packed declarations: a name present in the sources but absent from a planted
 * copy of the packed `@qadi/react` must fail to import (NPMD-03).
 *
 * The name is a root export of `@qadi/react`, so source resolution would compile it; only a compile that reads the
 * packed declarations can fail. Each check exits 1 before the real scan, so a gate that drifted back to the sources
 * cannot report green.
 */
const PLANTED_NAME = "makeQadiAtoms";
const PLANTED_PACKAGE = "@qadi/react";
const PLANTED_SOURCE = "packages/react/src/index.ts";
const PLANTED_ROOT = join(SANDBOX, "planted");

const refusePlanted = (reason) => {
  console.error(`website-doc-examples  [src-only-self-check] ${reason}`);
  process.exit(1);
};
const namesIt = (line) => new RegExp(`\\b${PLANTED_NAME}\\b`).test(line);

if (!readFileSync(join(ROOT, PLANTED_SOURCE), "utf8").split("\n").some((line) => /^\s*export\s*\{/.test(line) && namesIt(line))) {
  refusePlanted(`${PLANTED_NAME} is no longer a root export of ${PLANTED_SOURCE}; pick another root export`);
}

const packedPackage = join(packed.modules, PLANTED_PACKAGE);
const packedTypes = JSON.parse(readFileSync(join(packedPackage, "package.json"), "utf8")).exports?.["."]?.types;
if (typeof packedTypes !== "string") refusePlanted(`the packed ${PLANTED_PACKAGE} manifest has no exports["."].types`);
const entryLines = readFileSync(join(packedPackage, packedTypes), "utf8").split("\n");
if (entryLines.filter(namesIt).length !== 1) {
  refusePlanted(
    `the packed ${PLANTED_PACKAGE} entry declaration ${packedTypes} must name ${PLANTED_NAME} on exactly one line, found ${entryLines.filter(namesIt).length}`,
  );
}

rmSync(PLANTED_ROOT, { recursive: true, force: true });
const plantedPackage = join(PLANTED_ROOT, "node_modules", PLANTED_PACKAGE);
cpSync(packedPackage, plantedPackage, { recursive: true });
writeFileSync(join(plantedPackage, packedTypes), entryLines.filter((line) => !namesIt(line)).join("\n"));
if (readFileSync(join(plantedPackage, packedTypes), "utf8").split("\n").some(namesIt)) {
  refusePlanted(`the planted copy of ${PLANTED_PACKAGE} still names ${PLANTED_NAME}`);
}

const planted = compileScratch({
  root: ROOT,
  outDir: join(PLANTED_ROOT, "fences"),
  sources: [
    {
      name: "planted.ts",
      text: `import { ${PLANTED_NAME} } from "${PLANTED_PACKAGE}";\nexport const planted = ${PLANTED_NAME};\n`,
    },
  ],
  paths: {},
});
if (planted.ok) {
  refusePlanted(`the fence importing ${PLANTED_NAME} compiled beside a copy of ${PLANTED_PACKAGE} that does not name it: the gate is not reading the packed declarations`);
}
const diagnostics = planted.output.split("\n").filter((line) => /error TS\d+:/.test(line));
const code = /error TS(\d+):/.exec(diagnostics[0] ?? "")?.[1];
if (diagnostics.length !== 1 || (code !== "2305" && code !== "2724") || !namesIt(diagnostics[0])) {
  refusePlanted(`expected exactly one TS2305 or TS2724 naming ${PLANTED_NAME}, got:\n${planted.output}`);
}
rmSync(PLANTED_ROOT, { recursive: true, force: true });
console.log(`website-doc-examples: src-only self-check passed (${PLANTED_NAME}, TS${code})`);

// The examples get their own directory: the compile empties and removes its outDir, and that
// must never be the sandbox the tarballs were just extracted into.
compileFencedExamples({
  root: ROOT,
  outDir: join(SANDBOX, "examples"),
  files,
  label: "website-doc-examples",
  paths: {},
});

// Compiling proves the quickstart's types and nothing about what it prints: run each tab as the reader does (D-10),
// and require its `canReadTitle` to be the hero's (D-08). Both exit 1 on a problem; the sandbox is left for inspection.
const QUICKSTART = join(DOCS, "docs/index.mdx");
const quickstartSource = readFileSync(QUICKSTART, "utf8");
const quickstart = runQuickstart({
  source: quickstartSource,
  sandbox: SANDBOX,
  node: process.execPath,
  expectTabs: ["effect", "promise"],
});
for (const problem of quickstart.problems) console.error(`website-doc-examples  ${problem}`);
if (quickstart.problems.length > 0) process.exit(1);
console.log(
  `website-doc-examples: [quickstart-run] ${quickstart.ran.map((tab) => `${tab.name} (${tab.lines} lines)`).join(" and ")} print what the page says, on Node ${process.versions.node}`,
);
const heroRegion = mirrorRegions(mirrorText).regions.get("hero");
const heroProblems = heroStatementProblems({ root: ROOT, heroSource: heroRegion.join("\n"), source: quickstartSource });
for (const problem of heroProblems) console.error(`website-doc-examples  ${problem}`);
if (heroProblems.length > 0) process.exit(1);
console.log("website-doc-examples: [quickstart-hero] the quickstart's canReadTitle is the landing hero's");
rmSync(join(SANDBOX, "quickstart-effect"), { recursive: true, force: true });
rmSync(join(SANDBOX, "quickstart-promise"), { recursive: true, force: true });
