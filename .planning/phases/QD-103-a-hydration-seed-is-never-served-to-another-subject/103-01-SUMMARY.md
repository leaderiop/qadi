---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 01
subsystem: testing
tags: [mutation, stryker, vitest, react, hydration]

requires: []
provides:
  - three reserved spec ids (ADR, CCR, BEH) for the phase
  - the mutation base of SeededQuestion.ts, taken on the untouched tree
  - the floor command for the new rule file SeedStanding.ts
  - the seven render-sequence and lifecycle suites recorded green on the base

affects: [103-02, 103-03, 103-04, 103-05, 103-06, 103-08, 103-09]

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e
ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: b84c3febbbf3abfb6b2c86b7caaf085faab9185e
plan_head_after: 5fe9cabc4644669ae53976b5e89702c332f56734
commits: 2

tech-stack:
  added: []
  patterns: ["phase mutation scorer copied from the previous phase, with a floor command for a new file"]

key-files:
  created:
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation.mjs
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-base.json
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "ids reserved in order ADR, CCR, BEH with scripts/next-id.mjs; no INV reserved (D-17). Later plans read them by position: A = ADR-QD-217, C = CCR-QD-496, B = BEH-QD-845."
  - "Base score of SeededQuestion.ts is 91.94 (5 open mutants), measured with the plan's invocation on an empty `git status --porcelain -- packages`."

requirements-completed: [AX-02, AX-05]

coverage:
  - id: D1
    description: "Mutation base of SeededQuestion.ts recorded at phase_base with a numeric score"
    requirement: AX-05
    verification:
      - kind: other
        ref: "node -e check of 103-mutation-base.json (phase_base, one file entry, numeric score)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Seven render-sequence and lifecycle suites pass on the base (119 tests)"
    requirement: AX-02
    verification:
      - kind: unit
        ref: "pnpm vitest run packages/react/test/{QadiProvider,QadiProvider.lifetime,QadiProvider.seed,Hydration,HydrationRender,RegistryOwner,SeededQuestion}"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-11-28
status: complete
---

# Phase 103 Plan 01: Instruments Summary

**The phase's ids are reserved, the mutation base of `SeededQuestion.ts` is 91.94 at phase_base, and the seven render-sequence and lifecycle suites (119 tests) are recorded green before any `packages/*` edit.**

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e
ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

## Accomplishments

- Reserved ADR-QD-217 (A, the ADR), CCR-QD-496 (C, the CCR row) and BEH-QD-845 (B, the new behaviour), one call per kind in that order; no INV.
- `103-mutation.mjs`: `record base|close`, `compare` and `floor`, copied from the previous phase's scorer with `measure`, the score formula, the dirty-tree guard and `compare` kept verbatim. One group (`SeededQuestion.ts`), a `FLOOR` group over `SeedStanding.ts`, both Stryker invocations in the header.
- Base of `SeededQuestion.ts`: score **91.94**, 5 open mutants (57 killed, 5 survived by Stryker's table), recorded in `103-mutation-base.json` and committed alone (`950babfe`).
- Base suites: `QadiProvider.test.tsx` 19, `QadiProvider.lifetime.test.tsx` 18, `QadiProvider.seed.test.tsx` 5, `Hydration.test.ts` 50, `HydrationRender.test.tsx` 2, `RegistryOwner.test.ts` 16, `SeededQuestion.test.ts` 9; 119 passed, 0 failed (`5fe9cabc`).

## Task Commits

1. Task 1: `950babfe` docs(103-01): record the mutation base
2. Task 2: `5fe9cabc` docs(103-01): the render-sequence and lifecycle suites pass on the base

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - plan arithmetic] Acceptance grep count is 4, not 3**
- **Found during:** Task 1
- **Issue:** `grep -cE 'which === "base"|command === "compare"|command === "floor"'` counts lines. The kept-verbatim record branch holds `which === "base"` on two lines (the command test and the base-only guard), so the count is 4 with all three commands present.
- **Fix:** none needed; the script keeps `measure`, the guard and `compare` verbatim as instructed, and has `record`, `compare` and `floor`. Noted so a later check does not read 4 as a defect.
- **Files modified:** none

**2. [Rule 3 - harness] First Stryker launch did not run**
- **Found during:** Task 1
- **Issue:** my own pre-check (`git check-ignore reports`) exited 1 because the directory is not itself ignored (`reports/*` is), and short-circuited the launch before Stryker started. Nothing ran, nothing changed.
- **Fix:** relaunched the plan's invocation unchanged; it ran once, exit 0.

None otherwise: the plan was executed as written.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `103-mutation.mjs`, `103-mutation-base.json`, `103-RED-EVIDENCE.md`: present.
- `950babfe` and `5fe9cabc` are ancestors of HEAD.
- `git diff --stat b84c3feb..HEAD -- packages` is empty.
