---
phase: QD-118-binding
plan: 11
subsystem: effect-ui-asking
tags: [effect-ui, decision, decisions, projection, policy-ref, type-pins, query-entry]
requires:
  - phase: QD-118
    provides: plan 07's qadiReads and SubjectState, plan 09's QadiDecision, plan 10's remote evaluation
provides:
  - "decision(ref, { resource? }): a query entry { query: QadiDecision, args, restore: false, dropPrevious: true }"
  - "decisions(ref, { resources }): a queryMany entry { queryMany: QadiDecision, args, restore: false }, no dropPrevious"
  - "projectFor(catalog, ref, resource) and ProjectedResource<Ref>: core's projection then the wire form, a typed refusal for a Date, bigint or NaN"
  - "core's PolicyRefOf<N>: PolicyCatalog.ref returns a PolicyRefWire that names its policy in its type"
affects: [readers plan, page-state plan, hydration plan, EUI-05]

plan_head_before: 2ee5241c607363a4611051907ed91c1ec406ac9b
plan_head_after: 2ca85553d043c1b0e0fe7c03c4cc5159eb902fc7
actuals:
  tokens: 120000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A brand generic over a name is stated by one module-private overload whose body returns the value its checked constructor made; no cast"
    - "An entry constructor's args builder takes a structural Asker { props, model, reads: { qadiSubject } }, so a component that does not list qadiReads fails to compile"
    - "NoInfer<Ref> on the resource builder's return keeps the ref the first argument names and refuses another policy's projection"
    - "An export enumeration is a mapped type over typeof the package root, selecting the functions whose return carries query or queryMany of QadiDecision"

key-files:
  created:
    - packages/effect-ui/src/Asking.ts
    - packages/effect-ui/test/Asking.test.ts
    - packages/effect-ui/test/Asking.tst.ts
  modified:
    - packages/core/src/PolicyCatalog.ts
    - packages/core/src/index.ts
    - packages/core/test/PolicyCatalog.tst.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/core-policy-catalog.md
    - .changeset/effect-ui-binding.md

key-decisions:
  - "ProjectedResource<Ref> = ResourceWire & Brand.Brand<`ProjectedFor:${PolicyNameOf<Ref>}`>, the name read with Ref extends PolicyRefOf<infer N> and string for a ref that names none, so a plain PolicyRefWire takes no projection"
  - "projectFor over an unresolvable ref projects {} (an empty projection), not a refusal: the decision layer fails that ref as UnknownPolicy before evaluating, so nothing leaks and the error channel stays the wire refusal alone"
  - "A policy that reads no resource key projects {}, never undefined, so a resource-less ask and a keyless projection are not confused with MissingResource"
  - "PolicyRefOf and ProjectedResource are branded through a module-private overload (no Brand.nominal, no as): Brand.nominal cannot be generic over a name, and Brand is invariant in its keys"
  - "The resource and resources builders take Asker<Props, Model>, so a resource may be built from props and Model; Props and Model default to unknown where the contextual type gives none"

requirements-completed: [EUI-07]

coverage:
  - id: D1
    description: "A component holding decision(ref, { resource }) with qadiReads asks for the current subject and holds the answer; after SetSubject it asks again under the new key; an equal SetSubject does not refetch; an undefined subject state disables the entry"
    requirement: EUI-07
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/Asking.test.ts (four tests under decision: one question for the current subject)"
        status: pass
    human_judgment: false
  - id: D2
    description: "decision is restore: false and dropPrevious: true; decisions is restore: false with no dropPrevious; args carry exactly subject, policy and resource"
    requirement: EUI-07
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Asking.test.ts#a decision entry is restore: false and dropPrevious: true; #a decisions entry is restore: false and carries no dropPrevious; #args carry exactly subject, policy and resource"
        status: pass
    human_judgment: false
  - id: D3
    description: "decisions over three projected resources is one queryMany of three keys; an empty resources list and an undefined subject ask nothing"
    requirement: EUI-07
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/Asking.test.ts (three tests under decisions)"
        status: pass
    human_judgment: false
  - id: D4
    description: "projectFor keeps only the keys the policy reads; a Date, bigint or NaN in a read key is a typed refusal; a key the policy does not read is never encoded"
    requirement: EUI-07
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Asking.test.ts (six tests under projectFor)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Type pins: a component without qadiReads, a full Resource and another policy's projection are refused by decision, decisions refuses dropPrevious, each with its positive twin; the args keys; the export enumeration finds exactly decision and decisions"
    requirement: EUI-07
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/effect-ui/test/Asking.tst.ts (both passes: floatingEffect off and on); the resource pins shown to fail when decision's builder returns a plain Resource"
        status: pass
    human_judgment: false
  - id: D6
    description: "PolicyRefOf<N> narrows PolicyCatalog.ref's return with no existing core, http, react, devtools or testing expectation changed"
    requirement: EUI-07
    verification:
      - kind: other
        ref: "packages/core/test/PolicyCatalog.tst.ts#a ref's type names its policy; pnpm typecheck; pnpm vitest run --project core (4214 passed); pnpm check:pr exit 0"
        status: pass
    human_judgment: false
  - id: D7
    description: "Records: BEH-QD-882 and BEH-QD-892, overview rows, traceability and CCR-QD-511 rows, NOT_CALLABLE_PIN_BUDGET row and AGENTS.md section 6 row, both changesets"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; verify-traceability.sh --strict (21 PASS, 0 FAIL); pnpm spec:api; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 11: The entry constructors Summary

**`decision` and `decisions` are the only two ways a component asks a decision: each builds its args from `reads.qadiSubject` alone (the subject's key, a policy reference and a projected resource), never restores from history, and `decision` drops the previous subject's answer on a switch; a resource reaches them only as a `ProjectedResource` made by `projectFor`, whose type names the policy it was cut for through core's new `PolicyRefOf<N>`.**

## Performance

- **Duration:** 16 min (approximate; started 2026-12-03T12:24:36Z)
- **Completed:** 2026-12-03T12:40:29Z
- **Tasks:** 3
- **Files:** 3 created, 14 modified

## Final signatures

```ts
// packages/effect-ui/src/Asking.ts (types as exported; DecisionEntry, DecisionsEntry and Asker are out of the barrel)
export type ProjectedResource<Ref extends PolicyRefWire> =
  ResourceWire & Brand.Brand<`ProjectedFor:${PolicyNameOf<Ref>}`>;

export const projectFor: <N extends string>(
  catalog: Pick<PolicyCatalog<never>, "resolve">,
  ref: PolicyRefOf<N>,
  resource: Resource,
) => Result.Result<ProjectedResource<PolicyRefOf<N>>, ResourceWireRefusal>;

export const decision: <Ref extends PolicyRefWire, Props = unknown, Model = unknown>(
  ref: Ref,
  options?: { readonly resource?: ($: Asker<Props, Model>) => ProjectedResource<NoInfer<Ref>> | undefined },
) => DecisionEntry<Props, Model>;   // { query: typeof QadiDecision, args, restore: false, dropPrevious: true }

export const decisions: <Ref extends PolicyRefWire, Props = unknown, Model = unknown>(
  ref: Ref,
  options: { readonly resources: ($: Asker<Props, Model>) => ReadonlyArray<ProjectedResource<NoInfer<Ref>>> },
) => DecisionsEntry<Props, Model>;  // { queryMany: typeof QadiDecision, args, restore: false }

// packages/core/src/PolicyCatalog.ts
export type PolicyRefOf<N extends string> = PolicyRefWire & Brand.Brand<`PolicyRef:${N}`>;
// PolicyCatalog.ref: <N extends keyof R & string>(name: N) => PolicyRefOf<N>
```

## Budget row

`NOT_CALLABLE_PIN_BUDGET` (`scripts/check-house-style.mjs`) and AGENTS.md section 6, owner-approved new-package rows only:

```
"packages/effect-ui/test/Asking.tst.ts": { callable: 4, constructable: 0 },
| `packages/effect-ui/test/Asking.tst.ts` | 4 | 0 | `decision`, `decisions`, `Component.define` with their entries: plain return |
```

`packages/core/test/PolicyCatalog.tst.ts` gained one positive test only; `/usr/bin/grep -c "not.toBeCallableWith"` there prints 1 and its budget row is unchanged.

## Task Commits

1. **Task 1 (tracer): decision, asked for a projected resource by the current subject's key** - `9be1ab1b` (feat)
2. **Task 2: decisions, and the entry constructors' type pins** - `bb9e161a` (feat)
3. **Task 3: record the entry constructors** - `2ca85553` (docs)

Trailer check printed `1` after each. Tracer gate: Task 1's effect-ui vitest, core vitest (4214 tests), `pnpm test:tstyche`, `pnpm typecheck`, `check-house-style.mjs` and `pnpm spec:api` passed before Task 2 started.

## Evidence

`pnpm check:pr` last lines (`reports/118-11-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout, so a single run):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`spec-revise --check` passes; `verify-traceability.sh --strict` 21 PASS, 0 FAIL. Acceptance greps: `PolicyRefOf` in core's barrel 1; `not.toBeCallableWith` in `PolicyCatalog.tst.ts` 1; `restore: false` in `Asking.ts` 5; `Asking.tst.ts` in the house-style script 1 and in AGENTS.md 1; `dropPrevious` in `Asking.ts` 5; `queryMany: QadiDecision` 1; `PolicyRefOf` in `19-hydration.md` 3 and in the core changeset 2. `pnpm-lock.yaml` is untouched: nothing was installed.

Negative-pin check: with `decision`'s resource builder temporarily typed to return a plain `Resource`, the two resource pins (a full `Resource`; another policy's projection) failed and the other four tests passed; the file was restored byte for byte (`NoInfer<Ref>` appears twice again).

## Decisions Made

See `key-decisions`. The unresolvable-reference choice the plan asked to record is an empty projection; the reason is in `Asking.ts`'s doc and BEH-QD-892's "As built" paragraph.

## Deviations from Plan

**1. [Plan wording] the brand for `PolicyRefOf` is an overload, not a second `Brand.nominal`.** The plan said `definePolicies`' `ref` brands with a second module-private `Brand.nominal` (no `as`). `Brand.Brand<Keys>` is invariant in its keys, and `Brand.nominal<PolicyRefOf<string>>()` returns `PolicyRefOf<string>`, which is not a `PolicyRefOf<N>` for the caller's `N`, so a nominal constructor cannot be generic over the name. A module-private overload (`nameRef`) states the type and its body returns the ref `brandPolicyRef` made; the same form makes `ProjectedResource` (`projected`). No `as`, `any` or `!`. Recorded in BEH-QD-882.

**2. [Plan wording] `projectFor` takes `Pick<PolicyCatalog<never>, "resolve">`, not a `PolicyCatalog<Policies>`.** It reads only `resolve`, so a catalog of any policies is accepted and the signature carries one type parameter, `N`.

**3. [Plan wording] the resource builders take an `Asker<Props, Model>`, defaulting `Props` and `Model` to `unknown`.** The plan's `ReadsWithSubject<Props, Model>` is this interface. A call inside `queries` takes its `Props` and `Model` from nothing the constructor sees, so a builder written inline sees `unknown` props; a builder that needs typed props states them (`decision<Ref, Props, Model>(…)`) or reads them in a typed helper.

**4. [Plan wording] a spec listing replaced.** BEH-QD-892's planning-time listing (a `unique symbol` brand, `PolicyRef<Name>`) was replaced by the as-built signatures above, in the same revision as the "As built" paragraph.

**Total deviations:** 4 plan-wording notes. **Impact:** no existing expectation, budget row, rule or plant changed; the only pinned list extended is `NOT_CALLABLE_PIN_BUDGET` (one new-package row). No existing use of `PolicyCatalog.ref` in core, http, react, devtools or testing needed an edit (`pnpm typecheck` clean).

## Issues Encountered

None. The first runs of every new test and pin passed; the discrimination of the two resource pins was checked by mutation as noted.

## Known Stubs

None.

## Threat Flags

None. T-118-29: `decision`/`decisions` accept only a `ProjectedResource`; a pin refuses a full `Resource`; a test shows only the keys the policy reads reach the args (`ownerId`, not `title` or `nested`). T-118-30: `PolicyRefOf` ties a projection to its ref; a negative pin with its twin, shown to fail without the tie. T-118-31: both constructors set `restore: false`, `decision` sets `dropPrevious: true`; runtime tests read the entries, and the pin refuses `dropPrevious` on `decisions`. T-118-SC: no package installed.

Two limits worth knowing, not defects: the brand is a type and not a check (a ref decoded from text is a plain `PolicyRefWire` and takes no projection, by construction), and a resource builder written inline in `queries` sees `unknown` props unless the call states its `Props`.

## Next Phase Readiness

The readers plan can read these entries through `outcomeOf` with `reads.qadiSubject`'s key. EUI-07 is complete here (the last plan declaring it); EUI-05 is not marked (a later plan completes it).

## Self-Check: PASSED

`Asking.ts`, `Asking.test.ts` and `Asking.tst.ts` exist; commits `9be1ab1b`, `bb9e161a`, `2ca85553` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability.sh --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
