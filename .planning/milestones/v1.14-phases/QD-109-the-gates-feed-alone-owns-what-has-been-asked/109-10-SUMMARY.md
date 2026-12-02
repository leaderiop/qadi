---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 10
subsystem: spec
tags: [spec, behaviours, invariants, traceability, overview, ccr]
requires: ["109-09"]
provides:
  - "BEH-QD-848..852 and INV-QD-451..452, each with REQUIREMENT, source and tests"
  - "BEH-QD-583, 617, 618, 619, 699, 700, 735, 754, 796, 797, 798, 799 and 465, and INV-QD-343, 357, 358, 429 and 430, restated with dated 2026-12-01 notes"
  - "Traceability rows for the new and restated entries and for the moved and new test files; overview rows for eleven props, nine inputs, the supplied list and the questions' own cadence"
  - "The CCR-QD-502 row completed: every file's final revision, `Unused: none`"
affects: [109-11, 109-12]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: 4d9f94c304fb4f580fa635707e00cdcefb17390c
plan_head_after: 77adb00ce16c75d92203edac1a0f667b5becdf0a
commits: 2
actuals:
  tokens: 60000
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["a restatement adds a dated note quoting what the entry used to say, and history is never rewritten"]
key-files:
  created: []
  modified:
    - spec/behaviors/28-devtools-screens.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/overview.md
    - spec/README.md
    - spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md
key-decisions:
  - "BEH-QD-797 and 798, 619, 754, 699 and 700 were restated beyond the plan's list (617, 798, 799), because each described the poll's flag, the three-reading join or the join key as current"
  - "Five headings were retitled (BEH-QD-617, 619, 754, 799 and INV-QD-429) and every link to the old anchors was updated, including one in ADR-QD-196"
  - "Nothing reserved went unused: BEH-QD-848..852 and INV-QD-451..452 are all written"
requirements-completed: []
duration: 70min
completed: 2026-12-01
---

# Phase 109 Plan 10: The spec states what the code does Summary

The spec now says the gates feed alone owns what has been asked: five new behaviours and two invariants, every entry that named the poll's flag or the crossed interval restated with a dated note, and traceability, overview and the CCR row to match.

## Commits

- `b1f12e4f` docs(109-10): BEH-QD-848 to 852 and INV-QD-451 and 452, and the entries that named the poll's flag restated (task 1)
- `77adb00c` docs(109-10): the behaviours, invariants and traceability of the questions' single owner (task 2)

`plan_head_before` is `4d9f94c3`, the HEAD before this plan's first commit.

## What changed

- **New behaviours** (`28-devtools-screens.md`, Rev 1.88): BEH-QD-848 (the join takes the snapshot alone), 849 (a supplied list wins in the feed; the thunk is neither read nor ticked; the identity memo), 850 (`questionsIntervalMillis`, `DEFAULT_QUESTIONS_INTERVAL_MILLIS`), 851 (a starting or unsampled-stopped poll hides nothing; no source is `Absent`), 852 (a poll status change publishes nothing to the questions store). Each names its real test titles.
- **New invariants** (`invariants.md`, Rev 1.267): INV-QD-451 (the view is a function of the feed's snapshot alone) and INV-QD-452 (no thunk call and no tick while a list is held).
- **Restated, each with `> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).**`**: BEH-QD-583 (the `QuestionsView` fence loses `Unsampled`; the `Absent` and quiet-recompute requirements), 617 (retitled "...read on their own cadence"), 618 (J4's title), 619 (retitled "...joins the gates feed's snapshot, and reads no host code"), 699 and 700, 735 (nine inputs, `feedInputsOf`, CR22's counts: the questions store hears 1 either way, CR24, the new pin title, eleven props), 465 (a note: eight inputs are nine), 754 (retitled, the supplied reading's questions reach the gates feed), 796 (48 cells), 797 (the order is decided in the feed and the join), 798 (the flip moves nothing, supplied or not), 799 (retitled "The questions store's key is the gates feed's snapshot"); INV-QD-343, 357, 358, 429 (retitled "...cannot carry a supplied list beside the feed's snapshot..."), 430.
- **Traceability** (Rev 1.383): rows for BEH-QD-848..852 and INV-QD-451..452, the `28 — The Devtools Screens` range, the restated rows' source and test cells, and rows for the new `GatesFeed.supplied.test.ts` and `DockModel.questions.test.ts` plus the moved `GatesFeed`, `ConfigureRule`, `DockModel`, `Gates`, `Gates.join.characterisation` and `QuestionsPanel.feed.characterisation` rows. No row names `joinSourcesOf`.
- **Overview** (Rev 1.161): the `DiagnosticsReading`, `makeGatesFeed`/`GatesFeedInputs` and `DevtoolsDock`/`DevtoolsDockProps` rows (eleven optional props, nine inputs).
- **README** (Rev 1.479): the CCR-QD-502 row has each file's final revision and `Unused: none`; its "Rev completed at close" and "none so far" placeholders are gone.

## Verification

`pnpm spec:verify:strict` (PASS 21, FAIL 0), `node scripts/check-api-surface.mjs` (949 exports), `pnpm spec:claims` (8 claims), `pnpm spec:gates` (27 steps, 205 references), `pnpm spec:examples` (126 blocks compile) and `node scripts/spec-revise.mjs --check` pass, each run alone with `< /dev/null`, after the second commit. Task 1's own check (no `Unsampled: {}` or `joinSourcesOf(` in `spec/behaviors`) prints 0; `eleven optional props` appears once in the overview; every new id has a traceability row. Each commit ends with the single `Co-Authored-By: Claude Opus 5.5` trailer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] More entries described the deleted join as current than the plan listed**
- **Found during:** Task 1 (a grep for `Unsampled`, the flag and the poll's status across the behaviour doc)
- **Issue:** BEH-QD-619 ("joins three readings"), 699 and 700 (the store's key), 754 (the supplied reading's questions "reach the dock's join"), 796 and 797 (the 96-cell golden, `Unsampled`) and 735's CR22 counts (questions heard 2 and 3, now 1) stated the old design.
- **Fix:** each restated in place with a dated note quoting what it said; 619, 754 and 799 retitled; every link updated (`git grep` of each old slug is empty).
- **Files modified:** spec/behaviors/28-devtools-screens.md, spec/invariants.md, spec/traceability.md, spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md (one anchor link)
- **Commit:** b1f12e4f, 77adb00c

**2. [Rule 3 - Blocking] The ADR rows named the deleted function**
- **Found during:** Task 2 (the plan's check that `joinSourcesOf` appears 0 times in `traceability.md`: 2)
- **Issue:** the ADR-QD-205 row described `joinSourcesOf` as current, and the ADR-QD-222 row written in plan 109-09 named it as deleted.
- **Fix:** the ADR-QD-205 row now says it was amended by ADR-QD-222; the ADR-QD-222 row says "the join's two-member input and its fold of the poll's flag" in place of the names. Its INV-QD-429 link moved to the new slug.
- **Files modified:** spec/traceability.md
- **Commit:** 77adb00c

**3. [Judgement] The 2026-11-24 "eight inputs" note under BEH-QD-465 was left as written**
- A rewrite would change a dated note, which the plan forbids. A new dated note gives the nine, and the requirement text in BEH-QD-735 that was current now reads nine.

## Not changed, for the verifier

- `apps/website/src/content/docs/docs/reference/upgrading.md` line 1331 still says "the dock model's eight inputs": it describes a past upgrade's table and belongs to plan 109-08's files, so it was left. Plan 109-12 may decide.
- Task 1's commit leaves two traceability anchors stale until task 2's commit lands (the tree is green after it).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- FOUND: `## BEH-QD-848:` to `## BEH-QD-852:` in spec/behaviors/28-devtools-screens.md, `## INV-QD-451:` and `## INV-QD-452:` in spec/invariants.md
- FOUND: b1f12e4f and 77adb00c (ancestors of HEAD)
