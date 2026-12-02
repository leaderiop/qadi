---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
fixed_at: 2026-12-01T00:00:00Z
review_path: .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-REVIEW.md
iteration: 1
findings_in_scope: 1
fixed: 1
skipped: 0
status: all_fixed
---

# Phase QD-109: Code Review Fix Report

**Fixed at:** 2026-12-01
**Source review:** .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 1
- Fixed: 1
- Skipped: 0

## Fixed Issues

### WR-01: `packages/devtools/README.md` still says the questions are read "on the same cadence" as the sampling

**Files modified:** `packages/devtools/README.md`
**Commit:** 7c6a6c20
**Applied fix:** The paragraph at line 146 now says the questions are read on their own cadence, `questionsIntervalMillis` (two seconds by default, matching `DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000`), and not on the sampling's `diagnostics.intervalMillis`. The `reading` paragraph now says the reading's `questions` win over the dock's `questions` input, "which the dock then does not read". No code fence was touched.

**Verification** (run in the main checkout; `workflow.use_worktrees` is `false`, so no worktree was created):
- `pnpm exec vitest run --project devtools packages/devtools/test/surface.test.ts`: passed, 2 tests.
- `node scripts/check-doc-examples.mjs`, the gate that walks every package README: 126 blocks compile.
- `node scripts/check-devtools-claims.mjs`: passed.
- `node scripts/check-publish-status.mjs`: passed.
- No script names `devtools/README` literally. The scripts that mention a README were run or checked instead.

## Out of scope

IN-01, IN-02 and IN-03 are Info findings. `fix_scope` is `critical_warning`, so they were not attempted and remain in REVIEW.md.

- IN-01: `questionsIntervalMillis` is not bounded.
- IN-02: the `GatesFeed.ts` module doc omits the precedence and the stopped cadence.
- IN-03: `check-package-install.mjs` hoists a constant to dodge a shadowed name.

---

_Fixed: 2026-12-01_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
