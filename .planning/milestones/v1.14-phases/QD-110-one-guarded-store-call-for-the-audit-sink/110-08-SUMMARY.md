---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 08
subsystem: audit
tags: [audit, circuit-breaker, permit, type-pin]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plan 07: the guarded store call is the one place that takes a permit; the gate counts the breaker's construction"
provides:
  - "Admitted { attempt }: the permit the breaker hands out carries only its attempt, pinned by a type test seen RED first"
  - "a module-private Admission (permit, probe, generation) that admit builds and withPermit reads for its span annotation and its release"
affects: [QD-110 plans 09-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 55b0635eaf2592aafa562ac8a90df0f871cbcdac
plan_head_after: 0c5c5f53ce4b04eef95fcfa39ecd16ecc2207e62

actuals:
  tokens: 6000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "bookkeeping a guard needs but a caller must not read lives in a module-private record beside the value handed out"

key-files:
  created:
    - packages/audit/test/CircuitBreaker.tst.ts
  modified:
    - packages/audit/src/CircuitBreaker.ts
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "The refused admission carries the resolved generation rather than a placeholder: it is read only for a probe, and a real value keeps Admission free of an optional field."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 08: The permit shrinks Summary

**The breaker's handed permit is `Admitted { attempt }`; the probe flag and the window's generation live in a module-private admission record that `withPermit` reads, so no caller can see or forge what guards a probe's release.**

## Accomplishments

- `packages/audit/test/CircuitBreaker.tst.ts`: one test, `toHaveProperty("attempt")` and the two negations for `probe` and `generation`. Run first on the unshrunk breaker it failed both negations, in both tstyche passes, and nothing else (`Type 'Admitted' has property 'probe'.` at line 11, `... 'generation'.` at line 12; the positive line passed). Green after the shrink: 92 files, 1108 assertions, both passes. It carries no negative callable or constructable pin, so no budget row moved.
- `packages/audit/src/CircuitBreaker.ts`: `Admitted` keeps only `attempt`; `admit` answers an `Admission`; `withPermit` annotates `qadi.audit.permit` and `qadi.audit.probe` from it and releases with `admission.probe && Exit.isFailure(exit)`. Span name, signature and attribute names and values are unchanged. `probeBound`'s doc names the guarded store call and its own checked deadline as the one production source, and a breaker built in a test as passing its own bound.
- The frozen-declaration check printed `frozen` (`step`, `Rules`, `probeBoundMillisOf`, `State` and its classes, the events, `Transition`, the three metrics, `announceTransition`, `Refused`, `ENTER`, `decide`, each byte-identical to the base).
- `pnpm typecheck`, house style (682 files clean) and the characterisation audit (no FAIL, no new allowance) pass. The audit project: 897 passed, 0 failed; the four breaker files' passing counts equal the base's (22, 28, 40, 37).

## Discrimination (`110-RED-EVIDENCE.md`, Plan 08)

Each failure is an `AssertionError` inside the named row; both scratches were undone with `git checkout -- packages/audit/src/CircuitBreaker.ts` and `git diff --quiet -- packages` exits 0.

- (i) `qadi.audit.probe` always `false`: 13 failed. The race row ("ten concurrent callers racing a fresh half-open window yield exactly one probe", `expected +0 to equal 1`), three other `CircuitBreaker.test.ts` rows, and nine `CircuitBreakerTable.test.ts` rows (O3, O5, F3, F4, C1, C3, R1, and the two ADR-QD-158 window rows), each `expected { probe: false, ... } to deeply equal { probe: true, ... }`.
- (ii) release arm always `Effect.void`: 5 failed. "withPermit releases an unsettled probe when use is interrupted anywhere", "a released probe announces exactly one more Open transition", "the probe claim resets on the next half-open window ...", BRKR-04 R1, and `GuardedStoreCall.test.ts`'s "a caller interrupting a half-open probe releases the claim, so a later run is the probe".

## Task Commits

1. Task 1: `6e549dd2` refactor(110-08): the breaker hands out a permit that carries only its attempt
2. Task 2: `0c5c5f53` docs(110-08): record the permit shrink's RED run and discrimination

## Deviations from Plan

**1. [Planner-declared, outside D-17's literal list] Module header sentence** - the header named `AuditDecisionSinkLive.ts` as the file that constructs the breaker, false since plan 05. It names `GuardedStoreCall.ts` now, constructing it when the sink's layer is built. No fixed declaration changed; recorded in the evidence. Otherwise none: the plan ran as written.

## Authentication Gates

None.

## Known Stubs

None.

## Threat Flags

None. T-110-16 and T-110-17 are mitigated as planned: the permit's two fields are gone and refused by the pin, and scratch (ii) shows the release rows fail without the admission record's read.

## Self-Check: PASSED

`CircuitBreaker.tst.ts` and `110-08-SUMMARY.md` exist; commits `6e549dd2` and `0c5c5f53` are ancestors of HEAD; `git diff --quiet -- packages` exits 0.
