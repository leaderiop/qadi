# Phase 99 — Measures after the review

The plan-14/15 records stay as they were measured: `99-mutation-close.json` at `e7655cac` (recorded in `3c996ab6`) and
`99-coverage-close.json` at `686bdfd9` (recorded in `f25738f2`). Both predate the 12 review fixes (`336c0eed` to `36b87add`).
Those fixes changed the runtime lines of four measured files:
- `DiagnosticsFeed.ts`: `35d73390` freezes `diagnosticsStarting`, and `2c0f22ea` freezes its status and `diagnosticsOff` with
  its status.
- `TimelineStore.ts`: `35d73390` freezes `EMPTY_AT_DEFAULT_BOUND` and its `entries`, in two module-scope statements.
- `TimelineFeed.ts`: `2c0f22ea` freezes `READING`.
- `HydrationView.ts`: `2c0f22ea` freezes `UNWIRED` and `PENDING`, in two module-scope statements.

They also changed comments in `DiagnosticsFeed.ts` (`3fccf5b2`) and `TimelineStore.ts` (`78a72f7e`), and comments and one
`satisfies` clause in `DecisionHistory.ts` and `SignatureHistory.ts` (`336c0eed`, `2562040b`, `c07ac920`). A `satisfies` clause
is erased when the file compiles, so it adds no runtime line. The fixes also changed tests of this phase: `SharedSnapshot.test.ts`
is new (`35d73390`, `2c0f22ea`), and `FixtureJudgementMembers.tst.ts` gained pins (`336c0eed`, `2562040b`, `c07ac920`).

`99-mutation.mjs landed close` allows exactly one close commit. What follows is the same measures re-taken at `11b19396`, whose
`packages/` tree is `36b87add`'s. The runs used the records' own invocations, one at a time, with nothing else of this phase
running (2026-11-30). They are evidence beside the records, and no judge reads them as a record.

## Mutation

The runs were `node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs run close <pkg> <group>`, for `react`,
`devtools` and `core`, each `normal` then `static`. Each ran in a scratch clone of `11b19396` under `$TMPDIR/qd99`, with the
package's committed configuration spread and `mutate` set to its measured files. `record` was not run, and no `99-*.json` was
touched. Each cell reads detected/valid. Base is `99-mutation-base.json`, close is `99-mutation-close.json`, and after is this run.

`normal` group (`ignoreStatic: true`):

| Package | File | Base | Close | After | Killed | Survived | No coverage | Timeout | Ignored |
|---------|------|------|-------|-------|--------|----------|-------------|---------|---------|
| react | `HydrationEvent.ts` | 37/37 | 37/37 | 37/37 | 36 | 0 | 0 | 1 | 10 |
| react | `HydrationEngine.ts` | 126/126 | 126/126 | 126/126 | 126 | 0 | 0 | 0 | 43 |
| devtools | `DiagnosticsFeed.ts` | 44/44 | 51/51 | 51/51 | 51 | 0 | 0 | 0 | 12 |
| devtools | `TimelineFeed.ts` | 24/24 | 24/24 | 24/24 | 24 | 0 | 0 | 0 | 7 |
| devtools | `TimelineStore.ts` | 39/39 | 43/43 | 43/43 | 43 | 0 | 0 | 0 | 3 |
| devtools | `ExternalStore.ts` | 94/94 | 97/97 | 97/97 | 97 | 0 | 0 | 0 | 4 |
| devtools | `HydrationView.ts` | 41/41 | 41/41 | 41/41 | 41 | 0 | 0 | 0 | 2 |
| core | `DecisionHistory.ts` | 86/87 | 85/85 | 85/85 | 85 | 0 | 0 | 0 | 50 |
| core | `SignatureHistory.ts` | 123/125 | 122/123 | 122/123 | 122 | 1 | 0 | 0 | 39 |
| core | `SignatureMatch.ts` | 19/19 | 19/19 | 19/19 | 19 | 0 | 0 | 0 | 2 |

`static` group (`ignoreStatic: false`):

| Package | File | Base | Close | After | Killed | Survived | No coverage | Timeout | RuntimeError |
|---------|------|------|-------|-------|--------|----------|-------------|---------|--------------|
| react | `HydrationEvent.ts` | 47/47 | 47/47 | 47/47 | 46 | 0 | 0 | 1 | 0 |
| react | `HydrationEngine.ts` | 163/163 | 163/163 | 163/163 | 163 | 0 | 0 | 0 | 6 |
| devtools | `DiagnosticsFeed.ts` | 57/58 | 62/63 | 62/63 | 62 | 1 | 0 | 0 | 0 |
| devtools | `TimelineFeed.ts` | 33/35 | 30/31 | 30/31 | 30 | 1 | 0 | 0 | 0 |
| devtools | `TimelineStore.ts` | 40/40 | 44/44 | 46/46 | 46 | 0 | 0 | 0 | 0 |
| devtools | `ExternalStore.ts` | 97/97 | 101/101 | 101/101 | 101 | 0 | 0 | 0 | 0 |
| devtools | `HydrationView.ts` | 41/41 | 41/41 | 43/43 | 43 | 0 | 0 | 0 | 0 |
| core | `DecisionHistory.ts` | 132/133 | 131/131 | 131/131 | 131 | 0 | 0 | 0 | 4 |
| core | `SignatureHistory.ts` | 158/160 | 157/158 | 157/158 | 157 | 1 | 0 | 0 | 4 |
| core | `SignatureMatch.ts` | 21/21 | 21/21 | 21/21 | 21 | 0 | 0 | 0 | 0 |

Every open mutant is one the close record holds. A review fix moved some of them to a new line number, and none is new:
- `HydrationEvent.ts:273`, the loop step `index += 1` → `index -= 1`. It is a Timeout in both groups, as at the base and the close.
- `SignatureHistory.ts:430`, the `resourceId` ternary → `false`. It is in both groups, at line 425 in the close, and
  `EQUIVALENT` names it. The close counts it as `122/122` and `157/157` against the carried floors.
- Two static mutants on span names, each StringLiteral → `""`. One is `DiagnosticsFeed.ts:174`, the
  `"qadi.devtools.makeDiagnosticsFeed"` span name, at line 162 in the close. The other is `TimelineFeed.ts:164`, the
  `"qadi.devtools.makeTimelineFeed"` span name, at line 161 in the close.

### The lines the review fixes added or changed

No Survived, NoCoverage or Timeout mutant sits on a line that a review fix added or changed. Those lines are
`git diff 256dab1f 36b87add` of each measured file. The normal group ignores six mutants on such lines, and the static group
reports every one of them Killed:

| File:line | Mutator | Normal | Static |
|-----------|---------|--------|--------|
| `DiagnosticsFeed.ts:76` | ObjectLiteral `{…}` → `{}` (`diagnosticsOff`) | Ignored | Killed |
| `DiagnosticsFeed.ts:88` | ObjectLiteral `{…}` → `{}` (`diagnosticsStarting`) | Ignored | Killed |
| `HydrationView.ts:114` | CallExpression `Object.freeze(UNWIRED)` → removed | Ignored | Killed |
| `HydrationView.ts:118` | CallExpression `Object.freeze(PENDING)` → removed | Ignored | Killed |
| `TimelineStore.ts:70` | CallExpression `Object.freeze(EMPTY_AT_DEFAULT_BOUND.entries)` → removed | Ignored | Killed |
| `TimelineStore.ts:71` | CallExpression `Object.freeze(EMPTY_AT_DEFAULT_BOUND)` → removed | Ignored | Killed |

The four freeze statements explain why the static valid count of `HydrationView.ts` (41 → 43) and `TimelineStore.ts` (44 → 46)
rises. Each adds one CallExpression mutant, and the static group kills each one.

### Files outside the measured set

- **`packages/devtools/src/model/Diagnostics.ts` has runtime lines.** `2c0f22ea` freezes `noDiagnostics`, its `wiring` and its
  `activity`, and `stryker.devtools.mjs` mutates `src/model/`, so it was measured. The run used a scratch configuration of the
  scorer's shape (the committed `stryker.devtools.mjs` spread, `mutate` set to this one file, `ignoreStatic` per group). It ran in
  scratch clones of `11b19396` and of `phase_base` (`90292c45`), for comparison, and no committed configuration was edited.

  | Group | `phase_base` | After | Killed | Survived | No coverage | Timeout | Ignored |
  |-------|--------------|-------|--------|----------|-------------|---------|---------|
  | normal | 32/32 | 32/32 | 32 | 0 | 0 | 0 | 6 |
  | static | 38/38 | 38/38 | 38 | 0 | 0 | 0 | 0 |

  Two of the six normal-group Ignored mutants sit on lines `2c0f22ea` changed: `Diagnostics.ts:92`, ObjectLiteral on
  `noDiagnostics`, and `Diagnostics.ts:94`, ArrayDeclaration on its `activity`. The static group kills both, and all six. No
  mutant of the file is open.
- **`packages/core/src/PortKey.ts` has no runtime line from the review.** `c07ac920` adds the type `GuardedMembers<M>` and its doc
  comment only, which are erased when the file compiles. Its runtime is unchanged, so it was not measured.
- **`packages/devtools/src/react/StoppedBox.tsx`** gained comments only (`77dde395`, `8b93bf1b`, `36b87add`). It is outside
  `stryker.devtools.mjs`'s `mutate`, which is `src/model/`.

## Coverage

The run was the scorer's own `coverage` mode, `node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs coverage
close --dir $TMPDIR/qd99/cov-after`. It ran in the main tree at `11b19396`, and its `--coverage.reportsDirectory` was under the
scratch directory. It wrote no record and exited 0. Its three commands are the record's own, path-filtered:
- `packages/core/test`: 95 files, 3246 tests passed.
- `packages/react/test`: 47 files, 739 tests passed.
- `packages/devtools/test`: 118 files, 2150 tests passed.

Each cell reads covered/total.

| Scope | Lines | Statements | Functions | Branches | Close record |
|-------|-------|------------|-----------|----------|--------------|
| core total (92 files) | 2908/2911 (99.89) | 3337/3349 (99.64) | 1383/1386 (99.78) | 1238/1258 (98.41) | 99.89 / 99.64 / 99.78 / 98.41 |
| `DecisionHistory.ts` | 64/64 | 66/66 | 39/39 | 11/12 | same |
| `SignatureHistory.ts` | 71/71 | 75/75 | 43/43 | 28/28 | same |
| `SignatureMatch.ts` | 5/5 | 5/5 | 3/3 | 7/7 | same |
| `PortKey.ts` (not in the record) | 83/83 | 108/108 | 32/32 | 54/54 | — |
| react total (19 files) | 603/606 (99.5) | 656/659 (99.54) | 226/229 (98.68) | 207/209 (99.04) | 99.5 / 99.54 / 98.68 / 99.04 |
| `HydrationEvent.ts`, `HydrationEngine.ts`, `DeveloperSignals.ts`, `GateWriter.ts`, `QadiAtoms.ts`, `SeededQuestion.ts`, `SeededDecision.ts` | | | | | each the same as its record |
| devtools total (73 files) | 2445/2449 (99.83) | 2774/2782 (99.71) | 1046/1051 (99.52) | 1464/1482 (98.78) | 99.83 / 99.71 / 99.52 / 98.78 |
| `DiagnosticsFeed.ts` | 40/40 | 43/43 | 18/18 | 14/14 | same |
| `TimelineFeed.ts` | 22/22 | 26/26 | 17/17 | 4/4 | same |
| `TimelineStore.ts` | 28/28 | 34/34 | 10/10 | 14/14 | 26/26, 32/32, 10/10, 14/14 |
| `ExternalStore.ts` | 57/57 | 67/67 | 23/23 | 25/25 | same |
| `HydrationView.ts` | 15/15 | 16/16 | 6/6 | 14/14 | 13/13, 14/14, 6/6, 14/14 |
| `Diagnostics.ts` (not in the record) | 24/24 | 27/27 | 9/9 | 22/22 | — |
| `QuestionsPanel.tsx`, `useSimulationSession.ts`, `StoppedBox.tsx`, `TimelineNotice.tsx`, `DiagnosticsNotice.tsx` | | | | | each the same as its record |

No score and no coverage fell after the review. The three package totals equal the close record. Each touched file's covered share
equals its record, and the two freeze statements each in `TimelineStore.ts` and `HydrationView.ts` are covered lines. Every
mutation row equals its close record, or rises where a freeze statement adds a killed mutant. Every open mutant is the close
record's, and none sits on a line a review fix added or changed. `Diagnostics.ts`, the one file outside the measured set that a
review fix gave runtime lines, closes clean in both groups and is fully covered.
