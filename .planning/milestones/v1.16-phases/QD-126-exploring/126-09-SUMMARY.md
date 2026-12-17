---
phase: QD-126-exploring
plan: 09
subsystem: devtools-model
tags: [matrix, decideEach, sealed-environment, closed-cell, agreement, effect]

requires:
  - phase: QD-126-exploring
    provides: "the sealed evaluation environment (plan 03), CandidateSubject and MeasuredUnder (plan 08), the chunked runner (phase 125)"
provides:
  - "accessMatrix, matrixPlan, MATRIX_CELL_BOUND, MatrixQuestion, MatrixCell, MatrixEntry, MatrixResult, MatrixPlan, MatrixOptions, FieldCell, subjectsByActions, fieldsBySubjects in packages/devtools/src/model/Matrix.ts"
  - "uncapturedPortOf in Capture.ts and a package-private clockLayer export in Simulation.ts"
  - "the matrix agreement member and Matrix.sealed.test.ts"
affects: [126-10, 126-11, 126-17, 126-18, matrix-session, matrix-text, access-tab]

actuals:
  tokens: 16300
  tasks: 3
  commits: 5

commits: 5
plan_head_before: de79c0649306925a30fa4c39cebe1e8f4dce3352
plan_head_after: 32d1f65a4254dc72936dc4ab17710a9d4d180559

tech-stack:
  added: []
  patterns:
    - "one sealed evaluationEnvironment per candidate, decideEach once per action inside it, rows held as a closed Data.TaggedEnum cell"
    - "a snapshot miss read back by the port error's tag plus the words unseenReply fails with, so a captured outage replays as Failed"
    - "field readings through FieldLattice's own meet (intersectFields, sameVisibleFields), never a re-derivation"

key-files:
  created:
    - packages/devtools/src/model/Matrix.ts
    - packages/devtools/test/model/Matrix.test.ts
    - packages/devtools/test/model/Matrix.sealed.test.ts
  modified:
    - packages/devtools/src/model/Capture.ts
    - packages/devtools/src/model/Simulation.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md

key-decisions:
  - "MatrixQuestion.policy is a Policy body, not a PinPolicy: matrixPlan is pure and takes no catalogue, so a pin's name is resolved to its body before the question is asked"
  - "A snapshot miss is NotCaptured only when the port error's tag AND the words unseenReply fails with both match: a captured outage replays as the same tag and stays Failed (INV-QD-043); an unkeyable request stays Failed"
  - "Candidates are the chunk unit (one environment per candidate, every action inside it); progress counts cells, scaled by actions times resources"
  - "completed is true only for a ready question whose every cell is answered; a question that is not ready answers no entry and completed false, so a caller that skipped the plan never reads a truncated matrix"
  - "fieldsBySubjects takes its columns from the allows of the chosen action and resource; an allow that shows every field adds the policy's declared fields as columns, so an unrestricted allow never reads as an empty grid (INV-QD-004)"
  - "subjectsByActions and fieldsBySubjects take the question's own Resource and select it by identity, so no ResourceKey name joins the surface"
  - "MatrixOptions is { catalogue, grants, frame?, progress?, clock?, capturedAt? }: the plan's ports option is not needed (a Live source carries its ports) and measuredUnder needs the grants and a snapshot's capture time"
  - "Under Fixtures every port answers at its fail-closed default: a matrix has no typed fixtures"
  - "P in the plan's cost line counts distinct ports, as the plan states it (shortcut comment in the code: it is not an exact bound when several leaves ask one port)"

requirements-completed: [DVEXR-01]

duration: 14min
completed: 2026-12-09
status: complete
---

# Phase 126 Plan 09: Matrix Summary

**`accessMatrix`: one sealed environment per candidate, core's `decideEach` per action, every cell the row it returned as a closed `MatrixCell` (a failed port or a snapshot miss is its own cell, never a verdict), with a bounded plan, two pure projections, a five-way seal test and a `matrix` agreement member.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-09T22:35:51Z
- **Completed:** 2026-12-09T22:50:00Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- A cell is a decision core made: `accessMatrix` builds `Layer.merge(currentSubjectLayer(subject), evaluationEnvironment({ shadow: "sealed", ... }))` once per candidate, runs `decideEach(policy, resources, { action })` once per action inside it, and holds each row as `Allow`, `AllowWithObligation`, `Deny` (each with its `Decision`), `Failed { error }` or `NotCaptured { port }`. No `simulate`, no policy walk.
- `matrixPlan` answers `NotReady { missing }`, `TooLarge { cells, bound }` past `MATRIX_CELL_BOUND` (2,000, with 201 candidates by 10 actions reading 2010 and no port reached) or `Ready` with the cell count, `causesIO`, P and `cells x P`; a not-ready question given to `accessMatrix` runs nothing and answers no entry.
- Candidates run through `runChunked` in chunks of 50 at the injected frame, sequentially and cancellably, with progress counted in cells; an interruption keeps no cell.
- `subjectsByActions` and `fieldsBySubjects` are pure projections; field columns follow the policy's declared order (read from `inspect`, no policy-walk identifier) then name, each cell `Visible | Hidden | NotAllowed | Unanswered` through `FieldLattice`'s own operations.
- `Matrix.sealed.test.ts`: a real decision log, `decisionCacheLayer()`, a `Metric.MetricRegistry` map, `collectingTracer` and `collectingLogger`, and a counting live port layer in the outer scope stay untouched under `Fixtures` and `Snapshot` and the live counter stays zero; under `Live` the counter is above zero and the five are still untouched; an unsealed twin and a tracer control show the probes can read a write.
- The `matrix` agreement member compares 20 comparisons (every corpus question as a one-cell matrix over the question's own ports, as a `Live` source) with `evaluate`; none disagrees.

## Task Commits

1. **Task 1: One cell end to end (tracer)** - `562dc542f` (feat)
2. **Task 2: Cells, plan, bound, chunking, cancellation, projections** - `c239b2842` (test)
3. **Task 3: The seal test and the agreement member** - `8553970c7` (test)
4. Spec rows and fences - `2eff9b4a7` (docs)
5. Inline row types in the two projections - `32d1f65a4` (refactor)

**Plan metadata:** the commit that carries this file (docs: complete plan)

## Files Created/Modified

- `packages/devtools/src/model/Matrix.ts` - the question, plan, runner, cells and projections
- `packages/devtools/src/model/Capture.ts` - `uncapturedPortOf` reads a snapshot miss back (the words of `unseenReply` extracted to one `unseenText`, a closed port-to-error-tag table)
- `packages/devtools/src/model/Simulation.ts` - `clockLayer` exported package-privately
- `packages/devtools/test/model/Matrix.test.ts` - 17 tests: the tracer, every cell state, plan and bound, order, chunking, interruption, measured-under, both projections
- `packages/devtools/test/model/Matrix.sealed.test.ts` - the seal test with its twins
- `packages/devtools/test/agreement/{AgreementFeature,runners,Agreement.test}.ts` - the `matrix` member
- `spec/behaviors/40-devtools-exploring.md` (1.5), `spec/traceability.md` (1.488) - rows name the tests; fences state the matrix as built (CCR-QD-566)

## Decisions Made

See `key-decisions`. In short: a body not a `PinPolicy`, a miss read by tag and words, candidates as the chunk unit, projections over the question's own `Resource` by identity.

## Owner-approved expectation changes

- `packages/devtools/test/agreement/Agreement.test.ts`: the `AGREEMENT` record gains `matrix: { runner: runners.matrix, comparisons: 20 }`. It only adds the planned fourth-of-four member to a closed `Record` over `AgreementFeature` (item (3), the agreement corpus gains its four members; also item (8)); no existing row changed. The plan's file list names `AgreementFeature.ts` and `runners.ts`, and the record would not compile without this one line.
- `packages/devtools/test/agreement/runners.ts`: the existing `evaluated` helper's fixture and subject construction moved into `portsOfQuestion` and `subjectOfQuestion` so the matrix runner builds exactly what the reference does; `evaluated` behaves as before (every agreement row still compares equal, same counts). Not an expectation change.
- No plan-directed update of a test written in this phase; no other existing expectation was changed.

## TDD Gate Compliance

Task 2 is `tdd="true"` but the whole module was written in the Task 1 tracer commit, so no RED commit with a failing target test exists: the Task 2 tests passed on first run (the fail-fast "unexpected green" case, caused by the order of the work and not by a wrong test). In place of RED evidence each behaviour was mutation-checked against the test (a mutant of the implementation, each failing the named test, then restored): a miss folded into `Failed`; the tag-only miss read; `>=` for the bound; no plan guard; name-only column order; `completed: true`; progress not in cells; `shadow: "none"` (three seal tests); `decideEach` without the action (the agreement member). The commit sequence is `feat` then `test`, not `test` then `feat`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A snapshot miss is read by tag and by the words of `unseenReply`**
- **Found during:** Task 2 (the `Failed` against `NotCaptured` cases)
- **Issue:** The plan reads a miss "by the port error's tag", but a captured outage replays as the same tagged error (INV-QD-043), so a tag-only read would show a real captured failure as `NotCaptured` and send the viewer to "run live once".
- **Fix:** `Capture.ts` exports `uncapturedPortOf`, which requires the port's error tag and the exact sentence `unseenReply` fails with (now one `unseenText`). An unkeyable request fails with other words and stays `Failed`.
- **Files modified:** `packages/devtools/src/model/Capture.ts`
- **Verification:** the "an outage the snapshot captured replays as Failed" test; the tag-only mutant fails it
- **Committed in:** `562dc542f`

**2. [Rule 3 - Blocking] The `AGREEMENT` record needs the member to compile**
- **Found during:** Task 3
- **Fix:** one row in `Agreement.test.ts`, recorded above under the owner-approved changes
- **Committed in:** `8553970c7`

### Plan and spec differences, stated

- `MatrixQuestion.policy` is a `Policy`, where the BEH-QD-1022 fence said `PinPolicy`; the fence is updated (a pure `matrixPlan` takes no catalogue). `FieldsView` in the fence (undefined anywhere) is core's `VisibleFields`, and `ResourceKey` (undefined anywhere) is the question's `Resource` by identity. The fence's `Effect<MatrixResult, MatrixError>` is `Effect<MatrixResult>`: the run never fails.
- `fieldsBySubjects` takes columns from the allows of the chosen action and resource, where the requirement text says "every `Allow` in the result": the same sentence requires "no allowed candidate for the action" to give no grid, which a result-wide union cannot. The requirement text is updated.
- The agreement member asks a question with no action or no resource with a stated one (`matrix-action`, `matrix-resource`) and compares the same asked question with `evaluate`, since a matrix cannot ask without either; 20 of 20 questions are compared.
- The plan's `options: { frame, progress, catalogue, ports }`: `ports` dropped, `grants`, `clock` and `capturedAt` added (see key-decisions).

**Total deviations:** 2 auto-fixed (1 Rule 2, 1 Rule 3), 4 stated plan or spec differences. **Impact:** none beyond the stated shapes; no public name joins the surface.

## Issues Encountered

- `bash spec/scripts/verify-traceability.sh --strict` fails one check, `§4 test files -> disk: missing packages/devtools/test/model/RemediesGrant.test.ts`. Not mine: plan 06 deleted that test (its rows live in `Grants.test.ts`) and `spec/traceability.md` still names it in the BEH-QD-978 and INV-QD-485 rows and the test index (lines 267, 697, 1536 at this writing). Left alone as out of scope; logged in `deferred-items.md`. Every other check (20) passes.
- Coverage: per-file coverage of `Matrix.ts` was not measured (the filtered coverage run reported no files); the plan-30 per-file check will read it.

## Known Stubs

None.

## Threat Flags

None: no endpoint, auth path, file access or schema at a trust boundary was added.

## Next Phase Readiness

For plan 10 (matrix session and text):
- `accessMatrix(question, options)` needs `options.grants` and `options.catalogue` (they build `MeasuredUnder`) and a snapshot's `capturedAt` (a snapshot with none is dated by the run). `MatrixOptions` is exported from `Matrix.ts` but is not in `126-surface-expected.txt`: decide whether to name it (add it to that file and ADR-QD-248's Surface section with a CCR-QD-568 row) or leave it unnamed.
- `measuredSourceOf(source, capturedAt)` (exported, package-private) builds the `MeasuredSource` a held result records; use it to build the "current" `MeasuredUnder` for `staleReasonsOf`. `MatrixPlan`'s constructor is exported from the module but is not for the barrel (the surface lists the type). The plan's `Refused` member (BEH-QD-1031) joins in plan 17; `faults` joins the question in plan 18.
- A held result's `entries` are the whole grid or none; `completed: false` with no entry means the question was not ready, which the session should have caught with `matrixPlan`.
- `Agreement.test.ts`'s `AGREEMENT` record needs one row for each member plans 11 and later add.
- Existing carry for the traceability gate: fix the three `RemediesGrant.test.ts` mentions (see Issues Encountered) in whichever plan next edits those rows.

## Self-Check: PASSED

- `Matrix.ts`, `Matrix.test.ts`, `Matrix.sealed.test.ts` exist; commits `562dc542f`, `c239b2842`, `8553970c7`, `2eff9b4a7`, `32d1f65a4` are ancestors of HEAD.
- Acceptance: `grep -n "decideEach"` prints calls; `grep -n "simulate("` prints nothing; `grep -n "foldPolicyCases\|PolicyCases\|POLICY_TAGS\|childrenOf"` prints nothing; the test asserts `TooLarge` with 2010 and 2000 and a port spy at zero; `grep -n '"matrix"' AgreementFeature.ts` prints one line; the seal test names `Metric.MetricRegistry`, `collectingTracer` and `collectingLogger`.
- `pnpm vitest run --project devtools --maxWorkers=6`: 175 files passed, 3 skipped, 3037 tests passed; `tsc -b packages/devtools`, `tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs`, `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` clean.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-09*
