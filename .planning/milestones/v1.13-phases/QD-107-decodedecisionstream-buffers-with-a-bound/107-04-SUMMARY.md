---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 04
subsystem: testing
tags: [regression, red-evidence, devtools, event-source, sliding-queue]

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 02's core regressions, the base suites
provides:
  - seven devtools regressions red on the base by assertion, two green
  - the fake event source's emit
  - the both-package RED proof: exactly sixteen red
affects: [107-05]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2

plan_head_before: 36f7bfbeed09de9715579c29d641279ae6dee5a7
plan_head_after: 1eedc87e01b5680a71f4adcea85d9fa83fada3b2

tech-stack:
  added: []
  patterns: ["options passed as a const variable so a not-yet-existing option compiles on the base"]

key-files:
  created: []
  modified:
    - packages/devtools/test/model/Source.test.ts
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-RED-EVIDENCE.md

key-decisions:
  - "The lag regressions send frames through the fake's emit after the read, one per yield, so the drain-versus-slide path is the one under test"

requirements-completed: []

duration: 8min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 04: Devtools regressions Summary

**Nine tests under one nested describe pin the adapter's live-lag bound and construction refusal: seven red on the base by assertion, the prelude pin and the acceptance test green, and one reader over both packages shows exactly sixteen red.**

## Commits

- `46805eac` test(107-04): a devtools source hands every live record to a reader that has not pulled them
- `1eedc87e` docs(107-04): record the devtools regressions red on the base

## What the reader printed

- Devtools describe on the base: 7 failed, 2 passed (two on `the reader kept more than capacity live frames`, five on `a bad capacity was not refused at construction`).
- Both packages: `red 16 by-assertion 16 outside 0 unloaded 0 pins 3 accepted 2` (5595 tests, 5579 passed, 16 failed).
- `pnpm typecheck` exits 0 on the test commit; nothing removed from the test file; no id in the added lines; `git diff --stat 329d3a42 -- packages/core/src packages/devtools/src` is empty.

## Deviations from Plan

None - plan executed exactly as written. No existing test expectation moved.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Both commits exist; the test file and `107-RED-EVIDENCE.md` carry the new sections.
