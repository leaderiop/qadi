---
phase: QD-126-exploring
plan: 06
subsystem: devtools
tags: [devtools, grants, remedies, who-can, dock-model]
requires:
  - phase: QD-126-exploring
    provides: plan 05's who-can grant route (a 204 for the holder of its permission), which `fetchGrant("whoCan", ...)` probes
provides:
  - "`Grants.ts`: `DevtoolsCapability`, `DEVTOOLS_CAPABILITIES`, `Grant`, `Grants`, `grantsOf`, `fetchGrant` (exact 204 only, never fails)"
  - "`DockModelInputs.grants` and the `grants` store (a `Fixed` bound row) replace `remediesGrant`"
  - "the diff and why-not sessions read `grants.remedies` and keep their withdrawal rule"
affects: [126-07, devtools-ui Mount and DiffPanel, README and changeset text naming RemediesGrant]
actuals:
  tokens: 19000
  tasks: 3
  commits: 3
plan_head_before: b0b4946dbe503659ee2c9b32768c4c0c58cb1444
plan_head_after: 4e9b03c87e368e1d9534ebcf9397b930b92b03f8
tech-stack:
  added: []
  patterns:
    - "a closed capability union with a mapped-object order (`{ [C in DevtoolsCapability]: C }` read through `Object.values`), so a missing member is a compile error and no `Record<string, ...>` is needed"
    - "configure keeps each unchanged capability's row by identity and the whole snapshot when every row is unchanged"
key-files:
  created:
    - packages/devtools/src/model/Grants.ts
    - packages/devtools/test/model/Grants.test.ts
    - packages/devtools/test/onlyRemedies.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/DiffQuestions.ts
    - packages/devtools/src/model/PolicyDiffSession.ts
    - packages/devtools/src/model/WhyNotSession.ts
    - packages/devtools/src/model/RemoteDiagnostics.ts
    - packages/devtools/src/model/SimulationSession.ts
    - packages/devtools/src/index.ts
  deleted:
    - packages/devtools/src/model/RemediesGrant.ts
    - packages/devtools/test/model/RemediesGrant.test.ts
key-decisions:
  - "The sessions take `grants: ReadableStore<Grants>` and read `.remedies`; a whoCan-only change notifies them but moves nothing, because configure keeps the remedies row by identity and each session's key reads the remedies row"
  - "`grantsOf` builds `Grants` from a function with one explicit property per capability, so a third capability is a compile error there"
  - "A test-only helper `onlyRemedies(grant)` (named so the old `remediesGrant` grep stays empty) hands a model the remedies row with every other capability `NotGranted`"
requirements-completed: [DVEXR-02]
coverage:
  - id: D1
    description: "`fetchGrant` grants any capability on an exact 204 and nothing else, never fails and passes an interruption through"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Grants.test.ts (204 / 200 / 203 / 205 / 302 / 401 / 403 / 404 / 500 / status 0 / transport failure / dying headers / interruption, for remedies and whoCan)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The dock model holds one `grants` store (Fixed bound); an unchanged input notifies nothing and one capability's change leaves the other's row by identity"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockModel.remedies.test.ts, ModelBounds.test.ts, ConfigureRule.test.ts, DockModel.listeners.test.ts"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools (both passes: surface.tst.ts, ConfigureInputs.tst.ts)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A withdrawn remedies grant still clears the diff's strengthenings and the remedies it allowed; a whoCan-only change leaves a finished diff and a sweep's remedy rows untouched"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiffSession.test.ts, WhyNotSession.test.ts, DockModel.remedies.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "RemediesGrant, fetchRemediesGrant and RemediesGrant.ts are gone from packages/devtools src and test, with no alias"
    requirement: DVEXR-02
    verification:
      - kind: other
        ref: "git grep -e RemediesGrant -e remediesGrant -- packages/devtools/src packages/devtools/test exits 1"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-12-09
status: complete
---

# Phase QD-126 Plan 06: One closed Grant Summary

**One closed `Grant` per `DevtoolsCapability` (`remedies`, `whoCan`) with `fetchGrant` probing a route for an exact 204, a single `grants` store in the dock model, and every remedies withdrawal rule intact on it.**

## Performance

- **Duration:** about 9 min of work, plus a 2.5 min devtools suite run and a 1.5 min tstyche run
- **Started:** 2026-12-09T22:02Z
- **Completed:** 2026-12-09T22:11Z
- **Tasks:** 3
- **Files modified:** 27 (3 created, 2 deleted)

## Accomplishments

- `Grants.ts` holds the closed capability union, its ordered list, `Grant`, `Grants`, `grantsOf` and `fetchGrant`; the probe reuses `getOnce` and `neverFailing`, so it is the same request `fetchDiagnostics` makes, annotated with the capability on a `qadi.devtools.fetchGrant` span.
- `DockModelInputs.remediesGrant` became `grants`, the `remediesGrant` store became `grants` with a `Fixed` bounds row, and `configure` keeps every unchanged row by identity (and the snapshot when none changed), so an equal input notifies nothing.
- The diff and why-not sessions read `grants.remedies` and keep their withdrawal rule; `RemediesGrant.ts` and its test are deleted and no source or test names the old grant.
- Whole devtools project: 170 files / 2984 tests pass; both tstyche passes pass; house-style clean.

## Task Commits

1. **Task 1: `fetchGrant` end to end (tracer)** - `e1e82b177` (feat)
2. **Task 2: every model source reads `grants`; the old module and barrel line go** - `444e6e454` (refactor)
3. **Task 3: every model test and pin reads `grants`** - `4e9b03c87` (test)

The tracer's `<verify>` (Grants.test.ts plus `tsc -b packages/devtools`) passed before expansion.

## Files Created/Modified

- `packages/devtools/src/model/Grants.ts` - the one grant concept
- `packages/devtools/src/model/DockModel.ts`, `ModelBounds.ts` - the `grants` input, store and bound
- `packages/devtools/src/model/PolicyDiffSession.ts`, `WhyNotSession.ts`, `DiffQuestions.ts` - read `grants.remedies`
- `packages/devtools/src/index.ts` - the `Grants.ts` value and type groups replace the `RemediesGrant.ts` line
- `packages/devtools/test/model/Grants.test.ts` - the probe's status table per capability, the order pin and a `grantsOf` case
- `packages/devtools/test/onlyRemedies.ts` - test helper: a `Grants` with only the remedies row set

## Decisions Made

See `key-decisions`. In short: sessions subscribe to the whole `grants` store but their keys read only the remedies row, which is what makes a whoCan-only change a no-op for them; `grantsOf` is explicit per capability rather than iterating, so the compiler flags a new capability.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A test helper file the plan did not list**
- **Found during:** Task 3
- **Issue:** the renamed input is now a `Grants` object, so about thirty `configure({ remediesGrant: Grant.Granted() })` calls needed a remedies-only `Grants` without granting `whoCan` as a side effect.
- **Fix:** added `packages/devtools/test/onlyRemedies.ts` (named so the plan's `git grep remediesGrant` acceptance stays empty).
- **Files modified:** `packages/devtools/test/onlyRemedies.ts` (new)
- **Committed in:** `4e9b03c87`

**Total deviations:** 1 auto-fixed (1 blocking). **Impact on plan:** one small test helper; no scope change.

## Owner-approved expectation changes

Approved 2026-12-09, `126-CONTEXT.md` `<specifics>` item (2) (one `Grant` with `fetchGrant` replaces `RemediesGrant`; store-name pins change). Tests present at the phase base commit `183bb8d9f` whose expectation changed, all by the rename and nothing weaker:

- `ModelBounds.test.ts`: `ROW_NAMES` and the bound table row `remediesGrant` is now `grants` (Fixed).
- `DockModel.test.ts` (store list) and `DockModel.listeners.test.ts` (store pins, per-store listener counts): `remediesGrant` is now `grants`.
- `ConfigureInputs.tst.ts` (the `Required<DockModelInputs>` record) and `surface.tst.ts` (`DockModel` member list, input type, the grant pin) and `surface.test.ts` (value list: `RemediesGrant` and `fetchRemediesGrant` out, `DEVTOOLS_CAPABILITIES`, `Grant`, `fetchGrant`, `grantsOf` in).
- `ConfigureRule.test.ts` (mover row `remediesGrant` is now `grants`) and `DockModel.remedies.test.ts` (the store's snapshot is now the `Grants` object, so its reads compare `{ remedies, whoCan }`).
- Every other renamed use (`PolicyDiffSession`, `WhyNotSession`, `DiffQuestions`, `ReplaySeedUpgrade`, `PolicyDiff.property`, `PolicyDiff.sealed`, `agreement/runners.ts`) is a constructor or input rename with the same assertions; every withdrawal assertion is kept as it was.
- `RemediesGrant.test.ts` was deleted; its rows live in `Grants.test.ts`, each run for both capabilities.

No plan-directed update of a test written in this phase was needed (the two sessions' tests, `PolicyDiffSession.test.ts` and `DockModel.remedies.test.ts`, pre-date the base commit). Item (8) was not needed.

## Issues Encountered

None.

## Flagged for later plans

- `@qadi/devtools-ui` does not compile against these names (its `Mount.ts` imports `fetchRemediesGrant`/`RemediesGrant`, passes `remediesGrant` to `configure`, and `dock/panels/DiffPanel.tsx` reads `model.remediesGrant`; `test/Preset.remedies.test.ts` reads it too). Plan 07 moves it, as the plan flagged.
- Prose still naming the old names, left for plan 07 with the overview rows and packed probes: `packages/devtools/README.md` lines 100 to 115, `.changeset/devtools-explaining.md`, the spec behaviours and `spec/overview.md`. `pnpm spec:api` and gate 14 (`node scripts/check-package-install.mjs`) were not run here, as the plan states.
- The surface names this plan adds are all already in `126-surface-expected.txt` (`DEVTOOLS_CAPABILITIES`, `DevtoolsCapability`, `Grant`, `Grants`, `fetchGrant`, `grantsOf` ADDED; `RemediesGrant`, `fetchRemediesGrant` REMOVED), so no new expected line or CCR row was needed.
- `fetchGrant("whoCan", { url: target.url + devtoolsPath("whoCan", prefix), ... })` is the call plan 07's mount makes; `DEVTOOLS_CAPABILITIES` is the list to iterate for the probes.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 07 can wire the island's probes through `fetchGrant` and the `grants` input; the model side is complete and green.

## Self-Check: PASSED

- `packages/devtools/src/model/Grants.ts`, `packages/devtools/test/model/Grants.test.ts`, `packages/devtools/test/onlyRemedies.ts` exist; `RemediesGrant.ts` and its test do not.
- Commits `e1e82b177`, `444e6e454`, `4e9b03c87` are on the branch; `git rev-list --count b0b4946db..HEAD` is 3 before this summary's commit.
- Plan verification: devtools vitest project 2984 passed; `pnpm test:tstyche packages/devtools` both passes pass; `node scripts/check-house-style.mjs` clean; `git grep -e RemediesGrant -e remediesGrant -- packages/devtools/src packages/devtools/test` empty.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-09*
