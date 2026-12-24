# Phase 134: Landing value - Pattern Map

**Mapped:** 2026-12-06
**Files analyzed:** 40 new/modified
**Analogs found:** 38 / 40 (two data modules have only a loose analog)

All analog paths below were checked with `git ls-files` (tracked source, no mirrors). Line numbers are from the files as read this session.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `apps/website/src/data/landing-budget.js` (new) | config/data | batch (build-time read by gate + e2e) | `scripts/lib/website-bundle.mjs` `PLAYGROUND_BUDGET`/`PLAYGROUND_MEASURED` (L39, L286) + `pageSections` (`landing-content.js` L157) | role-match |
| `apps/website/src/pages/index.astro` (modify -> shell) | page | request-response (static render) | itself (902 lines) | exact |
| `apps/website/src/components/landing/{Hero,Problem,Surfaces,Ships,Packages,Sits,Api,Architecture,Proof,Status,Footer}.astro` (new) | component | transform (props -> markup) | `apps/website/src/components/SectionDivider.astro` + the index.astro blocks they are cut from | exact (cut/paste) |
| `apps/website/src/components/landing/{PauseControl,Mark,SectionHead}.astro` (new) | component | transform | `SectionDivider.astro` (markup-only, no `<style>`/`<script>`) | role-match |
| `apps/website/src/data/site-packages.js` (new, server-only) | utility | transform (facts join) | `index.astro` L52-76 | exact (move) |
| `apps/website/src/data/landing-content.js` (modify) | data | transform | itself | exact |
| `apps/website/src/data/landing-samples.md` (modify) | test fixture | batch (compiled twin) | itself L8-63 | exact |
| `apps/website/src/scripts/landing.js` (modify, delete functions) | browser script | event-driven | itself | exact |
| `apps/website/src/styles/landing.css` (modify) | style | n/a | itself | exact |
| `apps/website/src/pages/features.astro`, `models.astro`, `packages.astro`, `compare.astro` (new) | page | request-response (static render) | `apps/website/src/pages/compliance.astro` | exact |
| `apps/website/src/styles/pages.css` (new shared token block) | style | n/a | `compliance.astro` `<style>` L30-140+ | exact (extract) |
| `apps/website/src/data/compare.js` (new) | data | batch | `landing-content.js` array-of-records style; `playground-presets.json` for "one definition, gate reads it" | partial |
| `apps/website/src/data/part11.js` (new) | data | batch | same as above | partial |
| `apps/website/src/pages/compliance.astro` (modify, add section) | page | request-response | itself (`cap-list`, `inv-table`) | exact |
| `scripts/lib/website-landing.mjs` (new) | gate lib | transform over `Map<path,html>` | `scripts/lib/website-bundle.mjs` (second built-site family file) + `scripts/lib/website-claims.mjs` (`planted`, `site()`, `*_SELF_CHECK`) | exact |
| `scripts/check-website-claims.mjs` (modify) | gate script | batch | itself | exact |
| `scripts/lib/landing-names.mjs` (modify) | gate lib | transform | itself | exact |
| `scripts/check-website-doc-examples.mjs` (modify, `samples`) | gate script | batch | itself L123-129 | exact |
| `scripts/lib/website-presets.mjs` (modify, `[presets]` extension) | gate lib | batch | itself | exact |
| `apps/website/e2e/landing-budget.spec.ts`, `landing-motion.spec.ts`, `landing.spec.ts`, `compare.spec.ts`, `compliance.spec.ts` (new) | e2e test | request-response | `apps/website/e2e/layout.spec.ts` (320px), `states.spec.ts` L524-590 (contrast), `fixtures.ts` | role-match |
| `apps/website/playwright.config.ts` (modify `testIgnore`) | config | n/a | itself L35 | exact |
| `apps/website/test/{curated,site-packages,surfaces}.test.ts` (new) | unit test | request-response | `apps/website/test/presets.test.ts` L84-101 | exact |
| `spec/process/definitions-of-done.md` (modify rows 25, 26, 31, Revision, history) | doc | n/a | itself (Revision 1.34 history line) | exact |
| `spec/README.md` (modify, CCR row) | doc | n/a | itself L468 | exact |
| `apps/website/DESIGN.md`, `PRODUCT.md` (modify) | doc | n/a | themselves (D-07) | exact |

## Pattern Assignments

### `apps/website/src/data/landing-budget.js` (config, build/gate read)

**Analog:** `scripts/lib/website-bundle.mjs` L31-39 and L286 (a budget as an exported frozen constant, with the measured figure and date beside it) and `landing-content.js` `pageSections` L157-168 (the section list it must sit beside).

```js
// website-bundle.mjs L39, L286
export const PLAYGROUND_BUDGET = 200_000;
export const PLAYGROUND_MEASURED = Object.freeze({ date: "2026-12-06", initial: 14579, editor: 97489, worker: 69359, total: 181427 });
```

**Rule that overrides "beside":** `landing.js` L17 imports `landing-content.js` into the browser bundle, so a sibling module `landing-budget.js` that nothing on the page imports is the only way to satisfy D-04 without shipping gate data and without changing the hashed names in `dist/index.html` (that would break plan 2's byte identity). Import `pageSections` from `landing-content.js` into the budget module (one direction only); never the reverse.

Shape to copy: `Object.freeze({ sectionIds, maxSections: 9, maxRegions: 2, ceilings: { desktop, mobile }, measured: { date, condition: "fonts stubbed, macOS, Chromium 1254", desktop, mobile } })`. Record the condition (D-02a).

---

### `apps/website/src/pages/index.astro` -> shell + `components/landing/*.astro` (plan 2, mechanical split)

**Analog:** itself; the cut points are in 134-RESEARCH 3a/3b. Keep in the shell: frontmatter (L1-77), `<head>` (L79-111), skip link, `SiteNav` (L137), section rail (L159-170), `<div style=font-family...>` wrapper (L189) and `<main>` (L192/L843), the `<script>` (L898-900), and `import "../styles/landing.css"` (L12).

**Shell script block (must stay in index.astro or the chunk is renamed):**
```astro
<script>
  import "../scripts/landing.js";
</script>
```

**Section component boundary pattern** (every numbered section is one self-contained `<div id=... class="reveal">`, e.g. features L469-521):
```astro
<div id="features" class="reveal" tabindex="-1" style="position:relative;max-width:1280px;margin:0 auto;padding:44px 48px 76px;">
  <SectionDivider />
  <div class="serif sec-num" aria-hidden="true" style="...">03</div>
  <div class="mono" style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:var(--verdict-teal-bright);margin-bottom:12px;">03 · features</div>
  <h2 class="serif" style="font-size:36px;font-weight:400;margin:0 0 12px;letter-spacing:-0.01em;">...</h2>
```
The eyebrow `NN · title` and the watermark number repeat per section; in the restructure commit (not plan 2) derive both from `pageSections` through `SectionHead.astro` so they cannot drift.

**Facts as props.** The frontmatter L49-76 values (`facts`, `nodeFloor`, `packageRows`, `peerExceptions`, `releasedCount`, `releasedNames`, `unreleasedNames`) pass in as props. Components declare no `<style>` and no `<script>`.

**Byte-identity procedure (copy exactly):** `cd apps/website && ./node_modules/.bin/astro build --outDir <scratch>/before` on the preceding commit; same after; `cmp before/index.html after/index.html` and `diff -rq before after` print nothing. Compare against a fresh build of the preceding commit, not the research sha. Do not edit `landing-content.js`, `landing.css` or `landing.js` in plan 1 or plan 2.

**Facts-join excerpt to move to `site-packages.js`** (L52-76; keep the three throws verbatim):
```ts
const releasedByName = new Map(facts.packages.map((p) => [p.name, p.released]));
const seenCards = new Set<string>();
const packageRows = packages.map((card) => {
  const released = releasedByName.get(card.name);
  if (released === undefined) {
    throw new Error(`[facts] landing package ${card.name} is not a public package under packages/`);
  }
  if (seenCards.has(card.name)) {
    throw new Error(`[facts] landing package ${card.name} is listed twice`);
  }
  seenCards.add(card.name);
  return { ...card, released };
});
for (const p of facts.packages) {
  if (!seenCards.has(p.name)) {
    throw new Error(`[facts] public package ${p.name} has no card in apps/website/src/data/landing-content.js`);
  }
}
const peerExceptions = facts.packages.filter((p) => p.effectPeer !== facts.effectPeer);
```
Facts enter only via `readFacts(workspaceRoot(process.cwd()))` (`index.astro` L49; the comment explains `process.cwd()` not `import.meta.url`). The new helper is plain `.js`, so type the exported function with JSDoc; no `try/catch` around `readFacts` (a missing source must fail the build).

**Hazards found in the code to be cut (flag to planner):**
- `SectionDivider.astro` L15 carries `animation:starSpin 45s linear infinite` inline, so each divider is an infinite animation in markup (10 today). `[landing-budget]` rule "no `infinite` outside a marked region" fails on every divider unless the restructure commit makes the divider static (and edits `SectionDivider.astro` once). Plan 2 must not touch it (identity).
- The blocking `<script is:inline>document.documentElement.classList.add("js")</script>` (L109) served only the collapses; delete it in the restructure commit with `.card-extra`/`.pill-extra` CSS.
- The marquee (L301-334) belongs to no `pageSections` entry; leave it inline in the shell for plan 2.
- `#arch-diagram` (L745) and `#arch-trace` (L752) are empty in server HTML; D-03b requires rendering scenario 1 on the server (data is `arch[0]`; builders are `buildArchDiagram`/`buildArchTrace` in `landing.js` L344/L428, browser-only, so the server render needs a Node-side twin or a data-driven Astro markup, not an import of `landing.js`).
- The hero code (`#typed-code`, L279) is empty and JS-typed from `lines`; server-render it from `lines` + `codeColors` (tokens `[text, tag]`, colours keyed `k/s/c/f/p`).

---

### `apps/website/src/pages/{features,models,packages,compare}.astro` (page, static render)

**Analog:** `apps/website/src/pages/compliance.astro` (standalone page; no UI framework; DESIGN.md tokens).

**Imports + frontmatter** (L9-21):
```astro
---
import strykerAudit from "../../../../stryker.audit.mjs";
import HeadFonts from "../components/HeadFonts.astro";
import SiteNav from "../components/SiteNav.astro";

const mutationFloor = strykerAudit.thresholds?.break;
if (typeof mutationFloor !== "number") {
  throw new Error("[facts] stryker.audit.mjs has no numeric thresholds.break");
}

const title = "Compliance — Qadi";
const description =
  "What Qadi's audit package assembles, what you still have to bring, and what it explicitly is not.";
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <HeadFonts />
    <style>
```
Pattern: a build input that is absent throws in frontmatter, never falls back to a default. Do the same for any `compare.js`/`part11.js` read and for the curated `pick` (below).

**Tokens** (L31-48): `--bg`, `--bg-raised`, `--bg-card`, `--border`, `--teal`, `--gold`, `--danger`, `--font-serif/sans/mono`, `main { max-width: 780px }`, `.section-number`, `.section-lede`, `.eyebrow`. The four new pages share this token block; `pages.css` (UI-SPEC) is the extraction. Note compliance.astro keeps `--danger`; the part11 gate forbids the landing's verdict green `oklch(0.75 0.14 150)` only (`landing-content.js` L227).

**SiteNav usage** (index.astro L137-145): `<SiteNav links={[...]} />`; nav entries for the new pages are deferred to Phase 135, reached via landing and footer only.

**Counts rendered from array length** (D-12): `{features.length}`, `{modelCount}`, `{packageRows.length}`; "All N" links built from the same length. No count literals in prose.

**Slug:** one shared pure function (lower-case, non-alphanumerics to `-`, trim) with a build-time uniqueness assertion. The slug of "RBAC + role DAG" is `rbac-role-dag`, so the `/models/` roles section takes a different id (e.g. `role-dag-diagram`, D-12a).

**External links:** `rel="noopener noreferrer"` on every `target="_blank"` competitor link (research Security).

---

### Curated sets (`landing-content.js` additions)

**Analog:** `landing-content.js` `features = featureBase.map(...)` L47 and the `[facts]` throws in `index.astro` L58-70.

Pattern to copy for the build-time throw (D-13):
```js
// one pick(list, names, key); throws "[curated] "X" is not in <list>" on a missing or duplicate name
```
Exact titles (note the comma): "Field-level projection", "Explainable decisions", "Query-side enforcement", "Typed witnesses", "React, hydration included", "Obligations". Models: "RBAC + role DAG", "ABAC", "ReBAC", "capability tokens", "field-level visibility", "ordered rule tables (RuBAC)", "separation of duty", "row-level security". `featDemos[3]` (`"→ [ u1 ✓, u2 ✗, u3 ✓ ]"`, L17) must become words (D-12b); it holds no API name so `[api-name]` is unaffected. Keep the array export in this file: it ships to the browser, so it must not import facts (L138-140 comment).

---

### `scripts/lib/website-landing.mjs` (gate lib, four families + planted self-check)

**Analogs:** `scripts/lib/website-claims.mjs` (pure `checkX` over `Map<path, html>`, `planted()`, `site()`, frozen `*_SELF_CHECK`, `run*SelfCheck`) and `scripts/lib/website-bundle.mjs` (second built-site family file, `readChunks` for CSS/JS reads).

**Planted-case helper + runner** (`website-claims.mjs` L~420-440, L525-530):
```js
const planted = (label, expect, patch, allowList = new Set([NEGATED]), floor = 1, facts = FACTS) => ({
  label,
  input: { pages: patch === null ? new Map() : patch instanceof Map ? patch : site(patch), facts, allowList, floor },
  expect,
});

export const CLAIMS_SELF_CHECK = Object.freeze([
  planted("every claim agrees", [], {}),
  planted("one package too many", "[fact-literal]", withText("4 packages")),
  ...
  planted("no page at all", "[empty-input]", null),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runClaimsSelfCheck = () =>
  CLAIMS_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : CLAIMS_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkClaims(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);
```
Copy all of it: `expect` is `[]` for the single control that must pass and a `"[tag]"` prefix for a planted failure; an all-control table is itself reported (`["no planted case"]`); `empty input` is a failure (`[empty-input]`). Problem lines are `"[tag] <page>: <detail>"`.

**Chunk reads for `infinite`:** use `readChunks(distDir, files)` (`website-bundle.mjs` L145) for the linked CSS/JS; `readBuiltPages(DIST)` (`website-runtime.mjs` L28-47) returns HTML only (`{ pages: Map<"/x/index.html", html>, files: Set }`). `[landing-budget]` must read three places: inline `style=""` + `<style>`, linked CSS, and the landing's own JS chunk (D-03a; the caret at `landing.js` L438 sets `animation:blink 1s step-end infinite` from script). Strip a marked region's balanced element with the tag scanner in `scripts/lib/website-links.mjs` first.

**Planted cases per family** are listed in 134-RESEARCH section 6; copy that list as the table. Keep `[banned-phrase]` interaction in mind: D-23 verbs (satisfies, meets, ensures, complies, certifies) need their own whole-word list inside `[part11-table]` because `BANNED_WORDS` does not hold them.

**Pitfalls for competitor copy** (Pitfall 4): `FAMILIES` in `website-claims.mjs` reads `v0.58.0`, `Node 18+`, `N packages`, `N gates` as Qadi facts on every non-blog page. Write "Cerbos 0.58.0".

---

### `scripts/check-website-claims.mjs` (modify, wiring)

**Analog:** itself. Order: self-check first, print on failure, exit 1.

```js
const claimsMisjudged = runClaimsSelfCheck();
for (const label of claimsMisjudged) {
  console.error(
    `website-claims  [claims-self-check] planted case "${label}" was not judged as planted (${CLAIMS_SELF_CHECK.length} cases)`,
  );
}
if (claimsMisjudged.length > 0) process.exit(1);
console.log(`website-claims: self-check passed (${CLAIMS_SELF_CHECK.length} cases)`);
```
Placement (L109-150 pattern vs L185-212): data-only checks (`[compare-table]` shape of `compare.js`, `[part11-table]` set equality, curated names) go before the below-floor stated skip (L174-183), beside `[api-name]` and `[presets]`, so they run where the site build is skipped. Built-page families (`[landing-budget]`, `[index-count]`, the rendered halves of `[compare-table]` and `[part11-table]`) go after `checkClaims` (L193-212) and before or after the bundle block (L214), each printing `website-claims: [family] ...`. Data modules load with `await import(pathToFileURL(join(ROOT, "apps/website/src/data/x.js")).href)` as `landing-content.js` does at L112. The file header comment (L1-23) lists what the gate checks and must be updated.

`NEGATED_SENTENCES` (L72-77): an entry is added only for a sentence that negates a banned word; reword D-21a item 6 instead of adding one. `CLAIM_FLOOR` (L81) stays; revisit only if copy changes the fact-literal count.

---

### `scripts/lib/landing-names.mjs` (modify, `[api-name]` extension)

**Analog:** itself. `landingNames({ features, apiRows, featDemos })` (L26-43) reads names by regex:
```js
const CALL = new RegExp(`(?<![.\\w$])(${IDENT})\\(`, "g");
const COMPONENT = new RegExp(`(?<!\\w)<(${IDENT})`, "g");
```
Extend the destructured input with the new samples' token arrays and push `{ where: "surfaceRoute[i]", name }` the same way. `LOCAL_NAMES` admits only `handler` (L16); write the panel snippets so they call no declared local (use `() => Effect.succeed(draft)` with `draft` declared in the fence prelude, per research 4a). Add planted cases to `LANDING_NAMES_SELF_CHECK` (e.g. a panel snippet calling an unexported name) using the `planted(label, expect, change)` helper at L87; add the new keys to `BASE` (L77-84) so existing cases keep working.

---

### `apps/website/src/data/landing-samples.md` + `scripts/check-website-doc-examples.mjs` (new compiled regions)

**Analog:** the existing `hero` and `roles` fences (`landing-samples.md` L8-63) and `check-website-doc-examples.mjs` L123-129.

Region form (prelude outside the markers, shown text between):
```typescript
import { permission, role } from "@qadi/core";

const readDoc = permission("doc", "read");
const writeDoc = permission("doc", "write");

// landing-sample: roles
const editor   = role({ name: "editor", permissions: [readDoc, writeDoc] });
...
// landing-sample: end
```
Three edits must agree per region: the fence here, the exported token array in `landing-content.js` (tokens are `{ t: [[text, tag], ...] }`, `s` optional), and the `samples` object:
```js
const { lines: heroLines, rolesCode } = landing;
const samples = { hero: heroLines, roles: rolesCode };   // add surfacePolicy, surfaceRoute, surfaceCan, surfaceSql, promise
```
A region with no entry fails `[unknown-region]`; an entry with no region fails `[missing-region]`. The `surface-can` fence is ` ```tsx ` (compiled through `COMPILED_EXTENSIONS`). Regions that share one prelude/identifiers (`editOwnDraft` is used by route, can, sql) must live in one fence or repeat the policy in the prelude; research 4b has all five snippets already compiled against the packed tarballs. The file's intro paragraph (L3-6) stays accurate.

Also extend `LANDING_SAMPLES_SELF_CHECK` (`landing-samples.mjs` L88-99) only if a new rule is added (none required).

---

### `apps/website/test/surfaces.test.ts`, `curated.test.ts`, `site-packages.test.ts` (unit tests)

**Analog:** `apps/website/test/presets.test.ts` L84-101 (landing-tied preset test):
```ts
describe("the presets are tied to the landing page (PLAY-03)", () => {
  it("encodes the hero's builders to presets 1 and 2's policy", async () => {
    const { regions, problems } = mirrorRegions(landingSource);
    expect(problems).toStrictEqual([]);
    const hero = (regions.get("hero") ?? []).join("\n");
    expect(hero).toContain(`hasRole("editor"),`);
    ...
    const encoded = await Effect.runPromise(toJsonValue(canReadTitle));
    expect(presets[0]?.policy).toStrictEqual(encoded);
```
Copy: read the `surface-policy` region text and assert it contains the three builder lines, re-type the builders, `toJsonValue`, `toStrictEqual` the preset `author-edits-own-draft`. For the SQL pin run `runSqlPromise` with `{ policy: JSON.stringify(preset.policy), subject: JSON.stringify(preset.subject), action: preset.action, dialect: "postgres" }` and equal the rendered text and params (`"authorId" = $1`, `["u3"]`). Add "landing.js imports no `site-packages`, `website-facts` or `compare`" as a source-text test. Vitest `include` is `test/**/*.test.ts` (`vitest.config.ts`). Test titles must not carry a `D-NN` id (house rule applies by habit; use requirement ids such as LAND-06).

---

### `apps/website/e2e/*.spec.ts` (new specs)

**Analogs:** `e2e/fixtures.ts` (always import `test` and `expect` from it; it stubs `https://fonts.googleapis.com/**` and aborts `fonts.gstatic.com`, so measurement is under fallback fonts); `layout.spec.ts` L1-22 for the 320px pattern; `states.spec.ts` L528-590 for contrast.

**320px no-sideways-scroll** (layout.spec.ts L4-17):
```ts
test.use({ viewport: { width: 320, height: 700 } });
const overflowX = (page: Page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
const expectNoSidewaysScroll = async (page: Page) => {
  const { scrollWidth, innerWidth } = await overflowX(page);
  expect(innerWidth).toBe(320);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
};
```
Use for `/compare/`, `/features/`, `/models/`, `/packages/`, `/compliance/` (Part 11 stacked card layout).

**Height ceiling spec shape:** import from `../src/data/landing-budget.js`; `page.setViewportSize`, `goto("/", { waitUntil: "load" })`, `await page.evaluate(() => document.fonts.ready)`, then `document.documentElement.scrollHeight <= ceiling` at 1440x900 and 390x844. Add `landing-budget`, `landing-motion` and `landing` to `testIgnore` in `playwright.config.ts` (L35: `/(cold-start|nav|editor)\.spec\.ts$/`), as these specs edit no field and would otherwise run twice.

**Reduced-motion/animation spec:** `page.emulateMedia({ reducedMotion: "reduce" })` then `document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations === Infinity)`; also assert the pause control's accessible name changes and has no `aria-pressed` (UI-SPEC).

**Contrast pairs:** reuse the `measure(page, pairs)` helper approach (1x1 canvas -> sRGB -> WCAG ratio, `Pair` with `fg: [selector, property]`, optional `bg`, `min: 3 | 4.5`) and `expectClears(state, rows)`; it is not exported, so either extract it to a shared `e2e/contrast.ts` (touching `states.spec.ts` once) or copy it into the new spec; prefer extraction.

**Unique ids on each new page:** `page.evaluate(() => [...document.querySelectorAll("[id]")].map(e => e.id))` has no duplicates (D-12a). The links gate only checks a fragment exists, not that it is unique.

---

### `spec/process/definitions-of-done.md` (modify rows 25, 26, 31)

**Analog:** itself. Row 25 (L49), 26 (L50), 31 (L55) are single table lines; Revision `1.34` (L8) and the Change History cell (L14, one cell holding all history joined by `<br>`). Pattern for one history entry (newest first, prepended):

`1.34 (2026-12-05): Row 26 and its paragraph: the website step also runs the website's vitest suite and a Playwright e2e against astro preview; row 31 and its paragraph: the [presets], [playground-budget] and [effect-isolation] families (CCR-QD-543)<br>1.33 (...`

Edit in place: Revision 1.34 -> 1.35, new entry citing the CCR reserved with `node scripts/next-id.mjs CCR` (do not guess the number; highest on disk was CCR-QD-543, `spec/README.md` L468; the script reads other worktrees). Row 25 gains the `surface-*` and `promise` regions; row 26 gains the height ceilings and new e2e specs; row 31 gains `[landing-budget]`, `[index-count]`, `[compare-table]`, `[part11-table]` and the extended `[api-name]` and `[presets]`. The paragraphs under the table for those steps change with them. Row 31 text names each family in the same comma-run style already present. `node scripts/check-dod-table.mjs` compares commands only, so it stays green; run it. A "gate N" in prose must name its command.

---

## Shared Patterns

### Gate-family skeleton
**Source:** `scripts/lib/website-claims.mjs` L~420-530, `scripts/lib/landing-names.mjs` L77-111, `scripts/lib/landing-samples.mjs` L83-107, `scripts/check-website-claims.mjs` L83-90.
**Apply to:** every new `[family]`: `checkX` pure function, frozen `*_SELF_CHECK` of `{label, input, expect}`, `runXSelfCheck()` returning misjudged labels, script prints `website-claims  [x-self-check] planted case "..." was not judged as planted (N cases)` and `process.exit(1)` before the real check. Offline, no wall-clock, no registry input; empty input fails.

### Facts through frontmatter only
**Source:** `index.astro` L46-49 (`readFacts(workspaceRoot(process.cwd()))`, no `try/catch`).
**Apply to:** `site-packages.js`, `/packages/`, the landing components. `landing-content.js` and anything `landing.js` imports never read facts.

### One definition, rendered and gated from the same data
**Source:** `landing-content.js` L66-70 (`modelCount` derived from the three arrays), `landing-samples.md` mirror, `presets.test.ts` tie.
**Apply to:** every count (`features.length`, `modelCount`, packages), `compare.js` and `part11.js` (page renders from them; gates read them), the panel SQL (build-time `runSqlPromise`, never typed).

### Build-time failure over silent default
**Source:** `index.astro` L58-70 (`[facts]` throws), `compliance.astro` L13-16.
**Apply to:** curated `pick`, the SQL `_tag === "Compiled"` guard, slug uniqueness, `compare.js` shape.

### Suite condition for browser measurement
**Source:** `e2e/fixtures.ts` L9-12 (`stubFontHosts`).
**Apply to:** the height spec and the budget module (record "fonts stubbed"); leave at least 5% headroom (CI fallback fonts differ, LOW confidence).

### Comments
**Source:** `AGENTS.md` doc-comment shape and the house voice of existing website files: one-line summary first, the why after. No `D-NN` ids in shipped website/script comments or test titles (cite LAND-NN or ADR/CCR ids instead).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `compare.js` cell schema (`{ value, footnote, source, checked }`) | data | batch | No existing data module carries per-cell provenance; copy only the export style (`export const x = [...]`, frozen where gated) from `landing-content.js`, and the "gate reads the same module the page renders" idea from `playground-presets.json` + `website-presets.mjs` |
| `part11.js` row schema (`{ ref, label, editorial, supports, provide }`) | data | batch | Same; section numbers are the gated key, labels for paragraph rows are marked editorial (eCFR titles only sections) |
| Server-side render of the architecture diagram/trace and the hero code | component | transform | `landing.js` builds these in the browser (`buildArchDiagram` L344, `buildTypedCodeRows` L72); no Astro twin exists; planner writes Astro markup from the same `arch`/`lines` data, then removes the DOM builders for scenario 1 |
| `[landing-budget]` infinite-animation scan across HTML + CSS + JS | gate | transform | `website-bundle.mjs` `readChunks`/`closure` give the file reads; the rule itself is new |

## Metadata

**Analog search scope:** `apps/website/{src,e2e,test}`, `scripts/`, `scripts/lib/`, `spec/process/`.
**Files read:** index.astro (L1-330, 466-902), compliance.astro (L1-140), landing-content.js (L1-70, 106-267), landing-samples.md, check-website-claims.mjs (full), landing-names.mjs (full), landing-samples.mjs (full), website-claims.mjs (L395-530), website-bundle.mjs (L1-62 and export index), e2e/fixtures.ts, layout.spec.ts (L1-60), states.spec.ts (L524-590), playwright.config.ts, presets.test.ts (L70-110), playground.astro (L1-30), SectionDivider.astro, DoD (L1-20, 45-58).
**Pattern extraction date:** 2026-12-06

## PATTERN MAPPING COMPLETE
