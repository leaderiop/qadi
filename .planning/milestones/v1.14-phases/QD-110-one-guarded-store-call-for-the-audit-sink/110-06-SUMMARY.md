---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 06
subsystem: audit
tags: [audit, circuit-breaker, guarded-store-call, tests, characterisation]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plan 05: the sink states only the order of its three guarded store calls"
provides:
  - "GuardedStoreCall.test.ts holds the deadline matrix, the probe-bound rows, the unclaimed-window rows and the option refusal order"
  - "AuditSinkDeadline.test.ts keeps the sink's 11 ordering, wiring and sink-level cases"
affects: [QD-110 plans 07-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 3043e07a0a42944d257169198848e3527e256c9a
plan_head_after: b62e4f78eb1a4654067c325cf90b027e164803d1

actuals:
  tokens: 12000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a scripted store call (`scripted`) counts the runs the breaker let through, and a noting runner records each answer's tag in completion order"
    - "the unclaimed half-open window is read with a clock whose readings are scripted (observe at the window's start, claim later), as the breaker's own table does"

key-files:
  created: []
  modified:
    - packages/audit/test/GuardedStoreCall.test.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "The unclaimed-window rows script the clock (observe at 10 s, claim at 19.999 s or 20 s) instead of running at a plain test-clock time, because a window nobody observed at 10 s begins at its first observation."
  - "The three held-probe rows over a real port error open their breaker with a defect, so no test builds an audit port error by hand."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 06: The matrix moves Summary

**The 13 deadline-matrix tests (OA-2, approved 2026-12-01) now live in `GuardedStoreCall.test.ts` with their expected values kept under the Failed/Shed/Ok correspondence, `AuditSinkDeadline.test.ts` keeps exactly its 11 ordering cases, and a doubled probe bound fails the three kept-one-deadline rows of both files.**

## Accomplishments

- `GuardedStoreCall.test.ts`: 8 rows of plan 04 plus 13 moved rows, 2 unclaimed-window rows and 5 option rows, 28 in all, every one under `isolatedMetrics` with its own literal expectation. The refusal rows check the order storeCallTimeout, failureThreshold, resetTimeoutMs (each with the option name and `Object.is` on the received value) and that a refused build announces no transition; the sink's defaults and `Duration.infinity` each build an instance that answers `Ok`. No audit port error or layer is built by hand (`new (AuditWriteError|AuditStagingError)(` count 0).
- `AuditSinkDeadline.test.ts`: the 13 moved tests, the describes "a live probe is not abandoned..." and "the probe's bound comes from the sink...", `heldStagingProbe`, and the `Latch` and `AuditStagingError` imports are gone; the 11 kept tests are byte for byte; the header names where the matrix lives. Its report line holds exactly the 11 kept titles, all passing.
- `110-characterisation-audit.mjs` prints `ok AuditSinkDeadline.test.ts (the 13 moved tests only (OA-2))` and no FAIL; the other nine lines are `unchanged` or `ok` as before. The whole audit project is 897 passed, 0 failed. `tsc -p tsconfig.test.json --noEmit` and `node scripts/check-house-style.mjs` (682 files) exit 0.
- `110-RED-EVIDENCE.md` has `## Plan 06: the matrix moves`: OA-2 quoted with its date, the 13-row inventory (base expected, guarded row title, guarded expected, agreement), the kept 11 titles, and the scratch.
- Scratch (doubled probe bound, `probeBound: Duration.times(deadline, 2)`): 6 failed, 52 passed, all `AssertionError`s at the row's own final `deepStrictEqual`: "a claimed window is kept for one deadline, for a write", "... for a stage", "... for a commit" in `GuardedStoreCall.test.ts` (lines 507, 512, 517) and the three "a claimed window of the write|stage|commit breaker is kept for one deadline" rows of `StoreCallOutcomes.characterisation.test.ts` (lines 456, 468, 480). The not-aged-out and no-deadline rows do not discriminate this scratch (a longer bound only lengthens a window kept to the deadline, and infinity doubled is infinity). Undone; `git diff --quiet -- packages/audit/src` exits 0.

## Task Commits

1. Task 1: `c40cf9ed` test(110-06): the guarded store call's own deadline, bound and refusal rows
2. Task 2: `b62e4f78` test(110-06): move the deadline matrix out of the sink test

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The unclaimed-window rows could not run at a plain test-clock time**
- **Found during:** Task 1, first run
- **Issue:** the plan's scene (a failing run at 0, then a run with the clock at 20 s) answered `Ok` and announced Open once, not `Shed` and twice: nothing observes the window at 10 s, so it begins at the first observation, at 20 s. The 19.999 s row passed for the same wrong reason.
- **Fix:** both rows give the run a clock reading 10 s once (the window's start) and then 19 999 or 20 000 ms, the observe-then-claim reading `CircuitBreakerTable.test.ts` uses for its C3 and C4 rows. Expected values are the plan's: `Ok` with Open announced once, `Shed` with Open announced twice.
- **Files modified:** `packages/audit/test/GuardedStoreCall.test.ts`
- **Commit:** `c40cf9ed`

**2. [Rule 3 - Blocking] A refused build's metric is not empty**
- **Found during:** Task 1, first run
- **Issue:** `Metric.value` of a frequency lists its three states with 0 occurrences each, so `occurrences.size` is 3 on a fresh registry.
- **Fix:** the refusal rows assert that no state has a positive count.
- **Commit:** `c40cf9ed`

### Plan adjustments, no change of expected value

- The option rows are five, not four: three refusals and two acceptances (the sink's defaults, and `Duration.infinity`) as separate rows; the guarded file holds 28 rows against the plan's floor of 27.
- The held-probe rows over `AuditWriteError` and `AuditStagingError` (the three kept-one-deadline rows) open their breaker with `Effect.die`, not a typed failure, because a test may not build those errors; the breaker counts both alike. The hung-commit-cause row got its own row (2 s deadline, clock moved by exactly 2 s), because plan 04's timeout row moves the clock 3 s with other options.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/audit/test/GuardedStoreCall.test.ts`, `packages/audit/test/AuditSinkDeadline.test.ts` and the Plan 06 section of `110-RED-EVIDENCE.md` found.
- Commits c40cf9ed and b62e4f78 are ancestors of HEAD; each carries one `Co-Authored-By` trailer; their file lists are exactly the named files.
- `git diff --quiet -- packages/audit/src` exits 0; `reports/` untracked and not staged; `StoreCallOutcomes.characterisation.test.ts` untouched.
