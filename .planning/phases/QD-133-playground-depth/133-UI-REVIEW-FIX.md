---
phase: 133
fixed_at: 2026-12-06T12:00:00Z
review_path: .planning/phases/QD-133-playground-depth/133-UI-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 4
skipped: 3
status: partial
---

# Phase 133: UI Review Fix Report

**Fixed at:** 2026-12-06
**Source review:** `.planning/phases/QD-133-playground-depth/133-UI-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 7 (3 priority fixes and 4 further warnings and minors)
- Fixed: 4 (plus the budget re-record that follows from the wrapping fix)
- Skipped: 3 (one already satisfied, two kept on purpose)

**Verification** ran in the main worktree checkout (`qadi-website`, branch `website`), no isolated worktree.
`pnpm website` exited 0 (`astro check` 0 errors, vitest 269 passed, build, Playwright 421 passed and 2 skipped across both projects).
An earlier run of the same command failed once on a 60 s `locator.fill` timeout in `hostile.spec.ts` (`__proto__` diff, plain project); the spec passed alone in both projects and the whole command passed on the next run, so it is recorded as a flake and not a regression.
`pnpm --filter @qadi/website exec tsc --noEmit -p .` exited 0. `node scripts/check-website-claims.mjs` exited 0. No server was left running.
Decisions 1 to 6 were taken by the orchestrator; the premise of decision 5 and the outcome of decision 4 differ from what it assumed, see the notes under each.

## Fixed Issues

### Priority 1: SQL status prints the raw dialect id

**Files modified:** `apps/website/src/playground/view.js`, `apps/website/src/pages/playground.astro`, `apps/website/test/workbench-view.test.ts`, `apps/website/e2e/sql.spec.ts`, `.planning/phases/QD-133-playground-depth/133-UI-SPEC.md`
**Commit:** 463e4258
**Applied fix:** The sentence stays (decision 1) and now reads "Compiled for PostgreSQL. No parameters." `view.js` exports one `DIALECT_LABELS` table; `sqlView` reads it and the page builds the select's options from it, so the two cannot drift. The UI-SPEC copy table gains a row for the sentence. Tests: the three vitest and four e2e expectations moved to the labels, and a new e2e walks the three dialects and requires the sentence to carry the label the matching `<option>` shows, never the id.

### Priority 2: single-row Assertions count

**Files modified:** `apps/website/src/playground/view.js`, `apps/website/test/workbench-view.test.ts`, `apps/website/e2e/assertions.spec.ts`, `.planning/phases/QD-133-playground-depth/133-UI-SPEC.md`
**Commit:** 9267d29a
**Applied fix:** `countLine` now says "row matches" for one row, "rows match" otherwise: "0 of 1 row matches. 1 differs." and "2 of 3 rows match. 1 differs." (decision 2). The UI-SPEC count row says so. Tests: a vitest case for a differing row, a failed row and the three-row form, and an e2e assertion on the real page for one row that differs.

### Priority 3: Esc hint flush against the editor box

**Files modified:** `apps/website/src/pages/playground.astro`, `apps/website/e2e/editor.spec.ts`
**Commit:** c8d54987
**Applied fix:** `.hint[id$="-keys"] { margin-top: 4px }`, the UI-SPEC xs gap (decision 3). Test: an e2e measures the distance from each of the four editor boxes (policy, subject, resource, subjects) to its hint at 1200 and 320 px and requires 4 px. It runs in the editor project of `editor.spec.ts` only, because the hint exists only while an editor is mounted. The `kbd` boxes were left as they are: decision 3 named only the gap.

### Typography warning: editors clip long lines at 320 px

**Files modified:** `apps/website/src/playground/editor.js`, `apps/website/e2e/editor.spec.ts`, `apps/website/e2e/layout.spec.ts`, `.planning/phases/QD-133-playground-depth/133-UI-SPEC.md`
**Commits:** d5c4537a, af7f5a5f
**Applied fix:** `EditorView.lineWrapping` added to the editor's extensions (decision 5). The box keeps its fixed height; the existing "heights agree within 1 px" e2e passes at 1200 and 320 px. Tests: a new e2e puts a 400-character line in the policy editor at both widths and requires wrapping white-space, no sideways scroll in the scroller and no page overflow. The older "a 60,000-character policy ... scroll inside their own boxes" test pinned the old no-wrap behaviour and failed on the first full run; it now expects the editor to scroll down and the plain textarea to keep scrolling sideways. UI-SPEC rows for the editor box and the E17 overflow state are amended.
**Premise correction:** decision 5 said the editor should wrap "like the textarea it mirrors" because the textarea wraps. It does not: the textareas are `wrap="off"` with `white-space: pre`, and `layout.spec.ts` pins that. The editor now wraps and the plain textarea still scrolls sideways. The goal (a readable hostile line at 320 px) is met; the two modes now differ on that one point, and the amended spec rows say so. If the textarea should wrap too, that is a separate change to a contracted attribute.

### Playground budget figure re-recorded

**Files modified:** `scripts/lib/website-bundle.mjs`, `apps/website/DESIGN.md`
**Commit:** ce1c1af8
**Applied fix:** The route measures 181,427 B gzip of 200,000 (initial 14,579, editor 97,489, worker 69,359), up 43 B from 181,384 B. `PLAYGROUND_MEASURED` and the DESIGN.md sentence moved together; `[playground-budget]` is green. The budget itself is untouched.

## Skipped Issues

### Visuals and Experience warning: sticky header covers the tab strip and Diff list at 320 px

**File:** `apps/website/src/pages/playground.astro`
**Reason:** skipped: already satisfied. `html { scroll-padding-top: 80px }` already holds at line 99, and the header is 68 px tall, so every scroll or focus into view already lands clear of it. With `scroll-margin-top` forced to 0 on the strip and regions, a scripted `scrollIntoView` still put the strip at 79.9 px, so a new rule could not be made to fail a test; and a `scroll-margin-top: 80px` would stack on the root padding (the status blocks already do this, at 160 px) and waste 80 px on every focus. Content passing under a sticky header during a manual scroll is how a sticky header behaves and is not a scroll-margin matter. I added no CSS and committed only a pin (`1579bde4`): an e2e at 320 px that scrolls the strip to the top, focuses the Explanation region from the top of the page, and focuses a tab from the bottom, and requires each to sit below the header. The reviewer's "cut off at the header edge" screenshots were not reproduced.
**Original issue:** At 320 px the tab strip wraps to two rows and was seen partly under the sticky header after scrolling to the Result section; the Diff list's top is overlapped the same way.

### Experience warning: the SQL tab opens on Not compilable for three of six presets

**File:** `apps/website/src/data/playground-presets.json` (presets), `apps/website/src/playground/view.js` (`sqlView`)
**Reason:** skipped: kept on purpose (decision 6). The UI-SPEC's D-07a requires a non-compiling preset and the default preset restricts visible fields. The existing Not compilable copy does explain why in plain words: the sentence says the policy cannot be compiled, that Qadi refuses rather than approximates because a wrong filter would return rows the policy denies, and what to do; core's own line beside it names the cause ("the policy restricts visible fields, and a predicate selects rows rather than columns"). No copy was changed and no spec row amended.
**Original issue:** A first-time visitor sees a refusal state on the first SQL tab they open.

### Copywriting minor: core's Not compilable line is lowercase and unterminated

**File:** `apps/website/src/playground/view.js`
**Reason:** skipped: the line is core's own message, shown verbatim as the contract says (hidden when empty, never edited). The page cannot add a period without altering engine text.
**Original issue:** "the policy restricts visible fields, and a predicate selects rows rather than columns" reads better with a trailing period beside the sentence above it.

Also not actioned, by the review's own wording: the gold-syntax-beside-gold-mark colour judgment (the contract accepts it and the marks sit outside the editor box), the unmeasured contrast (a gap in the audit, not a defect), and the "not verified" list (the 133-02, 133-03 and 133-09 specs cover it and pass in the full run).

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
