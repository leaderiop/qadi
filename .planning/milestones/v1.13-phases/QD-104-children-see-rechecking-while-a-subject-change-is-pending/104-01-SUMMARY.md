---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 01
subsystem: testing
tags: [mutation, stryker, vitest, react, subject-change]

requires: []
provides:
  - three reserved spec ids (ADR, CCR, BEH) for the phase
  - the mutation base of DecisionOutcome.ts, taken on the untouched tree
  - the fresh command that holds the new mapping's lines to no survivor
  - the eleven subject-change suites recorded green on the base

affects: [104-02, 104-03, 104-04, 104-05, 104-06, 104-07, 104-08, 104-09, 104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218, CCR-QD-497, BEH-QD-846

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: d7a18d079b9385b144635070f75edcdc9cb3b7ec
plan_head_after: 9f6d5f42543a9f8dbe79bc83e7efc2ec628a88d2
commits: 2

tech-stack:
  added: []
  patterns: ["phase mutation scorer copied from the previous phase, with a fresh command for lines added to the one mutated file"]

key-files:
  created:
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-mutation.mjs
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-mutation-base.json
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "Ids reserved in the order ADR, CCR, BEH with no INV: A = ADR-QD-218, C = CCR-QD-497, B = BEH-QD-846."
  - "The scorer keeps measure, the score formula, the dirty-tree guard and compare verbatim; floor and gap commands are dropped; fresh is added."

requirements-completed: [AX-02, AX-05]

status: complete
duration: 15min
completed: 2026-11-28
---

# Phase 104 Plan 01: Instruments Summary

**Ids reserved, mutation base of `DecisionOutcome.ts` recorded (score 100, 8 killed, 0 open) and the eleven subject-change suites (144 tests) recorded green on the base, all before any `packages/*` edit.**

## Accomplishments

- Reserved `ADR-QD-218`, `CCR-QD-497`, `BEH-QD-846` with `node scripts/next-id.mjs`, in that order, no INV. Later plans read them by position as A, C, B.
- `104-mutation.mjs`: `record base|close`, `compare` and `fresh`, one group over `DecisionOutcome.ts`. `fresh` reads `phase_base`, takes the added lines from `git diff -U0`, and fails on a Survived or NoCoverage mutant on one, or when no mutant starts on an added line.
- Base measured with `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/DecisionOutcome.ts < /dev/null` on a clean `packages` tree: 8 Killed, 11 Ignored, score 100, exit 0. Nothing else was running (`pgrep -fl 'stryker|vitest'` was empty before the run and before the vitest run); no wait was needed.
- `104-RED-EVIDENCE.md` opens with `phase_base:` and lists the eleven suites with their counts: 144 passed, 0 failed.

## Task Commits

1. Task 1: `7bd27531` docs(104-01): record the mutation base
2. Task 2: `9f6d5f42` docs(104-01): the subject-change suites pass on the base

## Deviations from Plan

None - plan executed exactly as written. One small restructure inside the scorer: `record`'s base/close branch tests `which === "close"` first, so the acceptance grep for `which === "base"|command === "compare"|command === "fresh"` counts 3 lines as the plan states.

## Issues Encountered

None. `git diff --stat d7a18d07 -- packages` is empty. `.planning/STATE.md`, `.planning/config.json` and `.planning/state.json` carry the owner's unrelated local changes and were not staged.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `104-mutation.mjs`, `104-mutation-base.json`, `104-RED-EVIDENCE.md`: present.
- `7bd27531` and `9f6d5f42` are ancestors of HEAD; `git rev-list --count d7a18d07..HEAD` was 2 at write time.
