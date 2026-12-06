branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 22
subsystem: devtools-ui
tags: [island, react, tests, mapping-table, happy-dom, owner-rows]

requires:
  - phase: QD-122-dock-island
    provides: "the island's Services, Policies, Roles, Inspector and Simulator panels (plans 16 to 20), mountDock, the fixtures and the shell map (plan 21)"
provides:
  - "test/ported/: 10 ported test files, 133 original panel titles mapped one by one in 122-test-map-panels.md, no row blocked"
  - "test/support/servicesInput.ts and simulation.ts: the services view builders and the simulator mount and driving steps"
  - "mountDock's `adapt` seam: a case hands the renderer a model whose store answers a view the test wrote out"
  - "PORT_DOUBLE_BUDGET row for the island's what-if file"
affects: [QD-122 plan 23 (guards and lens map), plan 29 and 34 (delete the old files only when every title is mapped)]

key-files:
  created:
    - packages/devtools-ui/test/support/servicesInput.ts
    - packages/devtools-ui/test/support/simulation.ts
    - packages/devtools-ui/test/ported/Inspector.test.ts
    - packages/devtools-ui/test/ported/PolicyExplorer.test.ts
    - packages/devtools-ui/test/ported/RoleViewer.test.ts
    - packages/devtools-ui/test/ported/ServicesPanel.test.ts
    - packages/devtools-ui/test/ported/ServicesPanel.characterisation.test.ts
    - packages/devtools-ui/test/ported/ServicesPanel.reading.test.ts
    - packages/devtools-ui/test/ported/Simulator.test.ts
    - packages/devtools-ui/test/ported/WhatIfTable.test.ts
    - packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts
    - packages/devtools-ui/test/ported/DockRegistryReads.test.ts
    - .planning/phases/QD-122-dock-island/122-test-map-panels.md
    - .planning/phases/QD-122-dock-island/122-22-base.sha
  modified:
    - packages/devtools-ui/test/support/mountDock.ts
    - packages/devtools-ui/test/support/fixtures.ts
    - packages/devtools-ui/test/ported/Lifetimes.test.ts
    - scripts/check-house-style.mjs

key-decisions:
  - "A hand-written view reaches a panel through mountDock's `adapt`, which replaces the model's services or simulation member; the dock's own model stays the real one"
  - "The what-if table is driven by real sweeps through the form wherever a sweep produces the shape, and by a report handed to a landed run (`held`) where only a hand-built row can: the non-public whatIf, compareOutcomes and live are not imported"
  - "The island's what-if file keeps one hand-built AttributeResolveError, so PORT_DOUBLE_BUDGET gets a row with the old row's count and reason; the old row stays until plan 34"
  - "A rebuild window a test stands in is 250 ms, not the 30 ms the old file used, because 30 ms flaked under a loaded machine"

requirements-completed: []

metrics:
  duration: "about three sessions"
  completed: 2026-12-06

actuals:
  tokens: 67900
  tasks: 3
  commits: 4

status: complete
commits: 4
plan_head_before: 863b7c60a3a4dfa3f878ea688b4ed1991b94611d
plan_head_after: 57473be77b850b18a54138fbb315e1f5d768e2f6
---

# Phase QD-122 Plan 22: The panel tests ported into the island Summary

**The twelve old panel test files (133 titles) now run against the mounted island, each title mapped exactly once with its owner row; no title is blocked.**

## What was written

- **Branch:** `react`; the effect-ui branch is struck. Every case mounts the island through `mountDock` with queries scoped into the open root.
- **Files ported:** Inspector (11), PolicyExplorer (18), RoleViewer (13), ServicesPanel (12), ServicesPanel.characterisation (16, inline-JSON goldens of the island's `qadi-services` markup), ServicesPanel.reading (1), Simulator (26) with its announcement (1) and reason block (4) cases, WhatIfTable (14), DiagnosticsScreens (11) and DockRegistryReads (6).
- **Map:** `122-test-map-panels.md` holds 133 rows. A check script confirmed each original title of the twelve files appears exactly once and every island title exists in its file.
- **Support:** `servicesInput.ts` (hand-built `Withheld`, `NotHanded`, `Failed` and `Read` services views and the card row builder), `simulation.ts` (`mountSimulator`, chips, runs, selects; a session built from `{ sightings, seed, ports }` in a scope the test closes), `mountDock`'s `adapt`, and `fixtures.ts`'s `allow` and `deny` gaining the visible fields, obligations and trace the old helpers had.
- **`PORT_DOUBLE_BUDGET`:** the island's `WhatIfTable.test.ts` keeps one `new AttributeResolveError` (the "same failure from a different one" case builds a comparison row's error as data), so it has a row of 1 with the old file's reason. The old row stays until plan 34. The Simulator file builds its broken resolver with `scriptedPort` and needs no row.

## Expectation changes, by owner row

Only rows 2, 4, 5, 12 and 13 and the plan-21 owner decision (C4) were used. Each map row's last column states its change.

| Owner row | What changed | Where |
| --------- | ------------ | ----- |
| 2 (mount the island, root-scoped queries) | Every case. Text expectations are unchanged. | all twelve files |
| 4 (tab, not heading) | Panels are reached as tabs, opened with `goTo`. | every file but Inspector, DockRegistryReads and the reading case |
| 5 (notice text) | The diagnostics notice cases read the card the island draws. | `DiagnosticsScreens`: 5 titles |
| 12, 13 (single alert region) | A stop's sentence is the root's one `role=alert`; the card is not live. The characterisation goldens lose the old region. | `DiagnosticsScreens`: 8 titles, `ServicesPanel.characterisation`: 16, `Simulator.announce`: 1 |
| C4 (owner decision 2026-12-06: a hidden `Activity` is a dock mounted again) | A remount stands in for the Activity hide and show. | `DockRegistryReads`: 1 title |
| inline style to class (plan-21 precedent, flagged not blocked) | SB1 compared the reason block's inline `style` attribute to a literal; it now reads the stylesheet's `.qd-stop-reason` declarations. SB4 compared two `style` attributes; it now asserts both blocks carry that class. Same declarations. | `Simulator.broke`: SB1, SB4 |
| `aria-disabled` for disabled controls (plan 20 owner note) | The run and Live source buttons are asserted through `aria-disabled`, where the old panel set `disabled`. | `Simulator`: the Live-disabled and dropped-run titles |
| re-expressed, not changed | "says what the pair cap excluded" hands a report with `omittedPairs: 4` to a landed run, because `maxPairs` has no control; the sentence pinned is the same. | `WhatIfTable` |

## Verification (exit codes)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (464 files, 10690 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` (913 files clean) | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |

Also run: `pnpm vitest run --project devtools-ui` (61 files, 864 tests, six consecutive passes after the window fix), `pnpm exec tsc -b packages/devtools-ui`, `pnpm lint` (no warning left in devtools-ui, no `[port-double-budget]` line) and `pnpm circular` (none). `pnpm-lock.yaml` is unchanged against `122-22-base.sha` (empty diff).

## Task commits

1. Task 1 (tracer), `6a8113e51`: the services characterisation ported against the island, with its fixture and the first map rows. Verified end to end before expanding.
2. Task 2, `160b482c3`: Inspector, Policies, Roles, Services, diagnostics and registry-read tests.
3. Task 3, `de4336b40`: Simulator, announcement, reason block and what-if table, the budget row and the complete map.
4. Fix, `57473be77`: `CallRow` is not a public name; the services panel test reads it off the public `Listed` arm.

## Deviations from Plan

**1. [Rule 1 - Bug] Type error the package project did not compile.** `ServicesPanel.test.ts` imported `CallRow`, which `@qadi/devtools` does not export; `pnpm typecheck` caught it (the package's own `tsc -b` does not compile tests). Fixed in `57473be77`.

**2. [Rule 1 - Bug] Flaky rebuild windows.** `DiagnosticsScreens` D3 and `Lifetimes` K5 stand in a 30 ms window between a dock mounting and its sample building; both failed once each under load. The windows are 250 ms now (`DiagnosticsScreens.test.ts`, and `Lifetimes.test.ts`, a plan-21 file touched only for this number). No expectation moved. Six consecutive package runs and one repo run pass.

**3. [Rule 3 - Blocking] A lint warning in a Task 2 file** (`RoleViewer.test.ts` used a `$` regex where `endsWith` serves). Fixed.

**4. Extra support file.** `test/support/simulation.ts` is not in the plan's `files_modified`; the three Simulator files and the what-if file share its mount and steps.

No owner row was exceeded, so there is no checkpoint.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. Only tests and the budget table changed.

## Not covered

- The pair cap, `maxPairs`, and `remedies: false` are `whatIf` options no control sets and `whatIf` is not public, so the cap case is a handed report and no case sweeps with remedies off. The shipped cases keep their sentences and counts.
- The old files are not deleted here; plans 29 and 34 do that, and `PORT_DOUBLE_BUDGET`'s old what-if row goes with them.
- No real browser run: happy-dom has no layout (plan 28 owns the Chromium pass).

## Self-Check: PASSED

- Created files exist (the 10 ported test files, `servicesInput.ts`, `simulation.ts`, the map and `122-22-base.sha`).
- Commits `6a8113e51`, `160b482c3`, `de4336b40` and `57473be77` are ancestors of HEAD.
