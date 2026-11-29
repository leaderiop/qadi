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
