# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone or a planted state,
the madge verdict of every code commit, and the base counts the phase's judges are written against. `99-check.mjs variant` and
`99-check.mjs seen-failing --plan NN` append a block under the `## Plan NN` heading for each run that failed; `99-check.mjs
circular --record` appends a madge line at the end of the file for each code commit; a plan's evidence commit inserts its own
`## Plan NN` heading above what its runs appended.

A block's heading is `### <token>: <what>`, where the token names the mode, rule or pin the block shows failing (letters, digits
and hyphens). A `variant` block's body holds an `- edit:` line (the edit applied to the clone, by hand, before the run), a
`- command:` line, an `- exit:` line (the command's non-zero exit code), the first three non-blank lines of the failing text in a
code fence, and a `- result: seen failing` line. A `seen-failing` block holds a `- selected:` line (the tests the run selected and
how many failed) in place of the edit line, and the same command, exit, failing text and result lines. `99-check.mjs evidence
--plan NN <token>...` reads only the `### <token>:` headings under `## Plan NN` and the first `- result:` line after each. A
result line inside a code fence, above the first `## Plan` heading or inside a `## Measurement:` block counts for nothing, so a
recorded run cannot satisfy a token by quoting one, and a measurement satisfies no token. A block that satisfies no passing run
is never a pass: `variant` and `seen-failing` write their result line only after the run failed as asked, and a run that exits 0,
selects no test, selects a passing test or selects another count than `--count` is refused and written nowhere.

A line `- circular: <subject> <sha> <n> files, no cycle` is the madge record of one code commit, and a line `- earlier: <what>` is
the record of one earlier-phase check. Neither is a block and neither is an evidence token: `99-check.mjs circular` judges the
madge lines, and `evidence` reads none of them.

## Measurement: the counts at the phase base

Measured in plan 02 on the unchanged tree at `phase_base` `90292c45` and copied here from its summary. Each is the figure read at
the phase base, and a later plan that finds a different one says so beside it.

| Count | Command | Figure at the phase base |
| ----- | ------- | ------------------------ |
| madge | `pnpm circular` | 244 files (68 warnings), no cycle |
| core vitest | `pnpm exec vitest run --project core` | 95 files, 3246 tests passed, 0 skipped |
| http vitest | `pnpm exec vitest run --project http` | 16 files, 312 tests passed, 0 skipped |
| react vitest | `pnpm exec vitest run --project react` | 47 files, 735 tests passed, 0 skipped |
| devtools vitest | `pnpm exec vitest run --project devtools` | 115 files, 2124 tests passed, 0 skipped |
| tstyche, pass 1 (`tsconfig.tstyche.json`) | `node scripts/run-tstyche.mjs` | 88 files, 497 tests (496 passed, 1 skipped), 1082 assertions (1076 passed, 3 fixme, 3 skipped) |
| tstyche, pass 2 (`tsconfig.test.json`) | `node scripts/run-tstyche.mjs` | 88 files, 497 tests (495 passed, 2 skipped), 1082 assertions (1076 passed, 6 skipped) |
| house-style | `node scripts/check-house-style.mjs` | 664 files clean, 3 declared switches, 88 type-test files |
| oxlint | `pnpm exec oxlint` | exit 0, 0 errors; its 53 warnings all in the owner's untracked `.codex/hooks/`, none in a tracked file |
| built surface snapshot | `node scripts/surface-diff.mjs compare 99-surface-base.json 99-surface-base.json` | equal, 951 exports over 10 entry points |
| api-surface | `node scripts/check-api-surface.mjs` | 946 exports documented across 9 packages |
| the RED phrase | `git grep -n "the very snapshot" 90292c45 -- packages features` | absent (exits 1), so the phrase is free for plan 09's RED rows |

The api-surface figure (946) and the snapshot total (951) are two measures of one surface: gate 13 counts per package, and the
names `@qadi/devtools` and `@qadi/devtools/react` share are counted once per entry point by the snapshot. The two are kept apart,
and neither stands in for the other.

## Plan 03

The base counts the second build plan's modes are written against, each measured in plan 03 at `phase_base` `90292c45` by a probe
script under the scratch root (never in the repository) that reads the files through TypeScript's parse (`typescript/unstable/sync`,
the repository's TypeScript 7), and `spec/overview.md` by its table cells. Where a figure differs from the plan's expectation, it is
written as measured and the difference is stated beside it.

| Probe | Expected | Measured |
| ----- | -------- | -------- |
| `SIGNALS` rows (`packages/react/src/DeveloperSignals.ts`) | eight, seven with entries, `ReporterThrew` with none | 8 rows; 7 with entries; `ReporterThrew` with none |
| `SIGNALS` entry-point keys | eight pairs over seven signals | 8 pairs: `SeedSuperseded`/`makeQadiAtoms`, `GateIdCollision`/`makeQadiAtoms`, `GateIdCollision`/`makeGateRegistry`, `DehydrationDropped`/`dehydrateDecisions`, `HydrationDropped`/`hydrateDecisions`, `InstrumentedInProduction`/`QadiProvider`, `AtomsReplaced`/`QadiProvider`, `UnwritableGateRegistry`/`QadiProvider` |
| `resolved:` properties under `SIGNALS` | eight | 8 |
| declaration of `HydrationMismatch` | `DeveloperSignals.ts` | `packages/react/src/DeveloperSignals.ts`, once |
| declaration of `HydrationMismatchReporter` | `DeveloperSignals.ts` | `packages/react/src/DeveloperSignals.ts`, once |
| declaration of `HydrationDrop` | `DeveloperSignals.ts` | `packages/react/src/DeveloperSignals.ts`, once |
| declaration of `HydrationDropReporter` | `DeveloperSignals.ts` | `packages/react/src/DeveloperSignals.ts`, once |
| declaration of `DecisionEntry` | `HydrationEvent.ts` | `packages/react/src/HydrationEvent.ts`, once |
| declaration of `HydrationSeedLookup` | `HydrationEngine.ts` | `packages/react/src/HydrationEngine.ts`, once |
| re-exports in `HydrationEngine.ts` | two | 2, both type-only: `HydrationMismatch`, `HydrationMismatchReporter` from `./DeveloperSignals.ts`; `DecisionEntry` from `./HydrationEvent.ts` |
| re-exports in `QadiAtoms.ts` | one | 1, type-only: `HydrationMismatch`, `HydrationMismatchReporter` from `./HydrationEngine.ts` |
| re-exports in the barrel `packages/react/src/index.ts` | the barrel's lines | 3 type-only lines: `HydrationDrop`, `HydrationDropReporter` from `./DeveloperSignals.ts`; `DecisionEntry` from `./HydrationEvent.ts`; `HydrationMismatch`, `HydrationMismatchReporter` from `./QadiAtoms.ts` |
| other re-exports of the six in `packages/react/src` | none | none |
| `spec/overview.md` rows naming the five | three rows | 3 rows (lines 584, 596, 602): `HydrationMismatch`, `HydrationMismatchReporter` with Source `` `QadiAtoms.ts` ``; `DecisionEntry` with Source `` `HydrationEngine.ts` — … `DecisionEntry` is declared in `HydrationEvent.ts` …``; `HydrationDrop`, `HydrationDropReporter` with Source `` `DeveloperSignals.ts` — … `` |
| idle readouts of `DiagnosticsFeed.ts` | the idle readouts | 4 top-level declarations: `idle`, `IDLE_OFF`, `IDLE_STARTING`, `idleDiagnostics` |
| idle readouts of `TimelineFeed.ts` | the idle readouts | 3 top-level declarations: `IDLE_TIMELINE`, `idleTimeline`, `idleTimelineStatus` |
| `IDLE_TIMELINE`, `NO_HYDRATION`, `UNWIRED` | in `QuestionsPanel.tsx` | `NO_HYDRATION` 1 and `UNWIRED` 1 in `packages/devtools/src/react/QuestionsPanel.tsx`; `IDLE_TIMELINE` 0 there and 1 in `packages/devtools/src/model/TimelineFeed.ts` (differs: it is the timeline feed's) |
| `noSubscription`, `useSnapshotOf` | in `useSimulationSession.ts` | 1 each in `packages/devtools/src/react/useSimulationSession.ts` |
| stop-copy string constants of `TimelineNotice.tsx` | the stop copy | 4: `STOPPED_LEAD`, `STOPPED_BODY`, `RESTART_LABEL`, `REASON_LABEL` |
| stop-copy string constants of `DiagnosticsNotice.tsx` | the stop copy | 7: `STARTING_LEAD`, `STARTING_BODY`, `STOPPED_LEAD`, `STOPPED_BODY_SAMPLED`, `STOPPED_BODY_UNSAMPLED`, `RESTART_LABEL`, `REASON_LABEL` |
| `StoppedBoxProps`' members | its members | declared once, in `packages/devtools/src/react/StoppedBox.tsx` (neither notice declares it); 8 members: `notice`, `reason`, `lead`, `body`, `reasonLabel`, `restartLabel`, `feed`, `sampled` |
| leaf copies built with a `_tag` literal in `DecisionHistory.ts` | one | 1: `read: LeafOf["HasActed"] = { _tag: "HasActed", ...members }` |
| leaf copies built with a `_tag` literal in `SignatureHistory.ts` | one | 1: `read: LeafOf["HasSignature"] = { _tag: "HasSignature", ...members }` |
| first-parameter type of `askedActed` (`DecisionHistory.ts`) | its type | `LeafOf["HasActed"] \| LeafOf["HasNotActed"]` |
| first-parameter type of `signatureAsks.HasSignature` (`SignatureHistory.ts`) | its type | `LeafOf["HasSignature"]` |
| first-parameter type of `signatureOutcomeOf` (`SignatureMatch.ts`) | its type | `Extract<LeafPolicy, { readonly _tag: "HasSignature" }>` |

## Plan 05

Every mode of the phase check seen failing once, each on a scratch variant of the tree that differs from a state the mode passes on by
one planted edit. A mode that refuses rather than judges (`variant`, `seen-failing`, `evidence`, `scratch-clean --check`) is seen failing by
running its refusal as the variant's command. A staged mode is seen failing at its final stage: the variant carries a planted commit under
the stage's table subject without the change that stage judges.

### base: a clone without the local earlier-wave branch is refused
- edit: a variant clone of the base clone with its local arch-wave-16 branch deleted (the base clone, which has it, passes the same command)
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs base
- exit: 1
```
the local arch-wave-16 branch is gone
```
- result: seen failing

### commit: a table commit holding a path its row does not give is refused
- edit: a planted commit under the evidence subject holding 99-RED-EVIDENCE.md and one extra path, .planning/phases/QD-99-the-review-s-small-finds/extra.txt
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs commit docs(99-05): record the phase check's modes seen failing .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md
- exit: 1
```
the commit holds .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md, .planning/phases/QD-99-the-review-s-small-finds/extra.txt, not .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md
the commit holds .planning/phases/QD-99-the-review-s-small-finds/extra.txt, which the phase table does not give for the subject
```
- result: seen failing

### unchanged: a held file that differs from phase_base is refused
- edit: a planted commit appending the comment line // planted to stryker.react.mjs
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs unchanged
- exit: 1
```
stryker.react.mjs differs from phase_base
```
- result: seen failing

### trailers: a commit with two trailer lines is refused
- edit: a planted empty commit whose message ends with the owner's trailer twice
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs trailers
- exit: 1
```
c818a131 docs: planted two trailers: the message has 2 Co-Authored-By lines, not one
```
- result: seen failing

### stray: a commit that is no table row and touches a judge is refused
- edit: a planted commit, subject chore: tidy the phase scorer, appending the comment line // planted to 99-mutation.mjs
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs stray
- exit: 1
```
46971847 chore: tidy the phase scorer touches .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs and has no explanation: its subject is no row of the phase table; it touches .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs, a judge or ledger, so it is no metadata commit; a review fix may touch no judge or ledger; no STRAY_EXPLAINED entry names its sha
```
- result: seen failing

### scan-ids: an added line naming a decision number is refused
- edit: a planted commit adding the comment line // The bound is stated once beside the atom set (D-15). above DEFAULT_MAX_TRACKED_QUESTIONS in packages/react/src/QadiAtoms.ts
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs scan-ids
- exit: 1
```
packages/react/src/QadiAtoms.ts:158 names a decision number: // The bound is stated once beside the atom set (D-15).
```
- result: seen failing

### scan-forbidden: an added as cast is refused
- edit: a planted commit adding the line const width = 1 as number; inside makeExternalStore's body in packages/devtools/src/model/ExternalStore.ts
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs scan-forbidden
- exit: 1
```
packages/devtools/src/model/ExternalStore.ts:97 uses an as cast: const width = 1 as number;
```
- result: seen failing

### net-held: an edited held test is refused
- edit: a planted commit retitling one it of packages/react/test/QadiAtoms.test.ts, stays Initial until a subject is known to stays Initial until the subject is known
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs net-held
- exit: 1
```
packages/react/test/QadiAtoms.test.ts differs from phase_base (M)
```
- result: seen failing

### rows: a base row deleted from the ledger is refused
- edit: a planted commit deleting the base row of DeveloperSignals.test.ts's title AtomsReplaced from 99-ROWS.md
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs rows
- exit: 1
```
.planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md has 0 rows for the base title of DeveloperSignals.test.ts: AtomsReplaced
```
- result: seen failing

### proof: a code commit with no proof block is refused
- edit: a planted commit under the subject test(99-07): pin when each entry point resolves its reporter appending the comment line // planted to packages/react/test/DeveloperSignalReporters.test.tsx, with no 99-COMMITS.md block for it
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs proof
- exit: 1
```
.planning/phases/QD-99-the-review-s-small-finds/99-COMMITS.md holds 0 blocks for 9f0e2495 test(99-07): pin when each entry point resolves its reporter, not one
```
- result: seen failing

### budgets: an edited house-rules line is refused
- edit: a planted commit changing repo to repository in one line of AGENTS.md (not packages this repo depends on)
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs budgets
- exit: 1
```
budgets: AGENTS.md is not byte-identical to phase_base
budgets: held MODULE_STATE_BUDGET: MODULE_STATE_BUDGET = { // The latch that lets the production-instrumentation default speak once per process. "packages/react/src/DeveloperSignals.ts": 1, }
budgets: held HYDRATION_SEAM_BUDGET: HYDRATION_SEAM_BUDGET = { // The two planner declarations, each planner's one call in its entry point, the two emitters' names on the import line, and each emitter's one call. "packages/react/src/HydrationEngine.ts": 8, // The three emitters' declarations, one per side. "packages/react/src/HydrationEvent.ts": 3, // The re-check's import of its emitter and its one call. "packages/react/src/SeededQuestion.ts": 2, }
```
- result: seen failing

### records: records --close on the base, with no ADR-QD-212, is refused
- edit: none: the base clone of HEAD, where no record of the phase is written yet
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs records --close
- exit: 1
```
spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md does not exist
spec/decisions/index.yaml holds no ADR-QD-212 entry
spec/README.md holds no row | CCR-QD-491 |
```
- result: seen failing

### scratch-clean: scratch-clean --check is refused while the scratch root exists
- edit: none: the inner command is scratch-clean --check while the scratch root holds this plan's clones
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs scratch-clean --check
- exit: 1
```
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99 still exists
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99 still has base-05
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99 still has coverage-base-core
```
- result: seen failing

### evidence: a token with no block is refused
- edit: none: the inner command asks evidence under ## Plan 05 for the token nosuch, which heads no block
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 05 nosuch
- exit: 1
```
the evidence holds no ### nosuch: block reading seen failing under ## Plan 05
```
- result: seen failing

### variant: a variant whose command passes is refused and written nowhere
- edit: none: the inner command is variant run on the unchanged base clone with the command true, which exits 0
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs variant --plan 05 --label inner --what a command that passes --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/base-05 --edit none -- true
- exit: 1
```
the command passed: a run that passed is not evidence, and nothing is recorded
```
- result: seen failing

### seen-failing: a green title named with -t is refused and written nowhere
- edit: none: the inner command is seen-failing on the unchanged base clone naming the green title agrees with a written-out statement of it, row by row of packages/react/test/DeveloperSignals.test.ts
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs seen-failing --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/base-05 --project react -t agrees with a written-out statement of it, row by row -- packages/react/test/DeveloperSignals.test.ts
- exit: 1
```
the run exited 0: nothing failed
a selected test passed: DeveloperSignals the developer-signal table agrees with a written-out statement of it, row by row
passed: DeveloperSignals the developer-signal table agrees with a written-out statement of it, row by row
```
- result: seen failing

### timing: a refactor that leaves a resolved property in SIGNALS is refused
- edit: a planted commit under the subject refactor(99-07): delete the developer-signal table's unread resolution column that deletes seven of the eight resolved properties of SIGNALS in packages/react/src/DeveloperSignals.ts and keeps the first (SeedSuperseded's makeQadiAtoms entry), the Resolution type, EntryFacts' resolved member, writtenOutTable and the resolution sites unchanged; the refactor is 99c's last code commit, so this is the final stage
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs timing
- exit: 1
```
timing: SIGNALS still holds 1 resolved properties
timing: packages/react/src/DeveloperSignals.ts still declares the type Resolution
timing: EntryFacts' members are option, resolved, not option alone
```
- result: seen failing

### vocabulary: a vocabulary move that leaves the four types in DeveloperSignals.ts is refused
- edit: planted empty commits under the subjects refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts and refactor(99-08): declare the seed lookup beside the seed slot, so the mode judges 99b's final stage with HydrationDrop, HydrationDropReporter, HydrationMismatch and HydrationMismatchReporter still declared in DeveloperSignals.ts and HydrationSeedLookup still in HydrationEngine.ts
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs vocabulary
- exit: 1
```
vocabulary: HydrationDrop is declared in DeveloperSignals.ts, not once in HydrationEvent.ts
vocabulary: HydrationDropReporter is declared in DeveloperSignals.ts, not once in HydrationEvent.ts
vocabulary: HydrationMismatch is declared in DeveloperSignals.ts, not once in HydrationEvent.ts
```
- result: seen failing

### sources: a vocabulary move that leaves the overview's Source cells unchanged is refused
- edit: planted empty commits under the subjects refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts and refactor(99-08): declare the seed lookup beside the seed slot, with spec/overview.md and the comments of scripts/check-api-surface.mjs unchanged
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs sources
- exit: 1
```
sources: spec/overview.md:584: the Source of HydrationMismatch, HydrationMismatchReporter begins QadiAtoms.ts, not HydrationEvent.ts
sources: spec/overview.md:596: the Source of DehydratedDecisions, DehydratedEntry, DecisionEntry, DehydrateOptions begins HydrationEngine.ts, not HydrationEvent.ts
sources: spec/overview.md:602: the Source of HydrationDrop, HydrationDropReporter begins DeveloperSignals.ts, not HydrationEvent.ts
```
- result: seen failing

### identity: a refactor and fix that leave the pre-build stores hand-written are refused
- edit: planted empty commits under the subjects refactor(99-09): build every pre-build store with one idle store and fix(99-09): a pre-build snapshot is the built feed's own value, so the mode judges 99a's final stage with noSubscription and useSnapshotOf still declared in useSimulationSession.ts, no idleStore, and IDLE_TIMELINE, UNWIRED and NO_HYDRATION where phase_base has them; the failure stops before the fix stage's vitest run
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs identity
- exit: 1
```
identity: packages/devtools/src/model/ExternalStore.ts declares no idleStore
identity: the readout idle of packages/devtools/src/model/DiagnosticsFeed.ts is not built over idleStore
identity: the readout idleTimeline of packages/devtools/src/model/TimelineFeed.ts is not built over idleStore
```
- result: seen failing

### copy: a refactor that leaves the stop copy in the notices is refused
- edit: a planted empty commit under the subject refactor(99-10): state each stopped feed's copy in its row of the box's table, so the mode judges 99d's final stage with StoppedBoxProps' eight members, the FEEDS rows and both notices' stop copy unchanged
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs copy
- exit: 1
```
copy: a member of StoppedBoxProps: reason is there and is not stated
copy: a member of StoppedBoxProps: lead is there and is not stated
copy: a member of StoppedBoxProps: body is there and is not stated
```
- result: seen failing

### members: a refactor that leaves the _tag leaf copies is refused
- edit: a planted empty commit under the subject refactor(99-11): ask each port with the leaf members the judgement read, so the mode judges 99e's final stage with the three asks' first parameters, the two ScopedName arguments, the _tag leaf copy lines of DecisionHistory.ts and SignatureHistory.ts and the packed consumer unchanged
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs members
- exit: 1
```
members: askedActed's first parameter LeafOf["HasActed"] | LeafOf["HasNotActed"] is not a Pick of string keys
members: HasSignature's first parameter LeafOf["HasSignature"] is not a Pick of string keys
members: signatureOutcomeOf's first parameter Extract<LeafPolicy, { readonly _tag: "HasSignature" }> is not a Pick of string keys
```
- result: seen failing

### circular: a code commit whose madge run finds a cycle is refused
- edit: a planted commit under the code subject refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts adding import { holdsHere } from "./DeveloperSignals.ts"; to packages/react/src/HydrationEvent.ts and import type { DecisionEntry } from "./HydrationEvent.ts"; to packages/react/src/DeveloperSignals.ts (the direction the move gives it), so madge finds react/src/DeveloperSignals.ts > react/src/HydrationEvent.ts; the value import alone finds no cycle at the base, where DeveloperSignals.ts imports nothing from HydrationEvent.ts; the inner run's madge line goes to the clone's evidence file
- command: env QD99_MAIN_TREE=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/v-circular node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs circular --record refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts --clone
- exit: 1
```
pnpm circular exited 1 and did not print No circular dependency found
```
- result: seen failing

### close: close on the base, with the required table commits missing, is refused
- edit: none: the base clone of HEAD, where 27 required table commits have no commit yet, so close refuses at its table check before it runs any judge
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs close
- exit: 1
```
close: 27 required table commits have no commit since phase_base, the first is docs(99-05): record the phase check's modes seen failing
  docs(99-05): record the phase check's modes seen failing
  chore(99-06): add the earlier-phase checks
```
- result: seen failing

### close-stops: close stops at the first judge that fails and prints it
- edit: on a variant of the base clone, the 27 missing required table commits planted as empty commits in table order, each with the one trailer, so close passes its table check and the judges from scratch-clean --check to rows --close; timing, the first staged judge, fails because the planted refactor(99-07) commit deleted nothing; the inner run's TMPDIR is a fresh directory so its scratch-clean --check does not see the clones
- command: env TMPDIR=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/close-tmp node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs close
- exit: 1
```
99-check.mjs timing exited 1
timing: SeedSuperseded/makeQadiAtoms has no row "an atom set built in development keeps its mismatch default after the environment turns to production" in describe("when each reporter is resolved")
timing: DehydrationDropped/dehydrateDecisions has no row "dehydrateDecisions reads the environment at each call" in describe("when each reporter is resolved")
```
- result: seen failing

### surface: a barrel name removed from the built surface is refused
- edit: a planted commit removing currentDecision from the export line of ./DecisionOutcome.ts in packages/react/src/index.ts; the mode builds the clone with pnpm build, snapshots the built surface and compares it with 99-surface-base.json
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs surface
- exit: 1
```
surface: the built surface differs from .planning/phases/QD-99-the-review-s-small-finds/99-surface-base.json: REMOVED @qadi/react currentDecision (value) | surface-diff: 1 difference(s)
surface: scripts/check-api-surface.mjs prints no figure, not 946
```
- result: seen failing

### revert: a code commit that cannot be reverted alone is refused
- edit: a planted commit under the subject test(99-07): pin when each entry point resolves its reporter appending the line // planted pin to packages/react/test/DeveloperSignalReporters.test.tsx, then a planted commit, subject chore: planted edit of the same line, rewording that line, so reverting the test commit on a clone of HEAD conflicts in the test file
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert
- exit: 1
```
revert: 99c: reverting fe18ae89 test(99-07): pin when each entry point resolves its reporter conflicts in packages/react/test/DeveloperSignalReporters.test.tsx
revert: 99b skipped: none of its code commits has landed
revert: 99a skipped: none of its code commits has landed
```
- result: seen failing

## Plan 06

The earlier-phase checks seen failing once, each on a scratch variant of a clone of the commit that adds them, which passes the same
command: a ledger row's line one character off, a row's exit flipped, a file a copy reads taken out of its earlier directory, a move
keyed on a subject the table does not hold, and a commit under a table subject whose edit no move predicts.

### move-unknown: a move keyed on a subject the table does not hold is refused before any run
- edit: a MOVES row for 98-check.mjs shape keyed on refactor(99-08): declare the hydration types in HydrationEvent.ts, a paraphrase of a table subject, put first in MOVES
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs
- exit: 1
```
98-check.mjs shape: the move is keyed on a subject that is no table row of 99-01-PLAN.md nor a review fix: refactor(99-08): declare the hydration types in HydrationEvent.ts
```
- result: seen failing

### ledger-line: a run whose line is one character off its ledger row is a finding
- edit: the 98-check.mjs --self-test row's line changed from self-test: 805 passed to self-test: 806 passed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs
- exit: 1
```
98-check.mjs --self-test: expected the line "self-test: 806 passed", got "self-test: 805 passed"
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
```
- result: seen failing

### ledger-exit: a run whose exit differs from its ledger row is a finding
- edit: the 98-earlier-checks.mjs --self-test row's exit changed from 0 to 1, its line kept
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs
- exit: 1
```
98-earlier-checks.mjs --self-test: expected exit 1, got exit 0: self-test: 78 passed
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
```
- result: seen failing

### move-unpredicted: a landed commit under a table subject whose edit no move predicts is a finding
- edit: a commit under the subject refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts that only reorders the names of HydrationEngine.ts's import of reporterFor and SIGNALS from ./DeveloperSignals.ts, so the moves keyed on that subject apply and the files they name are unchanged
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs
- exit: 1
```
86-pinned-check.mjs: missing reason "packages/react/test/DeveloperSignals.tst.ts is reported as M against its base, not unchanged"
86-pinned-check.mjs: missing reason "packages/react/test/SeededQuestion.test.ts is reported as M against its base, not unchanged"
91-pinned-check.mjs: missing reason "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line <n>"
```
- result: seen failing

### copy-missing: a copy missing a file its script reads is refused
- edit: 95-01-PLAN.md, a file of P95_COPIED, removed from the variant's .planning/phases/QD-95 directory; Phase 95 is copied from the working tree, where Phase 98, which runs at home in a clone of the commit, would not see the removal
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs
- exit: 1
```
the p95 copy lacks 95-01-PLAN.md
```
- result: seen failing

## Plan 07

- circular: test(99-07): pin when each entry point resolves its reporter a2fe6078c05abf18cacac8bedfb28d30275bd4aa 244 files, no cycle

### timing-atom-set: an atom set whose mismatch reporter is resolved per question speaks by the environment the question is built in
- edit: QadiAtoms.ts: the book's build hands makeSeededQuestion report: reporterFor(SIGNALS.SeedSuperseded, "makeQadiAtoms", options?.onHydrationMismatch) in place of the report makeQadiAtoms resolved once
- command: pnpm exec vitest run --project react packages/react/test/DeveloperSignalReporters.test.tsx -t an atom set built in development keeps its mismatch default after the environment turns to production
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/DeveloperSignalReporters.test.tsx > when each reporter is resolved > an atom set built in development keeps its mismatch default after the environment turns to production
AssertionError: expected [] to deeply equal [ Array(1) ]
```
- result: seen failing

### timing-dehydrate: a dehydration whose default reporter is resolved once at module load speaks by the environment the module was loaded in
- edit: HydrationEngine.ts: a module-scope const dehydrationDefault = reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", undefined), used as leftOut whenever onDropped is not supplied
- command: pnpm exec vitest run --project react packages/react/test/DeveloperSignalReporters.test.tsx -t dehydrateDecisions reads the environment at each call
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/DeveloperSignalReporters.test.tsx > when each reporter is resolved > dehydrateDecisions reads the environment at each call
AssertionError: expected [ Array(1) ] to deeply equal []
```
- result: seen failing

### timing-provider: a provider that keeps the first reporter it is handed tells it, not the one supplied on a later render, both the production-instrumentation and the unwritable-registry signal (2 failed of 2 selected)
- edit: QadiProvider.tsx: the line signalRef.current = onDeveloperSignal deleted, so the reporter providerSignalReporter is handed on every report is the one the provider was mounted with
- command: pnpm exec vitest run --project react packages/react/test/DeveloperSignalReporters.test.tsx -t a reporter supplied on a later render is the one told the next (production-instrumentation|unwritable-registry) signal
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/DeveloperSignalReporters.test.tsx > when each reporter is resolved > a reporter supplied on a later render is the one told the next production-instrumentation signal
AssertionError: expected [] to deeply equal [ 'InstrumentedInProduction' ]
```
- result: seen failing

- circular: refactor(99-07): delete the developer-signal table's unread resolution column 1a099dcbd263bcad3c732452ee20d6f85c45c48e 244 files, no cycle

### resolved-excess: a SIGNALS row given its resolved property back fails the type check as an excess property against satisfies SignalTable
- edit: DeveloperSignals.ts: DehydrationDropped's entry written { option: "onDropped", resolved: "OncePerCall" }
- command: pnpm exec tsc -b tsconfig.json
- exit: 2
```
packages/react/src/DeveloperSignals.ts(420,59): error TS2353: Object literal may only specify known properties, and 'resolved' does not exist in type 'EntryFacts<`on${string}`>'.
```
- result: seen failing

### option-changed: a SIGNALS row whose option is changed fails the row-by-row comparison with the written-out table
- edit: DeveloperSignals.ts: GateIdCollision's makeGateRegistry entry given the option onGateIdCollision in place of onIdCollision
- command: pnpm exec vitest run --project react packages/react/test/DeveloperSignals.test.ts -t agrees with a written-out statement of it, row by row
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/DeveloperSignals.test.ts > DeveloperSignals > the developer-signal table > agrees with a written-out statement of it, row by row
AssertionError: expected { SeedSuperseded: { …(3) }, …(7) } to deeply equal { SeedSuperseded: { …(3) }, …(7) }
```
- result: seen failing

- earlier: test(99-07): pin when each entry point resolves its reporter a2fe6078c05abf18cacac8bedfb28d30275bd4aa differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignalReporters.test.tsx: changed by a2fe6078c0 \"test(99-07): pin when each entry point resolves its reporter\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)"; 98-check.mjs rows --close exits 1, not 0: ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md has 0 rows for the base title of DeveloperSignalReporters.test.tsx: makeQadiAtoms: onHydrationMismatch and onGateIdCollision" (carried to the reconcile, not fixed here)
- earlier: refactor(99-07): delete the developer-signal table's unread resolution column 1a099dcbd263bcad3c732452ee20d6f85c45c48e differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignals.test.ts: differs from its base text at line 3", beside the test commit's two differences, which it carries (the 91 reason for DeveloperSignalReporters.test.tsx and 98-check.mjs rows --close at exit 1) (carried to the reconcile, not fixed here)

### revert-99c: 99c reverts alone
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99c
- said: revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

## Plan 08

### drop-default: a HydrationDrop whose reason has lost its default fails the pins of the vocabulary's shapes
- edit: DeveloperSignals.ts: HydrationDrop declared <A, R extends HydrationDropReason>, its default ClientHydrationDropReason deleted; HydrationVocabulary.tst.ts copied into the clone as written in the main tree
- command: node scripts/run-tstyche.mjs packages/react/test/HydrationVocabulary.tst.ts
- exit: 1
```
Error: Generic type 'HydrationDrop<A, R>' requires 2 type argument(s). ts(2314)
  28 | describe("the hydration vocabulary at the package root", () => {
  29 |   test("HydrationDrop defaults its reason to the hydrate side's and carries the reason, the entries and whether the payload was refused whole", () => {
```
- result: seen failing

- circular: test(99-08): pin the hydration vocabulary's shapes at the package root a572f58d01f099b1a4e4a37758ea9afa85da66af 244 files, no cycle

- circular: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af 244 files, no cycle

- circular: refactor(99-08): declare the seed lookup beside the seed slot b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f 244 files, no cycle

### reverse-edge: a HydrationEvent.ts that imports a type from DeveloperSignals.ts again is refused by the vocabulary judge
- edit: HydrationEvent.ts: import type { SignalTag } from "./DeveloperSignals.ts"; added above its SeededDecision.ts type import
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs vocabulary
- exit: 1
```
vocabulary: HydrationEvent.ts imports from ./DeveloperSignals.ts
```
- result: seen failing

### reverse-edge-madge: a HydrationEvent.ts that imports a type from DeveloperSignals.ts again closes a cycle madge finds
- edit: HydrationEvent.ts: import type { SignalTag } from "./DeveloperSignals.ts"; added above its SeededDecision.ts type import (the reverse-edge clone)
- command: pnpm circular
- exit: 1
```
- Finding files
✖ Found 1 circular dependency!
> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/reverse-edge
```
- result: seen failing

### second-home: a DeveloperSignals.ts that re-exports HydrationDrop gives the name a second home the vocabulary judge refuses
- edit: DeveloperSignals.ts: export type { HydrationDrop } from "./HydrationEvent.ts"; added below its HydrationEvent.ts type import
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs vocabulary
- exit: 1
```
vocabulary: DeveloperSignals.ts re-exports HydrationDrop from ./HydrationEvent.ts, outside index.ts
```
- result: seen failing

- earlier: test(99-08): pin the hydration vocabulary's shapes at the package root a572f58d01f099b1a4e4a37758ea9afa85da66af adds no difference: it carries the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), and the predicted move of 96-check.mjs comments (89 files to 90) is the run measured (carried to the reconcile, not fixed here)
- earlier: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af differs, beside the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reasons "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line 17" and "packages/react/test/SeededQuestion.test.ts: differs from its base text at line 8", and for each of Hydration.test.ts, Hydration.tst.ts, HydrationCounts.test.ts, HydrationPayload.test.ts, UntrustedSeams.test.ts the unexpected reason "packages/react/test/<file>: changed by 8b52d1ee44 \"refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)", where the ledger's move predicts those five held; 97-check.mjs records --close gains the unexpected reason "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1." (the overview's 1.151 entry cites CCR-QD-491, which the CCR register holds only from the records plan, so its coverage check fails); every other run that moved (93-check.mjs shape and records, 94-check.mjs records, 96-check.mjs unchanged, records and net-held, 97-check.mjs unchanged and 98-check.mjs unchanged) moved as the ledger predicts (carried to the reconcile, not fixed here)
- earlier: refactor(99-08): declare the seed lookup beside the seed slot b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f adds no difference: it carries the eleven of the vocabulary commit, and the predicted move of 93-check.mjs shape (the seed lookup's lines in SeededQuestion.ts) is the run measured (carried to the reconcile, not fixed here)

### revert-99b: 99b reverts alone
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99b
- said: revert: 99b: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

### revert-99c-after-99b: 99c reverts alone with 99b landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99c
- said: revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

## Plan 09

### c5: a useDiagnostics whose pre-build readout is read from the feed's held input fails C5 with Off before Starting
- edit: useDiagnostics.ts: the pre-build readout is idleDiagnostics(undefined), the input an unbuilt feed holds (makeConfigure's initial), in place of idleDiagnostics(options)
- command: pnpm exec vitest run --project devtools packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx -t useDiagnostics reads its options on every render, never Off between two Starting
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/react/ConfigureFirstRender.characterisation.test.tsx > the first render of the dock model and the feed hooks > C5 useDiagnostics reads its options on every render, never Off between two Starting
AssertionError: expected [ 'Off', 'Starting' ] to deeply equal [ 'Starting', 'Starting' ]
```
- result: seen failing

- circular: test(99-09): pin each pre-build snapshot against the built feed's own 203c370c5c608be8620b662cf9754fb116ea45e7 244 files, no cycle

### identity-red: the four identity rows fail on the base
- command: pnpm exec vitest run --project devtools -t the very snapshot --reporter=json --outputFile=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/identity-red-vitest-78419.json
- selected: 4, failed: 4
- exit: 1
```
the pre-build snapshot a feed handed options shows first the very snapshot the readout with options shows: AssertionError: expected { status: { _tag: 'Starting' }, …(1) } to be { status: { _tag: 'Starting' }, …(1) } // Object.is equality
the pre-build snapshot a bare timeline feed's store shows the very snapshot the pre-build store shows: AssertionError: expected { entries: [], capacity: 500 } to be { entries: [], capacity: 500 } // Object.is equality
the pre-build snapshot a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration: AssertionError: expected { _tag: 'Unwired' } to be { _tag: 'Unwired' } // Object.is equality
```
- result: seen failing

- circular: refactor(99-09): build every pre-build store with one idle store 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35 244 files, no cycle

- circular: fix(99-09): a pre-build snapshot is the built feed's own value 8ee4d44cd8a7e844a88c43fcf9cdf97dd551ef2b 244 files, no cycle

### starting-fresh: a pair writer whose build returns a fresh pair for the Starting over the empty reading fails the identity rows
- edit: DiagnosticsFeed.ts: the pair writer's build returns { status, reading } for every pair, the diagnosticsStarting arm deleted
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/PreBuildSnapshot.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/PreBuildSnapshot.test.ts > the pre-build snapshot > a feed handed options shows first the very snapshot the readout with options shows
AssertionError: expected { status: { _tag: 'Starting' }, …(1) } to be { status: { _tag: 'Starting' }, …(1) } // Object.is equality
```
- result: seen failing

### unwired-fresh: a hydrationView whose unwired arm builds a fresh view fails the identity rows
- edit: HydrationView.ts: hydrationView's unwired arm returns HydrationView.Unwired() in place of UNWIRED
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/PreBuildSnapshot.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/PreBuildSnapshot.test.ts > the pre-build snapshot > a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration
AssertionError: expected { _tag: 'Unwired' } to be { _tag: 'Unwired' } // Object.is equality
```
- result: seen failing

### idle-listener: an idle store whose subscribe calls its listener once fails the idle store's row
- edit: ExternalStore.ts: idleStore's subscribe calls the listener it is handed once before returning its release
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ExternalStore.test.ts -t an idle store answers one value on every read, never calls a listener, and its release can be called twice
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ExternalStore.test.ts > idleStore > an idle store answers one value on every read, never calls a listener, and its release can be called twice
AssertionError: expected 1 to equal +0
```
- result: seen failing

- earlier: test(99-09): pin each pre-build snapshot against the built feed's own 203c370c5c608be8620b662cf9754fb116ea45e7 differs, beside the eleven of the 99-07 and 99-08 commits (the 91 reasons for DeveloperSignals.test.ts at line 3, DeveloperSignalReporters.test.tsx, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8 and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/react/useSimulationSession.test.tsx: differs from its base text at line 20", and 98-check.mjs rows --close, still at exit 1, now names PreBuildSnapshot.test.ts's titles first (12 differences; carried to the reconcile, not fixed here)
- earlier: refactor(99-09): build every pre-build store with one idle store 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35 differs, beside the twelve of the test commit, which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/model/ExternalStore.test.ts: differs from its base text at line 8", and 98-check.mjs rows --close, still at exit 1, now names ExternalStore.test.ts's base title makeExternalStore first (13 differences; carried to the reconcile, not fixed here)
- earlier: fix(99-09): a pre-build snapshot is the built feed's own value 8ee4d44cd8a7e844a88c43fcf9cdf97dd551ef2b adds no difference: it carries the thirteen of the refactor commit (carried to the reconcile, not fixed here)

### revert-99a: 99a reverts alone
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99a
- said: revert: 99a: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, devtools tests and typecheck green

### revert-99b-after-99a: 99b reverts alone with 99a landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99b
- said: revert: 99b: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

### revert-99c-after-99a: 99c reverts alone with 99a landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99c
- said: revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

## Plan 10

### restart-label: the two restart labels swapped fail the notices' characterisation
- edit: TimelineNotice.tsx and DiagnosticsNotice.tsx: RESTART_LABEL swapped, the timeline's "Restart diagnostics" and the diagnostics' "Restart timeline"
- command: pnpm exec vitest run --project devtools packages/devtools/test/react/StopNotices.characterisation.test.tsx
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 8 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/react/StopNotices.characterisation.test.tsx > the diagnostics notice as it renders > a sampled stop with an empty reason renders the alert with the sampled body and Restart, and no reason block
AssertionError: expected [ { tag: 'div', …(7) }, …(3) ] to deeply equal [ { role: 'status', …(7) }, …(3) ]
```
- result: seen failing

### sampled-ignored: a diagnostics stop body that ignores sampled fails the notices' characterisation
- edit: DiagnosticsNotice.tsx: the stop body is always STOPPED_BODY_SAMPLED, whatever the stop's sampled
- command: pnpm exec vitest run --project devtools packages/devtools/test/react/StopNotices.characterisation.test.tsx
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/react/StopNotices.characterisation.test.tsx > the diagnostics notice as it renders > an unsampled stop with an empty reason renders the alert with the unsampled body and Restart, and no reason block
AssertionError: expected [ { tag: 'div', …(7) }, …(3) ] to deeply equal [ { role: 'status', …(7) }, …(3) ]
```
- result: seen failing

### focus-swapped: the two focus targets swapped fail the notices' characterisation
- edit: StoppedBox.tsx: FEEDS' focus targets swapped, diagnostics to [data-testid='qadi-dock-body'] and timeline to [data-diagnostics-status]
- command: pnpm exec vitest run --project devtools packages/devtools/test/react/StopNotices.characterisation.test.tsx
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/react/StopNotices.characterisation.test.tsx > the diagnostics notice as it renders > Restart puts focus on the screen root that carries the diagnostics status
AssertionError: expected null to equal 'Stopped'
```
- result: seen failing

- circular: test(99-10): pin every string, test id, focus target and role of both stop notices 4c2192518882d00d023caf7c061c7ef1a002eb83 244 files, no cycle

- circular: refactor(99-10): state each stopped feed's copy in its row of the box's table fe2938b06454e9c235b5ab454cf51b75b18679e7 244 files, no cycle

### third-feed: a third stopped feed with no row is a compile error on FEEDS (TS2741), and on StatusOf (TS2536)
- edit: StoppedBox.tsx: StoppedFeed gains a third member "lens", with no row in FEEDS and no entry in StatusOf
- command: pnpm exec tsc -b tsconfig.json
- exit: 2
```
packages/devtools/src/react/StoppedBox.tsx(58,46): error TS2536: Type 'K' cannot be used to index type 'StatusOf'.
packages/devtools/src/react/StoppedBox.tsx(90,7): error TS2741: Property 'lens' is missing in type '{ diagnostics: { hooks: string; focusTarget: string; lead: string; body: (stop: { readonly _tag: "Stopped"; readonly reason: string; readonly sampled: boolean; }) => "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating." | "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock."; reasonLabel: string; restartLabel: string; sampled: (stop: { readonly _tag: "Stopped"; readonly reason: string; readonly sampled: boolean; }) => boolean; }; timeline: { hooks: string; focusTarget: string; lead: string; body: () => string; reasonLabel: string; restartLabel: string; sampled: () => undefined; }; }' but required in type '{ readonly diagnostics: StoppedFacts<{ readonly _tag: "Stopped"; readonly reason: string; readonly sampled: boolean; }>; readonly lens: StoppedFacts<never>; readonly timeline: StoppedFacts<{ readonly _tag: "Stopped"; readonly reason: string; }>; }'.
packages/devtools/src/react/StoppedBox.tsx(115,36): error TS2536: Type 'K' cannot be used to index type 'StatusOf'.
```
- result: seen failing

### copy-left: a stop string re-declared in TimelineNotice.tsx fails the copy judge
- edit: TimelineNotice.tsx: const RESTART_LABEL = "Restart timeline" declared again above the props type
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs copy
- exit: 1
```
copy: packages/devtools/src/react/TimelineNotice.tsx still holds the stop copy "Restart timeline"
```
- result: seen failing

- earlier: test(99-10): pin every string, test id, focus target and role of both stop notices 4c2192518882d00d023caf7c061c7ef1a002eb83 adds no difference: it carries the thirteen of the 99-09 commits (the 91 reasons for ExternalStore.test.ts at line 8, useSimulationSession.test.tsx at line 20, DeveloperSignals.test.ts at line 3, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8, DeveloperSignalReporters.test.tsx and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1; carried to the reconcile, not fixed here)
- earlier: refactor(99-10): state each stopped feed's copy in its row of the box's table fe2938b06454e9c235b5ab454cf51b75b18679e7 differs, beside the thirteen of the test commit, which it carries: 87-pinned-check.mjs gains the unexpected reason "packages/devtools/test/react/Simulator.broke.test.tsx: differs from the commit that added it at line 25" and 91-pinned-check.mjs --all-applied gains "packages/devtools/test/react/Simulator.broke.test.tsx: differs from its base text at line 25"; 98-check.mjs rows --close, still at exit 1, still names ExternalStore.test.ts's base title makeExternalStore first (15 differences; carried to the reconcile, not fixed here)

### revert-99d: 99d reverts alone
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99d
- said: revert: 99d: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, devtools tests and typecheck green

### revert-99a-after-99d: 99a reverts alone with 99d landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99a
- said: revert: 99a: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, devtools tests and typecheck green

### revert-99b-after-99d: 99b reverts alone with 99d landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99b
- said: revert: 99b: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

### revert-99c-after-99d: 99c reverts alone with 99d landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99c
- said: revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

## Plan 11

- circular: test(99-11): pin the members each fixture judgement asks with 7af982391e770aad8fa9601913700236ba09f73f 244 files, no cycle

### members-red: every members pin fails on the base
- command: node scripts/run-tstyche.mjs packages/core/test/FixtureJudgementMembers.tst.ts
- selected: 1, failed: 1
- exit: 1
```
run-tstyche: pass 1 of 2, tstyche.json (tsconfig.tstyche.json, floatingEffect off), skipping "under tsconfig.test.json"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd99/red-11
uses TypeScript 6.0.3 with ./tsconfig.tstyche.json
```
- result: seen failing

- circular: refactor(99-11): ask each port with the leaf members the judgement read fa4f4053b1d6236ca46e94bd2f95310cd10b165e 244 files, no cycle

### scope-dropped: the acted judgement's guarded read without scope fails to compile at the ask
- edit: DecisionHistory.ts: actedOutcomeFromEvents' Result.all reads event alone, its scope readGuarded removed
- command: pnpm exec tsc -b tsconfig.json
- exit: 2
```
packages/core/src/DecisionHistory.ts(465,69): error TS2741: Property 'scope' is missing in type '{ event: string & Brand<"EventName">; }' but required in type 'Pick<{ readonly _tag: "HasActed"; readonly event: string & Brand<"EventName">; readonly scope: "Any" | "Resource"; readonly fields?: readonly string[] | undefined; } | { readonly _tag: "HasNotActed"; readonly event: string & Brand<"EventName">; readonly scope: "Any" | "Resource"; readonly fields?: readonly string[] | undefined; }, "event" | "scope">'.
packages/core/src/DecisionHistory.ts(467,52): error TS2741: Property 'scope' is missing in type '{ event: string & Brand<"EventName">; }' but required in type 'Pick<{ readonly _tag: "HasActed"; readonly event: string & Brand<"EventName">; readonly scope: "Any" | "Resource"; readonly fields?: readonly string[] | undefined; } | { readonly _tag: "HasNotActed"; readonly event: string & Brand<"EventName">; readonly scope: "Any" | "Resource"; readonly fields?: readonly string[] | undefined; }, "event" | "scope">'.
packages/core/src/DecisionHistory.ts(474,30): error TS2769: No overload matches this call.
```
- result: seen failing

### fields-read: an acted ask that reads fields fails to compile against the Pick
- edit: DecisionHistory.ts: askedActed's event reads leaf.fields first, leaf.fields === undefined ? leaf.event : leaf.event
- command: pnpm exec tsc -b tsconfig.json
- exit: 2
```
packages/core/src/DecisionHistory.ts(210,17): error TS2339: Property 'fields' does not exist on type 'Pick<{ readonly _tag: "HasActed"; readonly event: string & Brand<"EventName">; readonly scope: "Any" | "Resource"; readonly fields?: readonly string[] | undefined; } | { readonly _tag: "HasNotActed"; readonly event: string & Brand<"EventName">; readonly scope: "Any" | "Resource"; readonly fields?: readonly string[] | undefined; }, "event" | "scope">'.
```
- result: seen failing

- earlier: test(99-11): pin the members each fixture judgement asks with 7af982391e770aad8fa9601913700236ba09f73f differs, beside the fifteen of the 99-10 commits, which it carries: 98-check.mjs rows --close, still at exit 1, now names first the title FixtureJudgementMembers.tst.ts gained, "the members each fixture judgement asks with", which 98-ROWS.md does not list (15 differences; carried to the reconcile, not fixed here)
- earlier: refactor(99-11): ask each port with the leaf members the judgement read fa4f4053b1d6236ca46e94bd2f95310cd10b165e adds no difference: it carries the fifteen of the test commit; every Phase 97 and Phase 98 run that reads DecisionHistory.ts, SignatureHistory.ts or SignatureMatch.ts matches the row the move predicts (carried to the reconcile, not fixed here)

### revert-99e: 99e reverts alone
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99e
- said: revert: 99e: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, core tests and typecheck green

### revert-99d-after-99e: 99d reverts alone with 99e landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99d
- said: revert: 99d: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, devtools tests and typecheck green

### revert-99a-after-99e: 99a reverts alone with 99e landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99a
- said: revert: 99a: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, devtools tests and typecheck green

### revert-99b-after-99e: 99b reverts alone with 99e landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99b
- said: revert: 99b: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

### revert-99c-after-99e: 99c reverts alone with 99e landed
- command: node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs revert --subplan 99c
- said: revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green
- result: reverted, react tests and typecheck green

- circular: fix(99): state that the fixture asks refuse a whole leaf written inline 336c0eed0a0f2c03fc2024ef2cbf29deefe83e65 244 files, no cycle

- circular: fix(99): freeze the snapshots every devtools store starts from 35d733905bec971ddda03e71219553252a518006 244 files, no cycle

- circular: fix(99): say that the built diagnostics feed publishes the Starting constant 3fccf5b2f4340fb8afad034a7ccf3a6003c9766c 244 files, no cycle

- circular: fix(99): say the shared empty timeline is where a store with no capacity starts 78a72f7e2440e7225f041002346ccb3405732a2b 244 files, no cycle

- circular: fix(99): place the compile error of an ask's unguarded read where it lands 2562040b2141fb916a9436fa9dc9a5bcb7fd4196 244 files, no cycle

- circular: fix(99): say what the stopped box's row type pins and what the test pins 77dde3952e3077733e7ac6784f138cae113f506d 244 files, no cycle

- circular: fix(99): make each guarded read of a judgement carry every member its ask reads c07ac9200a985ff2249846f4c7b51c6144d3aef8 244 files, no cycle

- circular: fix(99): freeze every shared devtools snapshot with every value it holds 2c0f22ea6d9680c0fe5f2c3185c3b248e204a64d 244 files, no cycle

- circular: fix(99): name the lead among the stop row's plain strings 8b93bf1bf47421271705d4b9c65ea8e38654c745 244 files, no cycle

- circular: fix(99): say the stop type holds only the diagnostics row's body and sampled to its row 36b87add96ce6f8906403c26e92f794445be5839 244 files, no cycle
