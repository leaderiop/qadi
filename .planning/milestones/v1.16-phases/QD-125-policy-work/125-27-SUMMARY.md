---
phase: QD-125-policy-work
plan: 27
subsystem: devtools-model
tags: [impact-replay, session, replay-text, model-bounds, agreement-corpus, effect]

requires:
  - phase: QD-125-policy-work
    provides: "125-26 impactReplay, impactReplayPlan, ReplayResult (the two passes over the replay source); 125-18 the diff session pattern; 125-14 StatedRun and ChunkedRun; the owner's override of the replay spike (ship as measured)"
provides:
  - "ImpactReplaySession.ts: makeImpactReplaySession, ImpactReplayState (Unavailable | Empty | Planned | Calibrating | Replaying | Cancelled | Done | RunFailed), ReplayScope, ReplayPartial, ReplayPassName"
  - "ImpactReplayText.ts: impactReplayText, ImpactReplayText (UI-SPEC's replay sentences verbatim), ReplayPlanWords, ReplayedParts"
  - "dockText.replay: run, stop, covers, explanations, recorded, draft"
  - "DockModel.impactReplay; ModelStoreName and BoundsKey gain impactReplay / replayFlips (Ring, capacity 200)"
  - "ImpactReplayReport.byEnvironment (one window per environment's own clock); ReplayEnvironment"
  - "agreement member impactReplay: S1's comparison over the corpus, 22 comparisons"
affects: [125-28, 125-29, 125-32, 125-34]

actuals:
  tokens: 21300
  tasks: 3
  commits: 3

plan_head_before: a9f8478aa75e0e8b44f19dabcacabba1ff4e2ced
plan_head_after: 9ca852d358741f48080a72d907f58d4dafbeae3e

tech-stack:
  added: []
  patterns:
    - "a stated, cancellable session over the explorer's draft: held against its draft and base, one result per measurement, a change returns the plan"
    - "a scope read when a run starts and kept with its result, so a report never outlives the conditions it was measured under"
    - "a per-reason label table through Match.type over the tag union with Match.exhaustive (a sixth reason is a compile error)"

key-files:
  created:
    - packages/devtools/src/model/ImpactReplaySession.ts
    - packages/devtools/src/model/ImpactReplayText.ts
    - packages/devtools/test/model/ImpactReplaySession.test.ts
    - packages/devtools/test/model/ImpactReplayText.test.ts
    - packages/devtools/test/model/DockModel.replay.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/model/ImpactReplay.ts
    - packages/devtools/src/model/TimelineDiffText.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - packages/devtools/test/model/ImpactReplay.test.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/surface.tst.ts

key-decisions:
  - "The scope (the drop ledger's total and the timeline's capacity) rides every state that has a plan and Done; a run reads it when it starts and keeps it with the result, a plan before a run reads it live"
  - "Cancelled carries partial = { calibrated, replayed }: calibrated is undefined in the calibration pass, which has not finished counting; a stop between the passes reads as the calibration pass done"
  - "The report states a window per environment (byEnvironment) because each Replayed line names one clock; window is unchanged"
  - "Times in ImpactReplayText arrive formatted (the view's zone), as coverageText's start strings do"

requirements-completed: [DVPOL-04]

coverage:
  - id: D1
    description: "A viewer's model replays recorded decisions through the held draft: Calibrating, Replaying, Done with one flip, and an edit returns the session to Planned"
    requirement: DVPOL-04
    verification:
      - kind: integration
        ref: "packages/devtools/test/model/DockModel.replay.test.ts#three allowed records and a draft that drops one subject's role"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplaySession.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "A stop states the pass it came in with partial counts, and runs no draft in the calibration pass"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplaySession.test.ts#a stopped run states how far it got, and is partial"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every replay sentence is UI-SPEC's verbatim, every scope line is written for every result, and the drops line never reads zero when unknown"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplayText.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Replay's bound is reported and its soundness is checked on every run of the suite"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 impactReplay agrees with evaluate on every corpus question"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ModelBounds.test.ts#the replay row is a ring of the listed-flip bound"
        status: pass
    human_judgment: false

duration: 15min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 27: The replay session, its words and its agreement member Summary

**A stated, cancellable `impactReplay` session on the dock model over the explorer's draft, UI-SPEC's replay sentences verbatim with a scope for every result, a bounded `impactReplay` store, and a permanent S1 soundness comparison (22 comparisons) in the agreement corpus**

## Performance

- **Duration:** 15 min
- **Started:** 2026-12-09T05:20:00Z
- **Completed:** 2026-12-09T05:35:00Z
- **Tasks:** 3
- **Files modified:** 19 (5 created)

## Accomplishments

- `makeImpactReplaySession` publishes `ImpactReplayState` over the explorer's held draft and its base, the timeline's entries, the drop ledger and the timeline's capacity. `run()` drives one stated run through `impactReplay` with the model's frame and `REPLAY_CHUNK`; `stop()` states the pass it came in with partial counts; any change to the draft or its base returns the plan and interrupts a run. A timeline tick leaves a result alone.
- `impactReplayText` holds the heading, plan, nothing-to-replay, both running sentences, cancelled, calibration, summary (one decimal, both numbers, or the none-changed form), the scope heading and every scope line, one disclosure label per `UnreplayableReason` through an exhaustive `Match`, the failed line (`A failure is not a denial.`) and the flip row's lines. `dockText.replay` holds the six labels.
- `DockModel.impactReplay` is built beside `policyDiff`; `ModelStoreName` and `BoundsKey` gain `impactReplay` / `replayFlips` (`Ring { capacity: 200, occupancy: the listed flips }`), and the derived `bounds` store lists the session as a parent.
- The agreement corpus gains `impactReplay`: each corpus question is recorded and seeded, five seeded weakenings are replayed against the seed, and every `Same` or `Changed` answer is re-asked of `evaluate` on the true input. **Comparison count pinned at 22** (4 `Same`, 18 `Changed`; zero disagreements). A control asserts both kinds of answer are compared.

## Task Commits

1. **Task 1: Replay through the model end to end (tracer)** - `be4ea5d30` (feat)
2. **Task 2: The other states and every replay sentence** - `582c1e852` (feat)
3. **Task 3: The agreement member and the replay bounds row's test** - `9ca852d35` (test)

**Plan metadata:** the docs commit that carries this file (docs: complete plan).

## Files Created/Modified

- `packages/devtools/src/model/ImpactReplaySession.ts` - the session, its state, `ReplayScope`, `ReplayPartial`, `ReplayPassName`
- `packages/devtools/src/model/ImpactReplayText.ts` - the replay's sentences
- `packages/devtools/src/model/DockText.ts` - `replay` labels
- `packages/devtools/src/model/DockModel.ts`, `ModelBounds.ts` - the member, the store row, the bounds parent
- `packages/devtools/src/model/ImpactReplay.ts` - `byEnvironment` and `ReplayEnvironment` on the report
- `packages/devtools/src/model/TimelineDiffText.ts` - `KIND_WORDS` exported (package-private) so the flip row says the Changes tab's three kind words once
- tests: `ImpactReplaySession`, `ImpactReplayText`, `DockModel.replay`, `DockText`, `ImpactReplay`, `ModelBounds`, the agreement runner, feature and table

## Owner-approved expectation changes (round one, group 2)

Store-name pins gain `impactReplay` and the agreement corpus gains the `impactReplay` member (existing-test lines edited, each approved by group (2)):

- `packages/devtools/test/model/ModelBounds.test.ts`: `ROW_NAMES` gains `"impactReplay"` after `"policyDiff"`; the two full-row `deepStrictEqual`s gain `impactReplay: noReplayRow`.
- `packages/devtools/test/model/DockModel.test.ts`: the "members with subscribe and getSnapshot" list gains `"impactReplay"`.
- `packages/devtools/test/model/DockModel.listeners.test.ts`: `storesOf` and `storeNames` gain `impactReplay`; the heard-counts row gains `impactReplay: 0`; the "twenty" wording becomes "twenty-one".
- `packages/devtools/test/surface.tst.ts`: `keyof ModelBounds` gains `"impactReplay"`; `DockModel["impactReplay"]` is pinned.
- `packages/devtools/test/agreement/Agreement.test.ts`: the `AGREEMENT` table gains the `impactReplay` row (22).

Plan-directed update of tests written in this phase: `packages/devtools/test/model/ImpactReplay.test.ts` (plan 26, commits `0719b558a`, `09b1cafc5`) gains one test for `byEnvironment` and one assertion on the empty report; `packages/devtools/test/model/DockText.test.ts` gains the replay-labels test (additive).

## Decisions Made

- **Scope on the state.** The report holds no drops or retention (plan 26), so the session adds `ReplayScope { drops: DropTotal, retained }` to every state with a plan and to `Done`, captured when the run starts. `RunFailed` carries the plan and the scope too, so a failed run still states its scope (T-125-15).
- **Cancelled's counts come from progress, never a result.** An interrupted `impactReplay` returns no report, so `partial = { calibrated, replayed }` is built from the progress callback. A stop between the passes (no replay chunk reported yet) reads as the calibration pass done, because the pass change is not reported.
- **Per-environment windows.** The plan's flagged assumption (one `Replayed` line per environment, since each names one clock) needs each environment's share and window, so the report gains `byEnvironment` (`{ environment, of, replayed, first, last }[]`, by environment name). `window` is unchanged.
- **Times arrive formatted.** `impactReplayText.scope.replayed` takes `first` and `last` as strings in the page's zone, as `coverageText` takes its `start`; the view formats them.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The bounds row and the store-name pin edits landed in Task 1, not Task 3**
- **Found during:** Task 1
- **Issue:** adding `impactReplay` to `DockModel` is a compile error in `bounds`' compute (`StoreMembers<DockModel>` needs a row) and fails the store-list tests the same minute, so a Task 1 commit could not be green without them.
- **Fix:** `ModelStoreName`, `BoundsKey.replayFlips`, the row, the parent and the approved pin edits are in `be4ea5d30`; Task 3 holds the agreement member and the row's occupancy test.
- **Committed in:** `be4ea5d30`

**2. [Rule 2 - Missing critical] `byEnvironment` on the report**
- **Found during:** Task 2
- **Issue:** the plan's flagged assumption needs a window per environment, which the plan-26 report could not state.
- **Fix:** additive `ImpactReplayReport.byEnvironment` and the `ReplayEnvironment` type; `window` unchanged. **Files:** `ImpactReplay.ts`, `ImpactReplay.test.ts`.
- **Committed in:** `582c1e852`

**3. [Rule 3 - Blocking] `surface.tst.ts` reads `ImpactReplaySession` from its module**
- **Found during:** Task 1
- **Issue:** the plan pins `DockModel["impactReplay"]`, but the name joins the barrel in plan 28.
- **Fix:** a type-only import from `../src/model/ImpactReplaySession.ts` with a comment; plan 28 moves it to the barrel import.
- **Committed in:** `be4ea5d30`

**4. [Rule 3 - Blocking] `KIND_WORDS` exported from `TimelineDiffText.ts`**
- **Issue:** the flip row says the three kind words the Changes tab says; a second copy would drift. A one-word `export` (package-private, not in the barrel) avoids it.
- **Committed in:** `582c1e852`

**5. Process note: tests and implementation share a commit.** Task 1 is a tracer and Task 2's tests ran RED first (`session.stop is not a function`; the text module missing; `dockText.replay` undefined) and then went green, but each task is one commit rather than a `test` then a `feat`. The reason table uses `Match.type<tag>()` with `Match.when` and `Match.exhaustive` (§5a's form for a plain literal union) rather than `Match.tagsExhaustive`, because the report names reasons by tag string.

---

**Total deviations:** 4 auto-fixed (1 Rule 2, 3 Rule 3) and 1 process note
**Impact on plan:** none on the stated behaviour; the additions are additive and package-private or report-side.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None: no new endpoint, auth path or file access. T-125-76 (scope in every result state) is held by the scope fields and the sentence tests; T-125-77 (the source drifting unsound) by the permanent `impactReplay` agreement member.

## TDD Gate Compliance

Task 2 ran RED before GREEN (the failing runs are described above) with test and implementation in one commit; Task 1 (tracer) wrote its tests with the session. No separate `test(125-27)` precedes `feat(125-27)`.

## Next Phase Readiness

- Plan 28 publishes the replay names. `ImpactReplaySession`, `ImpactReplayState` (both), `ImpactReplayText` (type), `impactReplayText` (value) are ready; the expected files need no edit for them. Types that appear in public signatures and are not pre-stated: `ReplayScope`, `ReplayPartial`, `ReplayPassName`, `ReplayPlanWords`, `ReplayedParts`, `ReplayEnvironment` (with plan 26's `ReplayBase`, `ReplayPass`, `ReplayWindow`, `ImpactReplayOptions`): add to BOTH expected files and ADR-QD-247's Surface together, or keep them out of the barrel. Also move `surface.tst.ts`'s `ImpactReplaySession` import to the barrel.
- Plan 29 reads `model.impactReplay`: states and fields as above; `impactReplayText` members: `heading`, `plan(plan)`, `nothingToReplay(plan)`, `calibrating(done,total)`, `replaying({calibrated,of,done})`, `cancelled(pass,done,total)`, `calibration(x,y)`, `summary({changed,same})`, `scopeHeading`, `scope.{replayed,drops,otherRevisions,retention,unreplayable,reason,failed}`, `flip.{question,change,evaluation,omitted}`. The view: formats times; writes one `Replayed` line per `report.byEnvironment` row (window only when `replayed > 0`; first/last as `HH:MM:SS` on that environment's clock), one without a window for `Empty`, `Cancelled` (use `partial.replayed` of `plan.records`) and `RunFailed`; shows `otherRevisions` from `plan.otherRevisions` (absent at zero); `plan` before a run only; `nothingToReplay` for `Empty`; builds a flip's question parts from `report.plan.entries` by `evaluationId`; disclosure and columns are `dockText.replay`.
- Plan 32: BEH-QD-700 and BEH-QD-926 go to 21 stores / 26 bound rows (`impactReplay` Ring 200 over the listed flips; a parent of `bounds`); rewrite BEH-QD-1013 and BEH-QD-1014 as built (states above, scope, `byEnvironment`, `Cancelled.partial`); the overview's DockModel member list gains `impactReplay`; the `impactReplay` agreement member is 22 comparisons (a new corpus question moves it); INV-QD-495 cites `packages/devtools/test/agreement/Agreement.test.ts` and `packages/devtools/test/model/ImpactReplaySession.test.ts`.

## Self-Check: PASSED

All created files exist; commits `be4ea5d30`, `582c1e852`, `9ca852d35` are ancestors of HEAD. Plan-level verification: `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test` (166 files passed, 2 skipped, 2,875 tests), `pnpm test:tstyche packages/devtools` (18 files), `pnpm exec tsc -b packages/devtools`, `pnpm exec tsc -p tsconfig.test.json --noEmit` and `node scripts/check-house-style.mjs` all clean.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
