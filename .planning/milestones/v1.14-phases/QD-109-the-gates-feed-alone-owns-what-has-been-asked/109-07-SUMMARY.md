---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 07
subsystem: devtools
tags: [cadence, gates-feed, dock-model, surface]
requires: ["109-06"]
provides:
  - "DockModelInputs.questionsIntervalMillis, the thunk's own cadence, mapped to the gates feed's intervalMillis"
  - "DEFAULT_QUESTIONS_INTERVAL_MILLIS, exported from the barrel and listed in spec/overview.md"
affects: [109-08, 109-10, 109-12]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: 89b05ac13400a817a1a4dc5f6911f905d1e16a50
plan_head_after: 48fa891ed8037e7b8041aa4163cfc888261d0580
commits: 3
actuals:
  tokens: 30000
  tasks: 2
  commits: 3
tech-stack:
  added: []
  patterns: ["one input per source cadence: the gates and the diagnostics share no setting"]
key-files:
  created: []
  modified:
    - packages/devtools/src/model/GatesFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/ConfigureRule.test.ts
    - packages/devtools/test/model/ConfigureInputs.tst.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/GatesFeed.test.ts
    - packages/devtools/test/react/QuestionsPanel.thunk.test.tsx
    - packages/devtools/test/react/questionsProp.ts
    - packages/devtools/test/react/DockRegistryReads.test.tsx
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
key-decisions:
  - "surface.tst.ts's dock pin moved in the first commit, not the second: it lists every key of DevtoolsDockProps, so tstyche fails the moment DockModelInputs gains the field"
requirements-completed: []
duration: 25min
completed: 2026-12-01
---

# Phase 109 Plan 07: The questions have their own cadence Summary

The gates feed reads a questions thunk on `questionsIntervalMillis` (default `DEFAULT_QUESTIONS_INTERVAL_MILLIS`, 2 s), and `diagnostics.intervalMillis` no longer reaches it; `GatesFeed.ts` imports nothing from `Diagnostics.ts`.

## Commits

- `0fe17af5` feat(109-07): the questions have their own cadence
- `b12c834e` feat(109-07): export the questions' default cadence
- `48fa891e` docs(109-07): record the cadence change and the circular verdict

## What changed

- `DockModelInputs.questionsIntervalMillis` is listed in `completeDockInputs`; `feedInputsOf` maps it to the gates record's `intervalMillis`. `DevtoolsDockProps` gains it through `extends DockModelInputs`.
- `GatesFeed.ts` declares `DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000`; `cadence()` and `intervalMillis`'s doc use it. The barrel's `GatesFeed.ts` value group is `export { DEFAULT_QUESTIONS_INTERVAL_MILLIS, makeGatesFeed }`; `surface.test.ts` and `spec/overview.md` carry it, and the `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` row says it paces the diagnostics poll alone.
- Tests: J6 green; new `GatesFeed.test.ts` row for the default; `dockMovers`, CR16, CR17, CR24, `ConfigureInputs.tst.ts` and `DockModel.listeners.test.ts` list the ninth input; `questionsProp` takes plain `DevtoolsDockProps`; Q1 to Q4 and `DockRegistryReads` pace the thunk through `questionsIntervalMillis` (Q1, Q4 and Q5 keep `diagnostics` because they assert `status()`).
- Verdicts: devtools project 2194 tests, 0 failed; typecheck, lint, tstyche (90 files), gate 13 and the characterisation audit pass; `pnpm circular`: `No circular dependency found!`. No characterisation file was edited.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `surface.tst.ts` moved from Task 2 to Task 1's commit**
- **Found during:** Task 1 verification (`pnpm test:tstyche`)
- **Issue:** the dock pin lists every key of `DevtoolsDockProps`, so it fails as soon as the input exists, before the export.
- **Fix:** title ("nine model inputs") and both key lists updated in `0fe17af5`.
- **Files modified:** `packages/devtools/test/surface.tst.ts`
- **Commit:** `0fe17af5`

The first commit therefore holds twelve files, not the plan's eleven; `DockModel.questions.test.ts` needed no edit (it hands no `const`-bound record), and J6's `inputs` const in `DockModel.test.ts` was inlined.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/devtools/src/model/GatesFeed.ts` holds `export const DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000`; `DockModel.ts` holds `intervalMillis: inputs.questionsIntervalMillis`.
- Commits `0fe17af5`, `b12c834e` and `48fa891e` are ancestors of HEAD.
- `109-RED-EVIDENCE.md` holds the `## Plan 07: the questions' own cadence` section.
