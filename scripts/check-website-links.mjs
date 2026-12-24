#!/usr/bin/env node
/**
 * Fails when a link in the built website is broken.
 *
 * It reads `apps/website/dist` and does not build it: in `pnpm check` it runs after the site
 * build (`node scripts/check-website-build.mjs`), and run alone it reads whatever `dist/`
 * exists, so rebuild with `pnpm website` first. Links are scanned in the built HTML because
 * that is what a reader follows, and nothing here makes a network request: an external link
 * is out of scope, so the merge gate takes no live input. Below astro's Node floor the site
 * build skips and leaves no `dist/`, so this gate states the same skip and exits 0.
 *
 * The `[head-asset]` family (D-19, D-22) reads the same pages: every page links an SVG icon and an apple-touch icon,
 * and each icon, `og:image` and `twitter:image` it names is a built file of the right type and size.
 *
 * `[glossary-first-use]` (D-33) reads the built `/docs/` pages and the built glossary: the first prose use of each glossary
 * term on a page is a link to its entry, and `GLOSSARY_TERMS` has a row for every glossary `h3` and none without one.
 *
 * `[llms-txt]` (D-43) reads the three `llms` files: `llms.txt` lists every built docs page exactly once and no page that is
 * not built, and `llms-full.txt` holds no raw MDX component tag outside a fence.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  GLOSSARY_FIRST_USE_SELF_CHECK,
  checkGlossaryFirstUse,
  runGlossaryFirstUseSelfCheck,
} from "./lib/glossary-first-use.mjs";
import { LLMS_FILES, LLMS_TXT_SELF_CHECK, checkLlmsTxt, runLlmsTxtSelfCheck } from "./lib/llms-txt.mjs";
import {
  HEAD_ASSET_SELF_CHECK,
  LINKS_SELF_CHECK,
  PRESET_COVERAGE_SELF_CHECK,
  checkHeadAssets,
  checkLinks,
  checkPresetCoverage,
  runHeadAssetSelfCheck,
  runLinksSelfCheck,
  runPresetCoverageSelfCheck,
} from "./lib/website-links.mjs";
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

// A scan that finds fewer internal links than this has stopped reading the site. Measured on
// 2026-12-07 at 3545 links over 51 pages; the floor is the largest multiple of 500 not above
// 75% of that, and is revisited when pages are added or removed.
const LINK_FLOOR = 2500;

const misbehaving = runLinksSelfCheck();
for (const label of misbehaving) {
  console.error(
    `website-links  [links-self-check] planted case "${label}" was not judged as planted (${LINKS_SELF_CHECK.length} cases)`,
  );
}
if (misbehaving.length > 0) process.exit(1);
console.log(`website-links: self-check passed (${LINKS_SELF_CHECK.length} cases)`);

const headMisjudged = runHeadAssetSelfCheck();
for (const label of headMisjudged) {
  console.error(
    `website-links  [head-asset-self-check] planted case "${label}" was not judged as planted (${HEAD_ASSET_SELF_CHECK.length} cases)`,
  );
}
if (headMisjudged.length > 0) process.exit(1);
console.log(`website-links: [head-asset] self-check passed (${HEAD_ASSET_SELF_CHECK.length} cases)`);

const presetMisjudged = runPresetCoverageSelfCheck();
for (const label of presetMisjudged) {
  console.error(
    `website-links  [playground-preset-link-self-check] planted case "${label}" was not judged as planted (${PRESET_COVERAGE_SELF_CHECK.length} cases)`,
  );
}
if (presetMisjudged.length > 0) process.exit(1);
console.log(`website-links: [playground-preset-link] self-check passed (${PRESET_COVERAGE_SELF_CHECK.length} cases)`);

const glossaryMisjudged = runGlossaryFirstUseSelfCheck();
for (const label of glossaryMisjudged) {
  console.error(
    `website-links  [glossary-first-use-self-check] planted case "${label}" was not judged as planted (${GLOSSARY_FIRST_USE_SELF_CHECK.length} cases)`,
  );
}
if (glossaryMisjudged.length > 0) process.exit(1);
console.log(`website-links: [glossary-first-use] self-check passed (${GLOSSARY_FIRST_USE_SELF_CHECK.length} cases)`);

const llmsMisjudged = runLlmsTxtSelfCheck();
for (const label of llmsMisjudged) {
  console.error(
    `website-links  [llms-txt-self-check] planted case "${label}" was not judged as planted (${LLMS_TXT_SELF_CHECK.length} cases)`,
  );
}
if (llmsMisjudged.length > 0) process.exit(1);
console.log(`website-links: [llms-txt] self-check passed (${LLMS_TXT_SELF_CHECK.length} cases)`);

const runtimeMisjudged = runRuntimeSelfCheck();
for (const label of runtimeMisjudged) {
  console.error(
    `website-links  [runtime-self-check] planted case "${label}" was not judged as planted (${RUNTIME_SELF_CHECK.length} cases)`,
  );
}
if (runtimeMisjudged.length > 0) process.exit(1);
console.log(`website-runtime: self-check passed (${RUNTIME_SELF_CHECK.length} cases)`);

const floorResult = astroFloor(join(ROOT, "apps/website"));
if (floorResult.problem !== undefined) {
  console.error(`website-links: ${floorResult.problem}`);
  process.exit(1);
}
const notice = belowFloorNotice({ runtime: runtimeVersion(), floor: floorResult.floor });
if (notice !== undefined) {
  console.log(`website-links: ${notice}`);
  process.exit(0);
}

let built;
try {
  built = readBuiltPages(DIST);
} catch (error) {
  console.error(`website-links  ${error.message}`);
  process.exit(1);
}

// The playground's state fragment `#preset=<id>` is no element id; the ids it may name are the presets'.
const presetIds = new Set(
  JSON.parse(readFileSync(join(ROOT, "apps/website/src/data/playground-presets.json"), "utf8")).map((preset) => preset.id),
);
const { problems, links, fragments, reached } = checkLinks({ ...built, floor: LINK_FLOOR, presetIds });
const presets = checkPresetCoverage({ pages: built.pages, presetIds });
const head = checkHeadAssets({ ...built, readAsset: (path) => readFileSync(join(DIST, path)) });
for (const problem of [...problems, ...presets.problems, ...head.problems]) console.error(`website-links  ${problem}`);
if (problems.length + presets.problems.length + head.problems.length > 0) process.exit(1);
console.log(
  `website-links: ${built.pages.size} page(s), ${links} internal link(s) resolve, ${fragments} fragment(s) found, ` +
    `${reached} docs page(s) reached from the sidebar (floor ${LINK_FLOOR})`,
);
console.log(`website-links: [playground-preset-link] ${presets.linked} of ${presetIds.size} preset(s) are linked from a docs page`);
const glossaryHtml = built.pages.get("/docs/reference/glossary/index.html");
if (glossaryHtml === undefined) {
  console.error("website-links  [glossary-first-use] the built glossary page /docs/reference/glossary/index.html is missing");
  process.exit(1);
}
const firstUse = checkGlossaryFirstUse({ pages: built.pages, glossaryHtml });
for (const problem of firstUse.problems) console.error(`website-links  ${problem}`);
if (firstUse.problems.length > 0) process.exit(1);
console.log(
  `website-links: [glossary-first-use] ${firstUse.terms} term(s) link their first prose use on ${firstUse.read} docs page(s)`,
);
const docsPages = new Set(
  [...built.pages.keys()].filter((path) => path.startsWith("/docs/")).map((path) => path.replace(/index\.html$/, "")),
);
const llmsFiles = Object.fromEntries(
  LLMS_FILES.map((name) => [name, built.files.has(`/${name}`) ? readFileSync(join(DIST, name), "utf8") : undefined]),
);
const llms = checkLlmsTxt({ files: llmsFiles, docsPages });
for (const problem of llms.problems) console.error(`website-links  ${problem}`);
if (llms.problems.length > 0) process.exit(1);
console.log(
  `website-links: [llms-txt] llms.txt lists each of ${docsPages.size} built docs page(s) once, and llms-full.txt holds no raw component tag`,
);
console.log(`website-links: [head-asset] ${head.checked} icon and preview reference(s) are real files of the right type and size`);
