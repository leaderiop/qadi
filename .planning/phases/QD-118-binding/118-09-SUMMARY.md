---
phase: QD-118-binding
plan: 09
subsystem: effect-ui-decision
tags: [effect-ui, query, decision-layer, local-evaluation, guards, metrics, subject-key]

requires:
  - phase: QD-118
    provides: plan 07's subject (setSubjectLayer, currentSubjectState) and plan 08's keyless reply rows and depth bound
provides:
  - "QadiDecision: a Query.Service named qadi/Decision, args { subject, policy, resource? }, success ClientDecisionWire, error DecisionUnavailable, staleTime 5 minutes, idleTimeToLive 1 minute, function-form refetchInterval"
  - "decisionLayer(catalog, { role, evaluate, disclose? }): the guarded fetcher plus SetSubject's layer"
  - "localEvaluation(services) and the DecisionEvaluation type the remote evaluation builds against"
  - "subjectMismatchesTotal (qadi_effect_ui_subject_mismatches_total), declared once in BindingMetrics.ts"
affects: [remote evaluation and batcher plan, readers plan, page-state plan, EUI-06]

plan_head_before: dd9759e9352726f64b8aa55cbb2419d17b2e2e70
plan_head_after: 975a274048f3078efe80e0664bf5a7aceb6dc2e7
actuals:
  tokens: 12000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "A fetcher's failure becomes an interrupt with Effect.catchCause(() => Effect.interrupt), so the cache stores nothing"
    - "A refetch rule reads the settled result through a hoisted Match.tagsExhaustive over its tag and Cause.findErrorOption, never an AsyncResult field the decision-read budget counts"
    - "An evaluation is an Effect run once per layer build that yields the per-entry evaluator"

key-files:
  created:
    - packages/effect-ui/src/DecisionQuery.ts
    - packages/effect-ui/src/Evaluation.ts
    - packages/effect-ui/src/DecisionLayer.ts
    - packages/effect-ui/src/BindingMetrics.ts
    - packages/effect-ui/test/DecisionLayer.test.ts
    - packages/effect-ui/test/fixtures/Policies.ts
  modified:
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - spec/overview.md
    - spec/behaviors/25-inspection.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/effect-ui-binding.md

key-decisions:
  - "DecisionEvaluation<R> is a type alias of Effect<DecisionEvaluator, never, R>; localEvaluation builds its services once with Layer.build, so it needs a Scope, which decisionLayer's requirement excludes (a layer build provides one)"
  - "localEvaluation takes Layer<StandingEvaluationServices>, not Layer<EvaluationServices>: the subject comes from the state, a layer holding CurrentSubject would be shadowed"
  - "An evaluation error is mapped to DecisionUnavailable(Evaluation) with Effect.mapError, which is exhaustive by type, instead of listing every EvaluationError tag in catchTag's array form"
  - "A failure that is neither a typed DecisionUnavailable (a defect) is not polled: the refetch rule answers nothing for it"

requirements-completed: []

coverage:
  - id: D1
    description: "QadiDecision.get for the current subject answers the local evaluation's verdict (allow and deny)"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionLayer.test.ts#QadiDecision.get for the current subject answers the local evaluation's verdict"
        status: pass
    human_judgment: false
  - id: D2
    description: "The three guards in order: another subject key interrupted (nothing stored, nothing evaluated, one mismatch), unknown policy fails UnknownPolicy without evaluating, the key first"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionLayer.test.ts (the fetcher's guards, in order: four tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Local evaluation fails closed with no subject and for a policy that reads the action"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionLayer.test.ts (localEvaluation: two tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The server role turns a typed failure and a defect into an interrupt, keys its seeds, and discloses only on request; the client role stores the typed failure and carries no key"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionLayer.test.ts (the server role: five tests)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The refetch rule, an unknown policy fetched once in an hour of TestClock time, and equal args sharing one entry and one fetch"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionLayer.test.ts (the refetch rule: three tests; sharing: one test)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Records: metric-table row, BEH-QD-891 as built, traceability rows, overview rows, changeset"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; verify-traceability.sh --strict (21 PASS); pnpm spec:api; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 09: The decision query and its layer Summary

**`QadiDecision` is a `qadi/Decision` query answered by `decisionLayer`, whose one fetcher interrupts an entry asked for another subject before anything else, fails an unknown policy without evaluating, and in the server role turns every failure into an interrupt; `localEvaluation` evaluates in-process and fails closed without a subject.**

## Performance

- **Duration:** 17 min (approximate)
- **Started:** 2026-12-03T11:43:12Z
- **Completed:** 2026-12-03T11:59:49Z
- **Tasks:** 3
- **Files:** 6 created, 8 modified

## Accomplishments

- `QadiDecision` and `DecisionArgs` (`DecisionQuery.ts`): the plan's options only, with `decisionRefetchInterval` (a hoisted `Match.tagsExhaustive` over the settled result's tag, then `Cause.findErrorOption`): a success 5 minutes, `Evaluation` 5 seconds, `UnknownPolicy` and any non-typed failure nothing. It touches no field the decision-read budget counts.
- `decisionLayer` (`DecisionLayer.ts`): one `Effect.fn("qadi.effect_ui.decision")` fetcher. Guard 1 reads `currentSubjectState` and, when the state is `undefined` or its key differs, adds one to `subjectMismatchesTotal` and `Effect.interrupt`s. Guard 2 is `catalog.resolve`, failing `DecisionUnavailable("UnknownPolicy")`. Then the layer's evaluation runs with `includeTrace = role === "server" && disclose === true`. Server role: the seed is rebuilt with the args' key (`Match.tagsExhaustive` over `SeededAllow`/`SeededDeny`) and the whole fetcher is wrapped in `Effect.catchCause(() => Effect.interrupt)`.
- `localEvaluation` (`Evaluation.ts`): per entry `makeSubject(Redacted.value(…))`, core's `decide`, `seedEntryOf(encodeDecision(…))`, `seededDecisionOf`; no `orDie`, no `runSync`.
- `BindingMetrics.ts` declares `subjectMismatchesTotal` once; its row is in the inspection metric table.
- Tests (16, `DecisionLayer.test.ts`) and a shared fixture (`fixtures/Policies.ts`).

## Evaluator type (final shape; the remote plan builds against it)

```ts
export interface DecisionAsk {
  readonly args: DecisionArgs;                 // { subject, policy, resource? }
  readonly policy: Policy;                     // resolved by the layer
  readonly state: NonNullable<SubjectState>;   // the registry's state; its key is args.subject
  readonly includeTrace: boolean;              // server role with disclose on, else false
}
export type DecisionEvaluator = (ask: DecisionAsk) => Effect.Effect<SeededDecision, DecisionUnavailable>;
export type DecisionEvaluation<R> = Effect.Effect<DecisionEvaluator, never, R>;   // run once per layer build
export interface DecisionLayerOptions<R> {
  readonly role: "server" | "client";
  readonly evaluate: DecisionEvaluation<R>;
  readonly disclose?: boolean;
}
export const decisionLayer: <Policies, R>(catalog: PolicyCatalog<Policies>, options: DecisionLayerOptions<R>) =>
  Layer.Layer<QadiDecision | SetSubject, never, Exclude<AtomRegistry.AtomRegistry | R, Scope.Scope>>;
export const localEvaluation: (services: Layer.Layer<StandingEvaluationServices>) => DecisionEvaluation<Scope.Scope>;
```

An evaluator returns keyless seeds; the layer adds the key in the server role. `DecisionAsk` and `DecisionEvaluator` are exported from `Evaluation.ts` and out of the barrel (the plan's barrel list is `DecisionArgs`, `DecisionEvaluation` and the options type).

## Task Commits

1. **Task 1 (tracer): QadiDecision answered by local evaluation through decisionLayer** - `291560ad` (feat)
2. **Task 2: the fetcher's guards, the server role's interrupt and the refetch rule** - `41c8e565` (feat); the metric-table row landed here so the commit passes `[metric-table]`
3. **Task 3: records and the changeset** - `14abd9fa` (docs)
4. **Table change entry reworded** - `975a2740` (docs), so the id counts once in `25-inspection.md` as the acceptance criterion states

Trailer check printed `1` after each. Tracer gate: Task 1's vitest, house-style, typecheck and `spec:api` passed before Task 2 started.

## TDD record (Task 2)

RED run, before the layer had its guards (`DecisionLayer.test.ts`): 9 of 16 failed on the planned assertions: the mismatch interrupt and its count, the interrupted entry stored (`TestQuery.entry` returned a Success), the mismatched key with an unknown ref, the server role's two interrupts, the server seed's key, and `disclose`. The two refetch tests passed already, because the refetch rule shipped in Task 1; the control (a failed evaluation is polled) is what shows the unknown-policy test discriminates. GREEN: 16 of 16. Plan 09 is `type: execute`, so one `feat` commit per task, no separate RED commit.

## Evidence

`pnpm check:pr` last lines (`reports/118-09-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

After the last docs commit, `spec-revise --check`, `verify-traceability.sh --strict` (21 PASS, 0 FAIL) and `check-house-style.mjs` were re-run clean. Acceptance greps: `"qadi/Decision"` 1; `persist|reactivityKeys|tags:|Redacted` in `DecisionQuery.ts` 0; `orDie|runSync` in `Evaluation.ts` and `DecisionLayer.ts` 0; `Effect.interrupt` in `DecisionLayer.ts` 2; `"UnknownPolicy"` there 2; metric id in `25-inspection.md` 1; `DecisionLayer.test.ts` in `traceability.md` 5.

## Deviations from Plan

**1. [Plan wording] `localEvaluation(services)` takes `Layer<StandingEvaluationServices>` and returns `DecisionEvaluation<Scope.Scope>`.** The plan wrote `Layer<EvaluationServices>` and `DecisionEvaluation<never>`. `EvaluationServices` includes `CurrentSubject`, which each entry brings from its state, and building the services once per layer build (rather than per entry) needs the layer's `Scope`. `decisionLayer`'s requirement excludes `Scope`. BEH-QD-891's requirement listing keeps the old signature text; the "As built" paragraph states the difference.

**2. [Plan wording] the evaluation error is mapped with `Effect.mapError`, not `catchTag`'s array form.** One expression, exhaustive by type, no tag list to drift; no `orDie`.

**3. [Rule 3 - blocking] the metric-table row landed with Task 2, not Task 3.** Task 2's verify runs `check-house-style.mjs`, which fails `[metric-table]` for a declared metric with no row. The row, its revision and the decision are otherwise as planned.

**4. [Test mechanics] a component's `queries` belong to `Component.define`, not `.make`.** Found while writing the refetch tests; no source impact.

**Total deviations:** 1 blocking-order fix, 3 plan-wording notes. **Impact:** no existing expectation, budget row, rule or plant changed; the only pinned list extended is the metric table (one row).

## Issues Encountered

None. `packages/predicate-sql/test/EngineAgreement.test.ts` did not time out; one `check:pr` run.

## Known Stubs

None. The remote evaluation and the client role's re-check are later plans' declared work (BEH-QD-891 says so).

## Threat Flags

None. T-118-22: guard (1) first, a test shows nothing evaluated, nothing stored, one mismatch counted. T-118-23: both server-role interrupt tests (INV-QD-464 evidence). T-118-24: one fetch in an hour of `TestClock` time against a polled control. T-118-25: `disclose` defaults off and is ignored in the client role, both tested. T-118-SC: no package installed.

## Next Phase Readiness

The remote evaluation plan builds a `DecisionEvaluation<R>` against the shape above (its grouped resolver is built in the effect that yields the evaluator). EUI-06 is declared again by 118-10 and is not marked complete here.

## Self-Check: PASSED

All six created files exist; commits `291560ad`, `41c8e565`, `14abd9fa`, `975a2740` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability.sh --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
