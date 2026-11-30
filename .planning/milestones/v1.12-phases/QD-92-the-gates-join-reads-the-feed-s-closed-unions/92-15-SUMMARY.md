---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 15
subsystem: testing
tags: [stryker, vitest-coverage, mutation-close, devtools]

requires:
  - phase: QD-92
    provides: the mutation and coverage bases of plan 01 and the rewritten join of plans 08 and 09
provides:
  - "92-mutation-close.json: the three model files scoring 1 each under the base's invocation"
  - "92-coverage-close.json: devtools coverage totals and the three touched files at the close"
  - "Gates.join.mutation.test.ts: the pin on joinSourcesOf's flag that the one new survivor needed"
affects: [QD-92 plan 16]

actuals:
  tokens: 14000
  tasks: 2
  commits: 3
plan_head_before: 25541118d4ab136804daa65aff00905beb545b66
plan_head_after: 154535f93282252efdb27fd67f5736473e104206

tech-stack:
  added: []
  patterns: ["a survivor invisible through the join (the join ignores the flag when questions are supplied) is killed by reading joinSourcesOf directly"]

key-files:
  created:
    - packages/devtools/test/model/Gates.join.mutation.test.ts
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-mutation-close.json
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-coverage-close.json
  modified:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-mutation.mjs
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "The eight static mutants of the join's two matcher tables are allowed through EXAMINED, after running Gates.ts with ignoreStatic: false and seeing all ninety of its mutants Killed; none went through EQUIVALENT or STATIC_PROVEN"

requirements-completed: []

duration: 10min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 15: Mutation and coverage close Summary

**The three touched model files close at a mutation score of 1 each (Gates.ts 67/67, DockModel.ts 58/58, GatesFeed.ts 121/121) after one new survivor in `joinSourcesOf` was killed by a direct test, and devtools coverage holds at 99.83 / 99.52 / 98.78 / 99.71 with every touched file fully covered.**

The mutation-test commit was needed. Requirements are left unmarked on purpose (the plan's `requirements-completed` is empty: the phase closes them).

## Mutation close (`92-mutation-close.json`, commit bec5d638)

| File | base detected/valid | close detected/valid | survived | noCoverage | ignored base -> close |
| ---- | ------------------- | -------------------- | -------- | ---------- | --------------------- |
| `Gates.ts` | 70/70 | 67/67 | 0 -> 0 | 0 -> 0 | 15 -> 23 |
| `DockModel.ts` | 72/72 | 58/58 | 0 -> 0 | 0 -> 0 | 12 -> 4 |
| `GatesFeed.ts` | 121/121 | 121/121 | 0 -> 0 | 0 -> 0 | 4 -> 4 |

`node 92-mutation.mjs compare` exits 0 and `landed close` prints ok. The scores fell in count only because killed mutants left with the code the rewrite deleted: `DockModel.ts` lost its two key-view matcher tables (8 static Ignored, 14 killed), `Gates.ts` gained the two matcher tables.

- **First close**: Gates.ts 66/67 with one Survived mutant, `BooleanLiteral` `false` to `true` at `joinSourcesOf`'s `{ feed, supplied, unsampled: false }`. The join ignores the poll's flag when questions are supplied, and every earlier test reads the flag through the join, so no test could see it dropped.
- **Test** (commit f40ca297): `Gates.join.mutation.test.ts`, two titles over `joinSourcesOf` read directly. Both are seen failing on scratch variants (`sources-flag-kept` and `sources-flag-passed-through`, under `## Plan 15` in `92-RED-EVIDENCE.md`); the second title's block was recorded after the commit, see Deviations.
- **Second close** (after the test): 246 killed, 0 survived, 0 noCoverage, score 100.00 on all three files.
- **Eight new Ignored static mutants** in `Gates.ts` (lines 413 to 417 and 432 to 436: each matcher table's `{}` and the three arms made `() => undefined`), none matched as moved because the moved declarations were types. Allowed through `EXAMINED` (`ObjectLiteral {}` 2, `ArrowFunction () => undefined` 6) after running `Gates.ts` with `ignoreStatic: false`: all 90 mutants Killed, these eight included. The scorer's self-test still passes (139).

## Coverage close (`92-coverage-close.json`, commit 154535f9)

| | base | close |
| - | ---- | ----- |
| files | 72 | 72 |
| lines | 99.83 | 99.83 |
| functions | 99.52 | 99.52 |
| branches | 98.79 | 98.78 |
| statements | 99.71 | 99.71 |

Branches total moved by 0.01 points over the same 72 files: the three touched files lost 14 covered branches between them (each stayed at 100 percent), so the uncovered branches elsewhere weigh slightly more. The plan compares totals only against the floor of 90.

| File (covered/total) | lines | functions | branches | statements |
| -------------------- | ----- | --------- | -------- | ---------- |
| `Gates.ts` base | 45/45 | 19/19 | 34/34 | 51/51 |
| `Gates.ts` close | 60/60 | 30/30 | 26/26 | 68/68 |
| `DockModel.ts` base | 61/61 | 31/31 | 10/10 | 67/67 |
| `DockModel.ts` close | 46/46 | 23/23 | 4/4 | 52/52 |
| `GatesFeed.ts` base | 88/88 | 19/20 | 50/50 | 96/96 |
| `GatesFeed.ts` close | 86/86 | 19/20 | 50/50 | 94/94 |

No file's ratio is below its base (the one uncovered function of `GatesFeed.ts` is the base's). `landed coverage-close` prints ok.

## Task commits

- f40ca297 `test(92-15): kill the new open mutants of the join` (the test file and `92-RED-EVIDENCE.md`)
- bec5d638 `docs(92-15): record the mutation close` (the close record and `92-mutation.mjs`, whose `EXAMINED` gained the one entry)
- 154535f9 `docs(92-15): record the coverage close`

## Deviations from Plan

**1. [Rule 3 - Blocking] Static-mutant examination ran on the main tree, not a scratch clone**
- **Found during:** Task 1
- **Issue:** the plan's `EXAMINED` route needs a run with `ignoreStatic: false`. In a scratch clone Stryker's sandbox does not carry the symlinked `node_modules`, so the dry run failed to resolve `@testing-library/react`.
- **Fix:** ran Stryker once on the unchanged main tree with a config file kept outside the repository (it spreads `stryker.devtools.mjs`, sets `ignoreStatic: false` and writes its report to the scratch directory), so no repository file changed; `.stryker-tmp/` removed afterwards. `stryker.devtools.mjs` and every threshold are untouched.
- **Files modified:** none.

**2. [Rule 1 - Process] Evidence for the test's second title recorded after its commit**
- **Found during:** Task 2 (`92-check.mjs seen-failing`)
- **Issue:** the check needs every title of the file seen failing; the first variant only failed the first title, so the second title (the flag passed through when nothing is supplied) had no `- seen failing:` line.
- **Fix:** ran the second variant and appended its block to `92-RED-EVIDENCE.md`; that file's change is committed in the plan's metadata commit, not the test commit, because the test commit's subject and paths are already fixed and landed. `seen-failing` now reports both titles seen failing.
- **Files modified:** `92-RED-EVIDENCE.md`.

**Total deviations:** 2 (1 blocking, 1 process). **Impact:** none on the scores or the records.

## Decided autonomously

- The survivor is closed by a test on `joinSourcesOf` itself and not by an `EQUIVALENT` entry, because its output is directly observable.
- The eight static mutants go through `EXAMINED` (each run and Killed) and not `STATIC_PROVEN` (which needs a proof test title).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `Gates.join.mutation.test.ts`, `92-mutation-close.json`, `92-coverage-close.json`: present.
- Commits f40ca297, bec5d638 and 154535f9: ancestors of HEAD.
- `compare`, `landed close`, `landed coverage-close` exit 0; `seen-failing` on the test file exits 0; the devtools project passes (2091 tests).
