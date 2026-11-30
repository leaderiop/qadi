---
phase: QD-99-the-review-s-small-finds
plan: 09
subsystem: devtools
tags: [pre-build-snapshot, idle-store, reference-identity, characterisation, seen-failing, revert]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-check.mjs identity, variant, seen-failing, proof, circular, evidence and revert modes (99-03, 99-04); 99-ROWS.md (99-05); 99-earlier-checks.mjs (99-06); the 99c and 99b commits (99-07, 99-08)"
provides:
  - "PreBuildSnapshot.test.ts: six reference-identity rows, one per pre-build snapshot plus the recompute that keeps a nullary hydration view"
  - "idleStore in ExternalStore.ts (no barrel): the one store that holds one value and never notifies"
  - "DiagnosticsFeed.ts' readout, idleTimeline, idleTimelineStatus, HydrationView.ts' unwiredHydration and useSimulationSession.ts' NO_SESSION, all built over idleStore"
  - "the diagnostics pair writer returns diagnosticsStarting for the Starting over the empty reading"
  - "EMPTY_AT_DEFAULT_BOUND in TimelineStore.ts: where a store at the default bound starts and what idleTimeline shows"
  - "HydrationView.ts' UNWIRED and PENDING: the two nullary views, one value each"
affects: [99-12, 99-13, 99-14, 99-15]
requirements-addressed: [FINDS-03, WX-04, WX-05, WX-06]
requirements-completed: []

actuals:
  tokens: 12200
  tasks: 3
  commits: 4
plan_head_before: a513ccfb3de7bcb045c7211a4bb7914bcff46e9e
plan_head_after: 92c22635b53a5232a3efa4ead794bc57ddf8e1cc

tech-stack:
  added: []
  patterns:
    - "A pre-build readout is built over the same value the built store starts from, so the handover from one to the other is no change to useSyncExternalStore"

key-files:
  created:
    - packages/devtools/test/model/PreBuildSnapshot.test.ts
    - .planning/phases/QD-99-the-review-s-small-finds/99-09-SUMMARY.md
  modified:
    - packages/devtools/src/model/ExternalStore.ts
    - packages/devtools/src/model/DiagnosticsFeed.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/HydrationView.ts
    - packages/devtools/src/react/QuestionsPanel.tsx
    - packages/devtools/src/react/useSimulationSession.ts
    - packages/devtools/test/model/ExternalStore.test.ts
    - packages/devtools/test/react/useSimulationSession.test.tsx
    - .planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-COMMITS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

key-decisions:
  - "idleStore lives in ExternalStore.ts. effect/reactivity's atoms are the host's state layer, not a useSyncExternalStore pair, and the package's store mechanics live in ExternalStore.ts by ADR-QD-047's split. So no Effect-native module fits"
  - "D-15's stop condition did not fire. C5, DiagnosticsFeed.characterisation.test.ts, DockModel.characterisation.test.ts and the QuestionsPanel characterisations stayed green and byte-identical, so every feed takes the identity and no RED row was amended or deleted"
  - "HydrationView.ts' header clause about module-scope values was added in the refactor commit, where the first value built at import (idleStore(HydrationView.Unwired())) appeared, and was adjusted in the fix for the two nullary views"

coverage:
  - id: D1
    description: "Each pre-build snapshot is the built feed's own value by reference: four rows RED on the base, green from the fix with no test edit"
    requirement: FINDS-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PreBuildSnapshot.test.ts#the pre-build snapshot"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs identity"
        status: pass
    human_judgment: false
  - id: D2
    description: "One idle store builds the five pre-build readouts and placeholders, out of every barrel"
    requirement: FINDS-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ExternalStore.test.ts#an idle store answers one value on every read, never calls a listener, and its release can be called twice"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/react/useSimulationSession.test.tsx#the first pass reads no snapshot and the pass after the session exists reads its snapshot"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 09 c5 identity-red starting-fresh unwired-fresh idle-listener revert-99a revert-99b-after-99a revert-99c-after-99a"
        status: pass
    human_judgment: false

duration: 23min
completed: 2026-11-30
---

# Phase 99 Plan 09: Each pre-build snapshot is the built feed's own value Summary

**Each devtools feed's pre-build snapshot is now the value the built feed starts from, by reference, so React's identity comparison sees no change at the handover. One `idleStore` in `ExternalStore.ts` replaces the five hand-written idle stores. C5 and every held characterisation stayed green and unchanged. The four RED identity rows turned green through the fix commit alone, with no test edit.**

## Performance

- **Duration:** about 23 min
- **Started:** 2026-11-30T01:17:16Z
- **Completed:** 2026-11-30T01:40:04Z
- **Tasks:** 3
- **Commits:** 4 (test, refactor, fix, docs)
- **Files modified:** 13

## The characterisation (test commit `203c370c`)

- **C5 seen failing first** (`### c5:`). On a scratch clone, `useDiagnostics` was given a pre-build readout read from the feed's held input. That input is `undefined` for an unbuilt feed, which is `makeConfigure`'s initial value, so the readout became `idleDiagnostics(undefined)` instead of `idleDiagnostics(options)`. C5 failed with `expected [ 'Off', 'Starting' ] to deeply equal [ 'Starting', 'Starting' ]`. C5's file is byte-identical to `phase_base`.
- **`PreBuildSnapshot.test.ts`, `describe("the pre-build snapshot")`**, every comparison `toBe`. Each green row sits next to its RED twin:

| Row | On the base |
| --- | ----------- |
| a bare diagnostics feed shows the snapshot the readout without options shows | green |
| a feed handed options shows first the very snapshot the readout with options shows | RED |
| a bare timeline feed's status shows the snapshot the pre-build status shows | green |
| a bare timeline feed's store shows the very snapshot the pre-build store shows | RED |
| a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration | RED |
| a recompute that keeps the hydration view unwired keeps the very snapshot and notifies no listener | RED |

- **The recompute row.** It builds its own derived store over a test parent. The key has one extra field, `tick`, so a recompute that keeps `Unwired` can be reached. It subscribes a listener, counts the calls and asserts exactly zero.
- **The session row** (`useSimulationSession.test.tsx`) passes on the base. The first pass reads `undefined`. The last pass reads the very `session.getSnapshot()`.
- **Seen failing.** On the base exactly the four RED rows fail (`### identity-red:`, `seen-failing --pattern "the very snapshot" --count 4`). The test commit's proof ran with the RED filter (`red-exclusion: -t ^(?!.*the very snapshot)`) and passed all 10 steps.

## One idle store (refactor commit `3ddce86e`)

- **The helper.** `export const idleStore = <A>(snapshot: A): ReadableStore<A>` sits beside `makeExternalStore`. The file header names it, and no barrel exports it. `ExternalStore.test.ts` gains `describe("idleStore")` with the D-14 row.
- **What adopts it:**
  - `DiagnosticsFeed.ts`' `idle` is `{ ...idleStore(snapshot), restart }`.
  - `idleTimelineStatus` is `{ ...idleStore(READING), restart }`.
  - `idleTimeline` keeps `: TimelineStore` and its inert writes, and spreads its read half from `idleStore`.
  - `HydrationView.ts` exports `unwiredHydration`. `QuestionsPanel.tsx` deletes `UNWIRED` and `NO_HYDRATION` and reads `hydration ?? unwiredHydration`.
  - `useSimulationSession.ts` deletes `noSubscription` and `useSnapshotOf`. It reads `useStoreSnapshot<SimulationSnapshot | undefined>(session ?? NO_SESSION)`, with the module-scope `const NO_SESSION = idleStore(undefined)`.
- **Types and budgets.** No `as` was added. `MODULE_STATE_BUDGET` and the other budgets read the same.
- **Gates at this commit.** The four RED rows still failed. The devtools project with the RED rows selected out ran 116 files and 2128 tests.

## The fix (commit `8ee4d44c`)

Before sharing the timeline constant, `Timeline.ts` and `TimelineStore.ts` were read. Every transition (`ingest`, `ingestDecision`, `ingestObligations`, `insert`, `bound`, `clear`, `resize`) returns a new value or the one it was given. None writes a timeline or its `entries` in place.

| Feed | Its pre-build snapshot is now |
| ---- | ----------------------------- |
| Diagnostics | The pair writer's build returns `diagnosticsStarting` for `(diagnosticsStarting.status, noDiagnostics)` and a fresh pair otherwise. `plan.starting` and `makePairWriter` are unchanged. |
| Timeline | `EMPTY_AT_DEFAULT_BOUND = emptyTimeline()` is declared once in `TimelineStore.ts`, exported from the module only. `makeTimelineStore` starts from it when no capacity is given, and `idleTimeline` shows it. `IDLE_TIMELINE` is gone. The public `emptyTimeline()` is still fresh on every call. |
| Hydration | `UNWIRED` and `PENDING` are module-scope constants, the two nullary arms of `hydrationView` return them, and `unwiredHydration = idleStore(UNWIRED)`. The header says the two views built at import are nullary and carry no sentence. |

- **Gates at this commit:**
  - The whole devtools project passed with no filter: 116 files, 2132 tests.
  - The proof passed all 10 steps with no RED filter: vitest 274 files and 6429 tests, tstyche 500 of 502, api-surface 946, and the surface equal.
  - `identity` passes its fix stage, which includes the six rows passing.
- **D-15's stop condition did not fire.** C5, `DiagnosticsFeed.characterisation.test.ts`, `DockModel.characterisation.test.ts` and the `QuestionsPanel` characterisations stayed green and byte-identical. No RED row was amended or deleted.

## Variants seen failing (`99-RED-EVIDENCE.md` `## Plan 09`)

| Token | Edit on a clone of the fix | Command | Outcome |
| ----- | -------------------------- | ------- | ------- |
| c5 | `useDiagnostics`' pre-build readout read from the unbuilt feed's held input | C5 alone | exit 1, `Off` before `Starting` |
| identity-red | the base (the test commit) | `seen-failing --pattern "the very snapshot" --count 4` | 4 selected, 4 failing |
| starting-fresh | the pair writer's build returns a fresh pair for every pair | `PreBuildSnapshot.test.ts` | exit 1, the options row |
| unwired-fresh | the unwired arm returns `HydrationView.Unwired()` | `PreBuildSnapshot.test.ts` | exit 1, the dock and recompute rows |
| idle-listener | `idleStore`'s `subscribe` calls its listener once | the D-14 row | exit 1, `expected 1 to equal +0` |

## The earlier phases measured on the landed commits (for plan 15's reconcile)

Each commit was measured alone with `99-earlier-checks.mjs --measure <sha>` and recorded as a `- earlier:` line under `## Plan 09`. The ledger was not edited.

- **`203c370c`** (test) has 12 differences. It carries the eleven from 99-07 and 99-08, and adds `91-pinned-check.mjs --all-applied`'s reason that `useSimulationSession.test.tsx` differs at line 20. `98-check.mjs rows --close` stays at exit 1 and now names the `PreBuildSnapshot.test.ts` titles first.
- **`3ddce86e`** (refactor) has 13. It adds the same 91 reason for `ExternalStore.test.ts` at line 8.
- **`8ee4d44c`** (fix) adds no difference and carries the thirteen.
- The only spec failure in these runs is the known window: `97-check.mjs records --close` fails on `pnpm spec:verify:strict`, the CCR-QD-491 register row that plan 13 adds.

## Reverts

| Block | Said | Result |
| ----- | ---- | ------ |
| `### revert-99a:` | 3 code commits reverted alone on a clone of HEAD | devtools tests and typecheck green |
| `### revert-99b-after-99a:` | 3 code commits | react tests and typecheck green |
| `### revert-99c-after-99a:` | 2 code commits | react tests and typecheck green |

`scratch-clean` and `scratch-clean --check` pass, and the tree is clean.

## Task Commits

1. **Task 1: the characterisation**: `203c370c` (test)
2. **Task 2: one idle store**: `3ddce86e` (refactor)
3. **Task 3: the fix**: `8ee4d44c` (fix); the proof: `92c22635` (docs)

## Deviations from Plan

**1. [Order] HydrationView.ts' header clause landed in the refactor commit**
- The plan put the header clause ("a nullary tagged value carries no sentence") in the fix.
- The refactor commit already builds `HydrationView.Unwired()` at import, inside `unwiredHydration`, so the header's "no literal runs once at import" needed its clause there to stay true. The fix adjusts it to the two views.
- Both commits stay inside their table rows' paths.

**2. [Ledger] The two describe titles are listed as added titles**
- `the pre-build snapshot` and `idleStore` are listed beside the seven rows the plan named, as plan 08 listed its describe title. The `rows` judge passes.

**Total deviations:** 2, both ordering or ledger notes. There was no auto-fix and no stop condition.

## Next Phase Readiness

Ready for 99-10. The devtools suite passes with no filter at `8ee4d44c`, and from this commit on every vitest run includes the identity rows. `pnpm spec:verify:strict` stays red until plan 13 adds the CCR-QD-491 row.

## Self-Check: PASSED

- Files: `PreBuildSnapshot.test.ts`, `99-09-SUMMARY.md` and the modified source, test and ledger files exist.
- Commits: `203c370c`, `3ddce86e`, `8ee4d44c` and `92c22635` are ancestors of HEAD.
- Judges at HEAD: `identity` (fix stage), `proof` (8 code commits), `circular`, `budgets`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `trailers`, `stray` and `evidence --plan 09 …` all pass.
