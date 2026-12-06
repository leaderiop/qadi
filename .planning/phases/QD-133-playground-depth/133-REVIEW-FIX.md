---
phase: 133
fixed_at: 2026-12-06T00:00:00Z
review_path: /Users/mohammadalmechkor/Projects/Perso/qadi-website/.planning/phases/QD-133-playground-depth/133-REVIEW.md
iteration: 3
findings_in_scope: 12
fixed: 10
skipped: 2
status: partial
---

# Phase 133: Code Review Fix Report

**Fixed at:** 2026-12-06
**Source review:** /Users/mohammadalmechkor/Projects/Perso/qadi-website/.planning/phases/QD-133-playground-depth/133-REVIEW.md
**Iteration:** 3 (`--all` pass over the twelve Info findings)

**Summary:**
- Findings in scope: 12
- Fixed: 10
- Skipped: 2 (IN-05, IN-08, each with a reason below)

**Where verification ran:** the main checkout (`workflow.use_worktrees` is `false`, so no worktree was created). `pnpm website` exited 0 (typecheck, 268 vitest tests, build, 407 Playwright tests passed and 2 skipped across both projects), `pnpm --filter @qadi/website exec tsc --noEmit -p .` exited 0, and `node scripts/check-website-claims.mjs` exited 0, before and after the figure was re-recorded. The root `pnpm check` was not run.

## Fixed Issues

### IN-01: A library defect on a superseded request is dropped silently

**Files modified:** `apps/website/src/playground/page.js`
**Commit:** e48fca86f (shared with IN-02, one file)
**Status:** fixed: requires human verification
**Applied fix:** Any `defect` reply now stops the worker and shows Crashed, whether or not its request is still the newest. The `outstanding` check is gone; the no-id case behaves as before.

### IN-02: `mountEditors` can throw and nothing catches it

**Files modified:** `apps/website/src/playground/page.js`
**Commit:** e48fca86f
**Applied fix:** The per-field `chunk.mountEditor` call is in a `try`; a throw sets the editor status to Not loaded and returns, leaving the textarea in place.

### IN-03: A stale evaluator sentence stays in `#baseline-line` after the evaluator recovers

**Files modified:** `apps/website/src/playground/diff.js`
**Commit:** 246447af4
**Status:** fixed: requires human verification
**Applied fix:** `runChanged` also replaces a line tagged `Evaluator` (while no baseline is held), so the next run clears it.

### IN-04: The Esc then Tab hint omits its two-second window

**Files modified:** `apps/website/src/pages/playground.astro`
**Commit:** 46190f90b
**Applied fix:** The four Esc hints (policy, subject, resource, subjects) read "press Esc, then Tab within two seconds (Shift+Tab to go back)". The Ctrl+M toggle is not named, because UI-SPEC's Interaction Contract says the hint does not advertise it.

### IN-06: Phase and decision numbers in comments and test titles

**Files modified:** `apps/website/src/playground/assertions.js`, `apps/website/src/playground/tabs.js`, `apps/website/src/playground/view.js`, `apps/website/e2e/diff.spec.ts`, `apps/website/test/workbench-view.test.ts`
**Commits:** 81de8df48 (assertions.js, tabs.js, diff.spec.ts), b5ca009b6 (view.js and the view test, which share files with IN-07)
**Applied fix:** `(D-04)` became "never markup" (the reason it states); every "132's ..." became "the Result card's ...". The `[no-planning-id]` scan roots were not extended, because `scripts/check-house-style.mjs` is off limits.

### IN-07: Plural field names read ungrammatically in refusal sentences

**Files modified:** `apps/website/src/playground/view.js`, `apps/website/test/workbench-view.test.ts`, `apps/website/e2e/who.spec.ts`, `apps/website/e2e/layout.spec.ts`
**Commit:** b5ca009b6
**Applied fix:** `REFUSAL_SENTENCE` holds a singular and a plural form per reason, and a `refusalSentence` helper picks the plural for `subjects` and `rows` ("Subjects are too large.", "Rows have too many entries."). The Result card and the status block share it; the per-row Assertions sentence keeps the singular. Test expectations were updated to match. The engine's own messages (for example "Subjects is 70,000 characters long") were left alone: they describe the one text, not the list.

### IN-09: The worker's `tail` can reject, and then no later request is ever answered

**Files modified:** `apps/website/src/playground/worker.js`
**Commit:** 9cced2d79
**Status:** fixed: requires human verification
**Applied fix:** The chain ends `.catch(postDefect).catch(() => undefined)`: a handler that throws (a `DataCloneError`) is reported as a defect with the request id, and if that post throws too the tail still survives. The misleading "never rejects" comment was rewritten. No test forces the throw: every outcome is plain data today.

### IN-10: The new worker-ordering test passes without the fix

**Files modified:** `apps/website/e2e/worker.spec.ts`
**Commit:** e965828c6
**Applied fix:** The test's comment now says it pins the observable order and baseline, and is not a failing-first proof, because the engine does not yield mid-run on this input.

### IN-11: `[worker-sinks]` is a blocklist of spellings, and its limits are not stated

**Files modified:** `scripts/lib/website-bundle.mjs`
**Commit:** 29a84bdcb
**Applied fix:** A `shortcut:` paragraph in the `WORKER_SINKS` doc comment names what is not followed (aliases, `.constructor`, computed names, tagged templates) and when to upgrade. The optional extra `.constructor` rule was not added.

### IN-12: The colour assertions pass vacuously when the mark is missing

**Files modified:** `apps/website/e2e/assertions.spec.ts`, `apps/website/e2e/tabs.spec.ts`
**Commit:** 3249240f7
**Applied fix:** `expectNoDenyColor` and `expectNotRed` assert `stroke` and `fill` are defined beside the word check. Both Playwright projects pass with it.

### Bundle figure (follow-on to the source changes)

**Files modified:** `scripts/lib/website-bundle.mjs`, `apps/website/DESIGN.md`
**Commit:** 5186a287d
**Applied fix:** The fixes moved the build to 181,384 bytes gzip (14,543 initial, 97,482 editor, 69,359 worker). `PLAYGROUND_MEASURED` and the DESIGN.md sentence were re-recorded together, and `[playground-budget]` reads both as equal. The budget stays 200,000.

## Skipped Issues

### IN-05: `PLAYGROUND_MEASURED` is checked against `DESIGN.md` but never against the build

**File:** `scripts/lib/website-bundle.mjs:280`, `scripts/check-website-claims.mjs:248-255`
**Reason:** skipped: the recorded-and-not-enforced design is deliberate. A tolerance check would have to compare the recorded figure with a live build, and the claims gate does not build; making it do so needs a second build in the gate. The enforced limit is the 200,000-byte budget. The figure was re-recorded in this pass, so the drift the review saw (42 bytes) is closed for now.
**Original issue:** The gate proves `DESIGN.md` equals the constant and fails only on the budget, so the recorded figure can drift from the build while the gate is green.

### IN-08: Two test choices that make results depend on the environment

**File:** `apps/website/e2e/states.spec.ts:723`, `apps/website/test/hostile.test.ts:80-95,235-249`
**Reason:** skipped: the pending-changes link depends on `.changeset/` content, which this pass may not edit, and a test that wrote a changeset would mutate it. The 1,000 ms bound is the stated requirement PLAY-02 (it is in the describe titles) and the house already accepts it; the outcome assertions beside it are strict. Widening it would change the requirement, not the test.
**Original issue:** `test.skip` when no changeset is pending, and an in-process `elapsed < 1000` ms assertion that can flake on a loaded runner.

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
