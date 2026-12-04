---
phase: QD-118-binding
plan: 14
subsystem: effect-ui-gates
tags: [effect-ui, headless, Can, Cannot, gate, decisionEntry, obligated-allow, type-pins]
requires:
  - phase: QD-118
    provides: plan 12's gate and GateArms, plan 11's decision entry and ProjectedResource, plan 07's qadiReads, plan 06's headless invocation
provides:
  - "Can and Cannot: headless Component.define components, each owning one decision query and reading qadiReads, whose parts are { result, subject, render }"
  - "decisionEntry: the one module-private constructor of a single decision entry, which decision delegates to (out of the barrel)"
  - "CannotArms: denied required, pending and failed optional"
  - "Gates.test.ts and Gates.tst.ts, with their NOT_CALLABLE_PIN_BUDGET and AGENTS.md section 6 rows"
affects: [page-state plan, hydration plan, EUI-09 verification]

plan_head_before: ab796598fe8818be881a79f1e0b5ecb6ed72a829
plan_head_after: 07951a28947b9c8b4793c607c1f119abe75d78da
actuals:
  tokens: 110000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A headless gate is a Component.define with no elements whose Model is {} and whose message is Schema.Never; its parts return gate bound to its own query result and the shared subject"
    - "An inverse gate is the same gate with arms of nothing for allowed and for obligated, so an obligated allow cannot fall through to the denied arm"
    - "A branded prop schema stated by a module-private overload whose body returns the wire schema (no cast), as the brand itself is"

key-files:
  created:
    - packages/effect-ui/src/Gates.ts
    - packages/effect-ui/test/Gates.test.ts
    - packages/effect-ui/test/Gates.tst.ts
  modified:
    - packages/effect-ui/src/Asking.ts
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
  - "Cannot's render supplies nothing for obligated as well as allowed: gate sends an obligated allow with no obligated arm to the denied arm, which would make Cannot show its denied content for an allow"
  - "A gate's resource prop is typed ProjectedResource<PolicyRefWire> (the brand keeps a full Resource out) and accepts a projection made for any one policy; the tie to the policy holds for decision and decisions only, as the plan and BEH-QD-894 state"
  - "Outcomes are driven through TestHost, the real decisionLayer and a scripted DecisionEvaluator, not through Scene or Story steps, which cannot load a headless component's own query"
  - "CannotArms is exported from the barrel (a type row in overview), because it is the type of Cannot's render parameter"

requirements-completed: [EUI-09]

coverage:
  - id: D1
    description: "A page placing Can renders the consumer's allowed arm for an allowed policy and its denied arm for a denied one, through the real decision layer with no query or reader code in the page"
    requirement: EUI-09
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/Gates.test.ts#a page placing Can (two tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Can and Cannot, each with every arm and with the required arm alone, under Pending, Rechecking, Allowed, advisory-only Allowed, obligated Allowed, Denied and Failed; Cannot renders nothing for any allow, obligated or not"
    requirement: EUI-09
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/Gates.test.ts#Can and Cannot under every outcome (7 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A gate declares no slot and needs none"
    requirement: EUI-09
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Gates.test.ts#a gate needs no slot"
        status: pass
    human_judgment: false
  - id: D4
    description: "Can's render requires allowed and Cannot's requires denied (negative pins with positive twins); the parts' subject is SubjectState; a gate's resource prop takes a projection for any policy"
    requirement: EUI-09
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/effect-ui/test/Gates.tst.ts (both passes); both negative pins shown to fail when allowed or denied is made optional"
        status: pass
    human_judgment: false
  - id: D5
    description: "No second path builds a decision entry: the export enumeration in Asking.tst.ts still finds exactly decision and decisions, and Gates.ts holds no literal entry"
    requirement: EUI-09
    verification:
      - kind: other
        ref: "pnpm test:tstyche; grep -c 'query: QadiDecision' packages/effect-ui/src/Gates.ts prints 0"
        status: pass
    human_judgment: false
  - id: D6
    description: "Records: BEH-QD-894 as built, overview rows, traceability and CCR-QD-511 rows, the budget row and AGENTS.md section 6 row, the changeset"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; verify-traceability.sh --strict (21 PASS, 0 FAIL); pnpm spec:api; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 14: The gates Summary

**`Can` and `Cannot` are headless `Component.define` components that each own one decision query (built by the one constructor `decision` delegates to) and hand a consumer's `view` `{ result, subject, render }`, where `render` is `gate`; `Cannot` is the inverse gate and renders nothing for any allow, an obligated one included.**

## Performance

- **Duration:** about 25 min (approximate)
- **Completed:** 2026-12-03
- **Tasks:** 3
- **Files:** 3 created, 10 modified

## Final `define` shape

```ts
// packages/effect-ui/src/Gates.ts
const gateProps = Schema.Struct({ policy: PolicyRefWire, resource: Schema.optionalKey(projectedResourceSchema()) });
export const Can = Component.define({
  name: "qadi/Can", model: Schema.Struct({}), message: Schema.Never,
  props: gateProps, reads: qadiReads,
  queries: { decision: decisionEntry<Props, Model>(($) => $.props.policy, ($) => $.props.resource) },
}).make({
  init: () => ({}), update: ($) => $.model,
  parts: (p) => ({ result: p.queries.decision, subject: p.reads.qadiSubject,
    render: <V>(arms: GateArms<V>): V | undefined => gate(p.queries.decision, arms, p.reads.qadiSubject) }),
});
// Cannot: the same define, name "qadi/Cannot"; render: <V>(arms: CannotArms<V>) =>
//   gate<V | undefined>(result, { ...arms, allowed: nothing, obligated: nothing }, subject)
export interface CannotArms<V> { denied: (o: DeniedOutcome) => V; pending?: () => V; failed?: (cause) => V }
```

`Asking.ts` gained `decisionEntry(policy, resource)`, the one builder of a single entry; `decision(ref, options)` is `decisionEntry(() => ref, options?.resource)`. It is exported from the module for `Gates.ts` and kept out of the barrel.

## Budget row

`NOT_CALLABLE_PIN_BUDGET` (`scripts/check-house-style.mjs`) and AGENTS.md section 6, the owner-approved new-package rows only:

```
"packages/effect-ui/test/Gates.tst.ts": { callable: 2, constructable: 0 },
| `packages/effect-ui/test/Gates.tst.ts` | 2 | 0 | `Can` requires `allowed`, `Cannot` requires `denied`: plain return |
```

## Task Commits

1. **Task 1 (tracer): Can, a headless gate that owns its decision** - `5443674d` (feat)
2. **Task 2: Cannot, and the gates under every outcome** - `ed1e9128` (feat)
3. **Task 3: record the gates** - `07951a28` (docs)

Trailer check printed `1` after each. Tracer gate: Task 1's three vitest files, `pnpm typecheck`, `check-house-style.mjs`, `pnpm spec:api` and `pnpm test:tstyche` passed before Task 2.

## Evidence

`pnpm check:pr` last lines (`reports/118-14-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout, so a single run):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`spec-revise --check` passes; `verify-traceability.sh --strict` 21 PASS, 0 FAIL. Acceptance greps: literal entry in `Gates.ts` 0; `gate(` 1; `slot|Redacted` in `Gates.ts` 0; `Gates.tst.ts` in the house-style script 1 and AGENTS.md 1; `obligated` in `Gates.test.ts` 3; `Gates.test.ts` in `spec/traceability.md` 13. `pnpm-lock.yaml` untouched: nothing was installed.

Bite checks (each restored from a copy afterwards): removing `obligated: nothing` from `Cannot` made the obligated-Allowed test fail (`Cannot` rendered `denied:Allowed`); making `GateArms.allowed` and `CannotArms.denied` optional failed both negative pins.

## Deviations from Plan

**1. [Plan wording] the outcomes are driven through `TestHost` with a scripted evaluator, not Scene or Story steps.**
The plan's truth says "Scene or Story tests drive each outcome". `Scene.make`'s headless overload types a headless component's query names as `never`, so `loaded("decision", …)` does not compile; `Story.make(Can, …)` types them, but `Story.parts` builds parts from the Model, props and shared values only and reads the query as `Initial` whatever was loaded (checked: the shared subject was read, the result stayed `Initial`). A cast to reach the loaded result is forbidden. The tests mount a page placing the gates under `TestHost` and the real `decisionLayer`, with a scripted `DecisionEvaluator` (a seed, a failure, or never) and `TestClock` for the 5-second refetch that makes a failed entry `Rechecking`. This exercises more than a Scene would (the real query, layer and gate together). Recorded in BEH-QD-894.

**2. [Plan wording] `CannotArms` is a public type.** It is the type of `Cannot`'s `render` parameter; one overview row and one barrel line were added with the value rows.

**3. [Rule 2 - Missing critical] `Cannot` supplies `obligated: nothing` as well as `allowed: nothing`.** The plan says an allow, obligated or not, renders nothing. `gate` sends an obligated allow with no `obligated` arm to `denied`, so `Cannot` with only `allowed` replaced would have shown its denied content for an allow (T-118-37). The bite check above shows the test catches it.

**Total deviations:** 1 auto-added (Rule 2), 2 plan-wording notes. **Impact:** no existing expectation, budget row, rule or plant changed; the only pinned list extended is `NOT_CALLABLE_PIN_BUDGET` (one new-package row).

## Decisions Made

See `key-decisions`. The projection-to-policy type tie does not reach `Can` and `Cannot` (a component's props are not generic per instance); this is stated, not defeated, in `Gates.ts`, BEH-QD-894 and the changeset, and pinned positively in `Gates.tst.ts` (a projection for `readDoc` and one for any policy are both accepted).

## Issues Encountered

None beyond deviation 1. All of `Gates.test.ts` passed on its first run; its discrimination rests on the bite check above and on asserting the whole four-gate text per outcome.

## Known Stubs

None.

## Threat Flags

None new. T-118-37: both gates render through `gate` (inverse for `Cannot`, with `obligated` and `allowed` arms of nothing); every outcome including the obligated allow is tested against both gates. T-118-38: `Gates.ts` holds no literal entry (`grep` prints 0), the gates go through `decisionEntry`, and the export enumeration pin still finds exactly `decision` and `decisions`. T-118-SC: no package installed.

## Next Phase Readiness

The common case needs no query or reader code in a view. EUI-09 is complete. The remaining plans (re-check, page state, hydration) can place `Can` and `Cannot` in pages.

## Self-Check: PASSED

`Gates.ts`, `Gates.test.ts` and `Gates.tst.ts` exist; commits `5443674d`, `ed1e9128` and `07951a28` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability.sh --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
