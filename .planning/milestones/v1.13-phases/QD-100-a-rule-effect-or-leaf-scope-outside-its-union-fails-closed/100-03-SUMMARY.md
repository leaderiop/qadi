---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
plan: 03
subsystem: core
tags: [fail-closed, closed-union, leaf-scope, evaluate, explain, effect-v4]

requires:
  - phase: QD-100 plan 02
    provides: the effect normaliser; the scope RED cases still red
provides:
  - isResourceScoped true for every leaf scope but Any (one line, read by the unedited PortAccess.ts)
  - isHistoryScope and its closed HISTORY_SCOPES table in ScopedLeaf.ts
  - scopeText in Explanation.ts naming an out-of-union scope and the Resource reading
affects: [100-04, 100-05, 100-06]

phase_base: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_before: abbb90dccd39ddae03bbc6f8f135ebe6dd6314eb
plan_head_after: 725dab937d58592080cf3e22af3dcb88bac8d4cd

estimate:
  tokens: 100000
  tasks: 2
actuals:
  tokens: 6000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "one scope test beside the leaf, read by the route, the request id, the missing-id check and the rendering"

key-files:
  created: []
  modified:
    - packages/core/src/ScopedLeaf.ts
    - packages/core/src/Explanation.ts
    - packages/core/test/ClosedUnionReaders.test.ts

key-decisions:
  - "isResourceScoped is `leaf.scope !== \"Any\"`: an out-of-union scope asks the narrower question (Resource) and needs an id. Rejected: a Match/table normaliser, since the single comparison against the one wide member is the whole rule."
  - "isHistoryScope is a separate membership test (typeof string plus Object.hasOwn over a closed table), kept out of isResourceScoped so the walk's scope test stays one comparison; it is read only by explain."
  - "ScopedLeaf.ts types the table through ScopedLeaf['scope'] and imports nothing from the policy module, so no cycle."

requirements-completed: [EFFX-02, EFFX-03, EFFX-04, AX-04]

duration: 10min
completed: 2026-11-27
status: complete
---

# Phase 100 Plan 03: A leaf scope outside its union is Resource Summary

**`isResourceScoped` now answers true for every scope but `"Any"`, so `hasActed`, `hasNotActed` and `hasSignature` with an out-of-union scope are read as their `"Resource"` twins by `evaluate` (scoped read, request id, missing-id check) and by `explain`, which names the written scope, with no edit to `PortAccess.ts`.**

## Accomplishments

- `ScopedLeaf.ts`: `isResourceScoped` is `leaf.scope !== "Any"`; private `HISTORY_SCOPES` table and exported `isHistoryScope` (string check then `Object.hasOwn`, so prototype keys, the empty string, case variants, non-strings and a coercible object are outside). Header and `scopedResourceIdOf`/`requireResourceId` docs state the rule (ADR-QD-213, INV-QD-288).
- `Explanation.ts`: private `scopeText` renders the three scope sentences; an out-of-union scope reads `<narrow> (the scope <verbatim> is outside the closed union and is read as "Resource")` and never throws. The three inline comparisons with `"Any"` are gone.
- `isAnyActedLeaf` (`PortAccess.ts`) equals `!isResourceScoped(leaf)` for every value (agreement table passes), so `toPredicate`'s refusal and `evaluate`'s route share one scope test.
- Tests: every `a leaf scope outside its closed union is Resource` case, the agreement table and the scope twin property in `Predicate.test.ts` pass; a new describe pins `isHistoryScope`'s membership (Symbol, coercible object) and `isResourceScoped` false for `"Any"` only. `pnpm vitest run packages/core` (3121 passed), `pnpm typecheck`, `pnpm lint` (649 files clean, 3 declared switches) and `pnpm circular` pass.

## For ADR-QD-213 (100-05)

- **HasNotActed consequence (T-100-10, accepted):** read as `"Resource"`, an out-of-union `hasNotActed` asks "not on this resource" and may allow where a subject-wide reading would deny. Accepted by the owner's decision (CONTEXT Area 1): decode refuses such a value and `"Resource"` is the reading every other reader already takes.
- **Stale comment:** `packages/core/src/PortAccess.ts` near line 339 says a leaf goes without an id only when its scope is not `"Resource"`; it is now when its scope is `"Any"`. Left unedited (milestone v1.12 owns that file); `git diff f97ff6ce..HEAD -- packages/core/src/PortAccess.ts` is empty.

## Task Commits

1. **Task 1 (tracer): one scope test read by evaluate, the request id, the missing-id check and explain** - `ac50cb5e` (fix)
2. **Task 2: scope rule docs and isHistoryScope membership test** - `725dab93` (test)

## Deviations from Plan

None - plan executed as written. The tracer verify passed end to end before Task 2. One wording tweak: the `isHistoryScope` doc says "the policy module" instead of naming the file, so the acceptance grep for the file name in `ScopedLeaf.ts` is 0.

## Issues Encountered

None. `pnpm spec:verify` stays red until 100-05 adds the CCR-QD-492 row; not run or fixed here.

## Known Stubs

None.

## Threat Flags

None. T-100-07 to T-100-09 mitigated as specified; T-100-10 accepted.

## Self-Check: PASSED

- Files exist: `packages/core/src/ScopedLeaf.ts`, `packages/core/src/Explanation.ts`, `packages/core/test/ClosedUnionReaders.test.ts`
- Commits exist: `ac50cb5e`, `725dab93`
- `PortAccess.ts` has no diff from the phase base
