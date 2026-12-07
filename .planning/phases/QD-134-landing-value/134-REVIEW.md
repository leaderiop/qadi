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
  critical: 0
  warning: 0
  info: 10
  total: 10
status: clean
---

# Phase QD-134: Code Review Report (iteration 3)

**Reviewed:** 2026-12-07
**Depth:** standard
**Files Reviewed:** 58
**Status:** clean (no Critical or Warning finding remains; ten Info items)

## Summary

Re-reviewed the scope and the three iteration-2 fix commits (`48166d45f`, `e59662962`, `3b2d35785`). Since the previous review
only `scripts/lib/website-tables.mjs`, `apps/website/src/data/part11.js` and `spec/process/definitions-of-done.md` changed, so
every other finding is carried unchanged. `node scripts/check-website-claims.mjs` passes on the current `dist/`
(`[part11-table]` self-check 108 cases; 17 rows covering 17 controls, 9 with support).

**Iteration-2 fixes verified**

- WR-14: fixed for what it named. `LEADS_WITH_VERB` (`website-tables.mjs:366-369`) anchors an allowed verb to the sentence
  start, or to the first word after `Qadi`/`It`, and refuses `are`/`is`/`of` after it. "Qadi protects the audit records.",
  "Supports are kept in sync." and a cell whose only allowed word is a noun now fail (`verb-closed`, `verb-none`), and the
  coordinated control and the four owner-approved descriptive sentences still pass. The planted cases are on the right
  side of the rule. Every real "Qadi supports" sentence renders through it.
- WR-15: fixed. Rendered `<tr id="part11-…">` ids are collected from rows only (`:596`), and any id the data does not have
  fails `row-set` (`:600`); a missing or duplicated id still fails `anchor`, so the id sets are equal. Planted case present.
- IN-09: the DoD paragraph (`definitions-of-done.md:450-461`), the 1.35 history row and the `part11.js` header now state the
  sentence-leading rule, the four approved sentences, the per-row text comparison and the exact row-id set. Closed.

**The `shortcut:` limit (a later coordinated clause is held only to the forbidden-verb list): acceptable, recorded as IN-10.**
The real cells already depend on it ("Defines a port for ..., calls capture once for each discharge ..., and ships no default
implementation" in 11.200), so closing it would make the owner-approved wording fail, and a comma-based clause split cannot
tell a verb clause from an export list. The DoD says "every sentence ... leads with", which is exactly what is enforced; the
forbidden list still backs every cell and the page. What remains is a gap a reviewed edit to an owner-approved table can
cross, not a defect in shipped content, so it is not a warning.

The necessity reference lives in the other checkout this review may not read, so necessity was not assessed and `necessity:`
is omitted.

## Info

### IN-10: `LEADS_WITH_VERB` holds the sentence's first clause only, and a noun-led sentence with another verb passes

**File:** `scripts/lib/website-tables.mjs:361-369, 502-508`
**Issue:** Two bounded gaps in the closed-verb rule, both reachable only by editing the owner-approved table. (1) A later
clause of a coordinated sentence is held only to `PART11_FORBIDDEN_VERBS`: "Records X, and protects Y." passes (the recorded
`shortcut:`). (2) The negative lookahead refuses only `are`, `is` and `of` after the verb, so "Records remain unchanged." or
"Supports can be exported." (the allowed word as a plural noun with any other predicate) passes, as does a hyphenated
"Records-based ..." since `WORD_END` accepts `-`.
**Fix:** If one slips, split each sentence on `, and `/`, ` and `;`, require each clause that does not start with an
export or spec id to lead with an allowed verb; or add `protects`, `proves`, `certifies`, `stores` and `keeps` to
`PART11_FORBIDDEN_VERBS`, which is cheap and keeps the limit honest. Optionally widen the lookahead to any auxiliary
(`are|is|can|may|remain|of`).

### IN-11: The rendered-row check reads `<tr id="part11-…">` only; an id-less extra row is not read

**File:** `scripts/lib/website-tables.mjs:596-600`; `apps/website/e2e/compliance.spec.ts:48`
**Issue:** `ids` is collected from rows that carry a `part11-` id, and the e2e counts `tr[id^='part11-']`. A hand-written
`<tr>` with no id (the table also has the legitimate id-less `p11-subpart` header rows) is never compared, so its text is
held only to the forbidden-verb scan of the section. The page's rows come from one `rows.map` over the same data, so this
needs a deliberate static row.
**Fix:** Count `<tr\b` in the table body that are neither `p11-subpart` nor the header, and require the count to equal
`data.rows.length`; plant a page with one id-less extra row and expect `row-set:`.

### IN-01: `contrast.ts` falls back to black on a colour the canvas cannot parse (carried)

**File:** `apps/website/e2e/contrast.ts:30-37`
**Issue:** `fillStyle = "#000000"` then `fillStyle = css` silently keeps black if `css` does not parse, so light text on a
background that fails to parse is rated against black and passes spuriously. Computed colours in Chromium parse today.
**Fix:** Set a second sentinel (`#ffffff`) first, assign `css`, and throw when the two reads differ.

### IN-02: `features` joins demos to cards by position with no length check (carried)

**File:** `apps/website/src/data/landing-content.js:47`
**Issue:** `featureBase.map((f, i) => ({ ...f, demo: featDemos[i] }))`: a feature added without a demo gets `demo: undefined`,
and one inserted in the middle shifts every later demo onto the wrong card.
**Fix:** Put the demo on the card object, or throw when `featureBase.length !== featDemos.length`.

### IN-03: Package-card reveal order follows the full list's index, not the shown order (carried)

**File:** `apps/website/src/data/landing-content.js:142`; `apps/website/src/components/landing/Packages.astro:34`
**Issue:** `delay` is `i * 0.07` over all ten packages, so the five shown reveal at 0, 0.35, 0.14, 0.28 and 0.21 s, not in
reading order. Cosmetic.
**Fix:** Compute the delay from the index in `shown`.

### IN-04: The Playwright `testIgnore` regex is unanchored on the left (carried)

**File:** `apps/website/playwright.config.ts:32`
**Issue:** `/(...|nav|editor|landing|...|site)\.spec\.ts$/` matches any file whose name merely ends in one of those words
(`website.spec.ts`), silently dropping it from the second project.
**Fix:** `/(^|\/)(cold-start|nav|editor|...|site)\.spec\.ts$/`.

### IN-05: Three copies of the regex-escape helper (carried)

**File:** `scripts/lib/website-tables.mjs:419`; `apps/website/src/data/part11.js:300`; `scripts/lib/landing-names.mjs:28`
**Issue:** The same one-line escape is written three times. The Part 11 pair is independent on purpose; `landing-names.mjs`'s
copy is not, and `slugOf` / `anchorOf` are duplicated the same way.
**Fix:** Keep the Part 11 pair independent, and reuse one helper on the scripts side.

### IN-06: Reduced motion is read once (carried)

**File:** `apps/website/src/scripts/landing.js:16-17, 129, 411`
**Issue:** `prefersReducedMotion()` is evaluated at init only; a visitor who switches the OS setting while the page is open
keeps the autoplay until reload.
**Fix:** `matchMedia(...).addEventListener("change", ...)` calling `setCodePaused(true)` and `setArchPaused(true)` when it turns on.

### IN-07: The static Allow Green rule reads three colour forms; "any spelling" is stronger than that (carried)

**File:** `scripts/lib/website-tables.mjs:376-415`
**Issue:** `colorsIn` parses `oklch()`, hex and `rgb()`/`rgba()`. `hsl()`, `lch()`, `oklab()`, `lab()`, `color(srgb …)`,
a named colour, a negative hue (`oklch(.75 .14 -210)`) or `none` in a channel are not read, so the static gate does not catch
a green written that way; only the e2e's computed-colour probe does, and that runs in `pnpm website`, not in `pnpm check`'s
gate step on `dist/`. The doc comment says "in any spelling".
**Fix:** Say "oklch, hex and rgb()" in the comment, or add `hsl`, `lch`, `oklab` and `color(srgb)` parsers; accept a leading
`-` in the hue and wrap it.

### IN-08: `isSource` still accepts `/\host`, and a partial stylesheet drop is silent (carried)

**File:** `scripts/lib/website-tables.mjs:38`; `scripts/lib/website-landing.mjs:45-50`
**Issue:** `/(?!\/)` refuses `//host`, but a browser reads `/\evil.example` as the same protocol-relative URL, and the regex
accepts it. Separately, `linkedStyleHrefs` keeps only root-relative `.css` hrefs and drops the rest without a trace, so the
"no stylesheet read" guard fires only when every sheet is dropped. Both are repo-owned input, so this is hardening only.
**Fix:** `\/(?![\/\\])` in `isSource`; in `linkedStyleHrefs` return the dropped non-external hrefs too and fail on them, or
count `<link rel=stylesheet>` tags and require the count to equal the hrefs read.

---

_Reviewed: 2026-12-07_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
