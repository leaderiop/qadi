---
phase: QD-99-the-review-s-small-finds
plan: 06
subsystem: testing
tags: [earlier-checks, ledger, moves, seen-failing, scratch-variants]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "the commit table of 99-01-PLAN.md, 99-check.mjs's scratch, variant, evidence and commit modes (99-03, 99-04), and the ## Plan 05 evidence shape"
provides:
  - "99-earlier-checks.mjs: 156 runs of the Phase 85 to 98 checks, a ledger row for each measured at phase_base, and 56 MOVES rows keyed on 12 exact table subjects"
  - "99-RED-EVIDENCE.md ## Plan 06: five blocks showing the earlier checks failing on scratch variants (ledger-line, ledger-exit, copy-missing, move-unknown, move-unpredicted)"
affects: [99-07, 99-08, 99-09, 99-10, 99-11, 99-12, 99-13, 99-15]
requirements-addressed: [FINDS-05, WX-06]

actuals:
  tokens: 50400
  tasks: 3
  commits: 2
plan_head_before: 9876b011796c7d1e6c99efd2d790cab15794e64e
plan_head_after: 27a5ba79cba3a4cd7246e6765ee5e02029748b07

tech-stack:
  added: []
  patterns:
    - "Phase 98's scripts are added as runs beside 98-earlier-checks.mjs's own runs, in the tree98 clone. 98 is AT_HOME, so its own directory is read from a git clone of the commit, not from the working tree"
    - "The moves that add one reason per changed file are generated from one CHANGES table: for each code commit, the files of its table row that an earlier run holds. perFile and perHeld derive the per-run rows from it, so a file's reason is added once, under the first commit that changes it"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs
    - .planning/phases/QD-99-the-review-s-small-finds/99-06-SUMMARY.md
  modified:
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

decisions:
  - "The records commits of plan 13 (the decision, the amended-decision notes, the behaviours and invariants) are not keyed in MOVES. The number of notes and restated passages they write comes from the sweep plan 13 runs, so any row written now would be a guess. Plan 15's reconcile reads them from the landed commits"
  - "The 98 typing run is `typing --variant packages/core/test/PortAccess.tst.ts`, which is what 98's close ran. The plan's `typing --held` fails at the base for a reason unrelated to this phase"
  - "A hash a script prints in fewer than ten digits (98-check.mjs unchanged prints eight) is stated as `<text>` in the reason, not `<sha>`"
---

# Phase 99 Plan 06: The earlier-phase checks Summary

`99-earlier-checks.mjs` makes 156 runs of the Phase 85 to 98 checks. Each run is held to a ledger row measured at phase_base. 56 moves predict what this phase's twelve code and changeset commits do to those rows. Each move is keyed on the exact subject in the table of 99-01-PLAN.md and was predicted by reading the mode's code. The checks match at HEAD, match on a second clone of phase_base, and fail on all five planted variants.

## The runs

- **At HEAD (main tree):** `earlier-checks: 156 runs, all match their rows`, exit 0. No code commit from the table exists yet, so no move applies.
- **`--self-test`:** `self-test: 38 passed`. oxlint is clean.
- **Rehearsal:** the committed script was copied into `99-check.mjs scratch earlier-rehearsal --clone 90292c45`, a second clone of phase_base, and run there with `QD99_MAIN_TREE` set. Result: `156 runs, all match their rows`, exit 0.
- **The correction row did not fire.** The rehearsal falsified no row, so `chore(99-06): correct the earlier-phase ledger the rehearsal falsified` has no commit.
- **Commit judges:** both commits pass `99-check.mjs commit`.

## The Phase 98 rows measured (17)

At phase_base, every Phase 98 row exits 0:

- `base`
- `unchanged`: 268 files of 32 paths, 12 files with an allowance, 7 with none
- `net-held`: 269 test files
- `rows --close`: 682 base titles of 16 files
- `shape`: the keyed stage
- `names`
- `typing --variant packages/core/test/PortAccess.tst.ts`
- `records --close`: the lands branch
- `evidence --plan 05`, `--plan 06`, `--plan 09`, `--plan 10`, `--plan 12` and `--plan 14`
- `--self-test` of `98-check.mjs` (805), `98-mutation.mjs` (232) and `98-earlier-checks.mjs` (78)

## The MOVES rows (56)

Short names for the subjects are the `SUBJECT` keys. The script carries the full table subject for each.

**85-check.mjs no-react-in-model**

| Commit | What changes in HydrationView.ts | Effect on the row |
| --- | --- | --- |
| idleStore | imports `./ExternalStore.ts`, which is outside `VIEW_IMPORTS`, and adds `export const unwiredHydration`, a const that `kindOf` reads as "other" | 0 to 1, two reasons |
| snapshotIdentity | `const UNWIRED` and `const PENDING` | two more reasons |

**86-pinned-check.mjs**

Each of these test files was unchanged at 41c53c65. Once a commit edits it, the run adds `is reported as M against its base, not unchanged`.

| Commit | Files |
| --- | --- |
| resolutionColumn | `DeveloperSignals.test.ts` |
| vocabulary | `DeveloperSignals.tst.ts`, `SeededQuestion.test.ts` |

**87-pinned-check.mjs and 88-pinned-check.mjs**

Each adds `differs from its base text at line <n>` for:

| Commit | File |
| --- | --- |
| snapshotRows | `useSimulationSession.test.tsx` |
| idleStore | `model/ExternalStore.test.ts` |

**90-pinned-check.mjs, with and without `--all-applied`**

The same two files as 87 and 88, plus `Simulator.broke.test.tsx` from stopCopy.

**91-pinned-check.mjs**

The held-text lines for the three react tests and the three devtools tests above, plus earlier-held lines for files Phase 86 holds:

| Commit | Files | Which fold may change them |
| --- | --- | --- |
| timingRows | `DeveloperSignalReporters.test.tsx` | only the gate fold |
| vocabulary | `Hydration.test.ts`, `Hydration.tst.ts`, `HydrationCounts.test.ts`, `HydrationPayload.test.ts`, `UntrustedSeams.test.ts` | only the hydration fold |

**93-check.mjs shape**

The row goes from 0 to 1.

| Commit | Change to SeededQuestion.ts | Reasons |
| --- | --- | --- |
| vocabulary | loses its `HydrationMismatchReporter` import from `./DeveloperSignals.ts` | one "lost a line" |
| seedLookup | gains the `HydrationSeedLookup` doc line, type line and a blank line | three "gained a line" |

**93-check.mjs records and 94-check.mjs records**

vocabulary adds `spec/overview.md gained 2 Change History entries since phase_base, not one: 1.151, 1.150`.

**95-check.mjs**

- **net-held** goes from 0 to 1, with `differs from phase_base (M)` for the three devtools tests above.
- **comments** gets new passing lines. With snapshotRows or noticeRows alone, it reads `218 files`. With both, a move keyed on both subjects sets it to `219 files`.

**96-check.mjs**

| Run | Commit | Effect |
| --- | --- | --- |
| unchanged | resolutionColumn | reasons for `DeveloperSignals.ts` and `HydrationEngine.ts`. GateWriter.ts is excepted |
| unchanged | vocabulary | reasons for the five react source files the commit changes |
| net-held | timingRows, resolutionColumn, vocabulary, seedLookup | goes from 0 to 1, with 15 react tests reported as `(M)` |
| comments | vocabularyPins | `90 files` |
| records | vocabulary | the overview line with two entries, and `moves its Revision from 1.149 to 1.151, not by one step` |
| changesets | changesets | drops `5 changesets …` and adds `8 changesets …`, plus three `is not .changeset/react-gate-kind-facts-beside-gate-kind.md` |

**97-check.mjs**

| Run | Commit | Effect |
| --- | --- | --- |
| unchanged | resolutionColumn, vocabulary, idleStore, snapshotIdentity, stopCopy | one `differs from phase_base` for each react and devtools source file (18 in all). The three core files of the members commit are among 97's `EDITED_SRC`, so they add no reason |
| net-held | snapshotRows, idleStore, stopCopy | the three devtools tests |
| records --close | vocabulary | the same two overview reasons as 96 |

**98-check.mjs**

- **unchanged** goes from 0 to 1. The resolutionColumn, vocabulary, idleStore, snapshotIdentity and stopCopy commits add the same 18 source files, none of which has an allowance. The members commit adds three more reasons: `SignatureMatch.ts differs from phase_base`, and `DecisionHistory.ts` / `SignatureHistory.ts is changed by <text> refactor(99-11): …, which may not change it`.
- **records --close** goes from 0 to 1. The changesets commit adds three `is a changeset added since phase_base besides the two the phase adds` (from `judgeChangesets`).

## Predicted non-moves, with why

Each of these modes reads a file that a 99 code commit edits, but its output is predicted not to change.

**Phase 85**

- `three-predicates`: hydrationView still tests the field before unsampled, and DockModel.ts is not edited.
- `panel-decides-nothing`: no forbidden name or token is added, the `Match.type<HydrationView>` stays exhaustive, and the panel still calls `useStoreSnapshot(hydration ?? unwiredHydration)`.
- `frame-reads-status`: it reads only the dock and `useStoreSnapshot.ts`, and `useSyncExternalStore` is not added.
- `records`: the pinned-by tests it names are not edited.

**Phases 86, 87 and 88**

- `records` (86, 87, 88): the pinned-by tests they name are not edited, and titles are held.
- 87 `feeds-supply-only-engine`: the counts of `makeStatedRun` and `makeConfigure` and the banned names do not change.
- 87 `simulator-pre`: StoppedBox keeps its `reasonStyle` import.
- 87 `onfailure-gone`, `session-stop`, `built-feeds-once`: the names they count are not touched.
- 88 pinned check on `Simulator.broke.test.tsx`: the stopCopy edit sits inside the region the file declares free, "imports-and-golden-note". Risk: an import placed between held lines would move it.
- 88 `box-keys-itself`: the key, the alert and the record stay.
- 88 `ledger-module`: only the box and the hook import StopLedger, and no module-scope `let` is added.

**Phases 89 to 92**

- 89: the audit package is untouched.
- 90 `scoped-route`: reads `PortAccess.ts`, which is not edited.
- 91 `barrels` and `rule`: the vocabulary commit adds names to the existing group for `./HydrationEvent.ts` in the react index, and the rule's files are not edited. This is the least certain non-move, because a name moved between groups could move the barrel row.
- 92 `shape`: reads the devtools source for tokens this phase does not write, plus `Gates.ts` and `DockModel.ts`, which are not edited.
- 92 `gatesfeed-body-held`, `golden-held`, `pins`, `records`: GatesFeed, the join golden and the negative pins are not touched.

**Phase 93**

- `plan-golden-held`: the vocabulary commit edits only `HydrationPlan.test.ts`'s import line.
- `seam`: only `emitHydration` is read on HydrationEvent.
- `stryker` and `export-only`: they read historical commits.

**Phases 94 and 95**

- 94 `shape`, `comments`, `stryker`, `foreign-held`: they read the audit package only.
- 95 `shape`: risk is a HAND_PAIR-style comparison added in the snapshotIdentity commit's build.
- 95 `stryker` and `base-pins-held`: no held file is edited.

**Phase 96**

- `shape`: GateWriter.ts is edited only in a comment, and the index names no `KIND_FACTS`.
- `rule`, `rows`, `base-pins-held`, `literals`, `stryker`, `proof`, `base`, `evidence`: none of them reads an edited file's moved text.

**Phase 97**

- `shape`: `shapeMatch` needs SignatureMatch.ts's first parameter text to include `HasSignature`. A `Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, …>` includes it, and the imports stay type-only from `./Policy.ts` and `./Signature.ts`.
- `rule`, `base-pins-held`, `rows --close`, `base`, `evidence`: no edited file is read.

**Phase 98**

- `shape`, `names`, `typing`, `net-held`, `rows --close`, `base`, `evidence`: the members commit keeps the keyed stage, the names and the PortAccess pins. No core, http or feature test is edited.
- `records --close` amendments: overview gains one entry since 1e791b03.

**Every `--self-test`:** they read planted texts.

## Deviations from Plan

1. **[Rule 3 - Blocking] The 98 typing run.** `typing --held` fails at the base, so the ledger runs `typing --variant packages/core/test/PortAccess.tst.ts`, as 98's close did. Files: `99-earlier-checks.mjs`. Commit: 6d55f1cc.
2. **[Rule 3 - Blocking] Where the copy-missing plant goes.** The first copy-missing plant removed `98-ROWS.md` from the variant's working tree. The run passed, because Phase 98 runs at home in a git clone of the commit and so never sees an uncommitted removal. The variant tool refused that run and recorded nothing. The plant was moved to `95-01-PLAN.md`, which Phase 95 copies from the working tree, and it was refused there (`the p95 copy lacks 95-01-PLAN.md`). No defect in the script.
3. **The move-unpredicted plant used `--no-verify`.** It was a commit inside a scratch variant clone, not the main tree. Every main-tree commit ran its hooks.

## Self-Check: PASSED

- `.planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs`: FOUND
- `.planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md`, `## Plan 06` with five blocks: FOUND (the `evidence --plan 06` command passes)
- `6d55f1cc chore(99-06): add the earlier-phase checks`: FOUND
- `27a5ba79 docs(99-06): record the earlier-phase checks seen failing`: FOUND
- `scratch-clean --check`: passes
