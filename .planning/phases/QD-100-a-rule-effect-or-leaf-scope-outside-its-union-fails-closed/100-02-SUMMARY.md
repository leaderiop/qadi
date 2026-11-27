---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
plan: 02
subsystem: core
tags: [fail-closed, closed-union, rule-effect, evaluate, toPredicate, explain, effect-v4]

requires:
  - phase: QD-100 plan 01
    provides: the RED regressions in ClosedUnionReaders.test.ts, the twin properties, the devtools regressions
provides:
  - isRuleEffect and effectiveEffect beside RuleEffect in Policy.ts
  - the walk, toPredicate and explain reading an out-of-union rule effect as Deny
  - AlignedNode.effect carrying the evaluated effect, so devtools Inspect and PolicyTree need no edit
  - effectiveEffect public in @qadi/core, listed in surface.test.ts and spec/overview.md
affects: [100-03, 100-04, 100-05, 100-06]

phase_base: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_before: bb4aafb1
plan_head_after: de7036a420abf6ea0a234af50bc4fd5049ba0442

estimate:
  tokens: 110000
  tasks: 2
actuals:
  tokens: 14000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "one normaliser beside the union, read by every interpreter (isRuleEffect / effectiveEffect mirror isCombining / effectiveCombining)"

key-files:
  created: []
  modified:
    - packages/core/src/Policy.ts
    - packages/core/src/Walk.ts
    - packages/core/src/Predicate.ts
    - packages/core/src/Explanation.ts
    - packages/core/src/index.ts
    - packages/core/test/ClosedUnionReaders.test.ts
    - packages/core/test/surface.test.ts
    - spec/overview.md

key-decisions:
  - "effectiveEffect is `effect === \"Permit\" ? \"Permit\" : \"Deny\"` with no table; isRuleEffect uses an Object.hasOwn table. Rejected: Schema.is(RuleEffect) on the walk (see AX-03 below)."
  - "effectiveEffect is public and isRuleEffect package-private, because devtools reads effects but never combining or membership."
  - "The rendering reads `[0] deny (the effect \"Xor\" is outside the closed union and is evaluated as Deny) when ...`, the wording ClosedUnionReaders.test.ts pins; the fallback member is read from effectiveEffect, not restated."
  - "foldAligned maps a row through a small block body (`const row = ...`) instead of a nested conditional, so no `!` or `as` is needed for the possibly absent row."

patterns-established:
  - "AlignedNode.effect is the evaluated effect; the written value stays on Row.effect where the rendering names it"

requirements-completed: [EFFX-02, EFFX-03, EFFX-04, AX-03, AX-04, AX-07]

duration: 15min
completed: 2026-11-27
status: complete
---

# Phase 100 Plan 02: A rule effect outside its union is a Deny Summary

**One `effectiveEffect` beside `RuleEffect` is read by the walk's two comparisons, `toPredicate`'s plan, `explain`'s rendering and `foldAligned`, so an in-process rule effect outside the union decides, translates, renders and aligns as Deny.**

## Accomplishments

- `Policy.ts`: private `RULE_EFFECTS` table, `isRuleEffect` (string plus `Object.hasOwn`) and `effectiveEffect` directly after `RuleEffect`.
- `Walk.ts`: `step`'s decisive test and the deciding branch read `effectiveEffect` (one import, two comparisons, one comment line). `evaluateRules` stays `Effect.fnUntraced`; the `fnUntraced` count is 8, as at the phase base.
- `Predicate.ts`: the `Rules` arm pushes `effect: effectiveEffect(rule.effect)`, so `formulaFor` and the `RuleTable` stop test only see `Permit` or `Deny`.
- `Explanation.ts`: private `effectText` names an out-of-union effect verbatim with what it is evaluated as and lower-cases only after `isRuleEffect`; the `Table` arm uses it. `foldAligned` gives each row position `effectiveEffect` of its written effect and `AlignedNode.effect` is `RuleEffect | undefined`. `Row.effect` keeps the written value.
- `effectiveEffect` is in the barrel's `./Policy.ts` value group, in `surface.test.ts` and in `spec/overview.md` (revision 1.148 to 1.149). `isRuleEffect` is not exported from the barrel.
- Tests: every effect case in `ClosedUnionReaders.test.ts` passes (91 tests under `a rule effect outside`), plus the new describe for `isRuleEffect` and `effectiveEffect` (`Symbol("Permit")`, an object whose `toString` returns `"Permit"`, case variants, prototype keys). The effect twin and row-by-row properties pass. The devtools `inspect`, `PolicyTree` and `remedyEdits` tests pass with no devtools edit. Full `packages/core` and `packages/devtools` runs: 5078 passed, scope cases excluded (100-03).

## AX-03 record (Effect-native check)

`Schema.is` (`node_modules/effect/src/Schema.ts:1461`) was considered for the membership test and rejected: the walk would run it per row per evaluation, and the decided rule is a fail-closed comparison against one literal, not membership. No module in effect 4.1.2 normalises a literal toward a fail-closed member. Membership uses the house's own `Object.hasOwn` table idiom (`ShortCircuit.ts:76` `isCombining`, `FieldLattice.ts:375` `isFieldStrategy`).

## Task Commits

1. **Task 1 (tracer): the normaliser read by evaluate, toPredicate and explain** - `5f0b9db4` (fix)
2. **Task 2: aligned tree and public export** - `de7036a4` (feat)

## Deviations from Plan

None - plan executed as written. The tracer gate (re-run of `<verify>` end to end) passed before Task 2.

## Issues Encountered

None. `pnpm typecheck`, `pnpm lint` (house style: 649 files clean, 3 declared switches) and `pnpm spec:api` (944 exports documented) pass; `spec-revise --check` passes. `pnpm spec:verify` is expected to stay red until 100-05 adds the CCR-QD-492 row; it was not run or fixed here.

## Known Stubs

None.

## Threat Flags

None. T-100-03 to T-100-06 are mitigated as the plan's register specifies.

## Next Phase Readiness

100-03 can take the leaf-scope cases (`-t "is Resource|is one test"`). The devtools `Remedies.ts` reader (D-08) is untouched here and still compares the raw effect; its regression passes only as a pin, and its change belongs to the plan the roadmap assigns it.

## Self-Check: PASSED

- Files exist: `packages/core/src/Policy.ts`, `Walk.ts`, `Predicate.ts`, `Explanation.ts`, `index.ts`, `packages/core/test/ClosedUnionReaders.test.ts`, `surface.test.ts`, `spec/overview.md`
- Commits exist: `5f0b9db4`, `de7036a4`
- `git diff --stat f97ff6ce..HEAD -- packages/core/src/PortAccess.ts` is empty
