---
phase: QD-122-dock-island
plan: 08
subsystem: devtools-ui
tags: [island, mount, shadow-root, renderer-seam, package-scaffold, mutation-gate, gate-11]

requires:
  - phase: QD-122-dock-island
    provides: the model names public and probed (plan 02), ADR-QD-242 and CCR-QD-544 to 547 reserved (plan 01)
provides:
  - "@qadi/devtools-ui (private), in both build graphs, with its own vitest project, a 90% coverage floor and stryker.devtools-ui.mjs as step 25 of pnpm check"
  - "mountIsland(element, options, renderer): a synchronous mount into an open shadow root that returns { configure, unmount }"
  - "the package-private IslandRenderer seam, IslandInput and IslandSessions, written before any renderer exists"
  - "Options.ts: closed option unions, frozen DEFAULT_SHELL, validateMountOptions"
affects: [QD-122 plans 09 to 35 (every island module), the spike (plan 16), mountDevtools (plan 17), gates 13 and 14 wiring (plan 12)]

actuals:
  tokens: 60000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "a renderer-agnostic mount takes its renderer as an argument; the model is built in a scope the mount owns and unmount interrupts the one fiber"
    - "an impossible option throws an Error naming the field before anything moves; the model's own refusal surfaces from the synchronous mount"

key-files:
  created:
    - packages/devtools-ui/package.json
    - packages/devtools-ui/tsconfig.json
    - packages/devtools-ui/tsconfig.src.json
    - packages/devtools-ui/vitest.config.ts
    - packages/devtools-ui/README.md
    - packages/devtools-ui/src/index.ts
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/test/Mount.test.ts
    - packages/devtools-ui/test/Options.test.ts
    - packages/devtools-ui/test/support/recordingRenderer.ts
    - stryker.devtools-ui.mjs
    - .planning/phases/QD-122-dock-island/122-08-base.sha
  modified:
    - tsconfig.json
    - tsconfig.build.json
    - vitest.config.ts
    - package.json
    - pnpm-workspace.yaml
    - pnpm-lock.yaml
    - scripts/check-house-style.mjs
    - scripts/check-dod-table.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md
    - spec/overview.md
    - spec/roadmap.md
    - spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - .github/workflows/check.yml
    - README.md
    - CONTRIBUTING.md

key-decisions:
  - "validateMountOptions throws a plain Error naming the field (`mountDevtools: shell.placement must be ...`), the precedent of checkedIntervalMillis and the timeline capacity check, because configure is a synchronous void command"
  - "The model's refusal of its inputs at mount (a capacity it rejects) is captured as a typed ModelRefusedInputs and rethrown from the synchronous mount, leaving no host and no WeakMap entry, instead of dying silently in a forked fiber"
  - "A closed `Record<Union, true>` table plus Object.hasOwn decides membership, so a member added to a union is a compile error and an inherited name such as `toString` is refused"
  - "The package stays private: true until plan 12 wires gates 13 and 14; plan 12 removes the flag"

requirements-completed: [DVISL-02]

duration: 55 min
completed: 2026-12-05
plan_head_before: fcd0d37494bf6a22b6703d309697b86409f15e8a
plan_head_after: 7a6fca281e90248a6e1851ed8b89fb0ce995f1ff
commits: 4
status: complete
---

# Phase QD-122 Plan 08: The island package and its mount Summary

**`@qadi/devtools-ui` exists as a private package in both build graphs with its own test project, coverage floor and mutation step, and `mountIsland` mounts any `IslandRenderer` into an open shadow root with validated options and clean teardown.**

## Tasks

1. **Task 1 (tracer): the package and one mount end to end** - `fc1ee70f2`. `package.json`, both tsconfigs, the vitest project, `Options.ts` (types), `Mount.ts` and a recording renderer double. One mount creates one host whose open root and a model with a `timeline` store reach the renderer; `unmount` removes the host and runs the renderer's finalizer. Tracer gate: the task's `<verify>` (the Mount test and `tsc -b packages/devtools-ui`) passed on the committed tree; expansion proceeded.
2. **Task 2 RED** - `7e1432049`. The options and mount cases, failing for the missing `DEFAULT_SHELL` and `validateMountOptions` and for the three mount cases that needed them.
3. **Task 2 GREEN** - `9b97de28b`. `validateMountOptions`, `DEFAULT_SHELL`, the double-mount refusal naming the element, the model's refusal surfacing from the mount, the barrel's type group.
4. **Task 3** - `7a6fca281`. Both build graphs, the coverage exclude and a 90% threshold, `stryker.devtools-ui.mjs`, the merge-gate bookkeeping it forces (see deviations) and two more tests for `nextFrame` and the mount's ids.

## What the mount does

- Refuses a second mount on an element: `mountIsland: SECTION#dock-slot already holds a mounted dock; unmount it first`. The record is a module-scope `const WeakMap`; `MODULE_STATE_BUDGET` is unchanged (the `let`s are inside `mountIsland`).
- `mountIsland` validates, creates one host `div`, attaches `{ mode: "open" }`, forks one program with `Effect.runFork`: `Effect.acquireRelease` (release removes the host), `makeDockModel({ nextFrame })`, the model's `configure` with the model inputs, `renderer.render`, then `Effect.never`. `unmount` clears the model, deletes the record and interrupts the fiber; calling it twice is safe and a `configure` after it does nothing.
- `nextFrame` is `requestAnimationFrame` in `Effect.callback` with `cancelAnimationFrame` as its cancel (both pinned).
- `IslandSessions` holds `ids(name)`, minted from a counter in the mount's closure. Host options other than the model's (`unknownParents`, `onInvalidate`, `shell`) are validated and kept out of the model; plans 09 to 13 widen `IslandInput` when a renderer needs them.

## Error type `validateMountOptions` throws

A plain `Error` whose message names the field and what was given: `shell.placement`, `shell.theme`, `shell.toggleKey`, `shell.toggleKey.code` (empty, or not `/^[A-Z][A-Za-z0-9]*$/`), `shell.toggleKey.alt|shift|ctrl|meta` (not a boolean), `shell.styleNonce` (not a string) and `shell` itself (not a record). The model's own inputs are refused by the model's `configure` with the same kind of error.

## Lockfile delta

`pnpm-lock.yaml` gains the `packages/devtools-ui` importer (workspace links and catalog specifiers only) and drops the now-unused `@babel/runtime@7.29.7` entry, repointing `@testing-library/react` to the `7.29.17` already present. No `+` line carries `resolution: {integrity` (T-122-SC, the acceptance criterion prints 0).

## Temporary `private: true`

`packages/devtools-ui/package.json` is `private: true`, version `0.0.0`, until plan 12 wires gates 13 and 14; plan 12 removes the flag and the changeset `fixed` list (not edited here) gains the package then. Gate 14 skips a private package (10 packages pack), gate 13 does not: it requires every workspace package in the overview's Packages table, so a row was added (below).

## Verification

`pnpm vitest run --project devtools-ui` (2 files, 17 tests), `pnpm typecheck`, `pnpm build`, `pnpm lint` (house-style: 798 files clean), `pnpm circular`, `node scripts/check-dod-table.mjs` (31 steps match `pnpm check`), `node scripts/check-api-surface.mjs`, `node scripts/check-package-install.mjs`, `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` all exit 0. Coverage of `packages/devtools-ui/src`: 98.8% statements, 94.7% branches, 100% functions and lines (threshold 90). The Stryker run itself was not executed here: the configuration is checked by `check-dod-table.mjs` (a numeric `thresholds.break` matching its row), and its first real run waits for the modules it names.

## Deviations from Plan

**Total deviations:** 3 auto-fixed (Rule 3), 0 architectural.

1. **[Rule 3 - Blocking] Appending a Stryker run to `mutation` adds a merge-gate step, which `node scripts/check-dod-table.mjs` (plan verify) refuses until the table follows.** The plan expected the table to change only if the command list changed, and it does: the new step is 25, so the website, publish-status and self-test steps renumber 26 to 31. Done as CCR-QD-511 did for the Effect UI binding: a row 25 and its paragraph in `spec/process/definitions-of-done.md` (Rev 1.30), every step or gate number its prose and `spec/roadmap.md` (Rev 1.39, "thirty-one steps"), `spec/decisions/059-...` (gate 27), `CONTRIBUTING.md` (merge gate 28), `scripts/check-house-style.mjs` and `.github/workflows/check.yml` (the step number, and the ninth mutation report directory) name, the README's "all thirty-one gates", and `scripts/check-dod-table.mjs`'s count word list reaching `thirty-one`. The change is recorded under a new **CCR-QD-548**, reserved with `scripts/next-id.mjs` (plan 01's ledger has no process-document CCR; 544 to 547 are the ADR, surface, claims and behaviour ones). `spec/README.md` Rev 1.580.
2. **[Rule 3 - Blocking] Plan 01's ADR-QD-242 named gate 14 without its command**, which `check-dod-table.mjs` refuses (three `[unnamed]` lines). Its first mention now carries `` `node scripts/check-package-install.mjs` ``. No other word of the ADR changed.
3. **[Rule 3 - Blocking] The island's root barrel must be listed in `NAMED_BARRELS`** (`scripts/check-house-style.mjs`) or `[named-barrel]` refuses it, and gate 13 refuses a workspace package missing from the overview's Packages table, so `packages/devtools-ui/src/index.ts` was added to the list (the rule's planted self-tests then run on it) and `spec/overview.md` (Rev 1.211) gained a Packages row marking the package private. Neither file is in the plan's `files_modified`.

## Flagged assumptions (carried and decided here)

- `pnpm-workspace.yaml` only had its `peerUi` comment extended; no command rewrote the catalog.
- `./react` and `./effect-ui` exports are not in `package.json`; plan 25 adds them with their entry files.
- `mountDevtools` is not in the barrel; it is `mountIsland` bound to the verdict's renderer (plan 17). `IslandRenderer` and `mountIsland` stay out of the barrel.
- The barrel exports the option types only (a type group); plan 17 adds the value group and the `test/surface.test.ts` and `surface.tst.ts` files (AGENTS.md section 9) with it.

## Known Stubs

None. `IslandSessions` holds only `ids` by design; later plans add members, as the plan states.

## Threat Flags

None. T-122-17 (open root) is accepted as planned: `{ mode: "open" }` appears once in `Mount.ts`. T-122-18 is mitigated (a `const WeakMap` refusal naming the element, `unmount` interrupting the fiber, remount and double unmount pinned). T-122-19 is mitigated (`validateMountOptions` on mount and on `configure`, an inherited name refused). T-122-SC holds.

## Self-Check: PASSED

- Files exist: `packages/devtools-ui/src/Mount.ts`, `Options.ts`, `index.ts`, `test/Mount.test.ts`, `test/Options.test.ts`, `test/support/recordingRenderer.ts`, `stryker.devtools-ui.mjs`, `122-08-base.sha`.
- Commits `fc1ee70f2`, `7e1432049`, `9b97de28b`, `7a6fca281` are ancestors of HEAD (`git merge-base --is-ancestor`).
- `commits: 4` is `git rev-list --count fcd0d3749..7a6fca281`.
- Acceptance greps: `new WeakMap` 1, `mode: "open"` 1, module-scope `let`/`var` 0, `DockPlacement` and `ThemeChoice` unions 1 each, tsconfig graphs 1 each, `stryker.devtools-ui.mjs` in `package.json` 1, `@qadi/devtools-ui` in `pnpm-workspace.yaml` 1, lockfile `resolution: {integrity` additions 0.
