---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 05
subsystem: react
tags: [hydration, seed, react, tests, mutation]

requires:
  - phase: QD-103
    provides: "plan 04's SeedStanding.ts and its one caller in SeededQuestion.ts"
provides:
  - "SeedStanding.test.ts: 30 table rows, a case row and a once-spent property, render-free"
  - "a per-registry guard in SeededQuestion.test.ts"
  - "SeedStanding.ts in stryker.react.mjs's mutate list"

affects: [103-06, 103-07, 103-08, 103-09]

ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: 747be75b30d3f2226f03eb41d81cbd44cd55631f
plan_head_after: 0055d9d2a11241b2a3ba9470861615d18f619352
commits: 2

tech-stack:
  added: []
  patterns: ["a literal table of expected cells beside a pure step function, never derived from it"]

key-files:
  created:
    - packages/react/test/SeedStanding.test.ts
  modified:
    - packages/react/test/SeededQuestion.test.ts
    - stryker.react.mjs

key-decisions:
  - "The table rows are written out from the rule's table and its no-seed rule, not computed by stepSeed."
  - "SeededQuestion.ts stays out of the permanent mutate list; the deciding now lives in SeedStanding.ts."

requirements-completed: [SEED-02, SEED-03, AX-05]

duration: 8min
completed: 2026-11-28
status: complete
---

# Phase QD-103 Plan 05: Pin the seed's standing rule Summary

Every cell of the seed spend rule is now a test row, a property shows a spent seed never returns, and `SeedStanding.ts` is under the react mutation gate.

## What was done

- `packages/react/test/SeedStanding.test.ts` (new, render-free): 30 table rows (18 with a seed: 3 standings by subject `undefined`, `x`, `y` by answered yes or no; 12 with no seed: 3 standings by subject `undefined` or `x` by answered), one case row (`X` against `x` from `Held` is another subject), and a fast-check property (200 runs) that after the first `Spent` step every later step is `Spent` with no announcement. 32 tests in the file.
- `packages/react/test/SeededQuestion.test.ts`: one describe added, `a seed's standing is kept per registry`; two registries over one question, set `y` in the first, the first reads no seed and the second still reads the seed. No existing line changed (additions only). Both files together report 50 passed.
- `stryker.react.mjs`: `SeedStanding.ts` appended to `mutate` (seven files, `SeededQuestion.ts` not added), its header gains the seed standing in the opening list, the one-place-a-seed-is-spent sentence and `SeedStanding.test.ts` among the covering tests. Only header comment lines were replaced; no other key moved.

## Rows that disagreed with the code

None. All 30 rows and the case row passed on first run against `stepSeed`; no fix to `SeedStanding.ts` was needed.

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- `pnpm vitest run packages/react/test/SeedStanding.test.ts packages/react/test/SeededQuestion.test.ts`: 2 files, 50 tests passed.
- `node scripts/check-house-style.mjs`: clean. `tsc -p tsconfig.test.json`: no diagnostics for the two test files.
- The mutate-list check from the plan prints `mutate ok 7`. Acceptance greps: 2 and 5 describes, one `numRuns: 200`, additions only in the test commit, no plan or decision ids in added lines of either commit or the config diff.
- Stryker was not run here: the mutation floor is measured at the phase close.

## Known Stubs

None.

## Threat Flags

None.

## Commits

- `d07d09fe` test(103-05): every cell of the seed's standing, and a spent seed never comes back
- `0055d9d2` chore(103-05): mutate the seed's standing in the react gate

## Self-Check: PASSED
