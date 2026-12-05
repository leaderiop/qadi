---
phase: QD-120-data-plane
plan: 05
subsystem: core
tags: [sink-record, span-ids, policy-ref, declared-policies, decisions-route]

requires:
  - phase: QD-120-data-plane
    provides: ADR-QD-234 (record ids and policyRef), BEH-QD-903 and BEH-QD-904 (written by plan 03), wire version 4 optional keys (plan 04)
provides:
  - "decision and obligation records carry the current span's traceId and spanId when the tracer is not the native default"
  - "PolicyCatalog.refOf, policyHashOf, the DeclaredPolicies service, DeclaredPoliciesShape and declaredPolicies(...catalogs)"
  - "sinkEmitter stamps policyRef onto decision records from DeclaredPolicies; decisionsRoute provides its own catalog"
affects: [QD-120 plans 06 to 17, 121-joins, 125-exports]

requirements-completed: [DVDATA-02]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3

plan_head_before: 4c4d9bcf90fdfcfa35113f163e1c197a793eba65
plan_head_after: ed931a93048643bf2e298b8e0d5bcaf07cbafef1

tech-stack:
  added: []
  patterns:
    - "A host-optional service read once beside the sink with Effect.serviceOption; the stamping runs inside the contained Effect.suspend so a throwing host callback is a reported sink failure, not a defect"

key-files:
  created:
    - packages/core/test/RecordIds.test.ts
  modified:
    - packages/core/src/SinkEmit.ts
    - packages/core/src/Lifecycle.ts
    - packages/core/src/Handover.ts
    - packages/core/src/PolicyCatalog.ts
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - packages/core/test/PolicyCatalog.test.ts
    - packages/core/test/PolicyCatalog.tst.ts
    - packages/http/src/DecisionsRoute.ts
    - packages/http/test/DecisionsRoute.test.ts
    - packages/effect-ui/test/DecisionLayer.test.ts

key-decisions:
  - "currentSpanIds skips Tracer.nativeTracer and treats a missing span as undefined through Effect.option, never a defect"
  - "refOf compares canonical key text through a lazily built key-to-ref map; a key two names share is ambiguous and answers none"
  - "withPolicyRef runs inside the sink call's Effect.suspend, so a host refOf that throws is contained and reported like a sink failure"

patterns-established:
  - "The record's span ids and policyRef are stamped at the one emitter and the one projection; no evaluate entry point and no Question carries them"

duration: 25min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 05: Span ids and policyRef on records Summary

**Records now name their span (`traceId`, `spanId`, only under a non-native tracer) and their policy (`policyRef`, only from catalogs the host declares through `DeclaredPolicies`), with `evaluationId` still the one decision id.**

## Accomplishments

- `SinkEmit.ts`: `Stamp` gains optional `traceId`/`spanId`; `currentSpanIds` reads `Effect.tracer`, yields `undefined` for `Tracer.nativeTracer` and for no current span, and `decisionRecordFor`/`obligationRecordFor` copy the ids with conditional spreads. `Lifecycle.ts` reads it inside `decideQuestion` (the `qadi.evaluate` span) and `Handover.ts` inside `discharge` (the `qadi.discharge` span). Nothing is annotated onto a span.
- `PolicyCatalog.ts`: `refOf` (memoized per policy object in a closure `WeakMap`, answering by canonical key text), exported `policyHashOf` (the former private `hashOf`), `DeclaredPolicies` (tag `qadi/DeclaredPolicies`), `DeclaredPoliciesShape`, `declaredPolicies(...catalogs)`. Two names for one policy, an undeclared policy and an unkeyable one answer `Option.none()`; `#00000000` is never returned. Core's barrel and `surface.test.ts` carry the three values and the type.
- `sinkEmitter` reads `DeclaredPolicies` once with `Effect.serviceOption` beside the sink and stamps `policyRef` on decision records (including `Failed` outcomes) before delivery; obligation records are untouched. `decisionsRoute` creates `declaredPolicies(catalog)` once and provides it around `answerDecisions`, overriding a host's own for the route's evaluations only.

## Task Commits

1. **Task 1 (tracer): span ids on records** - `87b3d57d` (feat)
2. **Task 2: refOf, policyHashOf, DeclaredPolicies** - `e126ccd0` (feat)
3. **Task 3: policyRef in the emitter and the decisions route** - `ed931a93` (feat)

## Expectation changes (D-24)

None. The candidate files listed in the plan's table (`Evaluate`, `Handover`, `DecisionStream`, `SubjectSet`, `GuardHealthCheck`, audit and devtools `WhatIf` tests) all passed unchanged: none compares a whole record emitted under a collecting tracer. No existing test expectation was changed.

## Deviations from Plan

**1. [Rule 3 - Blocking] effect-ui test fixtures typed `Pick<PolicyCatalog<never>, "resolve" | "ref">`**
- **Found during:** Task 2 (`pnpm typecheck`).
- **Issue:** adding `refOf` to the `PolicyCatalog` interface made `decisionLayer(catalog, ...)` reject two test fixtures that hand it a two-member `Pick`.
- **Fix:** added `"refOf"` to the `Pick` type in `environment` and in `countingCatalog`, and passed `refOf: catalog.refOf`. A type annotation and a delegating member; no assertion changed.
- **Files modified:** `packages/effect-ui/test/DecisionLayer.test.ts`
- **Commit:** `e126ccd0`

**Total deviations:** 1 auto-fixed (blocking). **Impact:** none on behavior.

## Known limits

- `declaredPolicies` asks each catalog for its ref; a catalog that holds a policy under two names answers none, so another catalog's single ref for that policy stands. Plan text defines the rule over distinct refs, so a name is never picked from within one catalog, but a policy declared twice in one catalog and once in another is named by the other. Revisit if hosts mix catalogs over the same policies.
- Spec rows for the new exports (`spec/overview.md`, gate 13) are plan 17's; `pnpm spec:api` reports `DeclaredPolicies`, `declaredPolicies`, `policyHashOf` and `DeclaredPoliciesShape` until then. It is not part of `pnpm lint`.

## Verification

- Full `pnpm vitest run`: 370 files, 9229 tests pass. `pnpm test:tstyche` (both passes) 105 files pass; `pnpm test:bdd` 605 pass; `pnpm typecheck` clean; `pnpm circular` no cycle; `pnpm lint` exits 0 (house style 744 files clean; the oxlint warnings are pre-existing in `.codex/`).
- Acceptance: `nativeTracer` in `SinkEmit.ts` 2; `annotateCurrentSpan` outside comments 0; `"qadi/DeclaredPolicies"` 1; `export const policyHashOf` 1; `DeclaredPolicies` in `SinkEmit.ts` 5; `declaredPolicies` in `DecisionsRoute.ts` 2.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

Plans 06 onward can read `traceId`, `spanId` and `policyRef` off records; plan 17 adds the overview rows and traceability paths for `RecordIds.test.ts`.

## Threat Flags

None beyond the plan's register. T-120-23 is mitigated by canonical-key comparison, ambiguity answering none and no `00000000` ref (tests "two names", "separately built", "unkeyable"); T-120-24 by `currentSpanIds` skipping the native tracer (test "default tracer: no traceId or spanId key").

## Known Stubs

None.

## Self-Check: PASSED

`packages/core/test/RecordIds.test.ts` exists; commits `87b3d57d`, `e126ccd0` and `ed931a93` are on the branch (`git rev-list --count` from the ledger base is 3); the full gate commands above exit 0.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
