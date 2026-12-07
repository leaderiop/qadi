---
phase: QD-134-landing-value
reviewed: 2026-12-07T00:00:00Z
depth: standard
files_reviewed: 58
files_reviewed_list:
  - apps/website/src/pages/index.astro
  - apps/website/src/pages/compare.astro
  - apps/website/src/pages/compliance.astro
  - apps/website/src/pages/features.astro
  - apps/website/src/pages/models.astro
  - apps/website/src/pages/packages.astro
  - apps/website/src/components/Mark.astro
  - apps/website/src/components/SectionDivider.astro
  - apps/website/src/components/landing/Api.astro
  - apps/website/src/components/landing/Architecture.astro
  - apps/website/src/components/landing/CodeRegion.astro
  - apps/website/src/components/landing/Footer.astro
  - apps/website/src/components/landing/Hero.astro
  - apps/website/src/components/landing/Packages.astro
  - apps/website/src/components/landing/PauseControl.astro
  - apps/website/src/components/landing/Problem.astro
  - apps/website/src/components/landing/Proof.astro
  - apps/website/src/components/landing/SectionHead.astro
  - apps/website/src/components/landing/Ships.astro
  - apps/website/src/components/landing/Sits.astro
  - apps/website/src/components/landing/Status.astro
  - apps/website/src/components/landing/Surfaces.astro
  - apps/website/src/data/compare.js
  - apps/website/src/data/landing-budget.js
  - apps/website/src/data/landing-content.js
  - apps/website/src/data/part11.js
  - apps/website/src/data/site-packages.js
  - apps/website/src/data/landing-samples.md
  - apps/website/src/scripts/landing.js
  - apps/website/src/styles/landing.css
  - apps/website/src/styles/pages.css
  - apps/website/playwright.config.ts
  - apps/website/DESIGN.md
  - apps/website/PRODUCT.md
  - scripts/check-website-claims.mjs
  - scripts/check-website-doc-examples.mjs
  - scripts/check-website-links.mjs
  - scripts/lib/landing-names.mjs
  - scripts/lib/website-claims.mjs
  - scripts/lib/website-landing.mjs
  - scripts/lib/website-links.mjs
  - scripts/lib/website-presets.mjs
  - scripts/lib/website-tables.mjs
  - spec/process/definitions-of-done.md
  - apps/website/test/curated.test.ts
  - apps/website/test/landing-budget.test.ts
  - apps/website/test/site-packages.test.ts
  - apps/website/test/surfaces.test.ts
  - apps/website/e2e/compare.spec.ts
  - apps/website/e2e/compliance.spec.ts
  - apps/website/e2e/index-pages.spec.ts
  - apps/website/e2e/landing-budget.spec.ts
  - apps/website/e2e/landing-motion.spec.ts
  - apps/website/e2e/landing.spec.ts
  - apps/website/e2e/site.spec.ts
  - apps/website/e2e/states.spec.ts
  - apps/website/e2e/contrast.ts
findings:
  critical: 2
  warning: 13
  info: 6
  total: 21
status: issues_found
---

# Phase QD-134: Code Review Report

**Reviewed:** 2026-12-07
**Depth:** standard
**Files Reviewed:** 58
**Status:** issues_found

## Summary

Reviewed the landing, the four index pages, the data modules, the two animated regions, the claims, link and
landing gates in `scripts/lib`, the DoD rows, and the unit and e2e specs. Facts the gates read were re-derived from
the repository (core is 0.12.0, ten packages, 17 Part 11 controls, 9 supported) and the compare release figures were
re-read from GitHub (OPA 1.23.0, OpenFGA 1.23.0, Cerbos 0.58.0, SpiceDB 1.57.1, Oso 0.27.1 archived, CASL 7.1.4,
Casbin 3.11.0 and 5.51.1: all match). `check-website-claims.mjs` passes on the current `dist/`, so every finding
below is something the gates do not catch, not something they report.

What is solid: every dynamic string on the landing and `/compliance/` goes through a text node (`landing.js` uses
`textContent` only; the one `set:html` is the static JSON-LD block, which is not new); the two regions each have one
hidden-until-script pause control with no `aria-pressed`, start paused under reduced motion, and the global
`prefers-reduced-motion` rule uses `!important`, so it wins over the inline `animation:` styles on the package cards
and proof bars; no `infinite` or `repeatCount` exists in the shipped CSS, JS or HTML. `oxlint -D no-unused-vars`
over the gate libs, data modules and `landing.js` is clean. There is no unused `escapeRegExp` in `website-tables.mjs`
and no unused `section` binding in `website-landing.mjs` at this commit (the one `escapeRegExp` in `landing-names.mjs`
is used).

The two things that matter most: the Part 11 "no verdict green" rule cannot fire on the form the production build
emits (CR-01), and one competitor cell states an absence the vendor's own README contradicts (CR-02).

The necessity reference (`necessity-review.md`) lives in the other qadi checkout this review may not read, so
necessity was not assessed and `necessity:` is omitted from the frontmatter.

## Critical Issues

### CR-01: The "no Allow Green" rule is blind to the minified CSS the build ships, in the gate and in the e2e

**File:** `scripts/lib/website-tables.mjs:326` (rule), `scripts/lib/website-tables.mjs:652-653` (planted cases), `apps/website/e2e/compliance.spec.ts:155-159`
**Issue:** `ALLOW_GREEN = /oklch\(\s*0?\.75\s+0?\.14\s+150\b/i` matches only the source spelling `oklch(0.75 0.14 150)`
or `oklch(.75 .14 150)`. The production build minifies linked CSS to percentage form. `compliance.astro`'s own
`<style>` is hoisted into `dist/_astro/compliance.*.css`, where every colour already reads `oklch(75% .13 80)`,
`oklch(93% .006 260)` and so on, and the green token would read `oklch(75% .14 150)`. Verified:

```
ALLOW_GREEN.test("oklch(75% .14 150)")      -> false   (the form dist/_astro/landing.*.css really contains)
ALLOW_GREEN.test("oklch(0.75 0.14 150deg)") -> false
ALLOW_GREEN.test("oklch(0.750 0.14 150)")   -> false
```

So `checkPart11Page` (fed `complianceStyles`, which are exactly those minified files) can never see a verdict green
added to the Compliance page's own styles or to `SiteNav`'s stylesheet. The planted case "the Allow Green token in a
linked stylesheet" passes only because it plants the unminified spelling the real sheets never contain, so the
self-check proves a rule that does not run on production input. The e2e at `compliance.spec.ts:156` has the same
blind spot (`everything.includes("oklch(0.75 0.14 150")` over fetched sheet text), and so does the Deny-red probe at
line 159 (`oklch(0.65 0.16 25` against a built `oklch(65% .16 25)`). DoD row 31 and the page's own claim ("no verdict
green") are therefore not enforced on the page where it matters most.
**Fix:** Judge colour, not spelling. In the gate, parse each `oklch(...)` / `color(...)` / hex / `rgb(...)` in the
page and sheets and compare lightness, chroma and hue with a tolerance, or at minimum accept both lightness forms:

```js
const ALLOW_GREEN =
  /oklch\(\s*(?:0?\.75|75(?:\.0*)?%)\s+0?\.14\d*\s+150(?:\.0*)?(?:deg)?\b/i;
```

Plant the minified spelling (`.x{color:oklch(75% .14 150)}`) and the `deg` spelling in the "linked stylesheet" case,
and make the e2e read computed colours of every element (`getComputedStyle(el).color/background/border*`) and fail
on any within a small distance of the Allow Green and Deny Red tokens, rather than grepping sheet text.

### CR-02: `/compare/` states Cerbos cannot decide in-process, and the vendor's own README says it can

**File:** `apps/website/src/data/compare.js:113-119` (cell `in-process` / `cerbos`)
**Issue:** The cell is `no`, with the note "Its deployment patterns are a service, a sidecar and a daemonset" and
evidence quoted only from the deployment-patterns page and the "what is Cerbos" page. Cerbos's repository README (read
from `cerbos/cerbos`, which this very column cites for another row) advertises "an exclusive Embedded PDP solution
for deploying your policies to browsers and serverless/edge applications", and `cerbos/cerbos-sdk-javascript` ships an
`embedded-client` package. The row asks "Decides inside your process, with no network call"; an embedded PDP does
exactly that (through Cerbos Hub). A `no` is an absence claim, and the recorded evidence does not support absence:
it is silent on the embedded option, so the cell states more than the evidence read. This is the page whose whole
premise is "every cell sourced, Qadi does not win every row", and a wrong competitor cell is the failure that premise
exists to prevent. The data gate cannot catch it (it checks that evidence is non-blank, not that it supports the value).
**Fix:** Re-read Cerbos's embedded-PDP documentation, then set the cell to `partial` with a note ("Cerbos also offers
an embedded PDP, delivered through Cerbos Hub; its documented deployment patterns are a service, a sidecar and a
daemonset"), cite that page as `source`, and quote it in `evidence`. Consider adding to the compare data check that a
`no` on an absence-shaped row carries a `note` naming where the absence was checked.

## Warnings

### WR-01: The Part 11 verb rule is a deny-list of eight literal words, not the "closed set" the gate, data comment and DoD claim

**File:** `scripts/lib/website-tables.mjs:282-285, 413, 590`; `apps/website/src/data/part11.js:12-14`; `spec/process/definitions-of-done.md` (row 31)
**Issue:** The gate requires one allowed verb anywhere in a supports cell and forbids `satisfy/satisfies/meet/meets/
ensure/ensures/comply/complies`. Every other verb passes, and so do all inflections of the forbidden ones.
Verified through `checkPart11Data`: "The control is satisfied.", "Requirements are met.", "It ensured.", "Qadi
complied.", "Qadi validates signatures.", "Qadi prevents tampering and secures records.", "Qadi fulfils the
requirement." all produce no problem (`validates` is not in `BANNED_WORDS` either; only `validated` is). The planted
case at line 590 even pins "an ensured record" as passing. A future edit to a `supports` or `provide` cell can
therefore state that a control is met, using a verb the table is documented to forbid, without any gate firing.
The owner approved today's wording; this is about what the gate lets the next edit do.
**Fix:** Add the inflections to `PART11_FORBIDDEN_VERBS` (`satisfied`, `met`, `ensured`, `ensuring`, `complied`,
`complying`, `fulfil(s|led)`, `validates`, `verifies`, `secures`, `prevents`, `guarantees`), and add one planted case
per inflection. If "closed set" is meant literally, check each sentence of a supports cell for a leading allowed verb
and say in the docs that it is a deny-list otherwise.

### WR-02: The check-mark rule misses numeric-entity spellings, other check glyphs, and any check drawn in CSS

**File:** `scripts/lib/website-tables.mjs:324-325, 459-460`; `scripts/lib/website-landing.mjs:54`; `apps/website/e2e/compliance.spec.ts:155`
**Issue:** `GLYPH` only lists `&#10003;`, `&#10004;`, `&#9745;`, `&#9989;` and their hex forms. Verified misses:
`&#x02713;` and `&#010003;` (leading zeros), `&#10003` (no semicolon, which browsers still decode), U+1F5F8 and
U+1F5F9 (light and ballot check marks). It is also run against the HTML only; the stylesheets are scanned for green
but not for `content: "\2713"`, which paints a check mark with no glyph in the markup. The landing's `CHECK_GLYPHS`
and the e2e `[✓✔☑✅]` regex read literal characters only.
**Fix:** Normalise before matching: decode numeric references with `parseInt` and test the code point against a
set (`2713 2714 2705 2611 2612 1F5F8 1F5F9 1F5F7`), and scan stylesheets for `\\0*(2713|2714|2705|2611)` in `content`.

### WR-03: The built-page half of `[part11-table]` never compares what the page renders with the approved data

**File:** `scripts/lib/website-tables.mjs:451-507`
**Issue:** On the page the gate checks the "Not 21 CFR Part 11 support" sentence, glyphs, green, disclosure text and
order, the count line, the caption, one anchor per row and that the verbs in the section text are not forbidden.
It never checks that each row's rendered "Qadi supports" and "You provide" text is the data's `supports` /
`provide` (or "Qadi does not address this." for `null`). The count line is compared to the rows in `part11.js`, not to
the table the visitor reads. A template change that swapped two cells, dropped a row's `provide`, or rendered a
different row's text under a control would pass the gate, the planted cases and `compliance.spec.ts` (which measures
geometry and contrast, not content). The owner approved the table's content; nothing ties the page to that content.
**Fix:** In `checkPart11Page`, for each `data.rows` entry find its `<tr id="part11-...">`, take `squash(textOf(td))`
for the supports and provide cells, and require equality with `squash(row.supports ?? "Qadi does not address this.")`
and `squash(row.provide)` (the visible `p11-label` text is aria-hidden prefix text and can be stripped or included in
the expectation). Add two planted cases: a swapped cell and a truncated cell.

### WR-04: `[index-count]` treats "shipped" as a synonym for the total, and the landing's own "34 models" overstates

**File:** `scripts/lib/website-landing.mjs:241, 267-268`; `apps/website/src/components/landing/Ships.astro:20`; `apps/website/src/data/landing-content.js:85`
**Issue:** `COUNT_LITERAL` allows the modifiers `access-control` and `shipped`, then compares the number with
`counts.models`, the total across shipped, wiring and excluded (34). Verified: "34 shipped models" passes while
`modelsShipped.length` is 16, and the true "16 shipped models" fails with `but the data has 34`. Planted case "12
shipped models" only fails because 12 is not 34. Separately the literal is dodged by "fourteen features" and
"thirty-five models" (number words are read only after "All"), "35+ models", "35 built-in models" and "35 model".
On the page, section 03's lede reads "Every capability here is implemented, wired and tested. 14 features and 34
models are listed in full on their own pages", and "All 34 models" links to a page where 12 are wiring recipes and 6
are declined by design; a skimming reader gets 34 as the implemented count. `/models/` is honest ("adopted, wired
with your own resolver, or explicitly declined"); the landing is not.
**Fix:** Key the `shipped` modifier to `modelsShipped.length` (pass `{ features, models, shipped }` in `counts`), and
make the gate read the number word form with a digit-or-word `NUMBER` for "N features/models" generally. Reword the
lede, for example "14 features and 34 models (16 shipped, 12 wiring recipes, 6 declined) are listed in full on
their own pages."

### WR-05: The stylesheet scan can silently read nothing, and the motion and green rules then pass vacuously

**File:** `scripts/check-website-claims.mjs:323-325, 369-371`
**Issue:** Linked sheets are found with `/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="(\/[^"]+\.css)"/`, which needs
`rel` before `href`, a root-relative path and a `.css` suffix. If Astro changes attribute order, adds a `base`, or
the page inlines its sheet (`inlineStylesheets` is size-dependent), the list is empty and `[landing-budget]`'s
`infinite`/marker rules and `[part11-table]`'s green rule run over no CSS and report success. Every other scan in this
gate has a floor (`CLAIM_FLOOR`, `LINK_FLOOR`, the index-count floor); this one has none. Today's output has two sheets
per page, so nothing is wrong now.
**Fix:** After the scan, require at least one sheet per page (`landingStyles.length > 0`, `complianceStyles.length > 0`),
and read attributes with the same `tagsOf` helper the landing rules use instead of a regex that fixes the order.

### WR-06: "pre-1.0" is hand-typed in four places and conditioned on the version in one

**File:** `apps/website/src/components/landing/Hero.astro:65`; `apps/website/src/components/landing/Status.astro:27`; `apps/website/src/data/compare.js:433, 512`; `apps/website/e2e/landing.spec.ts` (badge assertion)
**Issue:** The hero lead computes `preOne` from `facts.version` precisely so the clause "cannot outlive the release
that makes them false" (Hero.astro:7), but the badge two elements later prints `pre-1.0, API may move`
unconditionally, Status prints "Qadi is pre-1.0 and development continues, so the API may still move" unconditionally,
and `compare.js` states `Qadi is pre-1.0` in a cell note and a when-not-to-use item. The e2e asserts the badge text
unconditionally, so it would also have to change. No gate reads this claim (`[fact-literal]` covers numbers, not this
sentence), so at 1.0 four places stay wrong with every gate green.
**Fix:** Derive `preOne` once (it is already computed in `Hero.astro`) and pass it to Status, the badge and the compare
data; or add a `[fact-literal]` family that flags `pre-1.0` when `facts.version` does not start with `0.`. The compare
row `stable-1-0` already derives its question from the version, so its Qadi cell should too.

### WR-07: The landing lists "Oso" as a live alternative; the archived qualifier exists only on `/compare/`

**File:** `apps/website/src/components/landing/Sits.astro:14-30`
**Issue:** `namesIn` renders `tool.name` ("Oso"), not `tool.column` ("Oso library (archived)"). The built landing shows
"embedded library: CASL, Casbin, Oso, Qadi" and the word "archived" does not appear in `dist/index.html` (appears once
in `dist/compare/index.html`). The landing is where a reader first meets the grouping, and the owner-accepted
disclosure (archived library; the maintained product is a different, centralized one) is lost exactly there.
**Fix:** Render `tool.column` in `namesIn` (or add a `landingName` field), so the one disclosure travels with the name.

### WR-08: `compare.astro` renders a missing cell as a hollow "no" with an empty word; link data is unvalidated

**File:** `apps/website/src/pages/compare.astro:122-123`; `scripts/lib/website-tables.mjs:35, 99-103`
**Issue:** `shape[cell?.value ?? "no"]` and `{cell?.value}` turn an absent cell into a hollow diamond and no word, which
reads as `no` for a competitor with no source. The notes code a few lines up throws on the same condition. The data
gate catches it, but only in `pnpm check`'s gate step, not in the build or `astro dev`. Also `isSource` accepts
`//evil.example` as a "site path" (it only requires a leading `/`), and nothing validates `tools[].docs` or the
`betterFit[].href` that are rendered as `href` (the whole `whenNotToUse` href set can be written by hand, since `fit()`
is a convention, not enforced). All of it is repo-owned data, so this is hardening, not an exploit.
**Fix:** `if (cell === undefined) throw new Error(...)` in the row map; change `isSource` to `^https:\/\/\S+$|^\/(?!\/)\S*$`;
run `isSource` over `tools[].docs` and every `betterFit[].href` in `checkCompareData`, with planted cases for each.

### WR-09: The clipboard payload is a second hand-typed copy of the displayed install command

**File:** `apps/website/src/scripts/landing.js:187`; `apps/website/src/components/landing/Hero.astro:52`
**Issue:** The hero displays `pnpm add @qadi/core effect` in a `<span>`, and `landing.js` copies the string literal
`"pnpm add @qadi/core effect"`. They agree today. Nothing ties them, and the e2e covers only the refusal path
(`landing.spec.ts`, "a clipboard that refuses"), never what a successful copy writes. A later edit to one (a new peer,
a renamed package) makes the button copy a command the page does not show, which on an install line is the worst
place to drift.
**Fix:** Read the payload from the DOM (`document.querySelector("#install-cmd").textContent`), or put it in a
`data-copy` attribute on the button that the same expression renders, and add an e2e that stubs `writeText`, clicks,
and asserts the stub received the visible command.

### WR-10: Part 11 backing ids are checked for existence and mention, not for relevance

**File:** `apps/website/src/data/part11.js:69-77, 114-123`; `scripts/lib/website-tables.mjs:415-428`
**Issue:** The evidence rule verifies that each cited name appears in the cell and is a root export or a spec heading.
Two cells cite ids that exist but do not back the sentence they sit in. § 11.10(b) cites BEH-QD-722 ("The archive
writer refuses a non-finite now and writes key material as declared", input refusals) for "a bundle of rows you can
read back"; the invariant that states read-back is INV-QD-399, which is not cited. § 11.10(e)'s "records each decision
with its subject id, action, evaluation id and start time" is backed by INV-QD-051 (staging never changes committed
entries) and INV-QD-052 (breaker), neither of which states that field list. The owner approved the wording, so the claim
text stays; the ids that are supposed to make it checkable do not do that job. The same shape appears on `/compare/`:
the Qadi `host-language-policies` evidence quotes the typed-witness sentence from `/features/`, which supports typed
witnesses, not "policies are written and type-checked in your host language".
**Fix:** Cite the spec id that states the claim (INV-QD-399 for read-back; the SinkRecord wire invariant or
BEH for the field list), and for compare quote a sentence about policy authoring (the one-policy panel sample that
`landing-samples.md` compiles is the strongest evidence the repo has). A cheap guard: a per-id `claimedBy` table in
`part11.js` stating, for each cited id, which clause of the cell it backs, reviewed by hand like the rest.

### WR-11: Scan floors are far below what a real run reads, and the comment is stale

**File:** `scripts/check-website-claims.mjs:117-119, 346`
**Issue:** `CLAIM_FLOOR = 6` against 99 literals actually read; the comment still says the first run read 12.
`[index-count]` uses a floor of 2 against 8. `LINK_FLOOR` is 75% of the measured figure. A floor exists so a scan that
stopped reading most of the site cannot report agreement; at 6% of the real figure it does not do that.
**Fix:** Set both to a stated fraction of the measured figure the way `LINK_FLOOR` is (for example the largest multiple
of 5 not above 75% of the figure read), and update the comment with the date and the count.

### WR-12: Two self-check runners accept an emptied or weakened table

**File:** `scripts/lib/landing-names.mjs:144-154`; `scripts/lib/website-landing.mjs:322-328`
**Issue:** `runLandingNamesSelfCheck` has no emptied-table guard at all: if `LANDING_NAMES_SELF_CHECK` became `[]` the
function returns `[]` and the gate prints "self-check passed (0 cases)". `runIndexCountSelfCheck` guards the opposite
half from every other runner: it reports an error only when no case is a control (`every(!Array.isArray(expect))`),
so a table holding only controls, with every failing case deleted, passes. The compare, part 11, landing-budget,
claims and links runners all require at least one failing case (`every(Array.isArray(expect))`). The planted cases
are the only proof the rules run, so the guard is what makes "planted case removed" visible.
**Fix:** Give each runner the same two-sided guard: require at least one control and at least one failing case.

### WR-13: Counts and versions typed into text no gate reads

**File:** `apps/website/src/pages/compare.astro:2, 100`; `apps/website/src/data/compare.js:205, 261, 436`
**Issue:** The `/compare/` sr-only caption says "Qadi and seven other tools" while the visible lede derives the number
with `countWord(competitors)`; adding a tool changes the lede and leaves the caption wrong. The Qadi evidence strings
say "The ten packages ... (core, http, promise, ...)" and `"version": "0.12.0"`; they are not rendered, so
`[fact-literal]` never sees them, and the repo has ten packages and a 0.12.0 core only today.
**Fix:** Build the caption from `countWord(competitors)`, and build the Qadi evidence strings from the same facts the
landing reads (or assert in `check-website-claims.mjs` that `compare.js`'s evidence mentions `facts.version` and
`facts.packages.length` when it states them).

## Info

### IN-01: `contrast.ts` falls back to black on a colour the canvas cannot parse

**File:** `apps/website/e2e/contrast.ts:30-37`
**Issue:** `fillStyle = "#000000"` then `fillStyle = css` silently keeps black if `css` does not parse. A background that
fails to parse is rated as black, so light text on it passes spuriously. Computed colours in Chromium parse today.
**Fix:** After assigning, read `context.fillStyle` back for a second sentinel (set to `#ffffff` first, compare), and
throw when the two reads differ.

### IN-02: `features` joins demos to cards by position with no length check

**File:** `apps/website/src/data/landing-content.js:47`
**Issue:** `featureBase.map((f, i) => ({ ...f, demo: featDemos[i] }))`: a feature added without a demo gets `demo:
undefined` and renders an empty `<code class="demo">`, and one inserted in the middle shifts every later demo onto the
wrong card. `landing-names` checks demo text, not the pairing.
**Fix:** Put the demo on the card object, or throw when `featureBase.length !== featDemos.length`.

### IN-03: Package-card reveal order follows the full list's index, not the shown order

**File:** `apps/website/src/data/landing-content.js:142`; `apps/website/src/components/landing/Packages.astro:34`
**Issue:** `delay` is `i * 0.07` over all ten packages, so the five shown reveal at 0, 0.35, 0.14, 0.28 and 0.21 s
(core, http, react, promise, effect-ui), not in reading order. Cosmetic.
**Fix:** Compute the delay from the index in `shown`.

### IN-04: The Playwright `testIgnore` regex is unanchored on the left

**File:** `apps/website/playwright.config.ts:32`
**Issue:** `/(...|nav|editor|landing|...|site)\.spec\.ts$/` matches any file whose name merely ends in one of those
words (`website.spec.ts`, `xeditor.spec.ts`), silently dropping it from the second project.
**Fix:** Anchor the left edge: `/(^|\/)(cold-start|nav|editor|...|site)\.spec\.ts$/`.

### IN-05: Three copies of the regex-escape helper

**File:** `scripts/lib/website-tables.mjs:330`; `apps/website/src/data/part11.js:299`; `scripts/lib/landing-names.mjs:28`
**Issue:** The same one-line escape (the same character set each time) is written three times. The independence of
the gate's `hasToken` from `part11.js`'s `escaped` is deliberate (the gate states the regulation and the verbs
independently of the data); `landing-names.mjs`'s copy is not, and `slugOf` / `anchorOf` are duplicated the same way.
**Fix:** Keep the Part 11 pair independent, and reuse one helper on the scripts side.

### IN-06: Reduced motion is read once

**File:** `apps/website/src/scripts/landing.js:16-17, 129, 411`
**Issue:** `prefersReducedMotion()` is evaluated at init only. A visitor who switches the OS setting while the page is
open keeps the autoplay until reload.
**Fix:** `matchMedia(...).addEventListener("change", ...)` calling `setCodePaused(true)` and `setArchPaused(true)` when
it turns on.

---

_Reviewed: 2026-12-07_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
