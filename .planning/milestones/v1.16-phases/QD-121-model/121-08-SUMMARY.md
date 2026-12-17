---
phase: QD-121-model
plan: 08
subsystem: effect-ui
tags: [effect-ui, gate-registry, subscription, devtools, write-side]

requires:
  - phase: QD-121-model
    provides: "core's gate registry contract (makeGateRegistry, gateWriterFor, GatePolicy.Ref, binding 'effect-ui') and ADR-QD-239/240 (plans 01 to 07)"
provides:
  - "decisionLayer's optional gates registry: each mounted Can and Cannot registers in it under the client role, with the state its render reads"
  - "packages/effect-ui/src/GateRegistration.ts: the package-private service, its layer, the closure-held id counter and the keyed Subscription a gate declares"
  - "react-free-write-side lists three files; AGENTS.md sections 13 and 13a state them and the one registration path"
  - "ADR-QD-240 records the registration mechanism by a dated note"
affects: [QD-121 plans 09 to 20, the dock's guard list for Effect UI pages]

requirements-completed: [DVMOD-06, DVMOD-05]

actuals:
  tokens: 17000
  tasks: 3
  commits: 4

plan_head_before: c1b4571ff87f9e99e541a6393472a0627bedd0dd
plan_head_after: 9e709d39079b6a4f7903963610cc3b65038620e6

tech-stack:
  added: []
  patterns:
    - "A keyed effect/ui Subscription whose build acquires and releases a registration: bound to a component's mount, interruption and key change"
    - "A gate's registered state and its render share one read, readKeyed (Reading.ts), so the registry cannot say what the gate did not render"

key-files:
  created:
    - packages/effect-ui/src/GateRegistration.ts
    - packages/effect-ui/test/GateRegistration.test.ts
  modified:
    - packages/effect-ui/src/DecisionLayer.ts
    - packages/effect-ui/src/Gates.ts
    - packages/effect-ui/src/Reading.ts
    - packages/effect-ui/test/v4-ui-smoke.test.ts
    - scripts/check-house-style.mjs
    - spec/overview.md
    - spec/README.md
    - spec/decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md
    - AGENTS.md

key-decisions:
  - "Mechanism: a keyed Subscription (Subscription.make(name, deps, build)) per gate, deps = kind, policy ref, resource JSON text and state; the build reads GateRegistration with Effect.serviceOption, registers with Effect.acquireRelease and holds with Stream.never"
  - "A gate's Model holds the key of the subject it last saw (null before), because a Subscription sees the Model, props and query results and not reads; the key is set on Checked and on SubjectChanged, the reads entry's onChange"
  - "gateRegistrationLayer is typed Layer<never>: the service is optional, read only with serviceOption, so no requirement of it leaks into a page's types (Layer's ROut is contravariant)"

duration: 16 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 08: Effect UI gates register in the dock's registry Summary

**`decisionLayer({ gates })` makes each mounted `Can` and `Cannot` register in a core gate registry through one keyed `Subscription`, opt-in, client-only, with no module state and no React import.**

## Mechanism chosen, and the declaration it relies on

A keyed `Subscription` (`node_modules/effect/dist/ui/Subscription.d.ts`, `Subscription.make(name, deps, build)`), listed in each gate's `subscriptions`. The declaration states what the plan needs: a key that leaves the list "has its Scope closed first, then a new key starts in a child Scope of the instance"; the component's Scope closing closes every key; and "the builder runs when the Stream starts ... so it never runs on the server". The build is `Stream.unwrap(Effect.gen(...))`: it reads `GateRegistration` with `Effect.serviceOption`, registers through the writer inside `Effect.acquireRelease` (release is `handle.unregister`), and returns `Stream.never`. A `Mount` was rejected (needs a host element, and a headless gate has none) and so was a query entry (no Scope of its own).

Three consequences, all recorded in ADR-QD-240's dated note:

1. **A state change is a close and a start, not an in-place `update`.** The deps carry the state, so the entry takes a fresh id and moves to the end of the registry's order. The registry's `update` is therefore not used by effect-ui. An unchanged state writes nothing (pinned).
2. **`subscriptions` sees `{ model, props, queries }`, not `reads`.** The state must be read as `outcomeOf(result, subjectKey)`, so the gate's Model now holds the key of the subject it last saw (`Schema.NullOr(SubjectKey)`). It is set on the start-up re-check's `Checked` message and on a new `SubjectChanged` message that the `reads.qadiSubject` entry's `onChange` sends. The key was already in the gate's query args and so in page state; no verdict and no subject reaches the Model.
3. **One read.** `Reading.ts` exports `readKeyed(result, key)`, which `read` (behind `gate`, `isAllowed`, ...) now calls too, and the registration's state is `readKeyed(...)._tag` (the outcome tags are core's `GateState` words, pinned by `DecisionOutcome.tst.ts`).

## Accomplishments

- `GateRegistration.ts`: `GateRegistration` service (`Context.Service`, `GateRegistrationShape`, id `qadi/effect-ui/GateRegistration`), `gateRegistrationLayer(gates)` (counter in the layer's closure, prefix `qadi-effect-ui-gate-`; provides nothing for a writer-less registry) and `gateRegistration(entry)`, the Subscription. Out of the barrel.
- `decisionLayer` takes `gates?: GateRegistry` and merges the registration layer only under `role: "client"` with a handed registry; otherwise the service is absent.
- `Can` and `Cannot` list the registration in `subscriptions`.
- 9 cases in `GateRegistration.test.ts` and 2 smoke pins (keyed Subscription lifetime, `Effect.serviceOption` in a build).
- `react-free-write-side` lists `GateRegistry.ts`, `GateWriter.ts` and `GateRegistration.ts`, and its self-test asserts exactly those three. `spec/overview.md` rows, AGENTS.md sections 13 and 13a and the CCR-QD-538 and CCR-QD-536 rows follow.

## Task Commits

1. **Task 1 (tracer): a mounted `Can` registers and leaves on unmount** - `d105aa81` (feat)
2. **Task 2: updates, absence, server role, ids, scope close** - `a51588cb` (test); no `Gates.ts` fix was needed
3. Typing fix for the tests under the full tsconfig and a doc correction in `Gates.ts` - `269bce54` (fix)
4. **Task 3: three-file write-side rule, overview rows, AGENTS.md, ADR-QD-240 note** - `9e709d39` (docs)

**Plan metadata:** the commit that carries this SUMMARY (docs: complete plan).

## Expectation changes

None. No existing test was edited. `v4-ui-smoke.test.ts` gained two cases and three import lines; nothing in it changed meaning. All 199 earlier effect-ui tests pass untouched with the gate's Model now holding the key (page-state tests included).

## Deviations from Plan

**1. [Rule 3 - Blocking] `Reading.ts` modified (not in `files_modified`)**
- **Found during:** Task 1. A Subscription cannot read `reads`, so the state needed a key-taking form of the read.
- **Fix:** exported `readKeyed(result, key)`; `read(result, subject)` is now `readKeyed(result, subject?.key)`, same semantics (`undefined` reads `Pending`).
- **Commit:** `d105aa81`.

**2. [Rule 3 - Blocking] The gate's Model and message set changed**
- **Found during:** Task 1. See mechanism consequence 2. The Model was `Schema.Struct({})` and is now `{ subject: NullOr(SubjectKey) }`; the message is `Checked | SubjectChanged` and the `reads` entry for the subject carries `onChange`. `Gates.ts` module doc corrected to say a gate keeps no verdict, only the subject key.
- **Commit:** `d105aa81`, `269bce54`.

**3. [Plan note] ADR-QD-240 amended here, not in plan 20**
- The orchestrator's instruction for this plan was to record the mechanism by a dated amendment, so the note is in ADR-QD-240 (Rev 1.1, CCR-QD-536); plan 20 need not repeat it. `spec/README.md` (Rev 1.566) and `spec/overview.md` (Rev 1.202) bumped with `spec-revise.mjs`.

**4. [Rule 1 - Bug] Test typing under `pnpm typecheck`**
- `DecisionEvaluation<never>` and a `Layer<never>` parameter did not typecheck under the full tsconfig. Fixed in `269bce54`.

**Total deviations:** 4 (2 blocking, 1 bug, 1 plan note). **Impact:** none on scope. Plan 20 should know the effect-ui ADR is already amended and that the id changes with a state change.

## Issues Encountered

None beyond the typing fix. `examples/effect-ui-newsroom` ran in the full `vitest run` and passed.

## Verification

At `9e709d39`: `pnpm vitest run`, `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck` (after the typing fix), `pnpm lint`, `pnpm circular`, `pnpm spec:api` (1067 exports documented), `pnpm spec:package` (10 packages), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass) all exit 0, and `check-house-style` (763 files clean), `check-doc-examples`, `check-dod-table`. `pnpm-lock.yaml` diff against the base is empty. The only test files changed against the base are `GateRegistration.test.ts` and `v4-ui-smoke.test.ts`.

## Known Stubs

None.

## Threat Flags

None. T-121-12 (server role) is mitigated by merging the layer only under the client role, and by the Subscription build never running on the server; the test renders under `role: "server"` with a built registry and asserts it stays empty. T-121-13 by the `qadi-effect-ui-gate-` prefix, with a test that two layers over one registry mint a colliding first id that core disambiguates (`~n`) and that none starts with a `useId` form. T-121-14 by the Subscription's Scope, with tests for unmount and closing a page with two gates. T-121-SC: nothing installed.

## Next Phase Readiness

Plan 09 can proceed. The dock reads effect-ui gates once a page passes `gates`. The cross-binding BDD scenario stays with plan 18.

## Self-Check: PASSED

- `packages/effect-ui/src/GateRegistration.ts` and `packages/effect-ui/test/GateRegistration.test.ts` exist.
- Commits `d105aa81`, `a51588cb`, `269bce54` and `9e709d39` are ancestors of HEAD.
- The three acceptance greps for Task 1 hold: one `qadi-effect-ui-gate-`, no module-scope `let` or `var`, and no `GateRegistration` in `index.ts`.
