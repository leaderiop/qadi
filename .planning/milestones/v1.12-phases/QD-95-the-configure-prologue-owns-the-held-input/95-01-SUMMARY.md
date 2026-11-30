---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 01
subsystem: testing
tags: [stryker, mutation-testing, devtools, scorer, baseline]

requires:
  - phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
    provides: the 94-mutation.mjs scorer, ported here and trimmed to one group with no fold map
provides:
  - 95-mutation.mjs, the phase scorer (record base|close, check base, compare, examined, coverage base|close, landed x5, self-test)
  - 95-mutation-base.json, the measured mutation base of the five touched devtools model files on the unchanged tree
affects: [QD-95 plans 02, 19, 20, 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
base_record: 2e37523d27fd2c9425e1cdd259fb60c695423499
plan_head_before: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_after: 2e37523d27fd2c9425e1cdd259fb60c695423499
commits: 1

actuals:
  tokens: 29400
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["planted-record self-test that reads no real constant", "empty fold map: each close file is its own base", "a timeout is detected yet keeps a close-clean file from closing clean"]

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation.mjs
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation-base.json
  modified: []

key-decisions:
  - "Timeout is detected for the score (killed + timeout over valid) and open for the close-clean rule: the record's open list holds Survived, NoCoverage and Timeout mutants, valid counts only the first two beside the detected ones"
  - "The surface judge reads the three feeds from the @qadi/devtools entry and DevtoolsDock from either devtools entry, because the built surface holds the dock in @qadi/devtools/react"
  - "statusPaths is the plan's clean-tree definition (packages, scripts, spec, features, .changeset, the Stryker configuration and the root manifests), so a record is refused when any path the phase holds equal to its base differs from HEAD"

requirements: [WX-05]
requirements-completed: []

duration: 35 min
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 01: The mutation base of the five touched devtools model files Summary

**The phase scorer (empty fold map, close-clean rule including timeouts, examined record over three files, devtools-and-model coverage floors, landed judges, 203-case planted self-test) and the mutation base of the five devtools model files, measured on the unchanged tree and committed first.**

## Performance

- **Duration:** about 35 min (the Stryker run itself took 2 min 15 s)
- **Completed:** 2026-11-27T21:30Z
- **Tasks:** 2
- **Files modified:** 2 created, none modified

## Accomplishments

- `phase_base` is `e32704f0c6380aeeebbed7c64d544abfadeacce1`, on `arch-wave-17`. The planning anchor `e3baa5d3` is its ancestor and nothing outside `.planning/` differs between them.
- The base was measured on the unchanged tree with exactly `EXACT.base`, alone, stdin closed. `check base` judged the record before its commit; `landed base` judges it again with its commit and exits 0.
- `95-mutation.mjs` carries the whole scorer. `--self-test` ends `self-test: 203 passed`, drives every judge on planted records and reads no real constant; oxlint is clean; the script names no literal phase directory (it finds its own from `import.meta.url` and refuses unless that directory starts with `QD-95-`).
- The base is committed alone and first: `2e37523d` `docs(95-01): record the mutation base`, a child of `phase_base`, holding exactly the scorer and its record, with the one trailer. No test, script, spec or source file outside `.planning/` has moved; the tree is clean and no `.stryker-tmp/` or `.vitest/` is left.

## base_record

Commit `2e37523d27fd2c9425e1cdd259fb60c695423499`. Invocation (`EXACT.base`, and `EXACT.close` is the same string):
`pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/ConfigurePrologue.ts,packages/devtools/src/model/ExternalStore.ts,packages/devtools/src/model/TimelineFeed.ts,packages/devtools/src/model/DiagnosticsFeed.ts,packages/devtools/src/model/GatesFeed.ts`

| File | killed | survived | noCoverage | timeout | ignored | valid |
| ---- | -----: | -------: | ---------: | ------: | ------: | ----: |
| ConfigurePrologue.ts | 7 | 0 | 0 | 0 | 1 | 7 |
| ExternalStore.ts | 84 | 0 | 0 | 0 | 3 | 84 |
| TimelineFeed.ts | 26 | 0 | 0 | 0 | 11 | 26 |
| DiagnosticsFeed.ts | 51 | 0 | 0 | 0 | 14 | 51 |
| GatesFeed.ts | 121 | 0 | 0 | 0 | 4 | 121 |

Open mutants plan 19 must kill: none. All 289 valid mutants are killed (100.00).

Cross-check prints, each re-taken count beside its record's figure (printed, judged none; a re-take below its record would have been reported here before anything moved, and none is):

| File | re-taken | record |
| ---- | -------- | ------ |
| ConfigurePrologue.ts | 7/7 | `87-mutation-close.json` 7/7 |
| TimelineFeed.ts | 26/26 | `87-mutation-close.json` 26/26 |
| DiagnosticsFeed.ts | 51/51 | `87-mutation-close.json` 51/51 |
| GatesFeed.ts | 121/121 | `92-mutation-close.json` 121/121 |
| ExternalStore.ts | 84/84 | `81-mutation-close.json` 84/84 |

Every figure, ignored counts included (1, 11, 14, 4 and 3), equals the context's: nothing measured differs from what was expected.

Ignored mutants (by file, line text and mutator; every one is `ignoreStatic`-hidden module-scope code, ADR-QD-076), as `static_unmeasured` holds them:

- `ConfigurePrologue.ts` (1): the `makeConfigure` arrow, `ArrowFunction () => undefined`.
- `ExternalStore.ts` (3): `sameElements` arrow, `sameFieldsOrAbsent` arrow, and the `"qadi.devtools.makeDerivedStore"` span name (`StringLiteral ""`).
- `TimelineFeed.ts` (11): `completeTimelineInputs` arrow, `NO_SOURCE` array, the `idleTimeline` object and its `subscribe`, `getSnapshot`, `resize` and `isPaused` arrows, the `idleTimelineStatus` object and its `subscribe` and `getSnapshot` arrows, and the `makeTimelineFeed` span name.
- `DiagnosticsFeed.ts` (14): the `diagnosticsOff` and `diagnosticsStarting` objects, the `Match.tagsExhaustive({` object and its four arms (`Off`, `Starting`, `Live`, `Stopped`), the `idle` arrow and object, its `subscribe` and `getSnapshot` arrows, `idleDiagnostics`, `completeDiagnosticsOptions` and the `makeDiagnosticsFeed` span name.
- `GatesFeed.ts` (4): `completeGatesInputs` arrow, the `UNREADABLE_KEY` string, the `snapshotOf` arrow and the `makeGatesFeed` span name.

## Task Commits

1. **Task 1: Tracer, the phase base measured end to end** - not committed on its own, by the plan: the scorer and its record stay uncommitted for Task 2
2. **Task 2: The scorer's close, compare, examined, coverage and landed modes with their self-test, then the first plan commit** - `2e37523d` (docs)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation.mjs` - the scorer every later compare runs
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation-base.json` - `phase_base` and the measured base of the five files

## Decisions Made

- A Timeout mutant counts as detected in the score (killed plus timeout over valid, by integer cross-product) and as open for the close-clean rule: `open` holds Survived, NoCoverage and Timeout mutants, and an `EQUIVALENT` entry names a timeout with `status: "Timeout"`. The base holds none.
- The surface judge reads `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed` from the `@qadi/devtools` entry and `DevtoolsDock` from either devtools entry, then refuses `makeConfigure`, `makePairWriter`, `makeFailureMemo`, `ConfigureRule` and `sameFields` in any of them.
- The coverage record carries `model` as covered and total counts summed over the files under `src/model/`, so the model floor of 95 is judged by cross-multiplication, never by a rounded percentage.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan names `DevtoolsDock` in the `@qadi/devtools` surface entry; the built surface holds it in `@qadi/devtools/react`**
- **Found during:** Task 2 (the `landed surface-base` judge)
- **Issue:** `packages/devtools/src/index.ts` does not export `DevtoolsDock`; `packages/devtools/src/react/index.ts` does. A judge requiring it in the root entry would refuse the correct snapshot plan 02 takes.
- **Fix:** the surface judge requires the three feeds in the root entry and the dock in either devtools entry; both placements are planted in the self-test.
- **Files modified:** `95-mutation.mjs`
- **Verification:** self-test cases for the dock in the root entry, in the react entry and absent.
- **Committed in:** `2e37523d`

**2. [Rule 2 - Missing critical] The plan's "Survived, NoCoverage or Timeout" close-clean rule needed Timeout carried as open**
- **Found during:** Task 1 (porting `classify`)
- **Issue:** the ported scorer counted Timeout only as detected, so a timeout could never fail a close-clean file.
- **Fix:** `classify` keeps Timeout in `open` without adding it to `valid` twice; planted cases cover a new and an inherited Timeout mutant, a Timeout `EQUIVALENT` entry, and a Survived entry that does not explain a Timeout.
- **Files modified:** `95-mutation.mjs`
- **Committed in:** `2e37523d`

### Process note

The scorer was written whole in one pass, so Task 2's modes existed when Task 1's `record base` ran. The base record is produced by the same `record base` and `check base` code Task 1 specifies, and `landed base` re-judges it with the finished scorer, so the record and the commit are unaffected.

---

**Total deviations:** 2 auto-fixed (1 bug, 1 missing critical)
**Impact on plan:** both keep the scorer true to what the plan states; no scope creep.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 02: `coverage base` runs from this scorer (devtools total at least 90, model sum at least 95, five touched files), and `landed coverage-base` and `landed surface-base` judge the two records.
- No blocker. Requirement WX-05 is not marked complete; it closes at verification.

## Self-Check: PASSED

- `95-mutation.mjs` and `95-mutation-base.json` exist and are committed in `2e37523d`.
- `node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation.mjs landed base` exits 0; `--self-test` ends `self-test: 203 passed`; oxlint is clean.
- The tree is clean as the run rules define it, and the one commit since `phase_base` carries the one trailer.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-27*
