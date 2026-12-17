---
phase: QD-122-dock-island
plan: 05
subsystem: gate-registry
tags: [gate-instance, decision-id, core, react, effect-ui]

requires:
  - phase: QD-122-dock-island
    provides: "ADR-QD-243 and the id ledger (plan 01)"
provides:
  - "GateInstance.decisionId: string | undefined (core)"
  - "decisionIdOf(outcome), the one rule both bindings call, on core's root"
  - "GateHandle.update(state, decisionId): a change of either is a write"
  - "react's reconcile and effect-ui's registration write the id from the read their render uses"
affects: [QD-122 plan 06 (marker), plan 32 (devtools, features, example and gate-14 literals, overview row), the lens link and flash plans]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3

key-files:
  created:
    - packages/core/test/DecisionOutcome.decisionId.test.ts
    - packages/react/test/GateWriter.decisionId.test.tsx
  modified:
    - packages/core/src/GateRegistry.ts
    - packages/core/src/DecisionOutcome.ts
    - packages/core/src/index.ts
    - packages/react/src/GateWriter.ts
    - packages/react/src/useGate.ts
    - packages/effect-ui/src/GateRegistration.ts
    - packages/effect-ui/src/Gates.ts

key-decisions:
  - "GateHandle.update takes (state, decisionId) with both required, so a writer cannot forget the id; the registry's no-op test compares both, which is what makes a same-verdict re-decision a write and an unchanged pair no write"
  - "GateWanted (react) carries decisionId, filled in useGates from decisionIdOf on the outcome that already gives the state"
  - "effect-ui's id is a Subscription dep (null when absent, since a dep cannot be undefined), so a changed id is a close and a start exactly as a changed state is"

requirements-completed: [DVISL-07]

duration: 25 min
completed: 2026-12-06
plan_head_before: db3bf333cb7da0a6041799ec3026396f921c55bf
plan_head_after: 32a3d61d98bcaabe3fbc732caa8506cc8a8bc8db
commits: 3
status: complete
---

# Phase QD-122 Plan 05: Gate instances carry the decision id Summary

**`GateInstance.decisionId`, filled by both bindings through one core rule (`decisionIdOf`) on the `outcomeOf` read their render already makes.**

## What was built

- Core: `decisionId` on `GateInstance` (doc comment gives each absence), `decisionIdOf` in `DecisionOutcome.ts` (hoisted `Match.tagsExhaustive`; `Allowed`/`Denied` answer `evaluationId` only for an `Allow`/`Deny`, checked by tag), exported from the root and listed in `surface.test.ts`. `GateRegistry.ts` gained no import.
- The handle's `update` takes `(state, decisionId)`; a change of either is a write.
- React: `GateWanted.decisionId`, filled in `useGates`; `reconcile` registers it and tells kept handles both.
- Effect UI: `registrationOf` reads `readKeyed` once and passes `state` and `decisionId` from that outcome; the id is a Subscription dep.

## Owner approval row 9 (core, react, effect-ui)

Every change is an added `decisionId: undefined` on an instance literal or expected record, or an added second `undefined` argument on `handle.update(...)` (the signature change, in `update` calls only). No value, title or count changed, and no registration-count assertion moved.

| File | Title | Old | New |
| ---- | ----- | --- | --- |
| packages/core/test/GateRegistry.store.test.ts | the `instance` builder, and every `handle.update("X")` call (11) plus the model test's `target.update(operation.state)` and its handle type | no `decisionId`, one argument | `decisionId: undefined`, `update("X", undefined)` |
| packages/core/test/GateRegistry.test.ts | the two instance literals in "lists a react body and an effect-ui ref ...", the `gate` builder in "a supplied reporter that throws ...", and `second.update("Allowed")` | no `decisionId`, one argument | `decisionId: undefined`, `update("Allowed", undefined)` |
| packages/react/test/GateRegistry.store.test.ts | the `instance` builder and one `handle.update("Allowed")` | same | same |
| packages/react/test/DeveloperSignalReporters.test.tsx | the instance literal near line 131 | no `decisionId` | `decisionId: undefined` |
| packages/react/test/GateWriter.reconcile.test.ts | the `want` helper | no `decisionId` | `decisionId: undefined` |
| packages/react/test/GateWriter.test.tsx | `wantedOf` | no `decisionId` | `decisionId: undefined` |
| packages/effect-ui/test/GateRegistration.test.ts | the expected record of "one mounted Can registers once ..." (via `fieldsOf`), and the two hand-registered instances | no `decisionId` | `decisionId: undefined` |

Listed files that needed no change (the compiler reported nothing, and their suites pass): `support/gates.ts`, `GateWriter.kinds.test.tsx`, `GateRegistry.test.tsx`, `GateRegistration.characterisation.test.tsx`, `QadiProvider.pending.test.tsx`, `QadiProvider.lifetime.test.tsx`. Every `it(` title in core's store test is unchanged (0 changed lines).

## Deviations from Plan

**1. [Rule 3 - Blocking] `GateHandle.update` signature.** The plan says a change of `decisionId` alone is a write "as a change of `state` is", but `update(state)` could not carry an id. The signature became `update(state, decisionId)`, both required. This is why `handle.update(...)` call sites in core and react store tests gained a second argument (row 9, above). `GateRegistry.tst.ts` got the positive pin as planned.

**2. Effect UI's id path is tested through `gateRegistration`, not through a real gate rendering an `Allow`.** See the finding below: an Effect UI gate can only hold a seed.

## FINDING for the owner (not changed here)

ADR-QD-243 and this plan define `decisionIdOf` as `undefined` for any seeded verdict ("a seed carries no evaluation id"). In the code a `SeededAllow`/`SeededDeny` does carry an `evaluationId` field (`AllowSeedFields` is the wire's allow minus `_tag`, `subjectId` and `trace`, so `evaluationId` stays), and the dock's own `DecisionOutcome` tests construct seeds with one. More important: `DecisionEvaluator` (`packages/effect-ui/src/DecisionLayer.ts`) returns `SeededDecision` only, and `localEvaluation` wraps the evaluated decision with `seededDecisionOf(...)`. So every Effect UI gate renders a seed, and with the rule as written **an Effect UI gate always registers `decisionId: undefined`**. The effect-ui half of D-28 is wired and tested but inert in practice, so the lens link and the flash on re-decide would only work for React guards. If the owner wants them for Effect UI too, the one-line change is in `decisionIdOf` (answer a seed's own `evaluationId`), plus ADR-QD-243's second bullet and the `DecisionOutcome.decisionId.test.ts` seeded case; for a hydrated server seed the id would be the server's evaluation, which no timeline entry of the page holds, so the dock would show "no link" for it. I did not change this: the must-have states the seeded rule explicitly.

## Red window (plan 32 closes it)

The flat test program (`pnpm exec tsc -p tsconfig.test.json`) reports no error under `packages/core/`, `packages/react/` or `packages/effect-ui/`, and no global error. It still reports one error in each of these 14 files, all `GateInstance` literals missing `decisionId`:

- packages/devtools/test/helpers.ts
- packages/devtools/test/model/Gates.join.characterisation.test.ts
- packages/devtools/test/model/Gates.test.ts
- packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx
- packages/devtools/test/react/DevtoolsDock.test.tsx
- packages/devtools/test/react/DockRegistryReads.test.tsx
- packages/devtools/test/react/Lens.adapter.test.tsx
- packages/devtools/test/react/Lens.dock.characterisation.test.tsx
- packages/devtools/test/react/Lens.dock.test.tsx
- packages/devtools/test/react/Lens.questions.characterisation.test.tsx
- packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx
- packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx
- packages/devtools/test/react/QuestionsPanel.gates.test.tsx
- packages/devtools/test/react/QuestionsPanel.thunk.test.tsx

`features/`, `examples/` and gate 14's consumer are outside that program and also pending (plan 32), as is `decisionIdOf`'s `spec/overview.md` row. Note for plan 32: `packages/devtools/test/gateRegistryDouble.ts` has its own `update(id, state)` double, which is the devtools double's own and not `GateHandle`, so it does not need the second argument.

## Verification

- `pnpm vitest run --project core | react | effect-ui`: 4415, 966 and 223 tests pass.
- `pnpm test:tstyche packages/core`: passes, including the new `decisionId` pin.
- `tsc -b packages/core packages/react packages/effect-ui`: clean. `node scripts/check-house-style.mjs`: clean (`gate-registry-leaf`, `DECISION_READ_BUDGET`).
- `pnpm-lock.yaml` diff against the base: empty. `GateRegistry.ts` import lines changed: 0.

## Known Stubs

None.

## Threat Flags

None. T-122-12 is pinned: the react test "an unchanged id and state is no write" and effect-ui's existing "a re-render with an unchanged state registers once and writes no update".

## Self-Check: PASSED

Created files exist; commits 760f7ca30, 9cc81927f and 32a3d61d9 are ancestors of HEAD.
