---
phase: QD-122-dock-island
plan: 32
subsystem: gate-registry
tags: [gate-instance, decision-id, surface, gate-14, fixtures]

requires:
  - phase: QD-122-dock-island
    provides: "GateInstance.decisionId and decisionIdOf (plan 05), ADR-QD-243 and CCR-QD-545 (plan 01)"
provides:
  - "decisionIdOf documented in spec/overview.md and probed by gate 14's packed consumer"
  - "decisionId on every remaining GateInstance literal, closing plan 05's red window"
affects: [QD-122 plan 07 (decision link) and every later plan, which now start from a green repository]

actuals:
  tokens: 9000
  tasks: 2
  commits: 4

key-files:
  created: []
  modified:
    - spec/overview.md
    - spec/README.md
    - scripts/check-package-install.mjs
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
    - packages/react/test/GateWriter.reconcile.tst.ts

key-decisions:
  - "The shared builders (helpers.ts guard, the Gates and QuestionsPanel builders) got the field once each; no builder gained a decisionId parameter, since no fixture renders a decision"
  - "gate 14's probe builds an Allowed outcome from a real evaluate allow and a Pending one, so the helper is exercised on both an answering and a non-answering outcome"

requirements-completed: []

duration: 40 min
completed: 2026-12-06
plan_head_before: c4c632ebc8a7f20045d9e56334d787c9ec918967
plan_head_after: 2b8dc6b988f731adb2b868f55759aed35dd65ede
commits: 4
status: complete
---

# Phase QD-122 Plan 32: decisionIdOf published, every GateInstance literal carries decisionId Summary

**`decisionIdOf` has its overview row and a packed-consumer probe, 14 devtools test builders state `decisionId`, and every gate this change touches is green again.**

## What was built

- `spec/overview.md` (Rev 1.212 to 1.214): a `decisionIdOf` row (ADR-QD-243, ADR-QD-017) and `decisionId` on the `GateInstance` row. `spec/README.md` (Rev 1.581 to 1.582): the `CCR-QD-545` register row names `decisionIdOf` and the probe. Both bumped with `scripts/spec-revise.mjs`.
- Gate 14's consumer imports `decisionIdOf` and `DecisionOutcome`, expects an `Allowed` outcome built from a real `evaluate` allow to answer that allow's `evaluationId` and a `Pending` outcome to answer `undefined`, and both its `GateInstance` literals carry `decisionId: undefined`.
- Row 9's remaining fixtures (list below).

## Surface addition

`decisionIdOf` only (already exported by `@qadi/core`'s root since plan 05; this plan documents and probes it). No other name was added.

## Owner approval row 9 (devtools tests, features, example, gate 14)

Every change is one added `decisionId: undefined,` line. The fixtures render no decision, so `undefined` is the right value. No title, count or other value changed.

| File | Title / site | Old | New |
| ---- | ------------ | --- | --- |
| scripts/check-package-install.mjs | the `gate` literal and the `coreGate` literal | no `decisionId` | `decisionId: undefined` |
| packages/devtools/test/helpers.ts | `guard` builder | no `decisionId` | `decisionId: undefined` |
| packages/devtools/test/model/Gates.join.characterisation.test.ts | local `guard` | same | same |
| packages/devtools/test/model/Gates.test.ts | `instance` builder (before `...fields`) | same | same |
| packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx | `guard` | same | same |
| packages/devtools/test/react/DevtoolsDock.test.tsx | `guard` in "the gate registry lives as long as the dock" | same | same |
| packages/devtools/test/react/DockRegistryReads.test.tsx | `makeRegistry`'s held instance | same | same |
| packages/devtools/test/react/Lens.adapter.test.tsx | `guard(id, element)` | same | same |
| packages/devtools/test/react/Lens.dock.test.tsx | `guard(id, element)` | same | same |
| packages/devtools/test/react/Lens.dock.characterisation.test.tsx | `guard(id, element)` | same | same |
| packages/devtools/test/react/Lens.questions.characterisation.test.tsx | `guard(id, element)` | same | same |
| packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx | `gate` builder (before `...fields`) | same | same |
| packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx | `gate` builder | same | same |
| packages/devtools/test/react/QuestionsPanel.gates.test.tsx | `gate` builder | same | same |
| packages/devtools/test/react/QuestionsPanel.thunk.test.tsx | `guardA` | same | same |

Listed files that needed no change (the compiler and every suite reported nothing): `gateRegistryDouble.ts`, `react/gatesProp.ts`, `react/questionsPanelInput.ts`, `model/GatesKey.test.ts`, `features/features/gate-instances/gate-instances.steps.test.ts` and `examples/nextjs-newsroom/test/dock-wiring.test.tsx`. No devtools source file builds a `GateInstance`.

## Deviations from Plan

**1. [Owner-approved type pin] `GateWanted`'s key set.** Found while running Task 2's `pnpm test:tstyche`.

- **File and title:** `packages/react/test/GateWriter.reconcile.tst.ts`, "GateIdentity, GateWanted and Registered hold exactly their fields", line 96.
- **Old:** `expect<keyof GateWanted>().type.toBe<"identity" | "state">()`
- **New:** `expect<keyof GateWanted>().type.toBe<"identity" | "state" | "decisionId">()`
- **Cause:** plan 05 added `decisionId` to `GateWanted` and ran `tstyche` only for `packages/core`, so this react pin went red unnoticed. The file is not named by row 9 or by this plan's file list, so the executor stopped (D-39); the owner approved the one-line change on 2026-12-06.
- **Commit:** 2b8dc6b98, made by the orchestrator.

## Verification (exit codes at 2b8dc6b98)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm lint` | 0 |
| `pnpm circular` | 0 |
| `pnpm vitest run` | 0 (416 files, 10090 tests) |
| `pnpm test:tstyche` | 0 (107 of 107 files, 575 tests, 2 skipped; was 1 failure before 2b8dc6b98) |
| `pnpm test:bdd` | 0 |
| `pnpm spec:api` | 0 (1144 exports) |
| `pnpm spec:package` | 0 (10 packages, 666 runtime exports) |
| `node scripts/spec-revise.mjs --check` | 0 |
| `bash spec/scripts/verify-traceability.sh --strict` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm --filter @qadi/example-nextjs typecheck` | 0 |
| `pnpm --filter @qadi/example-nextjs test` | 0 |

`pnpm-lock.yaml` diff against the base: empty (T-122-SC). `pnpm coverage`, `pnpm mutation` and the website gates were not part of this plan's verify commands and were not run.

## Task Commits

1. Base sha: `ab479857a`
2. Task 1 (tracer): `aa164ff12` (the tracer's end-to-end check, build plus `spec:api` plus `spec:package` plus `spec-revise --check`, passed before Task 2 began)
3. Task 2: `4ab2dba30`
4. Owner-approved pin: `2b8dc6b98`

## Known Stubs

None.

## Threat Flags

None. T-122-73 holds: only `decisionId` was added and no test title or value moved.

## Self-Check: PASSED

Commits ab479857a, aa164ff12, 4ab2dba30 and 2b8dc6b98 are ancestors of HEAD; the listed files exist.
