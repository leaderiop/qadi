---
phase: QD-121-model
plan: 06
subsystem: devtools
tags: [gate-registry, devtools, tests, characterisation, core-contract]

requires:
  - phase: QD-121-model
    provides: "plan 05's devtools source on core's GateInstance and GateRegistry, which left devtools' own tests red"
provides:
  - "devtools' fixtures, helpers, registry double and type pins are core GateInstances (binding react, policy GatePolicy.Body) and core's GateRegistry; no restated gate type is left anywhere"
  - "skewedState(instance, state) in test/helpers.ts: the one no-cast way a test builds an out-of-union gate state"
  - "pnpm check:pr exits 0 at the tip; the red window plan 04 opened is closed"
affects: [QD-121 plan 07 (key grouping, instancesAsking), 20 (surface compare and prose)]

requirements-completed: [DVMOD-05]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

plan_head_before: 3499395d718baa08ad54d99d90c407735d5cb745
plan_head_after: 1f61fe948c927dca53468551c8e40f0817439060

tech-stack:
  added: []
  patterns:
    - "A test fixture for a core gate takes the old call shape (`policy?: Policy`) and wraps it in GatePolicy.Body once, so every call site and pinned value stays as written"
    - "An out-of-union state or element is built by Object.assign({}, instance, { state }): the intersection is assignable to GateInstance with no cast"

key-files:
  created:
    - .planning/phases/QD-121-model/121-06-base.sha
    - .planning/phases/QD-121-model/121-06-join.diff
  modified:
    - packages/devtools/test/gateRegistryDouble.ts
    - packages/devtools/test/helpers.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools/test/model/Gates.join.characterisation.test.ts
    - packages/devtools/test/model/Gates.test.ts
    - packages/devtools/test/model/Gates.tst.ts
    - packages/devtools/test/model/ConfigureInputs.tst.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/GatesFeed.test.ts
    - packages/devtools/test/react/gatesProp.ts
    - packages/devtools/test/react/questionsPanelInput.ts
    - packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx
    - packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx
    - packages/devtools/test/react/QuestionsPanel.gates.test.tsx
    - packages/devtools/test/react/QuestionsPanel.thunk.test.tsx
    - packages/devtools/test/react/Lens.adapter.test.tsx
    - packages/devtools/test/react/Lens.dock.test.tsx
    - packages/devtools/test/react/Lens.dock.characterisation.test.tsx
    - packages/devtools/test/react/Lens.questions.characterisation.test.tsx
    - packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx
    - packages/devtools/test/react/DockRegistryReads.test.tsx
    - packages/devtools/test/react/DevtoolsDock.test.tsx
    - packages/devtools/test/react/VerdictTreatment.test.tsx

key-decisions:
  - "The registry double's update keeps a `state: string` parameter, not GateState: two property tests move a guard to a state outside core's union (Suspended), and the double models a skewed core through skewedState"
  - "The shared fixtures (`instance`, `gate`) keep `policy?: Policy` and wrap it in GatePolicy.Body, so no call site's policy argument changed"
  - "The surface pin states both DockModelInputs[\"gates\"] and DevtoolsDockProps[\"gates\"] as GateRegistry | undefined, because the model's input type is private to the barrel and the prop is the public one"

duration: 24 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 06: Devtools tests on core's gate contract Summary

**Devtools' own tests (22 files) now build core `GateInstance`s and a core `GateRegistry`, the 48-row join decides the same rows over the new fixture shape, and `pnpm check:pr` exits 0 at the tip.**

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `b66673b6` | `gateRegistryDouble.ts`, `helpers.ts` (`guard`, new `skewedState`) and `Gates.join.characterisation.test.ts` on core's types; the join's 48 cells pass; the join's diff against the plan base has no `TABLE`, `recordOf` or `it(` line |
| 2 | `1f61fe94` | every other fixture, helper and type pin: rows 2 (fixture part), 6, 13 and 17 |

The tracer's verify (`pnpm vitest run --project devtools .../Gates.join.characterisation.test.ts`) passed before expansion.

## Expectation changes

Each is (file, title, old, new, approval row). Values not listed are byte for byte as before. No asserted value moved anywhere.

**Row 1** (`Gates.join.characterisation.test.ts`): fixture `guard` was `{ id, kind: "Can", policy, state: "Allowed" }` typed `GateInstanceLike`; now `{ id, binding: "react", kind: "Can", policy: GatePolicy.Body({ policy }), state: "Allowed", resource: undefined, element: undefined }` typed `GateInstance`. Annotations on `listed`, `emptyRegistry`, `Cell.registryInstances` and `registries[].instances` are `GateInstance`. Inside the adapter's marker lines, `registryOf`'s return type `GateRegistryLike` is core's `GateRegistry`. `TABLE`, `recordOf` and both titles and assertions are unchanged.

**Row 2, fixture part** (`Gates.test.ts`, "GROUPS A POLICY BUILT TWICE, because equality is structural"): the `instance` fixture takes row 1's shape and still accepts `policy?: Policy`. The test's title, comment and the three `instancesAsking` tests are unchanged here (plan 07).

**Row 13** (type and fixture shape only, every value kept): `gateRegistryDouble.ts`, `helpers.ts`, `react/gatesProp.ts`, `react/questionsPanelInput.ts`, `react/QuestionsPanel.characterisation.test.tsx`, `react/QuestionsPanel.feed.characterisation.test.tsx`, `react/Lens.dock.characterisation.test.tsx`, `react/Lens.questions.characterisation.test.tsx`, `react/ConfigureFirstRender.characterisation.test.tsx`, `react/DockRegistryReads.test.tsx`, `model/ConfigureInputs.tst.ts`. A guard literal gains `binding: "react"`, `policy: GatePolicy.Body({ policy })`, `resource: undefined`, `element: undefined` (where absent), and the `GateInstanceLike`/`GateRegistryLike` imports became core's. The same shape change applies, on the same footing, to non-listed files that built the same fixture: `Lens.adapter.test.tsx`, `Lens.dock.test.tsx`, `DevtoolsDock.test.tsx`, `QuestionsPanel.gates.test.tsx`, `QuestionsPanel.thunk.test.tsx`, `DockModel.test.ts`, `GatesFeed.test.ts`.

**Row 17** (skewed states, assertions byte for byte; built with `skewedState(instance, state)`):
- `Gates.test.ts`, "puts a state it does not know AFTER the ones it does": old `instance({ id: "a", state: "Somersault" })`, new `skewedState(instance({ id: "a" }), "Somersault")`.
- `Gates.test.ts`, "pairs each question with the guards asking it, in registry order": old `instance({ id: "c", policy: isAdmin, state: "Suspended" })`, new `skewedState(instance({ id: "c", policy: isAdmin }), "Suspended")`.
- `VerdictTreatment.test.tsx`, "names each guard's treatment, and shows an unknown state as itself": old two literal guards, new `guard("a", canRead, { state: "Failed" })` and `skewedState(guard("b", canRead), "Suspended")`.
- `QuestionsPanel.characterisation.test.tsx` and `QuestionsPanel.feed.characterisation.test.tsx`: `hook(id, state: string)` builds its guard through `skewedState`, so "unrecognised and toString" keeps `hook("a", "Suspended")` and `hook("b", "toString")`.
- `DockModel.test.ts` and `GatesFeed.test.ts`, the two property tests whose state pool includes `"Suspended"`: the add command wraps `guard(...)` in `skewedState(..., nth(states, command.state))`; the update command passes the state to the double, which takes a string (see Deviations).

**Row 6** (`surface.tst.ts`): `GateInstanceLike` and `GateRegistryLike` leave both lists; the test "GateRegistryLike is the two methods react's registry has, and no more" is replaced by "the dock model reads core's GateRegistry, and the dock's prop is the same type", which pins `DockModelInputs["gates"]` and `DevtoolsDockProps["gates"]` as `GateRegistry | undefined`. `model/Gates.tst.ts` re-points to `GateInstance`. No negative pin was removed or added, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table are unchanged.

**Type or read adaptations to the shape a locked decision states** (every compared value kept):
- `questionsPanelInput.ts` (the panel input's grouping read) and the oracle in `DockModel.test.ts`, "(property) the questions store agrees with its oracle": `Equal.equals(one.policy, question.policy)` became `Equal.equals(one.policy, GatePolicy.Body({ policy: question.policy }))`, because a guard's policy is a `GatePolicy`. The grouping it computes is the same.
- `Gates.test.ts`, "is false for a ref that was never attached": `element: null` in the fixture is refused by core's `object | undefined`, so the instance is `Object.assign({}, instance({ id: "a" }), { element: null })`; the assertion `isLocatable(...) === false` is unchanged.
- `Gates.test.ts`, "orders worst news first": the state list is declared `ReadonlyArray<GateState>` (`orderedStates`); the same five states in the same order.

## Deviations from Plan

**1. [Rule 1 - Type fit] The registry double's `update` keeps `state: string`.** The plan says `update(id, state: GateState)`. Two property tests (`DockModel.test.ts`, `GatesFeed.test.ts`) draw their update state from a pool that includes `"Suspended"`, and they must keep doing so for the same strength. A `GateState` parameter would need a cast there. The double now stores `skewedState(existing, state)`, so no `as` appears, and its doc says why. Files: `gateRegistryDouble.ts` (it now imports `skewedState` from `helpers.ts`).

**2. A `pnpm check:pr` run failed once on `examples/effect-ui-newsroom/test/Concurrency.test.ts`**, "50 interleaved renders for two subjects each hold only their own subject's decisions" (`editor 0: expected +0 to be above +0`). Nothing in this plan touches that example or effect-ui. The file passed twice alone, and a second full `pnpm check:pr` exited 0, so it is a load-sensitive flake of an untouched file, not caused here. Worth a look by whoever owns that example if it recurs.

**Total deviations:** 1 auto-fixed, 1 note. **Impact:** none on scope; nothing outside `packages/devtools/test` changed.

## Verification

All pass at `1f61fe94`: `pnpm vitest run` (devtools project 121 files, 2279 tests), `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck`, `pnpm lint` (house style 759 files clean; warnings only in untracked `.codex`), `pnpm circular`, `pnpm spec:api`, `pnpm spec:package`, `pnpm spec:examples`, `pnpm spec:website-examples`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail), and `pnpm check:pr` (exit 0, 19 of 20 steps, mutation skipped by design). `git grep -e GateInstanceLike -e GateRegistryLike -- packages examples features scripts` prints nothing; `git grep -e " as GateInstance" -e " as GateState" -- packages/devtools/test` prints nothing; `git diff <base> -- pnpm-lock.yaml` is empty.

## Known Stubs

None.

## Threat Flags

None. T-121-09 is mitigated: the join's `TABLE`, `recordOf` and `it(` lines show no diff against the plan base (`121-06-join.diff`), and every changed expectation is listed above with its row. T-121-SC: nothing installed, lockfile unchanged.

## Self-Check: PASSED

- `packages/devtools/test/helpers.ts`, `packages/devtools/test/gateRegistryDouble.ts`, `.planning/phases/QD-121-model/121-06-base.sha` and `121-06-join.diff` exist.
- Commits `b66673b6` and `1f61fe94` are ancestors of HEAD; `git rev-list --count` from `plan_head_before` is 2.
