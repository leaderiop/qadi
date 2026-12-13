---
phase: QD-127-beyond-the-browser
plan: 31
subsystem: devtools
tags: [devtools, caused-by-join, command-index, trace-id, model-bounds, mutation]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "the qadi devtools proxy, the served island and the newsroom example's browser proof (plans 17 to 30)"
provides:
  - "examples/effect-ui-newsroom/test/CommandTrace.test.ts: the join's premise proven, a PublishArticle run and the server's publish decision share one trace id, with no tracer added to the app"
  - "@qadi/devtools CommandIndex, COMMAND_INDEX_BOUND (500), CausedBy (Command, NoCommandRecorded, NotRecording) and causedBy over a plain-data index"
  - "dockText.joins: the trace chip's and the cause cell's words, and the copy sentences"
  - "DockModelInputs.commands, DockModel.commands() and the commands accumulator row of ModelBounds"
affects: [127-32, 127-35, 127-36, 127-37, 127-38]

requirements-completed: [DVJOIN-02]

actuals:
  tokens: 140000
  tasks: 3
  commits: 3

plan_head_before: ffc19c78d29555550a05c399163d219c53219784
plan_head_after: 6f742eee46600857be76060f77656470a69d6342

tech-stack:
  added: []
  patterns:
    - "the join reads an exact trace id against a plain-data index and never a time window; absence is one of three named states, never 'no cause'"
    - "a host input held by the model is read on a record's arrival and on the questions interval, host code guarded, held at a named bound with a bounds row"

key-files:
  created:
    - examples/effect-ui-newsroom/test/CommandTrace.test.ts
    - packages/devtools/src/model/CommandIndex.ts
    - packages/devtools/test/model/CommandIndex.test.ts
    - packages/devtools/test/model/DockModel.joins.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/model/ConfigureRule.test.ts
    - packages/devtools/test/model/ConfigureInputs.tst.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - stryker.devtools.mjs
    - scripts/check-mutation-files.mjs
    - spec/behaviors/41-devtools-beyond-the-browser.md
    - spec/overview.md
    - spec/README.md
    - spec/traceability.md

key-decisions:
  - "The premise holds with no tracer added: the newsroom's server records already carry the trace id of the Command that caused them, so app.ts and HttpMiddleware.tracer are untouched and 127-joins-deferred.md was not written"
  - "CommandIndex is plain data ({ coversFrom, byTrace }) so no effect/ui import reaches packages/devtools/src/model"
  - "An index past COMMAND_INDEX_BOUND is cut to its newest by seq and its coversFrom moves out of reach, so a dropped Command's decision reads NotRecording instead of 'none recorded' (the model cannot date what it drops)"
  - "An unindexed trace stamped with a non-number time reads NotRecording: no index is shown to cover it"

patterns-established:
  - "ModelAccumulatorName gains commands: a model compute must give a row for every name, so the compiler asks for the row"

requirements-completed-note: "DVJOIN-02 is listed above as the plan states it; REQUIREMENTS.md is not edited here, the orchestrator marks it at phase close"

duration: about 1h
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 31: The caused-by join Summary

**A record's exact trace id now names the Command that caused it, over a plain-data command index the dock model holds at its newest 500 and reports in a `commands` bounds row, with three honest states and no "no cause".**

## Accomplishments

- Task 1 (tracer): `CommandTrace.test.ts` runs the newsroom's own web handler with a memory `MessageLog`, clicks Publish, and asserts the one `CommandStarted` for `newsroom/PublishArticle` and the editor's backlog decision for the publish route carry the same trace id. No tracer was added to the app.
- Task 2: `CommandIndex.ts` (`causedBy`, `CausedBy`, `COMMAND_INDEX_BOUND`), `dockText.joins` with the UI-SPEC words, root exports, surface pins (runtime and type), overview rows, BEH-QD-1073 to 1075 and CCR-QD-579.
- Task 3: `DockModelInputs.commands`, `DockModel.commands()`, `newestCommands`, the `commands` accumulator (`Ring` of 500, 0 without the input), `DockModel.joins.test.ts`, and `CommandIndex.ts` in the per-file mutation floor.

## Task Commits

1. Task 1: `e00d4f79a` test(127-31): a PublishArticle run and the server's publish decision share one trace id, with no tracer added to the app
2. Task 2: `e2e7c186c` feat(127-31): causedBy answers a record's Command by trace id over a plain-data index, and dockText.joins words the join and the trace chip
3. Task 3: `6f742eee4` feat(127-31): the dock model holds the host's command index at 500 Commands, states it as a commands bounds row and changes no other store

## Verification

- `pnpm typecheck` exit 0 and `pnpm test:tstyche` exit 0 (both passes, 114 files), whole repo, after the last source edit.
- `pnpm exec vitest run --project devtools --project devtools-ui`: 5713 passed, 3 skipped, 0 failed.
- Mutation, `CommandIndex.ts` in its own Stryker run (`stryker.devtools.mjs --mutate packages/devtools/src/model/CommandIndex.ts`): 28 killed, 0 timeout, 0 survived, 0 no coverage, score 100 (floor 80).
- `pnpm lint` (oxlint plus `node scripts/check-house-style.mjs`), `pnpm circular`, `pnpm build` (bundle sentinel ok), `pnpm spec:api` (gate 13, `node scripts/check-api-surface.mjs`), `pnpm spec:gates` (gate 11, `node scripts/check-dod-table.mjs`), `pnpm spec:claims`, `node scripts/check-doc-examples.mjs`, `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail) all clean.
- `DockModel.characterisation.test.ts` is unchanged (`git diff --numstat` of it prints nothing) and passes.

## Deviations from Plan

### Process

**1. Task 1's first run was red on the test's own filter, not on the premise.** I filtered `action === "publish"` and `_tag === "DecisionRecord"`; the real records are `_tag: "Decision"` with no `action`. After fixing the filter the premise was green on the first honest run and on three repeats, with no `HttpMiddleware.tracer` added.

**2. Task 2 wrote source before its tests**, against the plan's cases-first order. The tests followed immediately; the Task 3 mutation run (100) is the strength check. No red phase was observed for Task 2.

### Auto-fixed Issues

**3. [Rule 1 - Bug] A non-number stamp read as covered.** `record.at < coversFrom` is false for `NaN`, so an unindexed trace of unknown time read `NoCommandRecorded`. The comparison is now `record.at >= coversFrom ? NoCommandRecorded : NotRecording`, with a test. Commit `6f742eee4`.

**4. [Rule 2 - Missing critical] Past-the-bound index could misreport.** Cutting to the newest 500 while leaving `coversFrom` would read a dropped Command's decision as "none recorded". `newestCommands` moves `coversFrom` out of reach past the bound, and BEH-QD-1075 states it. Commit `6f742eee4`.

### Expectation changes (owner-approved, standing item (8))

Each only adds a planned new member to a closed list and weakens nothing:
- `packages/devtools/test/model/ModelBounds.test.ts`: `commands` added to the pinned row list and the fixed-rows record.
- `packages/devtools/test/surface.tst.ts`: `"commands"` added to the closed `keyof ModelBounds` union pin.
- `packages/devtools/test/model/ConfigureInputs.tst.ts`: the record of inputs gains `commands` (the title now says twelve inputs).
- `packages/devtools/test/model/ConfigureRule.test.ts`: the `dockMovers` table (a closed `Record<keyof DockModelInputs, …>`) gains a `commands` mover, and `DockObserved` gains a `commands` count.

No plan-directed update of a test written in this phase was needed beyond Task 2's own files.

## Issues Encountered

- `node scripts/check-mutation-files.mjs` reports "the report holds no such file" for the other floor files because the report on disk is the single-file `CommandIndex.ts` run. The list check itself (the two floor lists agree) passes. A full `stryker.devtools.mjs` run, which is minutes of load on a busy host, was not run here.

## Known Stubs

None.

## Threat Flags

None. The model reads one host thunk with its throw guarded, holds at most 500 entries (T-127-114), and the join reads no verdict, pairing or filter.

## Notes for Later Plans

- Plan 32 onward: the premise holds with no tracer added; `CommandIndex` is plain data, so a host (the island, the effect-ui wrapper) builds it from its `MessageLog` and hands it as `commands`.
- Changeset for `@qadi/devtools` should name `CommandIndex`, `COMMAND_INDEX_BOUND`, `CausedBy`, `causedBy`, `dockText.joins`, `DockModelInputs.commands`, `DockModel.commands` and the `commands` row of `ModelBounds`.
- Gate 14 (`node scripts/check-package-install.mjs`) and its runtime probes (`DEVTOOLS_RUNTIME_PROBES`, plans 10 and 38) may need the new values probed; gate 14 was not run in this plan.
- `CommandIndex.ts` is in the per-file mutation floor in both `stryker.devtools.mjs` and `scripts/check-mutation-files.mjs`.
- No `DVJOIN` requirement is marked complete in REQUIREMENTS.md.

## Self-Check: PASSED
