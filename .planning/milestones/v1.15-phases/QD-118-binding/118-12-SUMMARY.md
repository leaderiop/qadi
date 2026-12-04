---
phase: QD-118-binding
plan: 12
subsystem: effect-ui-reading
tags: [effect-ui, readers, gate, outcomeOf, stale-allow, obligations, type-pins]
requires:
  - phase: QD-118
    provides: plan 07's SubjectState and qadiReads, plan 11's decision entry, core's outcomeOf
provides:
  - "gate(result, arms, subject): the arm a decision result selects, through outcomeOf with the subject state's key; GateArms and DeniedOutcome"
  - "isAllowed(result, subject): true only for an allow with no binding obligation"
  - "visibleOf(result, subject) and isVisible(result, field, subject)"
  - "the Play proof that no frame shows A's allow after SetSubject(B)"
affects: [page-state plan, Can and Cannot plan, hydration plan, EUI-08]

plan_head_before: 6fff18a6364e40450f55b4a725879aec62d5dc0a
plan_head_after: eb51c9213b0a67a8084dff530bf5a85c1a7879b9
actuals:
  tokens: 115000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A generic result over a closed tagged union: a hoisted Match.tagsExhaustive whose arms return a generic function of the caller's arms (the foldMatcherCases shape), because Match's Unify cannot state a generic V"
    - "One module-private read per reader family: an undefined subject state is Pending, else core's outcomeOf with the state's key"

key-files:
  created:
    - packages/effect-ui/src/Reading.ts
    - packages/effect-ui/test/Reading.test.ts
    - packages/effect-ui/test/Reading.play.test.ts
    - packages/effect-ui/test/Reading.tst.ts
  modified:
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/effect-ui-binding.md

key-decisions:
  - "gate is generic only in V and fixed to DecisionResult<DecisionUnavailable>; the denied arm receives DeniedOutcome, the closed union of the Denied, Failed and Allowed outcomes it can stand in for"
  - "An undefined subject state reads Pending in every reader whatever the result holds (BEH-QD-893's literal requirement), by one module-private read that returns DecisionOutcome.Pending() instead of calling outcomeOf without a key"
  - "visibleOf and isVisible read an obligated allow as Allowed, as the spec and useProjected do; only gate and isAllowed treat a binding obligation as not-a-plain-allow"
  - "undefined from visibleOf means both 'not allowed' and 'an allow that names no restriction'; isVisible is the unambiguous reader"

requirements-completed: []

coverage:
  - id: D1
    description: "A component gating on its decision across SetSubject(B): the recorded frames are pending, A's allow, pending, denied, and none after the switch shows A's allow"
    requirement: EUI-08
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/Reading.play.test.ts#no frame shows A's allow after SetSubject(B)"
        status: pass
    human_judgment: false
  - id: D2
    description: "gate's table: every outcome (first ask, re-check, allow, advisory-only allow, obligated allow, denial, failure) against every set of optional arms present and absent"
    requirement: EUI-08
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Reading.test.ts (describe: gate: every outcome against every arm present and absent, 28 rows)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A waiting seed reads as its verdict for its own key and pending for another or none; an undefined subject reads pending in gate, isAllowed, visibleOf and isVisible"
    requirement: EUI-08
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Reading.test.ts (describes: a waiting seed is read for its own subject key; an unknown subject reads pending in every reader)"
        status: pass
    human_judgment: false
  - id: D4
    description: "isAllowed is false for an obligated allow; visibleOf is the allow's visibleFields and undefined otherwise; isVisible is false outside Allowed"
    requirement: EUI-08
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Reading.test.ts (describes: isAllowed, visibility)"
        status: pass
    human_judgment: false
  - id: D5
    description: "gate cannot be written without allowed, and every reader's last parameter is SubjectState"
    requirement: EUI-08
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/effect-ui/test/Reading.tst.ts (both passes); the negative pin shown to fail when allowed is made optional"
        status: pass
    human_judgment: false
  - id: D6
    description: "Records: BEH-QD-893 as built, overview rows, traceability and CCR-QD-511 rows, the NOT_CALLABLE_PIN_BUDGET row and AGENTS.md section 6 row, the changeset"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; verify-traceability.sh --strict (21 PASS, 0 FAIL); pnpm spec:api; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 12: The readers Summary

**`gate`, `isAllowed`, `visibleOf` and `isVisible` read a decision result only through core's `outcomeOf` with the subject state's key as their last parameter (an unknown subject reads `Pending`); `gate` picks its arm by one closed table in which a failure is never an allow and an obligated allow is never a plain one, and a Play test records every frame across `SetSubject(B)` and finds none showing A's allow.**

## Performance

- **Duration:** 17 min (approximate; started 2026-12-03T12:41Z)
- **Completed:** 2026-12-03T12:58:39Z
- **Tasks:** 3
- **Files:** 4 created, 9 modified

## Final signatures

```ts
// packages/effect-ui/src/Reading.ts
export type DeniedOutcome = Extract<
  DecisionOutcome<DecisionUnavailable>,
  { readonly _tag: "Denied" | "Failed" | "Allowed" }
>;

export interface GateArms<V> {
  readonly allowed: (decision: Allow | SeededAllow) => V;          // required
  readonly denied?: (outcome: DeniedOutcome) => V;
  readonly obligated?: (decision: Allow | SeededAllow) => V;
  readonly pending?: () => V;
  readonly failed?: (cause: Cause.Cause<DecisionUnavailable>) => V;
}

export const gate: <V>(
  result: DecisionResult<DecisionUnavailable>,
  arms: GateArms<V>,
  subject: SubjectState,
) => V | undefined;
export const isAllowed: (result: DecisionResult<DecisionUnavailable>, subject: SubjectState) => boolean;
export const visibleOf: (result: DecisionResult<DecisionUnavailable>, subject: SubjectState) => ReadonlyArray<string> | undefined;
export const isVisible: (result: DecisionResult<DecisionUnavailable>, field: string, subject: SubjectState) => boolean;
```

The `denied` arm's fallback payload is `DeniedOutcome`, a closed union of three: a `Denied` outcome (its decision), a `Failed` outcome with no `failed` arm (its cause) and an `Allowed` outcome with a binding obligation and no `obligated` arm (its decision). The caller tells them apart by `_tag`. This records the plan's assumption.

## Budget row

`NOT_CALLABLE_PIN_BUDGET` (`scripts/check-house-style.mjs`) and AGENTS.md section 6, the owner-approved new-package rows only:

```
"packages/effect-ui/test/Reading.tst.ts": { callable: 1, constructable: 0 },
| `packages/effect-ui/test/Reading.tst.ts` | 1 | 0 | `gate` requires `allowed`: plain return |
```

`DECISION_READ_BUDGET` is unchanged: `Reading.ts` holds no `waiting`, `previousSuccess` or `AsyncResult.` token (`grep -c` prints 0) and `outcomeOf(` appears once.

## Task Commits

1. **Task 1 (tracer): gate, and no frame shows a stale allow across a subject switch** - `ed8a9388` (feat)
2. **Task 2: the gate table and the visibility readers** - `66f4d210` (feat)
3. **Task 3: record the readers** - `eb51c921` (docs)

Trailer check printed `1` after each. Tracer gate: Task 1's two effect-ui test files, `pnpm typecheck`, `check-house-style.mjs` and `pnpm spec:api` passed before Task 2 started.

## Evidence

`pnpm check:pr` last lines (`reports/118-12-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout, so a single run):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`spec-revise --check` passes; `verify-traceability.sh --strict` 21 PASS, 0 FAIL. Acceptance greps: `outcomeOf(` in `Reading.ts` 1; raw read tokens 0; `Reading.tst.ts` in the house-style script 1 and in AGENTS.md 1; `advisory` in `Reading.test.ts` 6; `Reading.play.test.ts` in `spec/traceability.md` 4. `pnpm-lock.yaml` is untouched: nothing was installed.

The Play test's frames, read from the host: `pending`, `allowed:<A's key>`, `pending` (B's answer held by `TestClock`, A's allow already gone through `dropPrevious`), `denied`. The test asserts that sequence and that no frame after the switch contains `allowed:`.

Negative-pin check: with `GateArms.allowed` made optional, the `gate requires the allowed arm` pin failed and the other two tests passed; the file was restored from a copy (`readonly allowed:` appears once again, `git diff` shows only this plan's work).

## TDD (Task 2)

RED, run before `visibleOf`, `isVisible` and the unknown-subject rule existed: `pnpm vitest run --project effect-ui packages/effect-ui/test/Reading.test.ts` gave 8 failed, 39 passed. The failures were the four "unknown subject" rows (`expected 'allowed' to equal 'pending'`, `'denied'`, `'failed'`, and `visibleOf is not a function`) and the four `visibility` tests (`visibleOf` or `isVisible is not a function`). The 39 passing rows were `gate`'s table and the waiting-seed tests, which Task 1's `gate` already satisfied. Semantic assessment: each failure is on the planned assertion for the intended reason (a missing reader, and a settled result read for an unknown subject), not an import, syntax or fixture fault. GREEN: the module-private `read` plus `visibleOf` and `isVisible` turned all 47 green. The plan commits Task 2 once as `feat(118-12)`, so there is no separate `test(118-12)` commit; the plan is `type: execute`, not `type: tdd`.

## Decisions Made

See `key-decisions`. Two worth restating:

- An `undefined` subject state is `Pending` even for a settled allow. BEH-QD-893 and the plan both say it MUST; calling `outcomeOf(result, undefined)` would not do it, because core reads a key only for a waiting seed. The shared `read` returns `DecisionOutcome.Pending()` for it.
- `visibleOf` and `isVisible` follow the spec literally: an obligated allow is `Allowed`, so its fields are visible. See the flagged risk below.

## Deviations from Plan

**1. [Plan wording] `gate` is built from a hoisted `Match.tagsExhaustive` of functions, not a `Match` that returns `V`.** `Match.value(...).pipe(Match.tagsExhaustive({...}))`, `Match.valueTags` and `DecisionOutcome.$match` all return `Unify<V | undefined>` for a generic `V`, which TypeScript will not assign to `V | undefined` (TS2322, reproduced in a probe). The same problem is solved in `foldMatcherCases`: each arm returns a function of the caller's arms. A sixth outcome is still a compile error in the hoisted matcher, and it is built once at module scope, as AGENTS.md section 5a prefers.

**2. [Plan wording] `GateArms<V>` has one type parameter and `gate` is fixed to `DecisionResult<DecisionUnavailable>`.** BEH-QD-893's listing had `GateArms<V, A, O, F>`; the binding's one query has one error, so the as-built listing replaced it in the same revision as the "As built" paragraph. Not generic in the error, so `denied`'s payload is `DeniedOutcome`.

**3. [Rule 2 - Missing critical] an unknown subject reads `Pending` in every reader.** See Decisions Made; the unit rows in "an unknown subject reads pending in every reader" pin it for a settled allow, a settled denial, a waiting seed and a failure.

**Total deviations:** 2 plan-wording notes, 1 auto-added. **Impact:** no existing expectation, budget row, rule or plant changed; the only pinned list extended is `NOT_CALLABLE_PIN_BUDGET` (one new-package row).

## Issues Encountered

None beyond the `Unify` typing note (deviation 1). The first run of the Play test passed; its discrimination rests on the frame sequence being asserted whole and on `dropPrevious` plus core's key rule, which this plan reads and does not change.

## Known Stubs

None.

## Threat Flags

None new. T-118-32: every reader reads through `outcomeOf` with the current key, and the Play test checks every frame across `SetSubject(B)`. T-118-33: an allow with a binding obligation goes to `obligated`, else `denied`, never `allowed`; table rows for both, `isAllowed` false. T-118-34: `Failed` goes to `failed` first, then `denied`; the table pins the order and a failure's previous allow is shown nowhere. T-118-SC: no package installed.

**Flagged for the owner (not a defect against the spec):** `visibleOf` and `isVisible` read an obligated allow as `Allowed`, so a view that gates its fields on them shows a record's visible fields for an allow whose binding obligation it has not discharged, while `gate` and `isAllowed` refuse it. BEH-QD-893 says "false outside `Allowed`", and `@qadi/react`'s `useProjected` behaves the same way, so this plan follows the spec. Tightening `isVisible` to refuse an obligated allow is one `bindingObligations` check, but it would change the locked wording and `visibleOf`'s `undefined` is already ambiguous (not allowed versus every field), so it needs an owner decision first.

## Next Phase Readiness

The page-state, `Can`/`Cannot` and hydration plans can read results through these four readers. `decisionAt` is not built here; BEH-QD-893's requirement for it stands for the plan that adds the keyed results it reads. EUI-08 is declared again by later plans (118-13 and 118-18) and is not marked complete here.

## Self-Check: PASSED

`Reading.ts`, `Reading.test.ts`, `Reading.play.test.ts` and `Reading.tst.ts` exist; commits `ed8a9388`, `66f4d210` and `eb51c921` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability.sh --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
