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
 * The playground's presets are evaluated here with the real engine over `@qadi/core`'s built
 * `lib/` and must return the verdict they promise; two of them must agree with the landing, and the preset the
 * one-policy panel shows must exist and compile to SQL (LAND-06). Like
 * the names check this reads sources, so it runs before the stated skip and needs core built
 * (`pnpm typecheck`).
 *
 * The `[landing-budget]` rules are self-checked on planted pages on every run and judge the built
 * landing: its HTML, the stylesheets it links and the scripts it runs. The page-length ceilings are the height
 * spec's (`apps/website/e2e/landing-budget.spec.ts`).
 *
 * `[compare-table]` holds `/compare/` and its data (`compare.js`) to a closed value, a source, a date, its evidence and a note
 * for every cell, and the page to its dates, notes, links and closing section (LAND-05). Its rules are self-checked on
 * planted cases on every run and the data is read before the stated skip.
 *
 * `[index-count]` holds every "N features" and "N models" on every page outside the blog to the data's array lengths,
 * and an "All N features" or "All N models" link to its index page (LAND-03).
 *
 * `[part11-table]` holds `/compliance/`'s 21 CFR Part 11 table and its data (`part11.js`) to the regulation's own controls, a closed
 * set of plain verbs, a backing export or id for every cell that contributes, three disclosures above the table, its
 * source and date, and no check mark or verdict green (LAND-07). Its data is read before the stated skip.
 *
 * `[arabic-wordmark]` holds every built page that shows the Arabic word to the one wordmark: the word is the whole text of an
 * element tagged `lang="ar"` with the `wordmark-ar` class, no inline `letter-spacing` sits on it or an ancestor, and a
 * stylesheet rule sets IBM Plex Sans Arabic and zero spacing (SUX-04). Its rules are self-checked on planted pages on every
 * run, before the stated skip.
 *
 * `[site-header]` holds every built page to the one header: a single list whose links are `NAV_LINKS` in labels, hrefs and
 * order, a brand link to `/`, `aria-current` on only the link `activeHref` names, and no element with `id="search"`
 * (SUX-05). Self-checked on planted pages on every run, before the stated skip.
 *
 * `[og-meta]` holds every built page's share preview: the `og:*` and `twitter:*` tags present once, the image and url absolute on
 * `https://qadi.dev`, `og:image` equal to the URL `src/data/og-card.js` derives from the page's path and `og:title`, and a
 * card title with no digit (SUX-06, D-19). Self-checked on planted pages on every run, before the stated skip.
 *
 * `[gate-count-presence]` requires the built landing to render the merge-gate count in both places it states it, Status's `merge gate`
 * pair and Proof's `merge-gate steps` bar, each with the fact's number: the agreement family passes when a number vanishes (LAND-03).
 *
 * `[spec-id-in-prose]` fails a built `/docs/` page whose visible text, with its code blocks and its "Design records" list removed,
 * names an `ADR-QD-`, `INV-QD-`, `BEH-QD-` or `CCR-QD-` id: a reader learns from the sentence, and the list carries the records (D-30).
 * Self-checked on planted pages on every run, before the stated skip.
 *
 * `[predecessor-in-prose]` fails a built `/docs/` page whose visible text, with its code blocks and its "Design note" asides removed,
 * names the library this one replaced (a closed phrase list): the history follows the teaching in a note of its own (D-31).
 * Self-checked on planted pages on every run, before the stated skip.
 *
 * `[capture-words]` holds every word the devtools showcase's manifest (`captures.json`) quotes to a string of the source its row
 * names, the dock's `*Text.ts` modules or an example's file, and every inline-code word of a built caption to its row. The words
 * need no build, so they run before the stated skip.
 *
 * `[showcase-code]` reads the inline code of the built showcase page and requires each piece to be a manifest row's word, a
 * string of a dock text module, core or the Next.js example's app, or an entry of one of the two closed lists in
 * `website-captures.mjs`: what the reader types, and what the page composes, each with the parts it comes from. An unused
 * entry fails, and so does a page with no piece read. It does not open the dock: whether a word is on screen is the walk's
 * claim, for the rows' words alone.
 *
 * `[capture-manifest]` holds the manifest, the image folder and the built pages to one another in both directions: every row
 * has its wide and narrow image, a story on the showcase and its command, commit and date, and every image has a row.
 *
 * `[docs-image-alt]` fails a docs page's image with no alt text, and a build whose docs pages hold no image at all, so it never
 * passes with nothing read.
 *
 * `[image-budget]` weighs each docs page's images as built: at most `CAPTURE_FILE_BUDGET` bytes a file, and per set (what a
 * wide screen downloads, and what a narrow one does) `SHOWCASE_SET_BUDGET` on the showcase and `PAGE_SET_BUDGET` elsewhere.
 * The five capture rules are self-checked on planted inputs on every run, before the stated skip.
 *
 * After the claims scan it reads the same `dist/` for the playground route: its JavaScript may not
 * exceed `PLAYGROUND_BUDGET` gzip bytes, and Effect's fingerprint must be in the worker graph and
 * in no chunk reachable from any other page (PLAY-05).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { LLMS_FILES } from "./lib/llms-txt.mjs";
import { tokenText } from "./lib/landing-samples.mjs";
import {
  LANDING_NAMES_SELF_CHECK,
  checkLandingNames,
  landingNames,
  runLandingNamesSelfCheck,
} from "./lib/landing-names.mjs";
import { surfaceOf, workspacePackages } from "./lib/public-surface.mjs";
import {
  CLAIMS_SELF_CHECK,
  GATE_COUNT_PRESENCE_SELF_CHECK,
  LLMS_TEXT_SELF_CHECK,
  PREDECESSOR_IN_PROSE_SELF_CHECK,
  SPEC_ID_IN_PROSE_SELF_CHECK,
  UNPUBLISHED_INSTALL_SELF_CHECK,
  checkClaims,
  checkGateCountPresence,
  checkLlmsText,
  checkPredecessorInProse,
  checkSpecIdsInProse,
  checkUnpublishedInstall,
  runClaimsSelfCheck,
  runGateCountPresenceSelfCheck,
  runLlmsTextSelfCheck,
  runPredecessorInProseSelfCheck,
  runSpecIdInProseSelfCheck,
  runUnpublishedInstallSelfCheck,
} from "./lib/website-claims.mjs";
import {
  BUNDLE_SELF_CHECK,
  DESIGN_FIGURE_SELF_CHECK,
  EDITOR_FINGERPRINTS,
  EFFECT_FINGERPRINTS,
  PLAYGROUND_BUDGET,
  PLAYGROUND_MEASURED,
  checkBundle,
  checkDesignFigure,
  closure,
  pageRoots,
  readChunks,
  runBundleSelfCheck,
  runDesignFigureSelfCheck,
} from "./lib/website-bundle.mjs";
import {
  CAPTURES_SELF_CHECK,
  CAPTURE_FILE_BUDGET,
  checkCaptureManifest,
  checkCaptureWords,
  checkDocsImageAlt,
  checkImageBudget,
  checkShowcaseCode,
  quoteSourcePaths,
  readCaptureStrings,
  runCapturesSelfCheck,
  SHOWCASE_QUOTES,
  SHOWCASE_TYPED,
  sourcePathsOf,
} from "./lib/website-captures.mjs";
import { readFacts } from "./lib/website-facts.mjs";
import {
  INDEX_COUNT_SELF_CHECK,
  LANDING_BUDGET_SELF_CHECK,
  checkIndexCounts,
  checkLandingBudget,
  linkedStyleHrefs,
  runIndexCountSelfCheck,
  runLandingBudgetSelfCheck,
} from "./lib/website-landing.mjs";
import {
  ARABIC_WORDMARK_SELF_CHECK,
  OG_META_SELF_CHECK,
  SITE_HEADER_SELF_CHECK,
  checkArabicWordmark,
  checkOgMeta,
  checkSiteHeader,
  runArabicWordmarkSelfCheck,
  runOgMetaSelfCheck,
  runSiteHeaderSelfCheck,
} from "./lib/website-head.mjs";
import {
  LOADER_SELF_CHECK,
  PRESETS_SELF_CHECK,
  loadAndCheckPresets,
  runLoaderSelfCheck,
  runPresetsSelfCheck,
} from "./lib/website-presets.mjs";
import {
  astroFloor,
  belowFloorNotice,
  readBuiltPages,
  RUNTIME_SELF_CHECK,
  runRuntimeSelfCheck,
  runtimeVersion,
} from "./lib/website-runtime.mjs";
import {
  COMPARE_SELF_CHECK,
  PART11_SELF_CHECK,
  checkCompareData,
  checkComparePage,
  checkPart11Data,
  checkPart11Page,
  countQadiLossRows,
  part11Counts,
  runCompareSelfCheck,
  runPart11SelfCheck,
} from "./lib/website-tables.mjs";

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

// The fewest fact literals a real scan reads, so a scan that stopped reading most of the site cannot report agreement.
// Measured on 2026-12-07 at 104 literals over 51 pages; the floor is the largest multiple of 5 not above 75% of that
// (78), and is revisited when pages are added or removed. The index-count floor is set the same way from its 8 literals.
const CLAIM_FLOOR = 75;
const INDEX_COUNT_FLOOR = 5;

const claimsMisjudged = runClaimsSelfCheck();
for (const label of claimsMisjudged) {
  console.error(
    `website-claims  [claims-self-check] planted case "${label}" was not judged as planted (${CLAIMS_SELF_CHECK.length} cases)`,
  );
}
if (claimsMisjudged.length > 0) process.exit(1);
console.log(`website-claims: self-check passed (${CLAIMS_SELF_CHECK.length} cases)`);

const presenceMisjudged = runGateCountPresenceSelfCheck();
for (const label of presenceMisjudged) {
  console.error(
    `website-claims  [gate-count-presence] [gate-count-presence-self-check] planted case "${label}" was not judged as planted (${GATE_COUNT_PRESENCE_SELF_CHECK.length} cases)`,
  );
}
if (presenceMisjudged.length > 0) process.exit(1);
console.log(`website-claims: [gate-count-presence] self-check passed (${GATE_COUNT_PRESENCE_SELF_CHECK.length} cases)`);

const unpublishedMisjudged = runUnpublishedInstallSelfCheck();
for (const label of unpublishedMisjudged) {
  console.error(
    `website-claims  [unpublished-install] [unpublished-install-self-check] planted case "${label}" was not judged as planted (${UNPUBLISHED_INSTALL_SELF_CHECK.length} cases)`,
  );
}
if (unpublishedMisjudged.length > 0) process.exit(1);
console.log(`website-claims: [unpublished-install] self-check passed (${UNPUBLISHED_INSTALL_SELF_CHECK.length} cases)`);

const specIdMisjudged = runSpecIdInProseSelfCheck();
for (const label of specIdMisjudged) {
  console.error(
    `website-claims  [spec-id-in-prose] [spec-id-in-prose-self-check] planted case "${label}" was not judged as planted (${SPEC_ID_IN_PROSE_SELF_CHECK.length} cases)`,
  );
}
if (specIdMisjudged.length > 0) process.exit(1);
console.log(`website-claims: [spec-id-in-prose] self-check passed (${SPEC_ID_IN_PROSE_SELF_CHECK.length} cases)`);

const predecessorMisjudged = runPredecessorInProseSelfCheck();
for (const label of predecessorMisjudged) {
  console.error(
    `website-claims  [predecessor-in-prose] [predecessor-in-prose-self-check] planted case "${label}" was not judged as planted (${PREDECESSOR_IN_PROSE_SELF_CHECK.length} cases)`,
  );
}
if (predecessorMisjudged.length > 0) process.exit(1);
console.log(`website-claims: [predecessor-in-prose] self-check passed (${PREDECESSOR_IN_PROSE_SELF_CHECK.length} cases)`);

const llmsTextMisjudged = runLlmsTextSelfCheck();
for (const label of llmsTextMisjudged) {
  console.error(
    `website-claims  [llms-chrome] [llms-text-self-check] planted case "${label}" was not judged as planted (${LLMS_TEXT_SELF_CHECK.length} cases)`,
  );
}
if (llmsTextMisjudged.length > 0) process.exit(1);
console.log(`website-claims: [llms-chrome] self-check passed (${LLMS_TEXT_SELF_CHECK.length} cases)`);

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

// Every playground preset is evaluated by the real engine in Node and compared with its `expect`.
// Like the names above this reads sources, not `dist/`, so it runs before the stated skip.
const presetsMisjudged = [...runPresetsSelfCheck(), ...(await runLoaderSelfCheck())];
for (const label of presetsMisjudged) {
  console.error(
    `website-claims  [presets] [presets-self-check] planted case "${label}" was not judged as planted (${PRESETS_SELF_CHECK.length + LOADER_SELF_CHECK.length} cases)`,
  );
}
if (presetsMisjudged.length > 0) process.exit(1);
console.log(`website-presets: self-check passed (${PRESETS_SELF_CHECK.length + LOADER_SELF_CHECK.length} cases)`);
let engine;
try {
  engine = await import(pathToFileURL(join(ROOT, "apps/website/src/playground/engine.js")).href);
} catch (error) {
  console.error(
    `website-claims  [presets] cannot import the playground engine (${String(error.message).split("\n")[0]}); build @qadi/core's and @qadi/predicate-sql's lib/ first (pnpm typecheck)`,
  );
  process.exit(1);
}
const presetResult = await loadAndCheckPresets({
  path: join(ROOT, "apps/website/src/data/playground-presets.json"),
  arch: landing.arch,
  surface: landing.surfacePresetId,
  run: engine.runPlaygroundPromise,
  runSql: engine.runSqlPromise,
  runAssertions: engine.runAssertionsPromise,
  runWhoCan: engine.runWhoCanPromise,
});
for (const problem of presetResult.problems) console.error(`website-claims  ${problem}`);
if (presetResult.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [presets] ${presetResult.count} preset(s) evaluated by @qadi/core, every expected decision holds`,
);

// The landing budget's rules are proven on planted pages here, before the stated skip, so this does not read
// `dist/`; the built landing is judged below, after the claims scan.
const landingBudgetMisjudged = runLandingBudgetSelfCheck();
for (const label of landingBudgetMisjudged) {
  console.error(
    `website-claims  [landing-budget] [landing-self-check] planted case "${label}" was not judged as planted (${LANDING_BUDGET_SELF_CHECK.length} cases)`,
  );
}
if (landingBudgetMisjudged.length > 0) process.exit(1);
console.log(`website-landing: self-check passed (${LANDING_BUDGET_SELF_CHECK.length} cases)`);

const indexCountMisjudged = runIndexCountSelfCheck();
for (const label of indexCountMisjudged) {
  console.error(
    `website-claims  [index-count] [index-count-self-check] planted case "${label}" was not judged as planted (${INDEX_COUNT_SELF_CHECK.length} cases)`,
  );
}
if (indexCountMisjudged.length > 0) process.exit(1);
console.log(`website-landing: [index-count] self-check passed (${INDEX_COUNT_SELF_CHECK.length} cases)`);

const wordmarkMisjudged = runArabicWordmarkSelfCheck();
for (const label of wordmarkMisjudged) {
  console.error(
    `website-claims  [arabic-wordmark] [arabic-wordmark-self-check] planted case "${label}" was not judged as planted (${ARABIC_WORDMARK_SELF_CHECK.length} cases)`,
  );
}
if (wordmarkMisjudged.length > 0) process.exit(1);
console.log(`website-head: [arabic-wordmark] self-check passed (${ARABIC_WORDMARK_SELF_CHECK.length} cases)`);

const headerMisjudged = runSiteHeaderSelfCheck();
for (const label of headerMisjudged) {
  console.error(
    `website-claims  [site-header] [site-header-self-check] planted case "${label}" was not judged as planted (${SITE_HEADER_SELF_CHECK.length} cases)`,
  );
}
if (headerMisjudged.length > 0) process.exit(1);
console.log(`website-head: [site-header] self-check passed (${SITE_HEADER_SELF_CHECK.length} cases)`);

const ogMetaMisjudged = runOgMetaSelfCheck();
for (const label of ogMetaMisjudged) {
  console.error(
    `website-claims  [og-meta] [og-meta-self-check] planted case "${label}" was not judged as planted (${OG_META_SELF_CHECK.length} cases)`,
  );
}
if (ogMetaMisjudged.length > 0) process.exit(1);
console.log(`website-head: [og-meta] self-check passed (${OG_META_SELF_CHECK.length} cases)`);

// `/compare/`'s data is read from source, so its sources, dates and notes are held on every leg, the skip included.
const compareMisjudged = runCompareSelfCheck();
for (const label of compareMisjudged) {
  console.error(
    `website-claims  [compare-table] [compare-self-check] planted case "${label}" was not judged as planted (${COMPARE_SELF_CHECK.length} cases)`,
  );
}
if (compareMisjudged.length > 0) process.exit(1);
console.log(`website-tables: [compare-table] self-check passed (${COMPARE_SELF_CHECK.length} cases)`);
const compare = await import(pathToFileURL(join(ROOT, "apps/website/src/data/compare.js")).href);
const compareData = { tools: compare.tools, groups: compare.groups, rows: compare.rows, whenNotToUse: compare.whenNotToUse };
const compareDataResult = checkCompareData(compareData);
for (const problem of compareDataResult.problems) console.error(`website-claims  ${problem}`);
if (compareDataResult.problems.length > 0) process.exit(1);

// `/compliance/`'s Part 11 table is read from source too: its rows against the regulation's own structure, its verbs, and each
// name that backs a cell against the packages' root exports and the ids in `spec/`.
const part11Misjudged = runPart11SelfCheck();
for (const label of part11Misjudged) {
  console.error(
    `website-claims  [part11-table] [part11-self-check] planted case "${label}" was not judged as planted (${PART11_SELF_CHECK.length} cases)`,
  );
}
if (part11Misjudged.length > 0) process.exit(1);
console.log(`website-tables: [part11-table] self-check passed (${PART11_SELF_CHECK.length} cases)`);
const part11 = await import(pathToFileURL(join(ROOT, "apps/website/src/data/part11.js")).href);
// The ids a cell may cite: an invariant or behaviour is a heading of its spec document, a decision is a file in `spec/decisions/`.
const specIds = new Set();
for (const file of ["spec/invariants.md", ...readdirSync(join(ROOT, "spec/behaviors")).filter((f) => f.endsWith(".md")).map((f) => `spec/behaviors/${f}`)]) {
  for (const [, id] of readFileSync(join(ROOT, file), "utf8").matchAll(/^#{2,4} ((?:INV|BEH)-QD-\d+)\b/gm)) specIds.add(id);
}
for (const file of readdirSync(join(ROOT, "spec/decisions"))) {
  const number = /^(\d+)-.*\.md$/.exec(file)?.[1];
  if (number !== undefined) specIds.add(`ADR-QD-${number}`);
}
const part11Data = {
  rows: part11.rows,
  disclosures: part11.disclosures,
  source: part11.PART11_SOURCE,
};
const part11DataResult = checkPart11Data({ ...part11Data, exports: rootExports, specIds });
for (const problem of part11DataResult.problems) console.error(`website-claims  ${problem}`);
if (part11DataResult.problems.length > 0) process.exit(1);

// The showcase's captures (D-17, D-18, D-19). The quoted words are read from the manifest and the sources alone, so they
// are held here, before the stated skip; the built pages are judged below.
const capturesMisjudged = runCapturesSelfCheck();
for (const label of capturesMisjudged) {
  console.error(
    `website-claims  [capture-words] [captures-self-check] planted case "${label}" was not judged as planted (${CAPTURES_SELF_CHECK.length} cases)`,
  );
}
if (capturesMisjudged.length > 0) process.exit(1);
console.log(`website-captures: self-check passed (${CAPTURES_SELF_CHECK.length} cases)`);
const CAPTURES_DIR = join(ROOT, "apps/website/src/assets/devtools");
const DOCK_TEXT_DIR = "packages/devtools/src/model";
let manifest;
let captureImages;
try {
  manifest = JSON.parse(readFileSync(join(CAPTURES_DIR, "captures.json"), "utf8"));
  captureImages = readdirSync(CAPTURES_DIR);
} catch (error) {
  console.error(`website-claims  [capture-manifest] ${error.message}`);
  process.exit(1);
}
// A named source that does not exist is left out, so the rule itself reports it beside the word that names it.
const stringsAt = (paths) =>
  readCaptureStrings(
    Object.fromEntries(paths.filter((path) => existsSync(join(ROOT, path))).map((path) => [path, readFileSync(join(ROOT, path), "utf8")])),
  );
const dockTextPaths = readdirSync(join(ROOT, DOCK_TEXT_DIR)).filter((file) => file.endsWith("Text.ts")).map((file) => `${DOCK_TEXT_DIR}/${file}`);
const captureWords = checkCaptureWords({ manifest, dock: stringsAt(dockTextPaths), sources: stringsAt(sourcePathsOf(manifest)) });
for (const problem of captureWords.problems) console.error(`website-claims  ${problem}`);
if (captureWords.problems.length > 0) process.exit(1);
console.log(`website-claims: [capture-words] ${captureWords.words} quoted word(s) of ${captureWords.rows} capture(s) are in their sources`);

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
    applicationNodeFloors: facts.applicationNodeFloors,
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

// The landing renders the count it states in both places; an agreement check alone passes when the number is gone.
const presence = checkGateCountPresence({ html: built.pages.get("/index.html") ?? "", gateCount: facts.gateCount });
for (const problem of presence.problems) console.error(`website-claims  ${problem}`);
if (presence.problems.length > 0) process.exit(1);
console.log(`website-claims: [gate-count-presence] the landing renders the merge-gate count (${facts.gateCount}) in both places`);

// No page offers a command for a package npm does not have (D-28): code and prose of every built page.
const unreleasedNames = facts.packages.filter((p) => !p.released).map((p) => p.name);
const unpublished = checkUnpublishedInstall({ pages: built.pages, unreleased: unreleasedNames });
for (const problem of unpublished.problems) console.error(`website-claims  ${problem}`);
if (unpublished.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [unpublished-install] ${built.pages.size} page(s) offer no command for ${unreleasedNames.length} unreleased package(s) (${unreleasedNames.join(", ")})`,
);

// A docs sentence states a decision in words; the id lives in the page's "Design records" list (D-30).
const specIdProse = checkSpecIdsInProse({ pages: built.pages });
for (const problem of specIdProse.problems) console.error(`website-claims  ${problem}`);
if (specIdProse.problems.length > 0) process.exit(1);
console.log(`website-claims: [spec-id-in-prose] ${specIdProse.read} docs page(s) name no spec id in their prose`);

// The history of the predecessor library sits in a "Design note" after the teaching (D-31).
const predecessorProse = checkPredecessorInProse({ pages: built.pages });
for (const problem of predecessorProse.problems) console.error(`website-claims  ${problem}`);
if (predecessorProse.problems.length > 0) process.exit(1);
console.log(`website-claims: [predecessor-in-prose] ${predecessorProse.read} docs page(s) hold the predecessor's history only in a Design note`);

// The three llms files say what the pages say (D-42, D-43): the facts, no command for an unpublished package, no spec id
// in prose, and the release state in `llms.txt` exactly when the page chrome carries it.
const llmsText = checkLlmsText({
  files: Object.fromEntries(
    LLMS_FILES.map((name) => [name, built.files.has(`/${name}`) ? readFileSync(join(DIST, name), "utf8") : undefined]),
  ),
  facts: {
    version: facts.version,
    nodeFloor: facts.nodeFloor,
    applicationNodeFloors: facts.applicationNodeFloors,
    packageCount: facts.packages.length,
    releasedCount: facts.packages.filter((p) => p.released).length,
    gateCount: facts.gateCount,
    pendingChanges: facts.pendingChanges,
    unreleasedDirs: facts.packages.filter((p) => !p.released).map((p) => p.dir),
    unreleasedNames,
  },
});
for (const problem of llmsText.problems) console.error(`website-claims  ${problem}`);
if (llmsText.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [llms-chrome] ${LLMS_FILES.length} llms file(s) state ${llmsText.literals} fact literal(s) that agree, ` +
    `offer no command for an unpublished package, name no spec id in prose, and llms.txt carries the release state of the page chrome`,
);

// The landing's structure and motion (LAND-03): its HTML, the stylesheets it links and the scripts it runs.
const landingBudget = (await import(pathToFileURL(join(ROOT, "apps/website/src/data/landing-budget.js")).href)).LANDING_BUDGET;
const landingHtml = built.pages.get("/index.html");
const landingRoots = pageRoots(landingHtml ?? "", "/index.html");
const landingChunks = readChunks(DIST, built.files);
const landingScripts = closure({ chunks: landingChunks, roots: landingRoots.srcs, follow: "static" });
const landingStyles = linkedStyleHrefs(landingHtml ?? "").map((path) => readFileSync(join(DIST, path), "utf8"));
const landingResult = checkLandingBudget({
  html: landingHtml,
  styles: landingStyles,
  scripts: [...landingRoots.inline, ...landingScripts.files.map((path) => landingChunks.get(path))],
  sections: landing.pageSections,
  budget: landingBudget,
});
for (const path of landingScripts.missing) landingResult.problems.push(`[landing-budget] /index.html: scripts: ${path} is not a built chunk`);
for (const problem of landingResult.problems) console.error(`website-claims  ${problem}`);
if (landingResult.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [landing-budget] ${landing.pageSections.length} section(s) of ${landingBudget.maxSections}, ` +
    `${landingBudget.regions.length} region(s) of ${landingBudget.maxRegions}, no loop, no collapse ` +
    `(ceilings desktop ${landingBudget.ceilings.desktop} px, mobile ${landingBudget.ceilings.mobile} px, recorded ${landingBudget.measured.date})`,
);

// The Arabic wordmark (SUX-04): every built page, with the stylesheets they link read once each.
const wordmarkSheets = new Map();
for (const html of built.pages.values()) {
  for (const href of linkedStyleHrefs(html)) {
    if (!wordmarkSheets.has(href) && built.files.has(href)) wordmarkSheets.set(href, readFileSync(join(DIST, href), "utf8"));
  }
}
const wordmarkResult = checkArabicWordmark({ pages: built.pages, sheets: wordmarkSheets });
for (const problem of wordmarkResult.problems) console.error(`website-claims  ${problem}`);
if (wordmarkResult.problems.length > 0) process.exit(1);
console.log(`website-claims: [arabic-wordmark] ${built.pages.size} page(s) held to the one wordmark, ${wordmarkSheets.size} stylesheet(s) read`);

// The one header (SUX-05): every built page lists `NAV_LINKS` in order, brands to `/` and marks only its own link.
const headerResult = checkSiteHeader({ pages: built.pages });
for (const problem of headerResult.problems) console.error(`website-claims  ${problem}`);
if (headerResult.problems.length > 0) process.exit(1);
console.log(`website-claims: [site-header] ${built.pages.size} page(s) hold the one header list`);

// The share preview (SUX-06): every built page's `og:*` and `twitter:*` tags, and the card they point at.
const ogMetaResult = checkOgMeta({ pages: built.pages });
for (const problem of ogMetaResult.problems) console.error(`website-claims  ${problem}`);
if (ogMetaResult.problems.length > 0) process.exit(1);
console.log(`website-claims: [og-meta] ${built.pages.size} page(s) carry their own share card, with the preview tags`);

// Every count of features or models any page states is the length of the array it counts.
const indexCounts = checkIndexCounts({
  pages: built.pages,
  counts: { features: landing.features.length, models: landing.modelCount, shipped: landing.modelsShipped.length },
  floor: INDEX_COUNT_FLOOR,
});
for (const problem of indexCounts.problems) console.error(`website-claims  ${problem}`);
if (indexCounts.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [index-count] ${indexCounts.literals} literal(s) agree (features ${landing.features.length}, models ${landing.modelCount})`,
);

// Every capture is listed, shown, labelled and light: the manifest against the images and the pages, then each docs image.
const captureManifest = checkCaptureManifest({ manifest, images: captureImages, pages: built.pages });
const imageAlt = checkDocsImageAlt({ pages: built.pages });
if (imageAlt.images === 0) imageAlt.problems.push("[docs-image-alt] no docs page holds an image, so no alt text was read");
// Both are printed before the exit: a build that lost its images fails the manifest first, and would hide that none was read.
const captureProblems = [...captureManifest.problems, ...imageAlt.problems];
for (const problem of captureProblems) console.error(`website-claims  ${problem}`);
if (captureProblems.length > 0) process.exit(1);
const imageBudget = checkImageBudget({
  pages: built.pages,
  sizes: new Map([...built.files].map((path) => [path, statSync(join(DIST, path)).size])),
});
for (const problem of imageBudget.problems) console.error(`website-claims  ${problem}`);
if (imageBudget.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [image-budget] ${captureWords.rows} row(s), ${captureWords.words} word(s), ${imageAlt.images} docs image(s) with alt text; ` +
    `${imageBudget.figures.map((f) => `${f.route} wide ${f.wide} B and narrow ${f.narrow} B of ${f.limit}`).join(", ")}; each file at most ${CAPTURE_FILE_BUDGET} B`,
);

// The showcase's prose quotes the dock too: every piece of its inline code has a source or is listed (WR-03).
const sourceFilesUnder = (dir) =>
  readdirSync(join(ROOT, dir), { recursive: true }).filter((file) => /\.tsx?$/.test(file)).map((file) => `${dir}/${file}`);
const showcaseCode = checkShowcaseCode({
  pages: built.pages,
  manifest,
  open: stringsAt([
    ...dockTextPaths,
    ...["packages/core/src", "examples/nextjs-newsroom/src", "examples/nextjs-newsroom/app"].flatMap(sourceFilesUnder),
  ]),
  sources: stringsAt(quoteSourcePaths()),
  typed: SHOWCASE_TYPED,
  quoted: SHOWCASE_QUOTES,
});
for (const problem of showcaseCode.problems) console.error(`website-claims  ${problem}`);
if (showcaseCode.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [showcase-code] ${showcaseCode.pieces} piece(s) of inline code on the showcase have a source ` +
    `(${SHOWCASE_TYPED.length} typed by the reader, ${Object.keys(SHOWCASE_QUOTES).length} composed or partial)`,
);

// `/compare/` states its date, numbers its notes as the data does, links every tool's docs and ends with its closing section.
const comparePage = checkComparePage({
  html: built.pages.get("/compare/index.html"),
  data: { ...compareData, notes: compare.noteNumbers(compare.rows, compare.tools), checkedOn: compare.checkedOn(compare.rows) },
});
for (const problem of comparePage.problems) console.error(`website-claims  ${problem}`);
if (comparePage.problems.length > 0) process.exit(1);
console.log(
  `website-claims: [compare-table] ${compare.rows.length} row(s), ${compare.rows.length * compare.tools.length} cell(s) sourced, ` +
    `${countQadiLossRows(compare.rows, compare.tools.map((t) => t.id))} Qadi-loss row(s), checked ${compare.checkedOn(compare.rows)}`,
);

// `/compliance/` states the Part 11 table's disclosures above it, its source and date in its caption, and carries no check
// mark and no verdict green in its markup or its stylesheets.
const complianceHtml = built.pages.get("/compliance/index.html");
const complianceStyles = linkedStyleHrefs(complianceHtml ?? "").map((path) => readFileSync(join(DIST, path), "utf8"));
const part11Page = checkPart11Page({ html: complianceHtml, styles: complianceStyles, data: part11Data });
for (const problem of part11Page.problems) console.error(`website-claims  ${problem}`);
if (part11Page.problems.length > 0) process.exit(1);
const part11Figures = part11Counts(part11.rows);
console.log(
  `website-claims: [part11-table] ${part11.rows.length} row(s) covering ${part11Figures.controls} control(s), ${part11Figures.supported} with support, ` +
    `${part11.disclosures.length} disclosures, eCFR ${part11.PART11_SOURCE.upToDate}`,
);

// The playground route's JavaScript is budgeted and Effect stays in its worker graph: both read the
// same built `dist/`, so they come after the claims scan and share its pages.
const bundleMisjudged = runBundleSelfCheck();
for (const label of bundleMisjudged) {
  console.error(
    `website-claims  [playground-budget] [bundle-self-check] planted case "${label}" was not judged as planted (${BUNDLE_SELF_CHECK.length} cases)`,
  );
}
if (bundleMisjudged.length > 0) process.exit(1);
console.log(`website-bundle: self-check passed (${BUNDLE_SELF_CHECK.length} cases)`);
const bundle = checkBundle({
  pages: built.pages,
  chunks: readChunks(DIST, built.files),
  fingerprints: EFFECT_FINGERPRINTS,
  editorFingerprints: EDITOR_FINGERPRINTS,
  budget: PLAYGROUND_BUDGET,
});
for (const problem of bundle.problems) console.error(`website-claims  ${problem}`);
if (bundle.problems.length > 0) process.exit(1);
const { figures } = bundle;
console.log(
  `website-claims: [playground-budget] initial ${figures.initial} B, editor ${figures.editor} B, worker ${figures.worker} B, ` +
    `total ${figures.total} B of ${PLAYGROUND_BUDGET.toLocaleString("en-US")} B gzip ` +
    `(recorded ${PLAYGROUND_MEASURED.date}: total ${PLAYGROUND_MEASURED.total} B)`,
);
// The figure the design notes state is the one recorded above, so the notes cannot go stale unseen.
const designMisjudged = runDesignFigureSelfCheck();
for (const label of designMisjudged) {
  console.error(
    `website-claims  [playground-budget] [design-figure-self-check] planted case "${label}" was not judged as planted (${DESIGN_FIGURE_SELF_CHECK.length} cases)`,
  );
}
if (designMisjudged.length > 0) process.exit(1);
console.log(`website-design-figure: self-check passed (${DESIGN_FIGURE_SELF_CHECK.length} cases)`);
const designProblems = checkDesignFigure({
  text: readFileSync(join(ROOT, "apps", "website", "DESIGN.md"), "utf8"),
  measured: PLAYGROUND_MEASURED,
});
for (const problem of designProblems) console.error(`website-claims  ${problem}`);
if (designProblems.length > 0) process.exit(1);
console.log(
  `website-claims: [playground-budget] DESIGN.md states the recorded figure (total ${PLAYGROUND_MEASURED.total} B, ${PLAYGROUND_MEASURED.date})`,
);
console.log(
  `website-claims: [effect-isolation] ${EFFECT_FINGERPRINTS.length} fingerprints in ${figures.isolation.workerChunks} worker chunk(s), ` +
    `in none of ${figures.isolation.otherChunks} chunk(s) reached from ${figures.isolation.otherPages} other page(s)`,
);
console.log(
  `website-claims: [editor-isolation] ${EDITOR_FINGERPRINTS.length} fingerprints in ${figures.isolation.editorChunks} editor chunk(s), ` +
    `in none of ${figures.isolation.initialChunks} initial, ${figures.isolation.workerGraphChunks} worker and ` +
    `${figures.isolation.otherChunks} other-page chunk(s)`,
);
