---
phase: QD-134-landing-value
fixed_at: 2026-12-07T00:00:00Z
review_path: .planning/phases/QD-134-landing-value/134-REVIEW.md
iteration: 3
findings_in_scope: 10
fixed: 9
skipped: 1
status: partial
---

# Phase QD-134: Code Review Fix Report (follow-up --all pass)

**Fixed at:** 2026-12-07
**Source review:** .planning/phases/QD-134-landing-value/134-REVIEW.md
**Iteration:** 3 (earlier reports are preserved in `134-REVIEW-FIX.iter2.md` and `134-REVIEW-FIX.iter3.md`)

**Summary:**
- Findings in scope: 10 (IN-01 to IN-08, IN-10 and IN-11; IN-09 was closed in iteration 2)
- Fixed: 9
- Skipped: 1 (IN-10)

Edits were made in the main checkout (`workflow.use_worktrees` is `false`), branch `website`. Verification ran in the main checkout,
so each figure below can be reproduced from this tree.

## Fixed Issues

### IN-01: `contrast.ts` falls back to black on a colour the canvas cannot parse (carried)

**Files modified:** `apps/website/e2e/contrast.ts`, `apps/website/e2e/site.spec.ts`
**Commit:** 738a4a61b
**Applied fix:** `rgba` now assigns the colour after two different sentinels (`#000000`, then `#ffffff`) and throws when the two reads differ. The `{ css }` branch of `read` also throws when the style engine rejects the value, because it would otherwise inherit `body`'s colour and be rated instead (that is the path a bad `{ css }` takes; the canvas guard covers any other string that reaches `rgba`). Planted case: `site.spec.ts` "the measurement refuses a colour the canvas cannot parse instead of rating it as black", with `#000000` and an `oklch()` as controls (passes in chromium).

### IN-02: `features` joins demos to cards by position with no length check (carried)

**Files modified:** `apps/website/src/data/landing-content.js`, `apps/website/test/curated.test.ts`
**Commit:** eab44b238
**Applied fix:** New exported `withDemos(base, demos)` throws when the lengths differ; `features = withDemos(featureBase, featDemos)`. Unit tests: pairing by position, a card without a demo and a demo without a card each throw, and every shipped feature has a string demo.

### IN-03: Package-card reveal order follows the full list's index, not the shown order (carried)

**Files modified:** `apps/website/src/data/landing-content.js`, `apps/website/src/components/landing/Packages.astro`, `apps/website/e2e/landing.spec.ts`
**Commit:** e6b07d7f7
**Applied fix:** The delay is computed from the index in `shown` (`(i * 0.07).toFixed(2)s`); the unused `delay` field and the `packageBase` alias are gone (`packages` is the array itself). Planted case: e2e "section 04's cards reveal in reading order", which asserts delays 0, .07, .14, .21, .28.

### IN-04: The Playwright `testIgnore` regex is unanchored on the left (carried)

**Files modified:** `apps/website/playwright.config.ts`
**Commit:** 1a3e39d2c
**Applied fix:** `/(^|\/)(cold-start|nav|...|site)\.spec\.ts$/`. Checked that `website.spec.ts` and `subnav.spec.ts` no longer match while `site.spec.ts` and `landing-motion.spec.ts` still do, and that `playwright test --list --project=chromium-editor` still selects the same 15 files. No test file named like that exists today, so the guard is the regex check, not a spec.

### IN-05: Three copies of the regex-escape helper (carried)

**Files modified:** `scripts/lib/regexp-escape.mjs` (new), `scripts/lib/landing-names.mjs`, `scripts/lib/website-tables.mjs`
**Commit:** 728a54554
**Applied fix:** One `escapeRegExp` on the scripts side, used by `landing-names.mjs` and by `hasToken` in `website-tables.mjs`. The Part 11 pair stays independent on purpose: `part11.js` keeps its own copy and its own `anchorOf`, against which `website-tables.mjs`'s `slugOf` is checked. The existing planted cases of both gates cover the helper (no behaviour change; same character class).

### IN-06: Reduced motion is read once (carried)

**Files modified:** `apps/website/src/scripts/landing.js`, `apps/website/e2e/landing-motion.spec.ts`
**Commit:** b50befb4d
**Applied fix:** `initReducedMotionChange` listens to the media query's `change` event; when it turns on it pauses the walkthrough and the architecture trace. Turning it off changes nothing (play is the visitor's choice). Planted case: e2e "turning reduced motion on while the page is open pauses both regions" (`page.emulateMedia`), which also checks the controls stay on Play when it is turned off again.

### IN-07: The static Allow Green rule reads three colour forms; "any spelling" is stronger than that (carried)

**Files modified:** `scripts/lib/website-tables.mjs`
**Commit:** 11677752a
**Applied fix:** `colorsIn` now also reads `oklab()`, `lch()`, `lab()` (CIE D50 to linear sRGB), `hsl()`/`hsla()` (legacy comma form included), `color(srgb ...)`, `rgb()` with percentages, and a negative or wrapped `oklch()` hue. A `none` channel reads as no colour (it zeroes lightness, chroma or hue, so it is never this green). The doc comment no longer says "any spelling": it lists what is read and what is not (a named colour, `color()` in another space, `color-mix()`). No named colour of the green family lies within the tolerance (checked: the nearest, `mediumseagreen`, is 0.07 darker in OKLab lightness). Planted cases: nine new (eight greens in the new spellings, computed independently by a forward conversion of `oklch(0.75 0.14 150)`, and one pass control with a gold in hsl/lab/lch/oklab plus a `none` hue); the self-check went from 108 to 117 cases and passes.

### IN-08: `isSource` still accepts `/\host`, and a partial stylesheet drop is silent (carried)

**Files modified:** `scripts/lib/website-tables.mjs`, `scripts/lib/website-landing.mjs`
**Commit:** 655098e68
**Applied fix:** `isSource` refuses `/\host` as well as `//host`. `linkedStyleHrefs` reads the same shape (no second slash or backslash). New `unreadStyleHrefs(html)` returns every stylesheet link that is neither read nor an absolute `https://` URL (the web-font link stays legal); `checkLandingBudget` and `checkPart11Page` fail with a `styles:` problem naming each. Planted cases: a backslash compare source, a relative, a `//host` and a `/\host` stylesheet link on the landing, a relative and a `/\host` link on the compliance page, and a pass control (a read link plus the web font) for each gate.

### IN-11: The rendered-row check reads `<tr id="part11-…">` only; an id-less extra row is not read

**Files modified:** `scripts/lib/website-tables.mjs`, `apps/website/e2e/compliance.spec.ts`, `spec/process/definitions-of-done.md`
**Commit:** 4be456f35
**Applied fix:** `checkPart11Page` now counts every `<tr>` of the table body (the `<thead>` and `p11-subpart` header rows apart) and fails `row-set` when the count differs from `data.rows.length`; the e2e counts `table.p11 tbody tr:not(.p11-subpart)` too. The DoD paragraph says an extra rendered row fails "with an id or without one". Planted cases: a hand-written row with no id (`row-set: the table renders 18 rows`), and a pass control for a subpart header row; the self-check is now 122 cases.

## Skipped Issues

### IN-10: `LEADS_WITH_VERB` holds the sentence's first clause only, and a noun-led sentence with another verb passes

**File:** `scripts/lib/website-tables.mjs:361-369, 502-508`
**Reason:** skipped: closing it means either splitting each owner-approved sentence into clauses (the real 11.200 cell, "Defines a port for ..., calls capture once for each discharge ..., and ships no default implementation", would then fail and need its wording edited) or widening the forbidden-verb list and the post-verb lookahead, which is a decision about the owner-approved Part 11 vocabulary. The instruction for this pass is not to change any cell text and not to widen the owner-approved rule, so the limit stays as the recorded `shortcut:`. The forbidden-verb list still backs every cell and the page, and the gap is reachable only by a reviewed edit to the owner-approved table.
**Original issue:** A later clause of a coordinated sentence is held only to `PART11_FORBIDDEN_VERBS`, and the lookahead after the leading verb refuses only `are`, `is` and `of`, so "Records remain unchanged." or "Records-based ..." passes.

## Verification

All run in the main checkout (`/Users/mohammadalmechkor/Projects/Perso/qadi-website`, branch `website`); exit codes are in `/private/tmp/claude-502/s/093317744701/scratchpad/codes.txt`.

| Command | Exit |
| ------- | ---- |
| `pnpm --filter @qadi/website typecheck` | 0 |
| `pnpm --filter @qadi/website exec tsc --noEmit -p .` | 0 |
| `node scripts/check-website-claims.mjs` | 0 (self-checks: website-landing 41 cases, compare-table 30, part11-table 122) |
| `node scripts/check-website-links.mjs` | 0 |
| `pnpm spec:website-examples` | 0 (109 blocks compile) |
| `node scripts/check-dod-table.mjs` | 0 |
| `pnpm website` | first run 1, second run 0 (515 passed, 2 skipped) |

The first `pnpm website` run failed one test, `states.spec.ts:475` "no editor draws a cursor of its own" in `chromium-editor` (`.cm-editor.cm-focused` count 2, not 1). It is a playground focus timing test in files this pass does not touch; it passed three of three on its own under `--repeat-each=3` and passed in the full second run. Flagged here rather than hidden.

The landing's page-length ceilings are unchanged (`[landing-budget]` ceilings desktop 7650 px, mobile 13200 px). No server was left running; the owner's dev server on 4321 was not touched.

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
