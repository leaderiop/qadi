---
phase: QD-126-exploring
plan: 10
subsystem: devtools-model
tags: [matrix, session, text, model-bounds, surface, effect]

requires:
  - phase: QD-126-exploring
    provides: "accessMatrix, matrixPlan and MatrixCell (plan 09), candidatesOf, readDirectory and MeasuredUnder (plan 08), the Grants capabilities (plan 06)"
provides:
  - "MatrixSession (packages/devtools/src/model/MatrixSession.ts): the model's matrix store, with setQuestion, chooseSource, loadDirectory, run and stop"
  - "matrixText (packages/devtools/src/model/MatrixText.ts): every matrix sentence in one record"
  - "DockModel.matrix, DockModelInputs.subjects, and the ModelBounds rows matrix and candidates"
  - "the matrix names published from @qadi/devtools, MeasuredSource and MatrixOptions included"
affects: [126-11, 126-12, 126-17, 126-18, access-tab, who-can, sandbox]

actuals:
  tokens: 88000
  tasks: 3
  commits: 3

commits: 3
plan_head_before: 267d6b9f49a3e5abe876d89f3df692522c2fdcdc
plan_head_after: 4c2fdadd5f0f605264f98d1d40ea06b9e8ea31f4

tech-stack:
  added: []
  patterns:
    - "a session holds a draft, a source choice and a run as a derived store whose key is compared field by field; a run is a makeStatedRun identified by identity"
    - "withdrawal of a grant is a subscriber registered before the derived store, so it clears the held result and the directory before the store recomputes"
    - "a sentence module is an interface plus one const, counts through toLocaleString(en-US), and a refused-words sweep reads every output"

key-files:
  created:
    - packages/devtools/src/model/MatrixSession.ts
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/test/matrixFixtures.ts
    - packages/devtools/test/onlyWhoCan.ts
    - packages/devtools/test/model/MatrixSession.test.ts
    - packages/devtools/test/model/MatrixText.test.ts
    - packages/devtools/test/model/DockModel.matrix.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/Matrix.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/{ConfigureInputs.tst,ConfigureRule.test,DockModel.listeners.test,DockModel.test,ModelBounds.test}.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/{overview,README,traceability}.md
    - spec/behaviors/28-devtools-screens.md
    - spec/decisions/{241-...,248-...}.md and spec/decisions/index.yaml
    - .changeset/devtools-exploring.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - .planning/phases/QD-126-exploring/126-surface-expected.txt

key-decisions:
  - "MeasuredSource and MatrixOptions are public (two types the plan's surface list lacked), each with a line in 126-surface-expected.txt, the ADR-QD-248 Surface section (Rev 1.4) and the CCR-QD-568 row"
  - "The source default is Snapshot when one is held and Fixtures otherwise; Live is only an explicit choice, is offered only with ports, is remembered for no run, and its cost sentence is stated before the run"
  - "Withdrawing the who-can grant clears the directory and the held result in the same turn: the session's grants subscriber is registered before the derived store, so it runs first"
  - "A run's occupancy for the matrix bounds row is the plan's cell count, and the candidates accumulator is the number of candidates held, bounded by CANDIDATE_BOUND"
  - "DockModel reads the logged subject ids (loggedSubjectIds) as the session's seen input, so a directory candidate's seenInLog is computed when the question is asked and is not reactive to the log"
  - "ADR-QD-241 gets a dated note (Rev 1.6) and BEH-QD-700 is restated: twenty-two stores, twenty-nine bounds rows"

requirements-completed: [DVEXR-01]

duration: 45min
completed: 2026-12-09
status: complete
---

# Phase 126 Plan 10: The matrix session and its words Summary

**`MatrixSession` is the model's matrix store (draft, source choice, directory, run, stale and withdrawn results), `matrixText` holds every matrix sentence, `DockModel` gains `matrix` and `subjects`, and the matrix names, `MeasuredSource` and `MatrixOptions` included, are published and checked through the packed consumer.**

## Performance

- **Duration:** 45 min (from the plan's base commit to the last task commit)
- **Tasks:** 3
- **Files modified:** 29 (7 created)

## Accomplishments

- **Task 1 (tracer).** A question asked through `DockModel` reaches the matrix end to end: `configure` hands the session its catalogue, ports and subjects, `run` answers a held result whose cells are core's decisions, and `matrixText` words the candidate, the summary and what the result was measured under. `ModelBounds` gains the `matrix` store row (a `Ring` of `MATRIX_CELL_BOUND`) and the `candidates` accumulator row (a `Ring` of `CANDIDATE_BOUND`).
- **Task 2.** Every `matrixText` sentence (the plan, not ready, too large, no result, running, stopped, run failed, the incomplete line, the not-captured fix, stale, each cell, the directory line, the announcements), the source default, the directory read under the who-can grant, staleness for question, source and catalogue, withdrawal of a grant, partial and stopped runs, exact occupancy, and `DockModelInputs.subjects`. `Matrix.ts`'s `MatrixOptions` gains `onEntries`, called once per finished candidate, so a stopped run keeps the candidates it finished.
- **Task 3.** The barrel names `Candidates`, `Matrix`, `MatrixSession`, `MatrixText` and `MeasuredUnder` in named groups; `surface.test.ts` and `DEVTOOLS_RUNTIME_PROBES` list each value; `surface.tst.ts` pins the types and the matrix's shape; gate 14's packed consumer asks a real matrix through the packed root, reads both projections, the sentences, the stale reasons and the model's `matrix` member. Spec: 8 `overview.md` rows, the CCR-QD-568 row, ADR-QD-248 Surface (Rev 1.4), ADR-QD-241 dated note (Rev 1.6), BEH-QD-700 restated, traceability rows for the three new test files, the changeset `**Breaking.**` paragraph with its `Upgrade:` clause, and the upgrade guide section.

## Task Commits

1. **Task 1: the model asks, holds and words a matrix end to end (tracer)** - `3d066892f` (feat)
2. **Task 2: every matrix sentence, the source default, the directory under the grant, staleness and withdrawal** - `33df2398a` (feat)
3. **Task 3: publish the matrix names, MeasuredSource and MatrixOptions included** - `4c2fdadd5` (feat)

## Verification

- Surface compare against `126-surface-base.json`: no `KIND` or `ENTRY` line, every difference present in `126-surface-expected.txt` (the expected file also lists the names later plans publish, which are not exported yet), `ADDED @qadi/devtools accessMatrix (value)` and `ADDED @qadi/devtools CandidateSubject (both)` present.
- `pnpm build`, `pnpm spec:api` (1327 exports documented), `node scripts/check-package-install.mjs` (gate 14, 750 runtime exports, exit 0), `pnpm test:tstyche packages/devtools` (18 files, 139 tests), `pnpm vitest run --project devtools` (3075 passed, 3 skipped), `node scripts/check-house-style.mjs` (1093 files clean), `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`, `node scripts/check-devtools-claims.mjs`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass), `node scripts/check-doc-examples.mjs` (170 blocks) and `node scripts/check-website-doc-examples.mjs` (138 blocks) all pass.
- Mutation checks on `MatrixSession.ts`, each caught by at least one test: no grant check, Live remembered across runs, withdrawal keeps the result, directory not reset, default source, stale source, stale catalogue, occupancy not equal to the plan, stop does not stop, Live offered without ports (the last one initially survived and MS1 was strengthened).

## Owner-approved expectation changes

None. Pins that move because this plan adds a store and an input, each directed by the plan's Task 2 and 3 text, and each an addition to an existing closed list:

- `ModelBounds.test.ts`: `ROW_NAMES` gains `matrix` and `candidates`, the `noMatrixRows` case and the candidates occupancy.
- `DockModel.test.ts` and `DockModel.listeners.test.ts`: `matrix` joins `storesOf` and `storeNames`, "twenty-two stores", and DL16 counts `matrix: 1`.
- `ConfigureInputs.tst.ts`: `DockRecord` gains `subjects`, "eleven inputs", and the `missing` twin gains `subjects`. `ConfigureRule.test.ts`: the `subjects` mover and `directory` on `DockObserved`.
- `surface.tst.ts`: the store-name unions gain `matrix`.

## TDD Gate Compliance

Task 2 is `tdd="true"`, but the sentence and session modules were written in the Task 1 and Task 2 commits before their tests, so no RED commit with a failing test exists. The tests passed on first run, and the ten mutation checks above are the evidence they can fail.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] DL16 listener count, the candidates occupancy and tstyche failures after adding the store**
- **Found during:** Tasks 1 and 2
- **Fix:** the pins above moved with the store; the `ConfigureRule` completeness record gained `subjects`.
- **Committed in:** `3d066892f`, `33df2398a`

**2. [Rule 1 - Bug] A `D-11` phase id in a comment tripped `[no-planning-id]`**
- **Fix:** the comment states the decision and cites ADR-QD-248.
- **Committed in:** `33df2398a`

**3. [Rule 1 - Bug] The packed consumer read a projection over a new `{ id }` literal and got no rows**
- **Found during:** Task 3, gate 14
- **Issue:** the projections select a resource by identity (BEH-QD-1023), so a fresh object matches nothing. The consumer now passes the question's own resource.
- **Committed in:** `4c2fdadd5`

### Plan and spec differences, stated

- `MeasuredSource` and `MatrixOptions` are published although the plan's barrel list omits them; the carry notes required it, and each has a line in the expected file, the ADR-QD-248 Surface section and the CCR-QD-568 row. The expected file's counts become 69 added (66 in `@qadi/devtools`), which the ADR now states.
- `ReadyPlan` and `PlanAbout` (the argument types of `matrixText.plan`) are exported from `MatrixText.ts` but not from the barrel, and `MatrixText`'s declaration inlines nothing of them that a consumer must name; the surface compare and gate 14's declaration check show no unlisted name.
- The `spec/behaviors/28-devtools-screens.md` bounds list still said `remediesGrant` after plan 06 renamed it; it is corrected to `grants` in the same restatement.

**Total deviations:** 3 auto-fixed (all Rule 1), 3 stated differences. **Impact:** none beyond the stated names.

## Issues Encountered

- Mutation M10 (Live offered without ports) first survived; MS1 now chooses Live before ports and then configures ports.

## Known Stubs

None. `StaleReason` has no `"faults"` member and the Slow-under-Live sentence is absent; both arrive in plan 18, which owns faults. They are absent from the type, not stubbed.

## Notes for later plans

- The Catalogue declares no actions, so pre-filling a question's actions from the catalogue is not derivable here; carry to plan 12 (the Access tab's question form).
- The question-line sentence (the one that reads the asked question back) is not in plan 10's sentence list and is not in `matrixText`; the panel plan needs it.
- `seenInLog` is read when the question is computed and is not reactive to the log: a directory subject that first appears in the log after the question was asked keeps `seenInLog: false` until the next `setQuestion` or `run`.
- The `faults` phrases and the Slow-under-Live sentence arrive in plan 18.
- The BEH-QD-700 restatement now says twenty-two stores and twenty-nine bounds rows; the next plan that adds a store (who-can, faults, sandbox) restates it again.

## Threat Flags

None. The matrix reads only the host's own subject directory, and only under the who-can grant, which a withdrawal clears at once (MS tests).

## Self-Check: PASSED

- Files: `MatrixSession.ts`, `MatrixText.ts`, `matrixFixtures.ts`, `onlyWhoCan.ts` and the three new test files exist.
- Commits: `3d066892f`, `33df2398a` and `4c2fdadd5` are ancestors of HEAD, and `rev-list --count` from the base reads 3.
