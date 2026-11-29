---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 02
subsystem: testing
tags: [audit, circuit-breaker, regression, red, vitest]

requires:
  - phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
    provides: "105-01: phase base, base suite counts"
provides:
  - "a zero probe bound on every breaker a test builds (fixture edit, no assertion moved)"
  - "two failing regressions on the base: the pure transition row and the wired sink row"
  - "the failing text of both, recorded verbatim in 105-RED-EVIDENCE.md"

affects: [105-03, 105-04, 105-05, 105-06, 105-07, 105-08]

key-files:
  created: []
  modified:
    - packages/audit/test/CircuitBreakerTransition.test.ts
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/CircuitBreaker.test.ts
    - packages/audit/test/CircuitBreakerOptions.test.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-RED-EVIDENCE.md

key-decisions:
  - "The sink row makes the probe long by a stage that runs to a 6 s deadline, because the audit doubles have no delayed Ok and a hand-built port layer is refused by the budget; the 3 s-per-call shape is not asserted at the sink (flagged assumption in the plan)."

requirements-completed: [PROBE-01, AX-06, AX-08]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 69c7fa0a
plan_head_after: 4802eaaad11bfd5f71ef1d8ac97eafdba139e057
commits: 3

duration: 12min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 02: Regressions on the base Summary

Every breaker a test builds now carries a zero probe bound, and the defect (a probe still running when its half-open window ages out is abandoned and its late success dropped) is a failing test at both the pure transition and the wired sink, recorded on the unchanged source.

## What was done

- Fixture edit (`9192e3fe`): `OPTIONS` of `CircuitBreaker.test.ts`, `CircuitBreakerTable.test.ts` and `CircuitBreakerOptions.test.ts` gain `probeBound: Duration.zero`; `RULES` of `CircuitBreakerTransition.test.ts` gains `probeBoundMillis: 0`; the four option literals of `CircuitBreaker.test.ts` and the property's `step` literal become spreads. Audit suite 37 files / 736 tests, equal to the base; typecheck exit 0; the diff removes only the allowed lines.
- Regressions (`07b16aa8`), one top-level describe `a live probe is not abandoned at the reset timeout (ADR-QD-158)` in each of `CircuitBreakerTransition.test.ts` and `AuditSinkDeadline.test.ts`. Both fail on the base for the stated reason.
- Evidence (`4802eaaa`): `## Fixture edit` and `## RED` appended to `105-RED-EVIDENCE.md` with the failing text verbatim.

## Failing text on the base

- Pure row: received `[StateOpen gen 5 openedAt 6000, "Open", StateOpen gen 5 openedAt 6000, undefined]`, expected `[the claimed HalfOpen gen 4, undefined, Closed gen 5, "Closed"]`.
- Sink row: only the last outcome differs, received `Skipped/Staged`, expected `Written/Committed`.
- The red check printed `red 2 failed 2 outside 0 unloaded 0 passed 736`.

## Deviations from Plan

None - plan executed exactly as written. (The pure row binds `step(PROBING)` to a local `run` rather than inlining the call; no behaviour difference.)

## Known Stubs

None.

## Self-Check: PASSED

Commits 9192e3fe, 07b16aa8 and 4802eaaa are ancestors of HEAD; `git diff 0cda2bd8..HEAD -- packages/audit/src` is empty; only the five test files changed under `packages/`.
