---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 01
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, measurement, hydration]

requires:
  - phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
    provides: the 111-mutation.mjs scorer and the uncovered-count coverage rule this plan copies
provides:
  - the Stryker base of HydrationEngine.ts, QadiAtoms.ts and SeededQuestion.ts at phase_base
  - the coverage base by covered and total counts, so the close is judged on uncovered counts from the start
  - the public surface base (954 exports) and the structural counter with every expected head value
  - the green base suites, recorded
affects: [QD-112 plans 02 through 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_after: 10131da884c1d3be38bc9384fae6bb86d81ba79c

actuals:
  tokens: 34000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Coverage judged on the uncovered count of each measure, fixed before any edit"
    - "A phase structure counter that cuts a region as the house-style gate cuts it, readable at a revision with --at"

key-files:
  created:
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-mutation.mjs
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-mutation-base.json
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-coverage-base.json
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-surface-base.json
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-structure.mjs
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "No static credit and no re-baseline: compare passes a file at its base score and fails only a strictly lower one"
  - "The structure counter is a separate script with a --expected flag, so the plain output stays one `<key> <value>` line per key"

requirements-completed: []

duration: 12min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 01: Instruments Summary

**Three-file react Stryker and uncovered-count coverage scorer, the base scores (100, 100, 88.16), the 954-export surface and a structure counter, all taken at 2f411048 on an unchanged `packages/` tree.**

## Accomplishments

- `112-mutation.mjs` copies `111-mutation.mjs` with one `react` group over `HydrationEngine.ts`, `QadiAtoms.ts` and `SeededQuestion.ts`, `BASE_ABSENT = []`, `RENAMED = {}`, `FRESH_REQUIRED` of the first two, `FLOOR = 90`, and no `RECLASSIFIED`, `static` command or static credit.
- Mutation base (272 mutants, 662 dry-run tests, no `--ignorePatterns` needed): `HydrationEngine.ts` 100 (open 0, ignored 43), `QadiAtoms.ts` 100 (open 0), `SeededQuestion.ts` 88.16 (open 9, ignored 2). The `SeededQuestion.ts` survivors are the seed precedence ADR-QD-155 names; they are measured, not credited.
- Coverage base: `HydrationEngine.ts` and `QadiAtoms.ts` 100 on every measure, `SeededQuestion.ts` branches 93.33 and 100 elsewhere, react total lines 99.71, branches 98.79, functions 99.24, statements 99.73. Counts are stored, so `coverage compare` judges uncovered counts.
- Surface base after `pnpm build`: 954 exports over 10 entries, equal to Phase 111's close.
- `112-structure.mjs` prints every structural count with its exact pattern; every base value equals the value read at planning, and `--check tokens` exits 0 at the base.
- Base suites all green: react project 50 files and 921 tests, `pnpm test:tstyche` 92 files in each of two passes, `pnpm test:bdd` 34 files and 570 tests, `pnpm typecheck`, house-style (682 files clean). The five files this phase edits pass 43, 21, 11, 8 and 34 tests.

## Task Commits

1. Task 1, mutation scorer and base: `42511493`
2. Task 2, coverage and surface bases: `016497ac`
3. Task 3, structure counter and evidence: `10131da8`

## Deviations from Plan

None - plan executed exactly as written. `git diff 2f411048 -- packages` stayed empty throughout, and nothing under `reports/` was staged.

## Known Stubs

None.

## Threat Flags

None. No file under `packages/` or any config changed, and no package was installed.

## Self-Check: PASSED

- All six plan files exist in the phase directory; the three commits above are ancestors of HEAD.
- `git status --porcelain -- packages` is empty; each commit carries exactly one `Co-Authored-By` trailer.
