---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 04
subsystem: audit
tags: [audit, circuit-breaker, half-open, probe, effect]

requires:
  - phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
    provides: "105-02: the two RED regressions; 105-03: ADR-QD-158 Rev 1.5"
provides:
  - "a claimed half-open window kept resetTimeoutMillis + probeBoundMillis; an unclaimed one still resetTimeoutMillis"
  - "a claim at or past the unclaimed limit reopens the window and is lost; the caller is refused"
  - "CircuitBreakerOptions.probeBound (required) resolved once through probeBoundMillisOf"
  - "probeBoundOf in AuditDecisionSinkLive: storeCallTimeout x 2 with staging, x 1 without; never an option"
affects: [105-05, 105-06, 105-07, 105-08]

key-files:
  created: []
  modified:
    - packages/audit/src/CircuitBreaker.ts
    - packages/audit/src/AuditDecisionSinkLive.ts
    - packages/audit/test/CircuitBreakerOptions.test.ts
    - packages/audit/test/CircuitBreakerTransition.test.ts
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/CircuitBreaker.test.ts
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-RED-EVIDENCE.md

key-decisions:
  - "probeBoundMillisOf rounds a finite bound up and caps it at Number.MAX_SAFE_INTEGER; a non-finite bound answers one more resetTimeoutMillis."
  - "claimProbe is won only when the state changed and the state it left is HalfOpen, so a lost claim's re-read answers Refused with no write attempted while Open."

requirements-completed: [PROBE-01]

actuals:
  tokens: 14000
  tasks: 3
  commits: 4
plan_head_before: 8e7e864121b070ed37ab00b2db007c7956c5f15e
plan_head_after: 7bab3c1ac07422e44581a0e72395e3c705506535
commits: 4

duration: 20min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 04: The claimed half-open window Summary

A claimed half-open window now lasts as long as its probe can, so a slow but healthy store closes the breaker; a claim at or past the unclaimed limit is lost.

## Commits

- 4820219f `fix(105-04): a claimed half-open window lasts as long as its probe can` (Task 1, tracer)
- 76028863 `docs(105-04): the audit suite passes with the claimed window` (the `## Green` section of `105-RED-EVIDENCE.md`)
- eef29b4f `test(105-04): a claim at the unclaimed limit is lost` (Task 2 RED)
- 7bab3c1a `fix(105-04): a claim at the unclaimed limit reopens the window and is lost` (Task 2 GREEN)

## Green line (Task 1)

```
probe 2 failed 0 unloaded 0 passed 739
```

739 = base 736 + the two regressions + the new sink refusal row. After Task 2 the audit suite is 37 files, 745 tests, all passing (739 + C4-C7 + Table C3-C4). `pnpm typecheck`, `pnpm lint` (house style: 656 files clean) and `pnpm circular` are green.

## Task 2 RED output

Command: `pnpm vitest run packages/audit/test/CircuitBreakerTransition.test.ts packages/audit/test/CircuitBreakerTable.test.ts -t "C[3-7]: a (Claim|claim|positive)"` on the Task 1 source.

```
 x C5: a Claim at the unclaimed limit reopens the window instead, so the claim is lost
 x C6: a positive probe bound does not lengthen an unclaimed window's claim
 x C4 (Table): a claim made at the unclaimed limit, after an observe at the window's start, is lost, and the caller is refused
 Tests  3 failed | 4 passed | 39 skipped (46)
```

C4, C7 and Table C3 passed as expected (behaviour already right). The received value for C5/C6 was the in-place claim, `StateHalfOpen{generation 4, probeClaimed true}` with no announcement.

## Owner question (Task 3)

Not reached (owner question not reached): no test that passed on the phase base failed after either change, so no expectation moved. `CircuitBreaker.test.ts` changed comment lines only (checked against the GREEN commit's diff).

## Deviations from Plan

**1. Evidence commit split from the source commit.** The plan commits the three source/test files and the `## Green` section together, but the section names the commit's short sha, which exists only after the commit. The evidence went into a second `docs(105-04)` commit. No content differs.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or trust boundary; `AuditDecisionSinkOptions` and `packages/audit/src/index.ts` are unchanged, and `StateHalfOpen` has the same three fields.

## Self-Check: PASSED

Files present: `packages/audit/src/CircuitBreaker.ts` (`probeBoundMillisOf`), `packages/audit/src/AuditDecisionSinkLive.ts` (`probeBoundOf`, `probeBound: probeBoundOf(storeCallTimeout, staging)`), the new rows in the three test files. Commits 4820219f, 76028863, eef29b4f, 7bab3c1a are ancestors of HEAD. `git status --short packages/` is empty.
