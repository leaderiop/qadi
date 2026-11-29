---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 02
subsystem: testing
tags: [regression, red-evidence, decode-decision-stream, sliding-queue]

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 01's reserved ids, mutation base and green base suites
provides:
  - nine core regressions red on the base by assertion, three pins green
  - the two prelude pins shown red against a scratch sliding-only reader
  - RED (core) and sliding-only sections of 107-RED-EVIDENCE.md
affects: [107-05, 107-06]

actuals:
  tokens: 9000
  tasks: 3
  commits: 2

plan_head_before: aba3197e813ffa384a54a94969c2d5356e7cbc91
plan_head_after: 16a7712ff5a201e9d8a6a3b2a805d6e10ebda8b1

tech-stack:
  added: []
  patterns: ["options passed as a const variable so a not-yet-existing option compiles on the base"]

key-files:
  created: []
  modified:
    - packages/core/test/DecisionStream.test.ts
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-RED-EVIDENCE.md

key-decisions:
  - "Every options object naming capacity is a const variable, so the test commit type-checks on the base"

requirements-completed: []

duration: 12min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 02: Core regressions Summary

**Twelve tests under one nested describe pin the live-lag bound and the capacity check: nine red on the base by assertion, three pins green, and both prelude pins seen red against a sliding-only reader.**

## Commits

- `f4e20b0b` test(107-02): a decision stream reader keeps every live frame it has not pulled
- `16a7712f` docs(107-02): record the core regressions red on the base

## What the reader printed

- Core suite on the base: `red 9 by-assertion 9 outside 0 unloaded 0 pins 3 passed 3468` (3477 tests, 9 failed). Four fail on `the reader kept more than capacity live frames`, five on `a bad capacity was not refused at the call`.
- `pnpm typecheck` exits 0 on the test commit; nothing removed from the test file; no id in the added lines; `git diff --stat 329d3a42 -- packages/core/src packages/devtools` is empty.

## Sliding-only run (scratch, never committed)

- `AssertionError: the backlog was truncated: expected [] to deeply equal [ 'b1', 'b2', 'b3', 'b4', 'b5' ]`
- `AssertionError: synced was evicted: the backlog is absent: expected false to be true`

The report read `failed 2 truncated 1 evicted 1`. The source was restored with `git checkout -- packages/core/src/DecisionStream.ts`; `git status --porcelain -- packages` printed nothing.

## Deviations from Plan

None - plan executed exactly as written. The one detail the plan did not state: in the sliding-only run the first pin's backlog is present and empty (the one-chunk offer drops the oldest `k + 1` frames, here all five backlog frames), which still reads as `the backlog was truncated`.

## Known Stubs

None.

## Self-Check: PASSED

- Commits `f4e20b0b` and `16a7712f` exist and are ancestors of HEAD; `107-RED-EVIDENCE.md` holds both new sections; the nested describe exists in `DecisionStream.test.ts`.
