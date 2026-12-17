---
phase: QD-125-policy-work
plan: 26
subsystem: devtools-model
tags: [impact-replay, replay-source, calibration, chunked-run, sealed-evaluation, effect]

requires:
  - phase: QD-125-policy-work
    provides: "125-25 the replay-source verdict (stops) and the owner's override (ship as measured); 125-14 ChunkedRun and OutcomeChange; 125-24 the measured candidate spike/Source.ts.txt"
provides:
  - "ReplaySeed.ts: ReplaySeed (Calibrated | Unreplayable), UnreplayableReason (five members), replaySeed(entry)"
  - "ImpactReplay.ts: ReplayResult, ImpactReplayPlan, ImpactReplayReport, impactReplayPlan, impactReplay, REPLAY_FLIP_BOUND, REPLAY_CHUNK"
  - "test fixtures: replayFixtures.ts (a recorded decision that carries its action and resource)"
affects: [125-27, 125-28, 125-29, 125-32]

actuals:
  tokens: 12300
  tasks: 3
  commits: 3

plan_head_before: 06927ba48766ec8a6083439c0627ef1e4713c817
plan_head_after: 09b1cafc543bd9b2f3d585cef3743b9eb82ce67f

tech-stack:
  added: []
  patterns:
    - "a package-private runner shared by two callers (the diff and the replay), progress per chunk with the pass named"
    - "a closed Data.TaggedEnum of reasons, reported by tag in a fixed order through a satisfies-Record rank table"

key-files:
  created:
    - packages/devtools/src/model/ReplaySeed.ts
    - packages/devtools/src/model/ImpactReplay.ts
    - packages/devtools/test/model/ReplaySeed.test.ts
    - packages/devtools/test/model/ImpactReplay.test.ts
    - packages/devtools/test/model/ImpactReplay.sealed.test.ts
    - packages/devtools/test/replayFixtures.ts
  modified: []

key-decisions:
  - "The measured candidate's rules moved unchanged: refusals before any run, the base seed, the recorded-leaf edits through remediesByPath and composeEdits, calibration by an empty diffTraces and an empty changesOf under Fixtures and the deterministic clock, the draft rule, Failed"
  - "impactReplayPlan takes (base, entries), not (draft, base, entries): Y never reads the draft, and an unused parameter would be dead; base is { policy, declared? } so the plan can name the base and its other revisions"
  - "The plan carries the Y entries, so impactReplay(draft, plan, options) needs no second list"
  - "replaySeed takes a TimelineDecision: an orphan has no policy, and UnreplayableReason is closed, so no member could say so truthfully; the caller narrows"
  - "Calibrated carries { input, recorded, entry } and no leaf list: the recorded leaves are recomputed from the entry in pass two"
  - "REPLAY_CHUNK is 25, the ADR's measured chunk_size"
  - "X of 'replayed X of Y' is report.calibrated, the count the draft ran over"

requirements-completed: [DVPOL-04]

coverage:
  - id: D1
    description: "A recorded decision is seeded, calibrated and run against a draft, and a draft that asks a leaf the record never answered reads UnrecordedLeaf rather than a guess"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#answers a draft that asks only what the record answered, and refuses one that asks more"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every record gets a result or a named reason: Withheld, RecordedFailure and Erased are refused with no evaluation, DoesNotReproduce after one, UnrecordedLeaf from the draft rule, and a draft that fails is Failed, never Same and never a denial"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ReplaySeed.test.ts#names a withheld record, a recorded failure and an erased input, and evaluates nothing"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#names every reason, with the evaluation ids, in a fixed order"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#reports a draft whose evaluation fails as Failed, never Same and never a denial"
        status: pass
    human_judgment: false
  - id: D3
    description: "Y is the base revision's decisions only: other revisions of its name are counted apart, obligation records and orphans are in neither, and at most 2Y evaluations are stated"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#counts the base revision's decisions as Y and the other revisions of its name apart"
        status: pass
    human_judgment: false
  - id: D4
    description: "Calibration is its own pass first, progress is reported per chunk with its pass, an interruption after pass one's first chunk runs no draft, and the flips are bounded at 200 with the rest counted"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#calibrates every record before the draft runs on any, reporting each pass's progress per chunk"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#runs no draft once pass one is interrupted after its first chunk"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.test.ts#lists at most REPLAY_FLIP_BOUND and counts the rest as omitted"
        status: pass
    human_judgment: false
  - id: D5
    description: "A replay reaches no host port and writes no sink record or cache entry (INV-QD-491), with a control showing the recording doubles do record when used"
    requirement: DVPOL-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ImpactReplay.sealed.test.ts#reaches no port, writes no record and leaves the cache empty"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 26: The replay source and the two-pass impact replay Summary

**The measured replay source moved into `src` with its rules unchanged, and a two-pass chunked impact replay over it: a record answers only when its seed reproduces it and the draft asks only what it answered, every other record is named by a closed reason, and the whole run is `simulate` under fixtures.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-09T05:10:00Z
- **Completed:** 2026-12-09T05:19:00Z
- **Tasks:** 3
- **Files modified:** 6 (all created)

## Precondition

The plan's precondition asks that `spike/verdict.json` read `ships` and `125-25-STOP.md` be absent. The verdict reads `stops` and stays so (never edited). The owner overrode it on 2026-12-09 (ship as measured; 125-CONTEXT fourth round, ADR-QD-247 "Owner decision", rev 1.6), and the stop file is now `125-25-STOP-overridden.md`. That record satisfies the precondition, so the plan ran in full.

## Accomplishments

- `ReplaySeed.ts`: `UnreplayableReason = Withheld | RecordedFailure | Erased | DoesNotReproduce | UnrecordedLeaf { count }`, `ReplaySeed = Calibrated { input, recorded, entry } | Unreplayable { reason }`, and `replaySeed(entry)` (`Effect.fn("qadi.devtools.replay.seed")`). The candidate's `seedOf` and `calibrate` moved line for line, including its one `foldPolicy` join of a trace path to a policy node. Package-private: `REPLAY_OPTIONS` (`Fixtures`, deterministic clock), `leavesWhere`, `recordedLeavesOf`, `CalibratedSeed`.
- `ImpactReplay.ts`: `ReplayResult = Same | Changed { kind, before, after } | Unreplayable { reason } | Failed { error }`, each with the record's `evaluationId`; `impactReplayPlan(base, entries)`; `impactReplay(draft, plan, options)` (`Effect.fn("qadi.devtools.replay.run")`) running pass one (seed and calibrate every record in Y) then pass two (the draft over the calibrated records only) through `runChunked`. The candidate's `against` is `replayAgainst`.
- `REPLAY_CHUNK` is 25 (the ADR's measured `chunk_size`) and `REPLAY_FLIP_BOUND` is 200; both package-private.
- Neither module has a policy-walk identifier (`foldPolicyCases`, `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases`, `childrenOf`): the acceptance grep prints nothing and `POLICY_WALK_BUDGET` is unchanged.

## Task Commits

1. **Task 1: one record replayed end to end** - `202d0226d` (feat)
2. **Task 2: every refusal, every result, and Y** - `0719b558a` (test)
3. **Task 3: the two passes, cancel, and the sealed run** - `09b1cafc5` (test)

**Plan metadata:** the commit that carries this file.

## TDD Gate Compliance

The tasks are `tdd="true"` inside an `execute` plan, so no plan-level gate applies, and there are no separate RED commits. The implementation is the measured candidate, moved, so Task 1 committed code and its tracer test together and Tasks 2 and 3 added tests that passed on first run; no test was seen to fail first. The `check tdd-red-evidence` classifier was not run. To compensate, the refusal tests assert against `qadi.evaluate` span counts (zero for the three pre-run refusals) and the sealed test carries a control, so a vacuous pass would have been seen.

## Report shape (for plan 27)

`ImpactReplayReport = { plan, calibrated, same, changed, unreplayable: { reason: <tag>, evaluationIds }[], failed: ids[], flips: Changed[] (at most 200), omittedFlips, window: { first, last, environments } | undefined }`. `calibrated` is the `x` of "x of y reproduce" and of "Replayed x of y"; `window` is over the calibrated records' own `at` and names the environments that stamped them. The report holds no drop total and no retention (the session adds those from the ledger and the timeline's capacity). `unreplayable` is in a fixed reason order (Withheld, RecordedFailure, Erased, DoesNotReproduce, UnrecordedLeaf) and omits a reason no record had; it reports the tag, so an `UnrecordedLeaf`'s per-record `count` is visible only through `replayAgainst`.

## Deviations from Plan

### Resolved by reading the rules, not changing them

**1. [Finding, not a rule change] An allowed `HasRelationship` or `HasActed` record that carries its resource calibrates**
- **Found during:** Task 2
- **Issue:** the carry note and the owner record say `HasRelationship`, `HasActed` and `HasNotActed` records read `Unreplayable`. With the candidate's rules unchanged, the denied variants of the first two and both variants of `HasNotActed` read `DoesNotReproduce` (a recorded "no relation" or "no event" reads as an unwired port in the replay), but an allowed `HasRelationship` or `HasActed` record whose action and resource are recorded reproduces, because the recorded-leaf edit builds the edge or event row. This matches the ADR's own explanation ("calibrate every allowed question and no denied one"); the per-kind `calibrated_share` of 0 in `results.json` was judged on the corpus' record shape.
- **Action:** the rules were moved unchanged (the plan's prohibition). Forcing those leaf kinds to `Unreplayable` would add a policy-tag dispatch to the source and change a rule the spike measured, so it was not done. Both behaviours are pinned in `ReplaySeed.test.ts`. The answers are sound by the S1 measure (zero misclassified pairs).
- **For the owner / plan 32:** BEH-QD-1010 as built should say what is true: `HasNotActed` records, and denied `HasRelationship` and `HasActed` records, read `Unreplayable { DoesNotReproduce }`; an allowed `HasRelationship` or `HasActed` record calibrates.

### Signature and shape choices

**2. [Rule 3 - Blocking] `impactReplayPlan(base, entries)`, not `(draft, base, entries)`**
- The draft takes no part in Y or in the other-revision count, so the parameter would be unused. `base` is `ReplayBase = { policy, declared? }` (the catalogue's declared policies give the name), and `impactReplay(draft, plan, options)` takes the draft.
- The plan carries `entries` (the Y decisions), which `impactReplay` runs.

**3. [Rule 3 - Blocking] `replaySeed` takes a `TimelineDecision`, not a `TimelineEntry`**
- An orphan has no policy; `UnreplayableReason` is closed and none of its five members says "no decision". A new member is a full-union edit the plan did not ask for. Plan 28 narrows with `entry._tag === "TimelineDecision"` before calling.

**4. The plan's behaviour bullet "the same attribute leaf on a record that erased a resource field is `UnrecordedLeaf`" reads `Erased`**
- D-22 step 5 and the candidate refuse a record with an erased resource field before any run, so the draft rule's "a record that erased nothing" clause is satisfied by every record that reaches the draft. The test pins `Erased`. (A record whose redaction replaced only text is not refused, and is pinned as calibrating.)

**5. `Calibrated` carries no leaf list; `Failed.error` is an `EvaluationError`; `Changed.before/after` are `Decided`**
- BEH-QD-1012's sketch typed `Failed.error` as a string and `before/after` as `EvaluationOutcome`; the candidate's types are kept (a typed error is what a view words, and a `Changed` has two decided sides by construction).

**6. Test fixtures:** `coverageFixtures.ts`'s `recordedAt` records the policy and outcome only, with no action or resource, so a replay of its records seeds a question with neither. `replayFixtures.ts` (new) stamps the question's action and resource as a server's log does. Its first use was a probe that wrongly read all six relationship, acted and not-acted variants as `DoesNotReproduce` for exactly this reason.

**Total deviations:** 1 finding for the owner, 5 shape choices. **Impact:** none on later plans' contracts beyond the notes below.

## Owner-approved expectation changes

None. No existing test was changed. No test written earlier in this phase was updated.

## Known Stubs

None.

## Threat Flags

None. Every evaluation is `simulate` under `Fixtures` and the deterministic clock; the sealed test is the T-125-75 mitigation, `Erased` before any run is T-125-74, and the draft rule with `UnrecordedLeaf` is T-125-73.

## Notes for later plans

- **125-27 (session):** call `impactReplayPlan({ policy: base, declared: deps.declared?.() }, timeline.entries)`; the plan's `name` is the declared name or a labeled root's label, else `policyLabel` (a display string, so `otherRevisions` is 0 for an unnamed policy). Other revisions exist only for a declared or labeled name. `impactReplay` options are `{ chunk?, frame?, progress?: (pass: "Calibration" | "Replay", done, total) => void }`; pass two reports over the calibrated count, and an empty pass reports nothing. An interrupted run yields no report, so `Cancelled.partial` must be built from the progress callback. Pass `REPLAY_CHUNK`'s default by omitting `chunk`.
- **125-27 (agreement member):** `ReplayResult` per record is not in the report; a test or the member that needs the per-record answer calls `replayAgainst(calibratedSeed, draft)` (package-private, `ImpactReplay.ts`) after `replaySeed`.
- **125-28 (seed upgrade and surface):** `Calibrated.input` is a `SimulationInput` with no `unseeded` list; a calibrated pin's `unseeded` becomes absent. Public names `ReplayResult`, `ReplaySeed`, `UnreplayableReason` (both), `ImpactReplayPlan`, `ImpactReplayReport` (types), `impactReplay`, `impactReplayPlan`, `replaySeed` (values) are in `125-surface-expected.txt`. Four type names appear in those signatures and are not in it: `ReplayBase`, `ReplayPass`, `ReplayWindow`, `ImpactReplayOptions`. Either add them to both expected files and ADR-QD-247's Surface section in the same commit, or leave them unexported from the barrel (declaration emit does not need them re-exported). `REPLAY_CHUNK`, `REPLAY_FLIP_BOUND`, `replayAgainst`, `CalibratedSeed`, `REPLAY_OPTIONS`, `leavesWhere` and `recordedLeavesOf` stay package-private.
- **125-32 (BEH rewrite):** see deviation 1; BEH-QD-1011's `impactReplayPlan` signature is `(base: ReplayBase, entries)`; BEH-QD-1012's `Failed.error` is an `EvaluationError` and each result carries `evaluationId`; BEH-QD-1013's report is the shape above (`calibrated`, per-tag counts, ids per reason, `window` with environments, no `drops` or `retained`); BEH-QD-1014's chunk is 25.
- **Test helpers:** `packages/devtools/test/replayFixtures.ts` exports `recorded(policy, input, { evaluationId?, at?, environment?, erased? })`, `entriesOf(records)` and `decisionOf(record)`.

## Self-Check: PASSED

- `ReplaySeed.ts`, `ImpactReplay.ts`, `ReplaySeed.test.ts`, `ImpactReplay.test.ts`, `ImpactReplay.sealed.test.ts`, `replayFixtures.ts` exist.
- Commits `202d0226d`, `0719b558a`, `09b1cafc5` are on the branch; `git rev-list --count` from `plan_head_before` is 3.
- Plan verification: `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test/model`, `tsc -b packages/devtools`, `pnpm circular` and `node scripts/check-house-style.mjs` pass; `tsc -p tsconfig.test.json --noEmit` reports 0 errors; `node scripts/check-api-surface.mjs` passes; the acceptance grep for policy-walk identifiers prints nothing; the tests name all five `UnreplayableReason` members and `Failed`; the sealed test asserts zero sink records, cache writes and port calls.
