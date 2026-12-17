---
phase: QD-122-dock-island
plan: 34
subsystem: devtools-react-entry
tags: [removal, devtools, test-map, port, dvisl-08]
status: complete

requires:
  - phase: QD-122-dock-island
    provides: "plan 29 (export and sixteen tests removed), the three test maps (plans 21-23), the island's panels, lens and styles"
provides:
  - "packages/devtools/src/react/ holds index.ts and the seven hooks only (useConfigured, useDiagnostics, useDockModel, useScoped, useSimulationSession, useStoreSnapshot, useTimeline)"
  - "packages/devtools/test/react/ holds the seven hook tests only"
  - "seven DOM verdict-treatment cases ported to the island, ten titles mapped"
affects: [QD-122 plan 30 (spec records), plan 31 (changeset and surface)]

key-files:
  deleted:
    - "packages/devtools/src/react/: Simulator, WhatIfTable, DecisionLog, DecisionPanels, Inspector, PolicyExplorer, RoleViewer, ServicesPanel, TimelineNotice (.tsx), useStopNotice.ts, DiagnosticsNotice, StoppedBox, PolicyTree, QuestionsPanel, VerdictTag (.tsx), focusRing.ts, theme.ts, Lens.ts, useLens.ts, VerdictTreatment.ts"
    - "packages/devtools/test/react/: 34 test files and questionsPanelInput.ts, servicesInput.ts, contrast.ts (listed below)"
  modified:
    - packages/devtools-ui/test/dock/Panels.test.ts
    - packages/devtools-ui/test/dock/Guards.test.ts
    - packages/devtools/test/helpers.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/traceability.md
    - .planning/phases/QD-122-dock-island/122-test-map-panels.md
    - .planning/phases/QD-122-dock-island/122-test-map-guards.md

key-decisions:
  - "Checkpoint, owner decision 2026-12-06 (option b): VerdictTreatment.test.tsx had 7 titles with no map row and no island test (its DOM cases for PolicyTree, VerdictTag and the Guards tab, which 122-19-SUMMARY deviation 3 said plan 21 would port and no map did). Execution stopped and returned a checkpoint; the owner chose to port them first. They are ported below, the file is deleted after."
  - "useScoped.ts stays (useConfigured.ts imports it); useDockModel.ts stays (the kept hook tests useConfigured.tst.ts and useSimulationSession.test.tsx import it)."

requirements-completed: []

commits: 5
plan_head_before: a19b332668672dc6a0b3bd36d2b1e6f861d366bd
plan_head_after: 8b02d1e1a6534a40d9c436f3d26661984632d12b

actuals:
  tokens: 40000
  tasks: 3
  commits: 5

duration: about 1h
completed: 2026-12-06
---

# Phase QD-122 Plan 34: Delete the old dock's views, lens, theme and private hooks Summary

**`@qadi/devtools`' `src/react/` is now the hooks and nothing else; every old test deleted is covered by a map row or a SUMMARY mapping, and the seven verdict-treatment DOM cases that had neither were ported to the island first.**

## Commits

| Commit | What |
| ------ | ---- |
| d6f42ac24 | Task 1 (tracer): Simulator, what-if table, four tests, the old what-if `PORT_DOUBLE_BUDGET` row |
| 121fcb4b7 | Task 2 (first part): 19 test files, `contrast.ts`, `servicesInput.ts` |
| 49cb0e447 | Task 3 (first part): eight view and hook files nothing imported; 22 traceability rows re-pointed (1.461 to 1.462) |
| cc017beb5 | The port (after the checkpoint): seven island tests, ten map rows |
| 8b02d1e1a | `VerdictTreatment.test.tsx`, `questionsPanelInput.ts`, `liveNotice`, ten source files, the stop-box budget row, traceability 1.463 |

## Checkpoint and the owner's choice

After the first three commits the plan stopped: `VerdictTreatment.test.tsx` has 10 titles, 3 ported by claim to `packages/devtools-ui/test/state/VerdictTreatment.test.ts` (122-19-SUMMARY deviation 3) and 7 DOM cases (PolicyTree, VerdictTag, QuestionsPanel) with no map row and no island test of that title. The plan's rule (delete only when every title is mapped to a passing island test) forbade deleting it, and it held ten source files and `liveNotice` through its imports. The owner chose, on 2026-12-06, option (b): port the 7 cases first.

## The port: how each of the 7 titles maps

All six PolicyTree and VerdictTag cases are in `packages/devtools-ui/test/dock/Panels.test.ts`, drawing the island's own component alone into a host with `createRoot` (as `StoppedBox.test.ts` draws the stop card). The seventh is in `test/dock/Guards.test.ts`, through the mounted dock. No island behaviour was missing, so no island source changed.

| Old title (VerdictTreatment.test.tsx) | Island test (same title) | What the island asserts instead |
| ------------------------------------- | ------------------------ | ------------------------------- |
| a denied node is not drawn in the error amber | Panels.test.ts | the mark is `✗` with class `qd-ink--deny` and never `qd-ink--error`, and the shipped stylesheet declares different colours for the two (old test compared the inline colour with the error colour); `data-status="Denied"` kept |
| says a denial could not be established beside the marked node only, and only with statuses shown | Panels.test.ts | unchanged claim and trace: three rows, `data-undetermined` on the deny row and the table only, the words `could not be established`, and none of it with `showStatus` false |
| marks each node with the state its treatment came from | Panels.test.ts | `data-treatment="NotReached"` for a never-resolved node, unchanged |
| a rule effect outside its closed union renders as deny when, and never throws | Panels.test.ts | the same thirteen out-of-union values; text contains `deny when` and never `xor when`; no throw |
| keeps its labels and its data-verdict, and names its treatment | Panels.test.ts | ALLOW, DENY, ERROR and NO DECISION with `data-verdict` and `data-treatment`, unchanged |
| draws a denial solid and a failure outlined | Panels.test.ts | classes `qd-verdict--deny` and `qd-verdict--error`; the stylesheet gives the denial a filled background and weight 600, the failure a transparent background and a coloured border, and the two text colours differ (old test read inline `background` and `borderColor`) |
| names each guard's treatment, and shows an unknown state as itself | Guards.test.ts | the dock's Guards tab over a registry holding a `Failed` guard and a skewed `Suspended` one gives `[["Failed","Error"],["Suspended","Unrecognised"]]`, unchanged |

The three claim-ported titles now have map rows too (panels map, rows to `test/state/VerdictTreatment.test.ts`): "gives every displayable state a label and an ink" (island: "... label and a tone"), "NEVER SHOWS A DENIAL LIKE A FAILURE, in any channel (INV-QD-006)" and "shows Pending and Rechecking alike but for their word". The colour-channel assertions of the old ones are the stylesheet-rule assertions the island test already makes, as 122-19-SUMMARY recorded. `titlecheck.mjs` over all ten: 10 titles, 0 misses.

## Deleted files and the map that covers each

Title extraction and lookup were scripted (every `it(`, `it.effect(`, `it.scoped(` title against the committed maps, then the island title searched in the island file's text); the island project passed first (76 files, 1022 tests).

| Deleted | Titles | Covered by |
| ------- | ------ | ---------- |
| `Simulator.test.tsx`, `Simulator.announce.test.tsx`, `Simulator.broke.test.tsx` | 26, 1, 4 | panels map (`ported/Simulator.test.ts`) |
| `WhatIfTable.test.tsx` | 14 | panels map (`ported/WhatIfTable.test.ts`) |
| `ConfigureFirstRender.characterisation.test.tsx` | 11 | shell map |
| `DecisionLog.test.tsx` | 9 | shell map |
| `DiagnosticsNotice.test.tsx` | 15 | shell map (`ported/DiagnosticsNotice.test.ts`, `dock/StoppedBox.test.ts`) |
| `StopNotices.characterisation.test.tsx` | 14 | shell map (same two island files) |
| `TimelineLifetime.test.tsx` | 4 | shell map (`ported/Lifetimes.test.ts`) |
| `DockRegistryReads.test.tsx` | 6 | panels map |
| `Inspector.test.tsx` | 11 | panels map |
| `PolicyExplorer.test.tsx` | 18 | panels map |
| `RoleViewer.test.tsx` | 13 | panels map |
| `ServicesPanel.test.tsx`, `ServicesPanel.reading.test.tsx` | 12, 1 | panels map |
| `Lens.questions.characterisation.test.tsx` | 4 | guards map |
| `QuestionsPanel.test.tsx`, `.gates.test.tsx`, `.key.test.tsx` | 14, 26, 3 | guards map |
| `Lens.test.ts`, `Lens.click.test.ts` | 23, 3 | owner row 7, 122-13-SUMMARY (`lens/Geometry.test.ts`, `lens/Click.test.ts`); the one renamed title is the viewport-coordinates row of that SUMMARY |
| `Lens.adapter.test.tsx` | 4 | 122-13-SUMMARY "adapter-test mapping" (`lens/Driver.test.ts`; two titles found verbatim with "driver" for "adapter") |
| `theme.contrast.test.ts` with `contrast.ts` | 6 | owner row 15, 122-09-SUMMARY (`styles/theme.contrast.test.ts`, `styles/contrast.ts`) |
| `VerdictTreatment.test.tsx` | 10 | panels and guards maps (this plan's ten rows) |
| `servicesInput.ts`, `questionsPanelInput.ts` | helpers | imported only by deleted files |

Budget rows removed together: `PORT_DOUBLE_BUDGET`'s old what-if test row (Task 1), `SINK_DELIVER_BUDGET`'s `packages/devtools/src/react/StoppedBox.tsx` row and the matching AGENTS.md table row, and the budget's doc comment now names `deliverRecord` alone. `liveNotice` and its three imports are gone from `packages/devtools/test/helpers.ts` (`grep -c src/react` prints 0).

## Deviations from Plan

**1. [Rule 3 - Blocking] `spec/traceability.md` section 4 cited the deleted test paths.** Same as plan 29: 22 rows re-pointed to the island files their map rows name (49cb0e447), then the `VerdictTreatment` row (8b02d1e1a); `spec-revise.mjs` 1.461 to 1.462 to 1.463. Plan 30 owns new rows.

**2. [Process] Plan stopped at a checkpoint** for the unmapped titles, as its rule requires; resumed on the owner's choice of 2026-12-06. No expectation of a RED test, characterisation or value pin was changed beyond what the maps' rows record; the claim-level channel changes of the treatment tests are the ones 122-19-SUMMARY already recorded.

## Gate results (repo-wide, after the last code commit)

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run --maxWorkers=6` (host loaded) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `bash spec/scripts/verify-traceability.sh --strict` | 0 |
| `pnpm lint`, `pnpm circular`, `pnpm build` | 0 each |

`pnpm-lock.yaml` unchanged. The plan's greps: no `*.tsx` under `packages/devtools/src/react`, only `index.ts` and the seven hooks there, the `StoppedBox.tsx` budget count 0.

## Known Stubs

None.

## Self-Check: PASSED

Commits d6f42ac24, 121fcb4b7, 49cb0e447, cc017beb5 and 8b02d1e1a are ancestors of HEAD; `packages/devtools/src/react/` and `packages/devtools/test/react/` list only the hooks and their tests.
