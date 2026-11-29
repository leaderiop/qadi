---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 05
subsystem: audit
tags: [audit, circuit-breaker, boundary-tests, duration-infinity]

requires:
  - phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
    provides: "105-04: probeBoundMillisOf, probeBoundOf and the claimed window"
provides:
  - "exact-boundary rows, one millisecond either side of every limit, at the pure, the wired and the sink level"
  - "the Duration.infinity fallback stated as a row at each level"
  - "a second generated property over the whole age-out and claim rule"
  - "probeBoundMillisOf and probeBoundOf tabled"
affects: [105-06, 105-07, 105-08]

key-files:
  created: []
  modified:
    - packages/audit/test/CircuitBreakerTransition.test.ts
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/AuditSinkDeadline.test.ts

key-decisions:
  - "Every new row passed on first run against the 105-04 source, so no source changed and no expected value moved."

requirements-completed: [PROBE-02]

actuals:
  tokens: 14000
  tasks: 3
  commits: 4
plan_head_before: 1a6f28133d61bf25122704ecc6b5caf8ed1cac4e
plan_head_after: 6f98cdd50f39ade97c7bf70178fa4e3555d5f79a
commits: 4

duration: 15min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 05: Exact-boundary rows Summary

Every limit the half-open rule introduces is now pinned one millisecond either side at the level it lives, with `Duration.infinity` as one more cooldown and both bound resolutions tabled.

## Commits

- 7b679261 `test(105-05): a half-open window ages out at its own limit, one millisecond either side` (Task 1)
- bac1414f `test(105-05): a claimed window is kept for its probe's bound, through the adapter` (Task 2)
- 691b2251 `test(105-05): the adapter rows take their clock steps as durations` (Task 2 follow-up: `TestClock.adjust` takes a `Duration.Input`, and a plain `string` parameter failed `pnpm typecheck`)
- 6f98cdd5 `test(105-05): the probe's bound counts its store calls, and no deadline is one more cooldown` (Task 3)

## Passed counts

| Describe | File | Passed |
| -------- | ---- | ------ |
| `a half-open window ages out at its own limit (ADR-QD-158)` (O6-O11, H1, PROPERTY) | `CircuitBreakerTransition.test.ts` | 8 |
| `probeBoundMillisOf resolves a probe bound once (ADR-QD-158)` | `CircuitBreakerTransition.test.ts` | 1 |
| `a claimed window is kept for its probe's bound, through the adapter (ADR-QD-158)` | `CircuitBreakerTable.test.ts` | 3 |
| `the probe's bound comes from the sink (ADR-QD-158)` | `AuditSinkDeadline.test.ts` | 3 |

Audit suite: 37 files, 760 tests, all passing (745 + 15). `pnpm typecheck` and `pnpm lint` (house style: 656 files clean) are green.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Task 2 helper typed its clock step as `string`**
- **Found during:** Task 3 verify (`pnpm typecheck`)
- **Issue:** `TestClock.adjust` takes a `Duration.Input`; a `string` parameter does not satisfy the template-literal input type.
- **Fix:** the helper takes a `Duration.Duration` and the two rows pass `Duration.millis(13_999)` / `Duration.millis(19_999)`.
- **Files modified:** `packages/audit/test/CircuitBreakerTable.test.ts`
- **Commit:** 691b2251

Otherwise the plan executed as written. The Task 3 commit also replaced two import lines in `AuditSinkDeadline.test.ts` (adding `probeBoundOf` and `AuditStagingPort`), which the plan requires and which is not an existing test change.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- the four commits are ancestors of HEAD; the three test files exist with their describes (4 top-level describes added)
- `git diff --name-only $PHASE_BASE..HEAD -- packages/audit/src` lists only `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts`
- no added test line carries a decision, requirement, plan or phase id, a hand-built audit port layer or a `qadi_` literal
