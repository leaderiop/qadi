---
phase: QD-123-presets-and-production
plan: 08
subsystem: devtools-ui
tags: [mount-options, role-graph, handle-open, type-pins]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`url`, `headers` and the preset's data path in `Mount.ts` (plan 07), ADR-QD-245 and the id ledger (plan 01)"
provides:
  - "`MountDevtoolsOptions` as an explicit interface of exactly twelve options (`url`, `headers`, `source`, `catalogue`, `gates`, `questions`, `questionsIntervalMillis`, `diagnostics`, `ports`, `onInvalidate`, `capacity`, `shell`), each typed from its source"
  - "Package-private `IslandOptions` and `IslandHandle` in `Mount.ts`: the options and handle with the internal `reading` and `unknownParents`"
  - "The mount resolves `catalogue.roles` with `resolveRoleGraph` and feeds the Roles tab's dropped-parents line with no host code"
  - "`DevtoolsHandle.open()`: opens a collapsed dock Expanded with focus on the selected tab, idempotent, inert after `unmount`"
affects: [123-09, 123-10, 123-12, 123-16, 123-19]

actuals:
  tokens: 9000
  tasks: 3
  commits: 4
plan_head_before: 4d8d81758262c2bedd5f46a6dabcd39f6c425019
plan_head_after: 8b03d5dcff0d6d2e69a1378dd9fcaa44a87d9d45

tech-stack:
  added: []
  patterns:
    - "A public options type narrower than the internal one: the island's package-private options extend the public ones with the inputs the preset fills, so tests that hand a reading run unchanged"
    - "`open()` as a guarded read of the shell state followed by the chord's own `toggle`, so the arrival focus is the shell renderer's, not a second path"

key-files:
  created:
    - packages/devtools-ui/test/RoleGraph.test.ts
  modified:
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/test/support/mountDock.ts
    - packages/devtools-ui/test/Mount.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - spec/overview.md
    - examples/nextjs-newsroom/src/client/Dock.tsx

key-decisions:
  - "An explicitly given internal `unknownParents` wins over the catalogue's resolution (`droppedParentsFor`), so every existing test that hands a list keeps its meaning; an absent one is the resolved list, which is empty for a catalogue with no unknown parent"
  - "`open()` checks the shell state and calls the session's existing `toggle` rather than adding an `open` command to `state/Shell.ts`: one path to Expanded, and the shell's arrival focus does the tab focus"
  - "`IslandHandle` is `configure(IslandOptions)`, `open` and `unmount`; a `DevtoolsHandle` is what `mountDevtools` returns, and an `IslandHandle` is assignable to it"

requirements-completed: [DVPRE-02, DVPRE-05]

duration: 22 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The Roles tab's dropped-parents line appears from the catalogue alone, shows nothing when every parent is defined or the definition is a duplicate, and follows a `configure` of a new catalogue"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/RoleGraph.test.ts#the mount's role graph (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D2
    description: "`MountDevtoolsOptions` is exactly the twelve options, each typed from its source, and `unknownParents` and `reading` are not assignable; `DevtoolsHandle` is exactly `configure`, `open`, `unmount`"
    requirement: DVPRE-05
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/surface.tst.ts#MountDevtoolsOptions is exactly the twelve options of the preset, each typed from its source (ADR-QD-245)"
        status: pass
    human_judgment: false
  - id: D3
    description: "`open()` opens a collapsed dock Expanded and focuses the selected tab, changes nothing on an open dock, and does nothing after unmount"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/Mount.test.ts#the handle's open (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 08: Options reshape, role graph and `open()` Summary

**`MountDevtoolsOptions` is now exactly the preset's twelve options and frozen by a type pin; the mount resolves `catalogue.roles` with `resolveRoleGraph` so the dropped-parents line needs no host code; and `DevtoolsHandle.open()` opens a collapsed dock Expanded with focus on the selected tab and does nothing otherwise.**

Duration about 22 min. 3 tasks, 4 commits, 8 files, no package installed.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 1c587f48b | `unknownParentsOf` and `droppedParentsFor` in `Mount.ts` (`resolveRoleGraph` over `catalogue.roles`, circular and duplicate caught with the array-form `catchTag`); `RoleGraph.test.ts` |
| 2 | d388c0895 | explicit `MountDevtoolsOptions`; `IslandOptions` and `IslandHandle` in `Mount.ts`; `mountDock` retyped; exact-shape pins; overview row and revision 1.225 |
| 3 RED | 85f0e6e7b | three `open()` tests (fail: `open` is not a function) |
| 3 GREEN | 8b03d5dcf | `DevtoolsHandle.open`, the pin and overview row, revision 1.226 |

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 80 files, 1081 tests pass.
- `pnpm test:tstyche packages/devtools-ui`: 10 tests, 34 assertions pass (both passes).
- `pnpm typecheck` clean; `pnpm exec tsc -b packages/devtools-ui` clean; `pnpm spec:api` (1165 exports) and `node scripts/spec-revise.mjs --check` clean; `node scripts/check-house-style.mjs` (885 files) and `pnpm circular` clean.
- Acceptance: `resolveRoleGraph` is in `Mount.ts`; `git diff <123-01 base> --stat -- packages/devtools-ui/test/ported packages/devtools-ui/test/state` prints nothing; `extends DockModelInputs` is gone from `Options.ts`; `readonly open` is one line in `Options.ts`.
- The Next example: `tsc --noEmit -p .` and its unit tests (45) pass after the Dock.tsx edit below.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Next example passed `unknownParents` to `QadiDevtools`**
- **Found during:** Task 2 (the example's own `tsc` went red once the public option list dropped `unknownParents`)
- **Issue:** `examples/nextjs-newsroom/src/client/Dock.tsx` collected the dropped parents by hand and passed them as a prop, which the public type now refuses.
- **Fix:** removed the hand-written `resolveRoleGraph` block, the prop, and the two unused imports; the mount now does it. Plan 16 deletes this file; this keeps the example typechecking until then.
- **Files modified:** `examples/nextjs-newsroom/src/client/Dock.tsx`
- **Commit:** d388c0895

**Total deviations:** 1 auto-fixed (1 blocking). **Impact:** none on the plan's surface; the example's rendered Roles tab line now comes from the mount instead of the example's list.

Notes inside the plan's words:

- The "circular" half of Task 1's behaviour cannot be built from `Role` values (a by-value `inherits` cannot form a cycle), so the test covers the duplicate definition, which exercises the same catch; `CircularRoleInheritance` is caught in the same array-form `catchTag`.
- Task 3's RED was committed with the type error `open` not in `DevtoolsHandle` (vitest does not typecheck); `pnpm typecheck` was run only at GREEN.

## Owner-approved expectation changes

- `packages/devtools-ui/test/support/mountDock.ts`: its parameter and its returned `handle` are retyped from `MountDevtoolsOptions` and `DevtoolsHandle` to the package-private `IslandOptions` and `IslandHandle` (owner-approved 2026-12-07, the plan's API follow-on). No test assertion changed anywhere.
- `packages/devtools-ui/test/surface.tst.ts`: its three-line `DevtoolsHandle` pin is new, not changed; the existing pins are untouched.

## Known Stubs

None.

## Threat Flags

None. T-123-21: `unknownParents` and `reading` are no longer public inputs; the pin refuses both, and the mount fills them. T-123-SC: no package installed.

## Not checked

- `spec/behaviors/36-devtools-island.md` (BEH-QD-933's `MountDevtoolsOptions` block), `spec/behaviors/28-devtools-screens.md` (a requirement that `MountDevtoolsOptions` is `DockModelInputs` plus two props), `packages/devtools-ui/README.md` and the website's `devtools-ui.md` still describe the old option list; plan 19 and plan 20 own those documents.
- Coverage thresholds and gate 14 (pack and install) were not run; the Next example's e2e was not run.

## Self-Check: PASSED

- `packages/devtools-ui/test/RoleGraph.test.ts` exists; commits 1c587f48b, d388c0895, 85f0e6e7b and 8b03d5dcf are ancestors of HEAD; `git rev-list --count 4d8d81758..HEAD` is 4 before this SUMMARY commit.

## Orchestrator close-out

The executor stopped on a usage limit after the task commits and the SUMMARY, STATE and ROADMAP writes, and before the metadata commit. The orchestrator re-ran the checks (devtools-ui 1081/1081, `pnpm typecheck`, house style, `spec:api`, tstyche) and made the metadata commit.
