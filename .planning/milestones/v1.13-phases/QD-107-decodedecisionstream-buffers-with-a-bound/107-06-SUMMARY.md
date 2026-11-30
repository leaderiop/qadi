---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 06
subsystem: streaming
tags: [decision-stream, capacity, edge-tests, holdEarly]

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 05's bounded reader (pulled prelude, sliding live queue, holdEarly)
provides:
  - eleven edge rows for the bound and the prelude wait, through decodeDecisionStream
  - six holdEarly unit rows
affects: [107-07, 107-09]

actuals:
  tokens: 2200
  tasks: 2
  commits: 1

plan_head_before: cdb5ffdee33ca0690384e04ef10326c3124c7144
plan_head_after: bdd8d0e3626d0dac445dc5552f3b0ba7eab1c71b

key-files:
  created: []
  modified:
    - packages/core/test/DecisionStream.test.ts

key-decisions:
  - "No source fix was needed: every row passed against plan 05's reader on its first run, so no fix commit exists"

requirements-completed: []

duration: 12min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 06: The bound at its edges Summary

**Seventeen rows pin the reader's bound, its prelude wait and `holdEarly` at every edge the mutation close will probe; all pass against the plan 05 fix with no source change.**

## Commits

- `bdd8d0e3` test(107-06): the decision stream reader's bound at its edges, and the frames it holds while waiting

## Rows added

In the nested describe `the live half is bounded by capacity, the prelude never` (eleven):

1. `exactly capacity live frames are all kept`
2. `capacity plus one live frames: the oldest is dropped`
3. `capacity 1 keeps only the newest live frame`
4. `an absent capacity keeps the newest DEFAULT_LOG_CAPACITY live frames`
5. `a reconnect's synced on the live half takes a slot before it is skipped`
6. `a reconnect's backlog frames arrive live, bounded with the rest`
7. `frames that end before synced: the backlog is absent and the newest capacity frames are live`
8. `synced last in its chunk: the live half is the held messages, then what follows`
9. `a prelude over several chunks is read whole before the live half starts`
10. `synced ends the wait at once: the read completes with the clock unmoved` (no `TestClock.adjust`)
11. `a timeout interrupts only a waiting pull: nothing pulled is lost, and the next frame is live`

In the new top-level describe `holdEarly, the frames held while waiting for synced` (six, `holdEarly` imported from `../src/DecisionStream.ts`, absent from the barrel): under capacity in order; exactly capacity; one over keeps every backlog frame; the oldest message wherever it sits; capacity 1; backlog frames alone never evicted.

## Verification

- `pnpm vitest run packages/core/test/DecisionStream.test.ts`: 51 passed.
- `pnpm typecheck`, `pnpm lint` (house-style clean): pass.
- `pnpm coverage`: exit 0 (statements 99.7%, branches 98.84%, functions 99.65%, lines 99.86%).
- Added lines carry no decision, requirement, plan or spec id; `holdEarly` count in `packages/core/src/index.ts` is 0.

## Deviations from Plan

None - plan executed exactly as written. No existing expectation moved; no source fix.

## Known Stubs

None.

## Self-Check: PASSED

- `packages/core/test/DecisionStream.test.ts` exists and carries the 11 + 6 rows.
- Commit `bdd8d0e3` is an ancestor of HEAD.
