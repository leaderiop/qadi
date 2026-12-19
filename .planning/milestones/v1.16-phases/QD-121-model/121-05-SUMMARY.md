---
phase: QD-121-model
plan: 05
subsystem: devtools
tags: [gate-registry, devtools, core-contract, api-surface, package-install, bdd]

requires:
  - phase: QD-121-model
    provides: "plan 03's core GateRegistry.ts (GateInstance, GateRegistry, GatePolicy, makeGateRegistry, gateWriterFor) and plan 04's react atom set that registers into it"
provides:
  - "@qadi/devtools' Gates.ts, GatesFeed.ts and DockModel.ts read core's GateInstance and GateRegistry; GateInstanceLike and GateRegistryLike are gone from its source, barrel and overview rows"
  - "GateGroup.policy is a GatePolicy; grouping and the asked-row join decide what they decided before"
  - "the react-to-dock crossing is proved end to end: the gate-instances BDD scenario, the nextjs example's dock wiring and gate 14's packed consumer all hand a core registry to the dock"
affects: [QD-121 plan 06 (devtools tests reshaped to core's GateInstance), 07 (key grouping), 20 (surface compare and prose)]

requirements-completed: [DVMOD-05]

actuals:
  tokens: 45000
  tasks: 3
  commits: 3

plan_head_before: c147a068bfd63215022fe47bc09ea9ae7a80fa8f
plan_head_after: b730106813ae4b5f30a0ec5a2a395d66e0189ac6

tech-stack:
  added: []
  patterns:
    - "A group's display name is read through Match.tagsExhaustive over GatePolicy: a Body gives policyLabel(policy), a Ref gives the ref's text before its last #"
    - "A packed consumer builds a registry with core's makeGateRegistry and writes a guard through gateWriterFor, wrapping subscribe only to count the feed's subscriptions"

key-files:
  created:
    - .planning/phases/QD-121-model/121-05-base.sha
  modified:
    - packages/devtools/src/model/Gates.ts
    - packages/devtools/src/model/GatesFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/react/QuestionsPanel.tsx
    - packages/devtools/src/index.ts
    - packages/devtools/README.md
    - features/features/gate-instances/gate-instances.steps.test.ts
    - features/features/gate-instances/gate-instances.feature
    - examples/nextjs-newsroom/test/dock-wiring.test.tsx
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "Data.taggedEnum values compare structurally under Equal.equals (probed: two GatePolicy.Body values over separately built equal policies are equal, and a Body never equals a Ref), so sameQuestion and instancesAsking use Equal.equals on the GatePolicy as it is; no comparison of the Body arm's policy fields was needed"
  - "A group's label is computed where the group is made, in Gates.ts's gateGroups, not in QuestionsPanel.tsx: the panel never reads a group's label (it labels asked questions with policyLabel), so the Match over GatePolicy sits beside gateGroups"
  - "The gate-instances scenario gained one assertion (a new step: that guard is registered by the react binding) rather than changing an existing one, so the crossing proves binding react end to end"

duration: 12 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 05: The dock reads core's gate registry Summary

**`@qadi/devtools` reads core's `GateInstance` and `GateRegistry` (no `GateInstanceLike` or `GateRegistryLike` left in source, barrel, README or overview), groups guards by `Equal.equals` over their `GatePolicy`, and a react atom set's `gates` now crosses into the dock as one type in the acceptance suite, the nextjs example and gate 14's packed consumer; only devtools' own test files wait for plan 06.**

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `a9f4d1af` | `Gates.ts`, `GatesFeed.ts`, `DockModel.ts`, `QuestionsPanel.tsx`, `index.ts` on core's contract; the gate-instances steps compare `GatePolicy.Body(...)` values and a new step asserts `binding: "react"` |
| 2 | `523d77bf` | the example's dock-wiring test types the registry as core's `GateRegistry`; gate 14's consumer builds its gate with `makeGateRegistry()` and `gateWriterFor(...).register(...)`, `kind: "Can"`, `binding: "react"`, and probes neither deleted name |
| 3 | `b7301068` | `spec/overview.md` Rev 1.201 (two devtools rows removed, the `DevtoolsDock` row says core's `GateRegistry`), `spec/README.md` Rev 1.565 (CCR-QD-538 row), devtools README fence on core's name, `upgrading.md`'s historical fence is a `ts` fence |

The tracer verify (`pnpm exec tsc -b tsconfig.json && pnpm test:bdd`) passed before expansion: 38 files, 606 BDD tests.

## Equal.equals on Data.taggedEnum

Checked by a probe (a temporary devtools test, removed before commit): `Equal.equals(GatePolicy.Body({ policy: p() }), GatePolicy.Body({ policy: p() }))` is `true` for two separately built equal policies, and `Equal.equals(GatePolicy.Body(...), GatePolicy.Ref(...))` is `false`. So `sameQuestion` is unchanged text (`Equal.equals(a.policy, b.policy)`), and `instancesAsking` compares a group's `GatePolicy` with `GatePolicy.Body({ policy })`. Grouping decides what it decided before for body guards; a ref guard is a group of its own text. Key grouping is plan 07's.

## Expectation changes

Every change is (file, title, old, new, approval row). Values not listed are byte for byte as before.

**Row 13.**
- `features/features/gate-instances/gate-instances.steps.test.ts`, the `Then` steps "the first atom set lists {int} guard on {string}" and "the second atom set lists {int} guard on {string}": old `Array.from({ length: count }, () => policyNamed(name))`, new `Array.from({ length: count }, () => GatePolicy.Body({ policy: policyNamed(name) }))`, compared by `assert.deepEqual` as before; the expected count and policy are kept.
- Same file, type only: the `GateInstanceLike` import from `@qadi/devtools` becomes core's `GateInstance` (three annotations); the header and the `questionsAsked` doc name core's contract. `questionsAsked` and `locatable` read `Equal.equals(h.policy, g.policy)` and `element` as before.
- `examples/nextjs-newsroom/test/dock-wiring.test.tsx`: type only. `registryFits: GateRegistryLike` and `captured: GateRegistryLike | undefined` become core's `GateRegistry`; the comment says the two packages meet on core's contract. Both `expect(captured).toBe(...)` assertions are kept.

**Row 17.** `scripts/check-package-install.mjs` (not a test file): the packed consumer's gate literal `kind: "Guard"` becomes `kind: "Can"`, with `binding: "react"`.

**Added, not changed.** One new step in the gate-instances scenarios, "that guard is registered by the {string} binding" (`gate-instances.feature`, scenario "A guard records what it rendered", `And that guard is registered by the "react" binding`). It asserts the react guard's `binding`, which the plan names as the crossing's proof. No existing assertion moved.

Nothing else changed an expectation. `packages/devtools/test/**` is untouched: `git diff <base> -- packages/devtools/test` and `git status --porcelain -- packages/devtools/test` print nothing.

## Deviations from Plan

**1. [Rule 3 - Blocking] Gate 14 keeps a counting wrapper around core's registry's `subscribe`.** The plan says to replace the structural gate literal with `makeGateRegistry()` plus `gateWriterFor(...).register(...)`. The packed consumer's checks "gates feed subscribes once" and "gates feed releases on close" read `gateListeners.size`, which a core registry does not expose. To keep both checks at the same strength, `gateRegistry` is `{ instances: gateStore.instances, subscribe }` where `subscribe` records the listener in `gateListeners` and delegates to the core registry's own `subscribe`. The gate itself is written through `gateWriterFor(gateStore)`, so the second guard ("gates feed follows its registry") goes through the real store and its own notification, replacing the old manual `for (const listener of gateListeners) listener()`. Files: `scripts/check-package-install.mjs`.

**2. The plan puts the label `Match` in `QuestionsPanel.tsx`; it lives in `Gates.ts`.** `QuestionsPanel.tsx` never reads a group's label (it labels asked questions with `policyLabel(question.policy)`, unchanged). `GateGroup.label` is computed in `gateGroups`, so the `Match.tagsExhaustive` over `GatePolicy` (Body gives `policyLabel(policy)`, Ref gives the text before its last `#`, the whole text when there is none) sits beside it. `QuestionsPanel.tsx` changed only its `GateInstanceLike` type to core's `GateInstance`. Plan 07 adds the catalogue-declared name.

**3. `Dock.tsx` needed no edit.** `{...feed}` handed to `DevtoolsDock` compiles once the dock takes core's `GateRegistry`; the example's `tsc --noEmit` is clean.

**4. `spec/behaviors/28-devtools-screens.md` is unchanged.** Every fence naming a removed type there is a `ts` listing or a requirement fence, none is compiled, and the prose is plan 20's. `spec:examples` confirms it.

**5. `apps/website/.../devtools.md` block 1 needed no edit.** Its `gates: GateRegistry` now fits the dock's type, as plan 04 predicted; only `reference/upgrading.md` block 19 and the devtools README's compiled fence failed, and both are fixed (the former as a `ts` fence, the plan's own instruction; the latter re-pointed to core's `GateRegistry`).

**6. An acceptance criterion's grep cannot print nothing.** `git grep -n -e GateInstanceLike -e GateRegistryLike -- ... spec/overview.md` matches the Rev 1.119 entry of the overview's change history (history is exempt, and rewriting it would corrupt the record). Over `packages/devtools/src`, `packages/devtools/README.md`, `examples`, `features` and `scripts` it prints nothing. The overview's table rows and the `DevtoolsDock` row no longer name either type.

**Total deviations:** 1 auto-fixed (blocking), 5 notes. **Impact:** none on scope.

## Red window for plan 06

Plan 06 restores these; everything else is green.

**`pnpm vitest run --project devtools`**: 16 files fail (97 tests of 2242, 105 files pass). Every failure is a fixture built in the old shape (a bare `Policy` as a guard's `policy`, `kind` or `state` as a free string, no `binding`), which `gateGroups`'s label `Match.tagsExhaustive` over `GatePolicy` refuses:
- `test/model/ConfigureRule.test.ts` (4)
- `test/model/DockModel.characterisation.test.ts` (4)
- `test/model/DockModel.listeners.test.ts` (18)
- `test/model/DockModel.test.ts` (8)
- `test/model/Gates.join.characterisation.test.ts` (1)
- `test/model/Gates.test.ts` (0 tests run; fails on the import of the deleted `GateInstanceLike`)
- `test/react/ConfigureFirstRender.characterisation.test.tsx` (6)
- `test/react/DevtoolsDock.test.tsx` (4)
- `test/react/DockRegistryReads.test.tsx` (4)
- `test/react/Lens.adapter.test.tsx` (2)
- `test/react/Lens.dock.characterisation.test.tsx` (10)
- `test/react/Lens.dock.test.tsx` (4)
- `test/react/Lens.questions.characterisation.test.tsx` (4)
- `test/react/QuestionsPanel.characterisation.test.tsx` (9)
- `test/react/QuestionsPanel.feed.characterisation.test.tsx` (15)
- `test/react/QuestionsPanel.thunk.test.tsx` (4)

**`pnpm exec tsc -p tsconfig.test.json`** (the second half of `pnpm typecheck`): errors only in these devtools test files, all from the deleted names or the old fixture shape: `test/gateRegistryDouble.ts`, `test/helpers.ts`, `test/model/ConfigureInputs.tst.ts`, `test/model/DockModel.test.ts`, `test/model/Gates.join.characterisation.test.ts`, `test/model/Gates.test.ts`, `test/model/Gates.tst.ts`, `test/model/GatesFeed.test.ts`, `test/react/ConfigureFirstRender.characterisation.test.tsx`, `test/react/DevtoolsDock.test.tsx`, `test/react/DockRegistryReads.test.tsx`, `test/react/gatesProp.ts`, `test/react/Lens.adapter.test.tsx`, `test/react/Lens.dock.characterisation.test.tsx`, `test/react/Lens.dock.test.tsx`, `test/react/Lens.questions.characterisation.test.tsx`, `test/react/QuestionsPanel.characterisation.test.tsx`, `test/react/QuestionsPanel.feed.characterisation.test.tsx`, `test/react/QuestionsPanel.gates.test.tsx`, `test/react/QuestionsPanel.thunk.test.tsx`, `test/react/questionsPanelInput.ts`, `test/surface.tst.ts`. Notably the shared helpers `test/gateRegistryDouble.ts`, `test/helpers.ts`, `test/react/gatesProp.ts` and `test/react/questionsPanelInput.ts` hold the old fixture shape that most red files use.

**`pnpm test:tstyche packages/devtools`**: 3 files fail with `Module '"../../src/model/Gates.ts"' has no exported member 'GateInstanceLike'` or `'GateRegistryLike'` (ts 2305): `test/model/ConfigureInputs.tst.ts`, `test/model/Gates.tst.ts`, `test/surface.tst.ts`. 61 tests pass.

Outside devtools' own test files nothing is red: `pnpm typecheck`'s first half (`tsc -b tsconfig.json`) is clean, and so is `tsc -p tsconfig.test.json` for every other project (the plan 04 reds in `features/` are gone).

## Verification

All pass at `b7301068`: `pnpm exec tsc -b tsconfig.json`; `pnpm vitest run --project react`; `pnpm vitest run --project core` (4408 tests); `pnpm test:bdd` (38 files, 606 tests); `pnpm lint` (exit 0, warnings only in untracked `.codex`; house style 759 files clean); `pnpm circular`; `pnpm spec:api` (1067 exports documented); `pnpm spec:package` (10 packages, 624 runtime exports); `pnpm spec:examples`; `pnpm spec:website-examples`; `node scripts/spec-revise.mjs --check`; `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail). In `examples/nextjs-newsroom`: `pnpm build`, `pnpm --filter @qadi/example-nextjs typecheck` and `pnpm --filter @qadi/example-nextjs test` (7 files, 43 tests). `git diff <base> -- pnpm-lock.yaml` prints nothing and nothing was installed.

The orchestrator's three items are green: the gate-instances steps compile and pass; the example's `Dock.tsx` and `dock-wiring.test.tsx` compile and pass; `pnpm spec:website-examples` passes (`devtools.md` block 1 by the dock's new type, `upgrading.md` block 19 as a `ts` fence).

`.changeset/dock-takes-the-gate-registry.md` still names `GateRegistryLike`: it is a changeset for an earlier released change, the plan names no changeset here, and none was written or edited.

## Known Stubs

None.

## Threat Flags

None. T-121-32 is mitigated: grouping and the asked-row join compare `GatePolicy.Body` of the asked policy through `Equal.equals`, probed structural, and the gate-instances scenario, the example's dock wiring and gate 14 prove the crossing with every expected outcome kept. T-121-SC: nothing installed, lockfile unchanged.

## Self-Check: PASSED

- `packages/devtools/src/model/Gates.ts`, `features/features/gate-instances/gate-instances.steps.test.ts` and `.planning/phases/QD-121-model/121-05-base.sha` exist.
- Commits `a9f4d1af`, `523d77bf` and `b7301068` are ancestors of HEAD; `git rev-list --count` from `plan_head_before` is 3.
- `grep -c GateInstanceLike` prints 0 for `packages/devtools/src/model/Gates.ts`, `packages/devtools/src/index.ts` and the gate-instances steps; `grep -c 'kind: "Guard"' scripts/check-package-install.mjs` prints 0.
