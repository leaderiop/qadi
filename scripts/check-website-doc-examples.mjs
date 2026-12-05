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
 * prove it compiles against the real published library types.
 *
 * It also refuses a raw read of a decision result in a fence that imports
 * `@qadi/react`, `@qadi/core` or `@qadi/effect-ui`, through the same `refuseRawDecisionReads` the spec checker
 * runs (ARCH-14, ADR-QD-093): compiling cannot tell a stale allow from a
 * correct one.
 *
 * It also reads the website's facts (`scripts/lib/website-facts.mjs`) so a broken
 * source of one fails here on every run, including where the site build is skipped.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { compileFencedExamples } from "./lib/extract-code-fences.mjs";
import {
  LANDING_SAMPLES_SELF_CHECK,
  compareLandingSamples,
  runLandingSamplesSelfCheck,
  tokenText,
} from "./lib/landing-samples.mjs";
import {
  LANDING_NAMES_SELF_CHECK,
  checkLandingNames,
  landingNames,
  runLandingNamesSelfCheck,
} from "./lib/landing-names.mjs";
import { surfaceOf, workspacePackages } from "./lib/public-surface.mjs";
import { refuseRawDecisionReads } from "./lib/raw-decision-read.mjs";
import { FACTS_SELF_CHECK, readFacts, runFactsSelfCheck } from "./lib/website-facts.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const DOCS = join(ROOT, "apps/website/src/content/docs");
const OUT = join(ROOT, ".website-doc-examples");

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
const { lines: heroLines, rolesCode } = landing;
const samples = { hero: heroLines, roles: rolesCode };
const sampleProblems = compareLandingSamples(mirrorText, samples);
for (const problem of sampleProblems) console.error(`landing-samples  ${problem}`);
if (sampleProblems.length > 0) process.exit(1);
console.log(`landing-samples: ${Object.keys(samples).length} sample(s) match`);
files.push(MIRROR);

// Every API name the landing shows must be a root export of a public package, and each
// architecture scenario's last call must be one the hero sample makes.
const namesMisbehaving = runLandingNamesSelfCheck();
for (const label of namesMisbehaving) {
  console.error(
    `landing-names  [names-self-check] planted case "${label}" was not judged as planted (${LANDING_NAMES_SELF_CHECK.length} cases)`,
  );
}
if (namesMisbehaving.length > 0) process.exit(1);
console.log(`landing-names: self-check passed (${LANDING_NAMES_SELF_CHECK.length} cases)`);
const onUnsupported = (where, message) => {
  console.error(`landing-names  ${where} ${message}`);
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
  heroText: heroLines.map(tokenText).join("\n"),
});
for (const problem of nameProblems) console.error(`landing-names  ${problem}`);
if (nameProblems.length > 0) process.exit(1);
console.log(
  `landing-names: ${nameItems.length} name(s) checked, ${landing.arch.length} arch scenario(s) agree`,
);

// Before compiling: a fence that compiles can still render a stale allow, and
// that is the defect this checker once let through (ARCH-14 C5, ADR-QD-093).
refuseRawDecisionReads({ root: ROOT, files, label: "website-doc-examples" });

compileFencedExamples({
  root: ROOT,
  outDir: OUT,
  files,
  label: "website-doc-examples",
});
