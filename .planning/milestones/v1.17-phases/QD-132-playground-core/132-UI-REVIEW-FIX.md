---
phase: 132
fixed_at: 2026-12-05T22:00:00Z
review_path: .planning/phases/QD-132-playground-core/132-UI-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 132: UI Review Fix Report

**Fixed at:** 2026-12-05
**Source review:** `.planning/phases/QD-132-playground-core/132-UI-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 7 (3 priority fixes, 4 minor recommendations)
- Fixed: 7
- Skipped: 0

**Verification** ran in the main worktree checkout (no isolated worktree; the task named the repository root as the worktree).
`pnpm --filter @qadi/website check` exited 0 (typecheck 0 errors and 0 warnings, vitest 72 passed in 5 files, build, Playwright 75 passed).
`node scripts/check-website-claims.mjs` exited 0. The e2e count went from 70 to 75: 5 new tests (1 in `layout.spec.ts`, 4 in a new `states.spec.ts` describe).
Two existing e2e tests gained assertions (the MissingAction card text, and two border rows in the contrast test). Before each fix the matching test was run against the unfixed build and failed. No preview server was left running.

## Fixed Issues

### Priority 1: Failed card refers to an absent message

**Files modified:** `apps/website/src/playground/view.js`, `apps/website/e2e/states.spec.ts`, `.planning/phases/QD-132-playground-core/132-UI-SPEC.md`
**Commit:** 2e35a2de
**Applied fix:** `verdictView` swaps the last sentence of the Failed detail when `message === ""`. It reads "Check the policy, subject, resource and action, then choose Run policy again." and stands alone. It also passes `mono: undefined` for an empty message, so the block gets the `hidden` attribute rather than staying as an empty paragraph with a 16 px margin. The UI-SPEC copy table gains a row for it. The sentence is static; it is not derived from core, because core's `MissingAction` carries only an optional `expected` that the engine does not pass through. E2E: the detail text is exact and `.engine-text` carries `hidden`.

### Priority 2: missing space before the AccessDeniedPublic code span

**Files modified:** `apps/website/src/pages/playground.astro`, `apps/website/e2e/states.spec.ts`
**Commit:** 815c50da
**Applied fix:** `client{" "}` before the `<code>`, because Astro drops the line break. E2E: the note's full text, with the space, is asserted.

### Priority 3: empty-state line clipped at 320 px

**Files modified:** `apps/website/src/playground/page.js`, `apps/website/src/pages/playground.astro`, `apps/website/e2e/layout.spec.ts`
**Commit:** 460f1f19
**Applied fix:** `setPanels` sets `data-empty` on `#explanation` and `#trace` when the text is `NO_DECISION`, and `pre[data-empty]` is `white-space: pre-wrap`. Real text keeps `white-space: pre` and scrolls. Only the attribute is toggled and text stays in text nodes. E2E at 320 px: after a Refused run both panels have `scrollWidth <= clientWidth` and the page does not scroll sideways. After a Deny run both panels are back to `white-space: pre`. The existing "Explanation panel scrolls inside itself" assertion still passes.
**Status:** fixed

### Minor: Copy link and Retry border below 3:1

**Files modified:** `apps/website/src/pages/playground.astro`, `apps/website/e2e/states.spec.ts`, `.planning/phases/QD-132-playground-core/132-UI-SPEC.md`
**Commit:** 9696e523
**Applied fix:** `border: 1px solid var(--footnote)`. Method: the UI-SPEC's contrast method (OKLCH to OKLab to linear sRGB with Ottosson's matrices, gamut clip, WCAG 2.1 luminance). Footnote `oklch(0.6 0.01 260)` on Ink `oklch(0.17 0.014 260)` is **4.85:1**. The old `oklch(1 0 0 / 0.16)` composited over Ink gave **1.57:1**. Both buttons sit on Ink. The UI-SPEC button sentence and contrast table are updated. E2E: the existing contrast test's `measure` now composites a translucent foreground over its background before rating (stricter, since it used to ignore alpha), and has Copy link and Retry loading border rows at 3:1. Measured 1.58 before and 4.82 after (the canvas rounds channels to 8 bits).

### Minor: `#keys` hint size

**Files modified:** `apps/website/src/pages/playground.astro`, `apps/website/e2e/states.spec.ts`
**Commit:** 7ca0497b
**Applied fix:** The 16 px `font-size` stays on `#share-status` only; `#keys` now takes the `.hint` 13 px mono. E2E: the computed size and family equal `#policy-hint`'s, and the size is 13 px.

### Minor: pending-changes count colour

**Files modified:** `apps/website/src/pages/playground.astro`, `apps/website/e2e/states.spec.ts`
**Commit:** e5581bbf
**Applied fix:** `a code { color: inherit; }`. E2E: the count's computed colour equals the link's (skipped on a day with no pending changes, when the page has no link).

### Minor: `autocorrect="off"`

**Files modified:** `apps/website/src/pages/playground.astro`, `apps/website/e2e/states.spec.ts`
**Commit:** 0cfe72ef
**Applied fix:** Added beside `autocapitalize` on the three textareas and the action input. E2E: all four carry the attribute.

## Skipped Issues

None.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
