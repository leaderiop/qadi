---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 11
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, close]
requires: ["109-01", "109-10"]
provides:
  - "109-mutation-close.json, 109-mutation-fresh.json, 109-coverage-close.json, 109-surface-close.json"
  - "ADR-QD-222 Consequences with the close scores and coverage"
affects: [109-12]
status: complete
plan_head_before: 3a317ad3
plan_head_after: 9e6b6813
actuals:
  tokens: 16000
  tasks: 2
  commits: 4
key-files:
  created:
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-mutation-close.json
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-mutation-fresh.json
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-coverage-close.json
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-surface-close.json
  modified:
    - packages/devtools/test/model/GatesFeed.supplied.test.ts
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
    - spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md
    - spec/README.md
key-decisions:
  - "The one close survivor was closed with a sleep-counting test, not an equivalent entry"
requirements-completed: []
duration: 25min
completed: 2026-12-01
---

# Phase 109 Plan 11: The close Summary

Mutation, coverage and surface closes for the phase: all three model files score 100 (equal to base) after one added test, coverage equals base on the four files, and the public surface moved by exactly `DEFAULT_QUESTIONS_INTERVAL_MILLIS`.

## Results

- Mutation (base invocation, alone): `Gates.ts` 100, `GatesFeed.ts` 100, `DockModel.ts` 100. `compare` exit 0, `fresh` exit 0 (mutants on added lines: 9, 32, 3; none open). No equivalent entry written.
- Coverage (path-selected command from the `109-mutation.mjs` header, 2196 tests): lines and branches 100 on all four files, `GatesFeed.ts` functions 96 as at base. `coverage compare` exit 0.
- Surface: `ADDED @qadi/devtools DEFAULT_QUESTIONS_INTERVAL_MILLIS (value)`, 1 difference, nothing removed or re-kinded.
- ADR-QD-222 revised to 1.1 with the close in its Consequences; `spec/README.md` CCR-QD-502 row names it (README 1.480). `spec-revise --check` and `pnpm spec:verify` pass.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] First close left one survivor in `GatesFeed.ts` (99.31)**
- **Found during:** Task 1
- **Issue:** `ConditionalExpression` -> `false` at line 288, on `now.supplied !== undefined` in `cadence`'s stop condition: a supplied list beside a thunk forked an idle poll and no test saw it.
- **Fix:** two rows in `GatesFeed.supplied.test.ts`. The first ("a tick that finds the thunk's list unchanged reads no registry…") came from misreading the line and did not kill the mutant; it pins `tick`'s early return and was kept. The second ("a supplied list leaves no pending sleep…") counts sleeps pending on the clock, as T9 does, and killed it. Close re-taken.
- **Files modified:** `packages/devtools/test/model/GatesFeed.supplied.test.ts`
- **Commits:** d937e792, 2224e632

## Notes

- Other vitest processes were running during the third Stryker run, from another project (`awthaq`); none from this repo (checked by path). The result was 100 either way.
- No Stryker, vitest or base-record file was edited.

## Known Stubs

None.

## Self-Check: PASSED

Close records exist; commits d937e792, 2224e632, 270ed4bd and 9e6b6813 are ancestors of HEAD.
