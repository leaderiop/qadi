---
phase: QD-124-explaining
plan: 09
subsystem: devtools
tags: [why-not, evaluate-all, calibration, simulate, policy-walk-budget, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 05's whyNot reading and whyNotText, plan 04's POLICY_WALK_BUDGET and its AGENTS.md table"
provides:
  - "evaluateAllBranches(entry, denied, input, source): Effect<EvaluateAllOutcome>, every run `simulate`, sequential, after calibration"
  - "calibrate(entry, input, source): Effect<Option<CalibrationRefusal>> and planEvaluateAll(denied, source): { runs, causesIO }"
  - "CalibrationRefusal { simulated, recorded, unseeded } and EvaluateAllOutcome (Evaluated | NotCalibrated | Refused | Failed)"
  - "WhyNot.ts: subPolicyAt, remeasure, neverAskedLeaves, LeafAnswer (package-private, not in the barrel)"
  - "whyNotText: evaluateAllPlan, calibrationRefusal, evaluating, stopped, evaluateAllFailed, runRefused, evaluatedOnRequest, notPartOfDecision, evaluatedAnnouncement"
affects: [124-10, 124-11, 124-14, 124-16, 124-25, 124-27]

actuals:
  tokens: 8400
  tasks: 3
  commits: 5

plan_head_before: d31612d91357a9dda7eb8deec29e0b8d89b70ae8
plan_head_after: 254ae0ad333f2541482dbdd76559c9e7a4ef5734

tech-stack:
  added: []
  patterns:
    - "a run is simulate and nothing else: no evaluate call, no concurrency option, one policy walk (childrenOf in subPolicyAt) counted by POLICY_WALK_BUDGET"
    - "calibration gates every result: the whole policy is replayed with the same input and source, and a branch result exists only when matchesBaseline holds"
    - "a sub-run answer is a closed LeafAnswer (Allowed | Denied | Undetermined) fed to one pure remeasure, which re-sorts with the order whyNot uses"

key-files:
  created:
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/test/model/WhyNotRun.test.ts
    - packages/devtools/test/model/WhyNotRun.sealed.test.ts
  modified:
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/test/model/WhyNotText.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md

key-decisions:
  - "evaluateAllBranches takes a PreparedSource (the output of prepareSource), so a source the host cannot give is a Refused answer before calibration, with the SourceRefusal's own reason; planEvaluateAll takes a plain SimulationSource | undefined, as sweepPlan does"
  - "Refused.reason holds the bare refusal reason; whyNotText.runRefused adds the UI-SPEC's 'A run would be refused: ' (the Simulator's costOf wording), so the prefix is said once"
  - "A leaf the sub-run denied with the Trace.undetermined mark joins the branch's undetermined list, not denied: a guess is not counted as a denial after a run on request either (LeafAnswer.Undetermined)"
  - "A replay that failed calibrates as the verdict Error and answers NotCalibrated, per the plan's Option<CalibrationRefusal> shape; a leaf run that fails answers Failed with the error's tag"
  - "evaluatedOnRequest() is the tag text and notPartOfDecision() the muted line under it: the UI-SPEC row has two strings and plan 16 draws both"

requirements-completed: [DVEXP-01]

coverage:
  - id: D1
    description: "A never-asked leaf is run through simulate on the sub-policy at its path, after calibration, and its branch comes back measured, evaluatedOnRequest and re-ranked (1 requirement away when the leaf allows, 2 when it denies)"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.test.ts#evaluateAllBranches measures an unmeasured branch through simulate"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.test.ts#subPolicyAt addresses the part of a policy a path names"
        status: pass
    human_judgment: false
  - id: D2
    description: "A replay that does not reproduce the record answers NotCalibrated with both verdicts and the unseeded fields and runs no leaf; an unavailable source and a row with no decision are Refused; a failing run is Failed with the tag, stops at the first failure and changes nothing; an unestablished leaf is never counted as denied"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.test.ts#evaluateAllBranches calibrates before it runs anything"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.test.ts#evaluateAllBranches on a run that fails"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.test.ts#evaluateAllBranches never counts a guess as a denial"
        status: pass
    human_judgment: false
  - id: D3
    description: "planEvaluateAll counts the calibration replay plus one run per distinct never-asked leaf and states I/O only for a live source"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.test.ts#planEvaluateAll says what a run would do before it does it"
        status: pass
    human_judgment: false
  - id: D4
    description: "With a real sink and a real cache in scope, calibration and evaluate-all through a reached live port write no record and no cache entry"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.sealed.test.ts#ADR-QD-246 INV-QD-042 DVEXP-01 evaluate all branches leaves the sink and the cache alone"
        status: pass
    human_judgment: false
  - id: D5
    description: "Every evaluate-all sentence of the UI-SPEC lives beside the model, tested against the exact strings"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotText.test.ts#whyNotText, evaluate all branches"
        status: pass
    human_judgment: false
  - id: D6
    description: "POLICY_WALK_BUDGET counts WhyNot.ts's one walk (2 identifiers) in the script and AGENTS.md together"
    requirement: DVEXP-01
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs (clean: no [policy-walk] or [policy-walk-table] line)"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-07
status: complete
---

# Phase QD-124 Plan 09: Evaluate all branches with calibration Summary

**evaluateAllBranches replays the whole policy and refuses unless it reproduces the record, then runs each distinct never-asked leaf's sub-policy (found by `subPolicyAt`) through `simulate` one at a time and re-ranks the measured branches; nothing is written, a failure is `Failed`, and `whyNotText` holds every sentence.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-07T21:32:30Z
- **Completed:** 2026-12-07T21:40:09Z
- **Tasks:** 3 (5 commits: two RED, two GREEN, one test-only)
- **Files modified:** 8 (3 created)

## Accomplishments

- `evaluateAllBranches(entry, denied, input, source)` answers `Refused` (source cannot be had, or the row has no decision), `NotCalibrated`, `Failed { error }` (the tag) or `Evaluated { whyNot }`. Order: source refusal, calibration, then `Effect.forEach` over `neverAskedLeaves(denied)` in its sequential default. No `evaluate` call, no concurrency option.
- `calibrate` replays the whole policy through `simulate` with the same input and source and reads `baselineDiff` with `matchesBaseline`; otherwise it answers a `CalibrationRefusal` naming the simulated and recorded verdicts and the `unseededByReplay` field captions. Nothing is shown for a run whose replay differs, and no leaf is run (the scripted port's call count is 0).
- `subPolicyAt(policy, root, target)` walks the tree and the policy together with core's `childrenOf` (INV-QD-103), entering only children whose path leads to the target, on an explicit stack. `remeasure` applies the answers: an allowing leaf leaves the lists, a denying one joins `denied`, an unestablished one joins `undetermined`, `measured` is recomputed, `evaluatedOnRequest` is set on every branch with a re-run leaf and the list is re-ranked with `whyNot`'s own order.
- `planEvaluateAll` gives `{ runs, causesIO }` with `runs` counting the calibration replay and each distinct leaf once.
- The sealed test runs calibration and a leaf run through a reached `Live` port with a real `DecisionSink` log and a real `DecisionCache` in scope: the log holds 0 records, the cache 0 entries, and the port was asked once. Mutating `simulationLayer`'s `shadow` to `"none"` turns it red.
- `whyNotText` gained `evaluateAllPlan`, `calibrationRefusal`, `evaluating`, `stopped`, `evaluateAllFailed`, `runRefused`, `evaluatedOnRequest`, `notPartOfDecision` and `evaluatedAnnouncement`, each tested against the UI-SPEC's exact string.
- `POLICY_WALK_BUDGET` has a second row, `WhyNot.ts: 2` (the `childrenOf` import and its one call), with its declaration name `subPolicyAt`, in the script and AGENTS.md section 6's table together.

## Task Commits

1. **Task 1 (tracer): one unmeasured branch end to end**
   - `4683c5f22` test: failing test (the module holds stubs; the targets fail with `Refused` where `Evaluated` is expected)
   - `e9352dc6c` feat: calibrate, evaluate all, `subPolicyAt`, `remeasure`, the budget row
2. **Task 2: refusals, failures and the seal** - `293c1f451` (test; see Deviations: no RED step existed)
3. **Task 3: the sentences**
   - `25477e172` test: failing test (every function answers an empty string)
   - `254ae0ad3` feat: implement the sentences

**Plan metadata:** the docs commits that carry this file, STATE.md and ROADMAP.md.

## Files Created/Modified

- `packages/devtools/src/model/WhyNotRun.ts` - `calibrate`, `planEvaluateAll`, `evaluateAllBranches`, `CalibrationRefusal`, `EvaluateAllOutcome`
- `packages/devtools/src/model/WhyNot.ts` - `subPolicyAt`, `remeasure`, `neverAskedLeaves`, `LeafAnswer`; `denial` and the re-rank now share one `ranked`
- `packages/devtools/src/model/WhyNotText.ts` - the evaluate-all sentences
- `packages/devtools/test/model/WhyNotRun.test.ts`, `WhyNotRun.sealed.test.ts`, `WhyNotText.test.ts` - 14 + 1 new tests in the first two, 5 new in the third (55 across the four why-not files)
- `scripts/check-house-style.mjs`, `AGENTS.md` - the `WhyNot.ts` row of the policy-walk budget and table

## TDD Gate Compliance

- **RED (Task 1):** target `a never-asked leaf that allows leaves the branch one requirement away` ran under the `tap-flat` reporter and failed on its planned assertion (`expected Evaluated, got Refused`) against the stub. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` (`target_test_failed`). Semantic assessment: the target executed; there was no load, syntax or fixture fault. The first record returned `invalid_record` because a multi-line `deepStrictEqual` dump broke the TAP report, so the `subPolicyAt` comparison was changed to a one-line `Equal.equals` assertion before the RED commit.
- **GREEN (Task 1):** `e9352dc6c`, the targets pass.
- **RED (Task 3):** the five new targets failed on string equality against empty stubs; the classifier returned `RED_EVIDENCE_OK` for the plan-sentence target (the refusal-card test compares its three fields one by one, for the same TAP reason).
- **GREEN (Task 3):** `254ae0ad3`.
- **No REFACTOR commit:** nothing to clean up.

## Decisions Made

See `key-decisions`. In short: `PreparedSource` in, bare reason out; undetermined is a third `LeafAnswer`; a failed calibration replay reads as the verdict `Error`; the evaluated-on-request tag and its muted line are two functions.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The RED commits carry stubs**
- **Found during:** Task 1 and Task 3 (RED)
- **Issue:** a test importing a symbol that does not exist fails at load, which the RED classifier refuses; the plan's "commit the failing test first" needs something to fail against.
- **Fix:** the Task 1 RED commit holds `WhyNotRun.ts` and the three `WhyNot.ts` names as stubs (`Refused`, `undefined`, unchanged value); the Task 3 RED commit holds empty-string `whyNotText` members.
- **Committed in:** `4683c5f22`, `25477e172`

**2. [Rule 2 - Missing critical] An unestablished leaf is not counted as a denial**
- **Found during:** Task 1 (design of `remeasure`)
- **Issue:** the plan says a leaf that denied moves to `denied`. A sub-run that denies with the `Trace.undetermined` mark (for example a relationship leaf with no resolver wired) is a refusal to guess, and counting it as a denial would rank a branch "N requirements away" on a guess, which `whyNot` refuses to do before the run (ADR-QD-214).
- **Fix:** the leaf's answer is `Undetermined` when the sub-run's root node carries the mark; it joins `undetermined`, the branch stays unmeasured and is tagged `evaluatedOnRequest`. Tested with a real relationship leaf, and a mutation making it `Denied` turns that test red.
- **Files modified:** `WhyNot.ts`, `WhyNotRun.ts`, `WhyNotRun.test.ts`
- **Committed in:** `e9352dc6c`, `293c1f451`

### Plan-wording differences, not deviations in behaviour

- **Task 2 had no RED step.** Its behaviours hold against Task 1's implementation, which was written to the whole feature. To show they can fail I broke the seal (`simulationLayer`'s `shadow` set to `"none"`: the sealed test went red with 2 cache entries), removed calibration (both `NotCalibrated` tests went red), and made an undetermined answer `Denied` (that test went red); every mutation was reverted with `git checkout -- <file>`. Task 2 is a single `test(124-09)` commit.
- **`calibrate` takes the whole `TimelineEntry`, as the plan says, and answers a refusal for an orphan** (`simulated: "Unknown"`); `evaluateAllBranches` refuses an orphan or a row with no trace first (`Refused`), so that arm is defence in depth.
- **`Refused { reason }` holds the bare `SourceRefusal.reason`**; `whyNotText.runRefused` adds the `A run would be refused: ` prefix that `costOf` and the UI-SPEC use, so the wording is stated once.
- **A sub-policy that cannot be found** answers `Failed { error: "SubPolicyNotFound" }`; a tree built from the entry's own policy never produces it.

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing-critical). **Impact on plan:** none on the outputs; one extra union member (`Undetermined`) on a module-private type.

## Owner-approved expectation changes

None. No existing RED, characterization or value-pin expectation was touched.

## Issues Encountered

- `Effect.forEach` short-circuits on the first failure in its error channel, which is how the second leaf is left unrun (the scripted port's call count is 1 with two never-asked leaves).
- The recording evaluation of a test fixture must happen before a real `DecisionCache` is in scope, or it writes an entry itself (the first sealed test run read 1 entry for that reason, not because of the runner).

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or file access: every run is the existing `simulate`, and the budget row counts the one new policy walk.

## Flagged for later plans

- **Plan 10 (remedies, whyNot agreement member):** `remeasure` and `subPolicyAt` live in `WhyNot.ts` (package-private). The agreement member checking that sub-runs reproduce recorded statuses can call `evaluateAllBranches` and compare a re-measured branch's leaf paths with the recorded statuses; an undetermined deny row is not a never-asked leaf and is not re-run.
- **Plan 11 (surface):** `WhyNotRun.ts` is new. Names it needs for the barrel with ADR-QD-246 Surface, both `124-surface-expected*.txt`, `spec/overview.md` (CCR-QD-558) and `surface.test.ts`: `evaluateAllBranches`, `calibrate`, `planEvaluateAll`, `CalibrationRefusal`, `EvaluateAllOutcome` (value and type, as `WhyNotBlocker`/`WhyNot` are). `EvaluateAllOutcome.Evaluated` names `Extract<WhyNot, { _tag: "Denied" }>` in its type, so the d.ts may need the `Denied` member exported as a type. `LeafAnswer`, `remeasure`, `subPolicyAt` and `neverAskedLeaves` are not public.
- **Plan 14 (session):** run `evaluateAllBranches` in the session's scoped run; interruption discards every answer (nothing is returned), which is the UI-SPEC's "stopped" behaviour. Build the `PreparedSource` with `prepareSource(choice, { ports, capture })` and the plan sentence with `planEvaluateAll(denied, describeSource(...).source)`; the source is `undefined` when refused (read as fixtures by the plan, which the refusal line replaces).
- **Plans 16 and 18 (views):** draw `whyNotText.evaluatedOnRequest()` as the tag and `notPartOfDecision()` as the muted line for any branch with `evaluatedOnRequest: true`; the calibration card is `calibrationRefusal(refusal)`; the announcement after a run is `evaluatedAnnouncement(n)`, the card's title, or `evaluateAllFailed(tag)`. `unseeded` is the form's field captions, already words.
- **Plan 25:** BEH-QD-972/973 traceability paths: `WhyNotRun.test.ts`, `WhyNotRun.sealed.test.ts`, `WhyNotText.test.ts`. State that calibration reads `matchesBaseline` over the whole policy, that a failed calibration replay reads as the verdict `Error`, and that an unestablished leaf stays undetermined after a run.
- **Plan 27:** add `WhyNotRun.ts` to `stryker.devtools.mjs`'s mutate scope if `src/model/**` is not a glob that covers it (it is, per plan 05's check); mutation was not run here.
- **Commit note:** every commit in this plan carries the Co-Authored-By trailer.

## Self-Check: PASSED

- `packages/devtools/src/model/WhyNotRun.ts`, `test/model/WhyNotRun.test.ts` and `test/model/WhyNotRun.sealed.test.ts` exist.
- Commits `4683c5f22`, `e9352dc6c`, `293c1f451`, `25477e172`, `254ae0ad3` are ancestors of HEAD; `git rev-list --count d31612d91..HEAD` is 5.
- `pnpm vitest run --project devtools --maxWorkers=6` (the whole project): 2394 tests pass; the four why-not files: 55 pass; `tsc -b packages/devtools` and `tsc -p tsconfig.test.json --noEmit` exit 0; `oxlint` on the touched files is silent; `node scripts/check-house-style.mjs` is clean; `pnpm circular` is clean.
- The acceptance greps hold: `concurrency` and `\bevaluate\(` print nothing in `WhyNotRun.ts`, `simulate(` prints 2 lines, AGENTS.md's policy-walk table has the `Remedies.ts` and `WhyNot.ts` rows, and `WhyNotText.test.ts` names `The simulation does not reproduce this decision.`.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
