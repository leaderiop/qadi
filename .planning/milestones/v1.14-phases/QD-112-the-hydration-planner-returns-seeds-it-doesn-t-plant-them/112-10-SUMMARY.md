---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 10
subsystem: measurement
tags: [mutation, coverage, surface, adr, close]

requires:
  - phase: QD-112 plan 01
    provides: the mutation, coverage and surface bases and the scorer 112-mutation.mjs
  - phase: QD-112 plan 09
    provides: the behaviours, invariants and changeset, so the close is taken on the finished tree
provides:
  - 112-mutation-close.json and 112-mutation-fresh.json
  - 112-coverage-close.json and 112-surface-close.json
  - the Plan 10 section of 112-RED-EVIDENCE.md
  - ADR-QD-225 Revision 1.1 with the close tables, and the CCR-QD-505 row naming it
affects: [QD-112 plan 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: 41ddf7b3044a10fc3a09efe03011ce6ffa015c74
plan_head_after: 8326ed09e554a763380b5ee03587f5250120192a

actuals:
  tokens: 9000
  tasks: 3
  commits: 3

key-files:
  created:
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-mutation-close.json
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-mutation-fresh.json
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-coverage-close.json
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-surface-close.json
  modified:
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md
    - spec/decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md
    - spec/README.md

key-decisions:
  - "No test was added and nothing was credited: every measure came back equal to its base, so the close needed no killing test"

requirements-completed: []
status: complete
---

# Phase QD-112 Plan 10: the close Summary

The close measurements equal the plan-01 bases on every measure (mutation, coverage by uncovered counts, surface at 954 exports), and ADR-QD-225 is at Revision 1.1 with the tables.

## Results

| Measure | Base | Close | Verdict |
| ------- | ---- | ----- | ------- |
| Mutation `HydrationEngine.ts` | 100 | 100 (128 detected of 128 valid) | tie, 0 open |
| Mutation `QadiAtoms.ts` | 100 | 100 (24 of 24) | tie, 0 open |
| Mutation `SeededQuestion.ts` | 88.16 | 88.16 (67 of 76) | tie, the same 9 open mutants, not credited |
| Fresh (lines the phase added) | - | `HydrationEngine.ts` 34 lines, 11 mutants, 0 open; `QadiAtoms.ts` 2 lines, 1 mutant, 0 open; `SeededQuestion.ts` 6 lines, 0 mutants | pass |
| Coverage uncovered counts | lines 2, branches 3, functions 2, statements 2 (react total) | the same | pass; total 99.71 / 98.79 / 99.24 / 99.73, floor 90 |
| Surface | 954 exports over 10 entries | equal | no difference |
| D-15 diff (barrel, react manifest, overview, surface test) | - | 0 bytes | empty |

The Stryker run exited 0 (overall 96.05, break threshold 80); the coverage run passed 51 files and 925 tests; `pnpm build`, `pnpm spec:verify:strict` (21 pass, 0 fail, 0 skip), `node scripts/spec-revise.mjs --check` and `node scripts/check-house-style.mjs` all pass. Each run was alone, after a process check that printed nothing.

## Deviations from Plan

None - plan executed as written. Two things to read next to it:

- `112-mutation-close.json` records `close_head` and not `phase_base` (the scorer writes `phase_base` only for the base record), so the acceptance line "`phase_base` equals the base record's" is read as: the base record's `phase_base` is the sha the evidence and ADR quote.
- `stryker.react.mjs` differs from the base in its doc comment only (plan 07 added `HydrationPlanHasNoEffect.test.ts` to the list of covering tests); `mutate`, thresholds and options are unchanged, and it was not edited here.

## Commits

- 9dbf5311 `docs(112-10): record the mutation close`
- bf397a75 `docs(112-10): record the coverage and surface close`
- 8326ed09 `docs(112-10): add the close numbers to ADR-QD-225`

## Known Stubs

None.

## Self-Check: PASSED

The four close records, the evidence section, the ADR at Revision 1.1 and the three commits (each with exactly one trailer) exist.
