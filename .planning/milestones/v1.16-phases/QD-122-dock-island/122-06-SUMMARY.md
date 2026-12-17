---
phase: QD-122-dock-island
plan: 06
subsystem: effect-ui-gates
tags: [effect-ui, gate-marker, checkpoint, known-gap]

requires:
  - phase: QD-122-dock-island
    provides: "GateInstance.decisionId and effect-ui's registration writing it (plan 05)"
provides:
  - "The recorded outcome `marker-unsafe` and the owner's choice `unlocatable-effect-ui` (2026-12-06)"
  - "Pins that an Effect UI gate is enumerable and not locatable, and that a Cannot never registers under the server role"
affects: [plan 07 (decision link), plan 13 and 20 (lens list), plan 27 (e2e), plan 30 (decision-id ADR amendment)]

actuals:
  tokens: 6000
  tasks: 3
  commits: 2

key-files:
  created: []
  modified:
    - packages/effect-ui/test/GateRegistration.test.ts

key-decisions:
  - "Task 1 outcome marker-unsafe: no source or test file was changed for it, and packages/effect-ui/src is unmodified"
  - "The D-29 checkpoint fired; the owner chose unlocatable-effect-ui on 2026-12-06: Effect UI gates stay unlocatable, with nothing about the unregistered render changed"
  - "No display: contents mechanism was adopted (neither a style property in the view nor node.style.setProperty in a Mount body)"

requirements-completed: []

duration: 15 min
completed: 2026-12-06
plan_head_before: 9d0e82364cb2eec826003029a8a05724ef9f6c9d
plan_head_after: 7bd80fa033ee9c9fa4905d8576a2d4afb991b87b
commits: 2
status: complete
---

# Phase QD-122 Plan 06: Effect UI gate marker, stopped at the owner decision Summary

**The marker was not built: Effect UI `Can` and `Cannot` stay unlocatable by the owner's choice, and the plan keeps only the server-role and scope-close pins.**

## Outcome

- **Task 1: `marker-unsafe`.** An Effect UI gate cannot get a marker only when registered, without moving its unregistered output or pinned types. No source or test file was changed, so there was nothing to revert. `packages/effect-ui/src` is unmodified.
- **Task 2: the checkpoint fired.** The owner chose **`unlocatable-effect-ui`** on 2026-12-06 (relayed by the orchestrator). Effect UI gates stay unlocatable. No `display: contents` mechanism was adopted.
- **Task 3: the branch's pins only.** See below.

## Evidence for `marker-unsafe`

- `Can` and `Cannot` are headless components. Their view is the consumer's closure, and the gate has no element of its own (`node_modules/effect/dist/ui/Component.d.ts`, `Headless`, around lines 1220-1290).
- `p.part` only decorates an element the consumer applies it to.
- The view and parts get no services (`PartsContext`), so they cannot read whether the gate is registered.
- The two workarounds break the pinned `Gates.tst.ts` types (`Story.parts(Can, ...)`, `Component.Props<typeof Can>`) or the dehydrated output: a wrapper, or a registered flag through a new query entry or shared owner.

## What the owner's choice means

- The lens lists an Effect UI gate as "not locatable", with the reason.
- Plan 27's e2e asserts that listing instead of an outline.
- Nothing about the unregistered render changes: `Gates.ts` and `GateRegistration.ts` are unchanged, `Gates.test.ts` is unchanged, and `pnpm-lock.yaml` is unchanged.
- The Guards list still links each Effect UI gate to its decision, through the owner's amendment that seeds link by `evaluationId` (applied in plan 07). `decisionIdOf` was not touched.

## Known gap

**DVISL-07's on-page outline of an Effect UI `Can` is not met in this phase.** It is a recorded known gap, not a defect. `requirements.mark-complete` was not run for DVISL-07 from this plan.

## Tests added

Task 3 on the `unlocatable-effect-ui` branch adds only the server-role and scope-close pins. Scope close for both kinds and the server role for `Can` were already pinned in `GateRegistration.test.ts`, so two cases were added there (the helpers are file-local, and no marker exists to deserve a `GateMarker.test.ts`):

- a registered `Can` and `Cannot` hand the registry `element: undefined` (the unlocatable fact: if a later change gives a gate a node, this fails and the decision is reopened);
- under the server role a `Cannot` registers nothing and renders as with no registry.

The byte-for-byte unregistered markup comparison was not written: it guards a marker that does not exist, and no render path changed.

Commit: `7bd80fa03`.

## Owner approval row 10

No change was needed. No existing test that hands `decisionLayer({ gates })` and pins markup gained a marker element, and no unregistered pin moved.

## Hand-offs

- **Plan 07:** applies the seed-by-`evaluationId` link, which is what keeps the Guards list linking Effect UI gates. `decisionIdOf` is its job.
- **Plan 13 or 20 (the lens list):** list an Effect UI gate as "not locatable" with the reason that the gate is headless and has no node of its own. Not built here.
- **Plan 27 (the effect-ui e2e):** assert that listing, not an outline. Not built here.
- **Plan 30 (decision-id ADR):** amend ADR-QD-243's marker bullet (section 3, "A registered Effect UI gate renders inside a marker") to record the owner's choice and the evidence above, and bump it with `scripts/spec-revise.mjs`. This plan did not edit it, because the plan's resume signal assigns that amendment to plan 30. The same amendment should record that ADR-QD-240's `element: undefined` stays.

## Deviations from Plan

**1. [Plan branch] No `GateMarker.test.ts`.** The plan lists it as an artifact for the marker branches. On `unlocatable-effect-ui` no marker exists, so the two pins went into `GateRegistration.test.ts`, which holds the helpers they use.

No Rule 1-3 deviations. No auth gates.

## Verification

- `pnpm vitest run --project effect-ui`: 19 files, 225 tests pass.
- `pnpm test:tstyche packages/effect-ui`: 5 files, 23 tests pass.
- `pnpm exec tsc -b packages/effect-ui`: no errors.
- `node scripts/check-house-style.mjs`: clean (829 files).
- Repo-wide `pnpm typecheck` was not run: plan 05's red window (14 `GateInstance` literals under `packages/devtools/test`) stays open until plan 32.

## Known Stubs

None.

## Threat Flags

None. No marker element is added, so T-122-13 and T-122-14 have nothing to mitigate here.

## Self-Check: PASSED

- `packages/effect-ui/test/GateRegistration.test.ts` exists and carries the two cases.
- Commit `7bd80fa03` is an ancestor of HEAD.
