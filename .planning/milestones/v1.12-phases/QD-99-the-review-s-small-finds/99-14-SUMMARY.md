---
phase: QD-99-the-review-s-small-finds
plan: 14
subsystem: measurement
tags: [mutation, stryker, close, judges]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "the mutation base (99-01, c25ab812), the landed code commits of 99-07 to 99-11, and the records of 99-13"
provides:
  - ".planning/phases/QD-99-the-review-s-small-finds/99-mutation-close.json: the close of all ten measured files, in both groups, for three packages, all measured at e7655cac"
  - "99-check.mjs judgeRecordIds reads a retitled amended record as a restatement; 99-mutation.mjs judges the carried floors over a valid count that leaves out EQUIVALENT mutants"
affects: [99-15]
requirements-addressed: [WX-05, WX-06]
requirements-completed: []

actuals:
  tokens: 67000
  tasks: 3
  commits: 2
plan_head_before: 0bb5690e1401d070d7c8597c0b0f694ba33a7d4d
plan_head_after: 3c996ab6

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-mutation-close.json
  modified:
    - .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs
    - .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs

key-decisions:
  - "records judge: a changed heading that defines an AMENDED_RECORDS id counts as a restatement only in that record's own document. Its section must exist at phase_base and carry a CCR-QD-491 Amended blockquote. Any other unreserved id still fails."
  - "carried floors: a Survived or NoCoverage mutant that EQUIVALENT explains is left out of the close's valid count, as the static judge already does. A carried survivor is never left out. The floors stay as they are. Without this, SignatureHistory.ts read 122/123 against 123/124 only because a killed ObjectLiteral was deleted with the survivor's line."
  - "No kill commit: no open mutant sits on a line the phase changed. EQUIVALENT is unchanged, so the close commit holds the close record alone."

duration: 32min
completed: 2026-11-30
---

# Phase 99 Plan 14: The mutation close Summary

**All six groups were measured on one HEAD, `e7655cac`, and `compare` passes. No touched file's score fell, except through killed mutants that were deleted. Both carried `_tag` survivors are gone, and no EQUIVALENT entry names them. No open mutant sits on a changed line, so no kill test was needed. Two judge defects blocked the close. Both were corrected in the one `chore(99-14)` commit before the close was recorded.**

## Performance

- **Duration:** about 32 min, from 04:16 to 04:48
- **Completed:** 2026-11-30
- **Tasks:** 3
- **Files:** 1 created, 2 modified, all in the phase directory

## Commits

| Commit | Subject | Paths |
| ------ | ------- | ----- |
| `e7655cac` | `chore(99-14): correct the phase judges before the mutation close` | `99-check.mjs`, `99-mutation.mjs` |
| `3c996ab6` | `docs(99-14): record the mutation close` | `99-mutation-close.json` |

Each commit has exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer. The commit judge passes on both, and so do `stray` and `trailers` (46 commits since phase_base). The optional kill commit `test(99-14): kill the open mutants of the touched files` does not exist, because the close found no open mutant on a changed line.

## Tracer: react normal

The first run was `node <D>99-mutation.mjs run close react normal < /dev/null` at `4509ea2a`, the first form of the correction commit (37 s). It ran alone, in the background, with stdin closed, and was waited on. The group was measured again at `e7655cac` after the amend (34 s), with the same figures:

| File | Side | Killed | Timeout | Survived | No coverage | Ignored | Valid | Score |
| ---- | ---- | ------ | ------- | -------- | ----------- | ------- | ----- | ----- |
| `HydrationEvent.ts` | base | 36 | 1 | 0 | 0 | 10 | 37 | 37/37 |
| `HydrationEvent.ts` | close | 36 | 1 | 0 | 0 | 10 | 37 | 37/37 |
| `HydrationEngine.ts` | base | 126 | 0 | 0 | 0 | 43 | 126 | 126/126 |
| `HydrationEngine.ts` | close | 126 | 0 | 0 | 0 | 43 | 126 | 126/126 |

The cross-products are equal. `HydrationEvent.ts`: 37 x 37 = 1369 on both sides. `HydrationEngine.ts`: 126 x 126 = 15876 on both sides.

There is one open mutant. At the close it is `HydrationEvent.ts:273`, a Timeout, AssignmentOperator -> `index -= 1`, on the line `for (let index = 0; index < count; index += 1) {` ("Hit limit reached"). Its base twin is `HydrationEvent.ts:228`, with the same line text, mutator and replacement. The line moved down by 45 lines because the vocabulary declarations moved into the file above it. It is a Timeout in both groups, as at the base. So the orchestrator's conditional Timeout-to-Killed allowance (2) was not needed, and it was not added.

The Ignored mutants match by line text, mutator and replacement on both sides. This was checked from the report, and `compare`'s equal-at-close rule checks it again:

- `HydrationEvent.ts`: ten Ignored mutants, the `Match.tagsExhaustive({` object literals and the arm arrows of the three projections and `emitRecheck`.
- `HydrationEngine.ts`: 43 Ignored mutants on the module-scope schemas, tables and arrows.

## The close, per file and group

The score is (killed + timeout) / valid. `compare` checks it by integer cross-product.

| File | Group | Base | Close | Open at the close |
| ---- | ----- | ---- | ----- | ----------------- |
| `react/src/HydrationEvent.ts` | normal | 37/37 | 37/37 | the base's Timeout (`index -= 1`) |
| `react/src/HydrationEvent.ts` | static | 47/47 | 47/47 | the same Timeout |
| `react/src/HydrationEngine.ts` | normal | 126/126 | 126/126 | none |
| `react/src/HydrationEngine.ts` | static | 163/163 | 163/163 | none (six `RuntimeError`s outside the test run, as at the base) |
| `devtools/src/model/DiagnosticsFeed.ts` | normal | 44/44 | 51/51 | none |
| `devtools/src/model/DiagnosticsFeed.ts` | static | 57/58 | 62/63 | the base's span-name StringLiteral on `makeDiagnosticsFeed` |
| `devtools/src/model/TimelineFeed.ts` | normal | 24/24 | 24/24 | none |
| `devtools/src/model/TimelineFeed.ts` | static | 33/35 | 30/31 | the base's span-name StringLiteral on `makeTimelineFeed`. The base's `subscribe: () => () => {}` survivor is gone with the idle store. |
| `devtools/src/model/TimelineStore.ts` | normal | 39/39 | 43/43 | none |
| `devtools/src/model/TimelineStore.ts` | static | 40/40 | 44/44 | none |
| `devtools/src/model/ExternalStore.ts` | normal | 94/94 | 97/97 | none |
| `devtools/src/model/ExternalStore.ts` | static | 97/97 | 101/101 | none |
| `devtools/src/model/HydrationView.ts` | normal | 41/41 | 41/41 | none |
| `devtools/src/model/HydrationView.ts` | static | 41/41 | 41/41 | none |
| `core/src/DecisionHistory.ts` | normal | 86/87 | 85/85 | none |
| `core/src/DecisionHistory.ts` | static | 132/133 | 131/131 | none (four `RuntimeError`s outside the test run on the description's module-scope lines) |
| `core/src/SignatureHistory.ts` | normal | 123/125 | 122/123 | the EQUIVALENT ternary (`row.resourceId === undefined ? …`) |
| `core/src/SignatureHistory.ts` | static | 158/160 | 157/158 | the same ternary (four `RuntimeError`s outside the test run) |
| `core/src/SignatureMatch.ts` | normal | 19/19 | 19/19 | none |
| `core/src/SignatureMatch.ts` | static | 21/21 | 21/21 | none |

Plan 09 added new mutation sites: the idle store's arrows and the module-scope constants. All of them are killed in both groups, as the devtools static counts of `ExternalStore.ts` (101/101) and `TimelineStore.ts` (44/44) show. Every `normal` Ignored mutant on a changed line is either Killed in `static` or is a static `RuntimeError` whose `statusReason` starts with `An error occurred outside of a test run`. `compare`'s static judge checks this.

## The carried survivors

Neither carried survivor's line exists at the close: `DecisionHistory.ts`' `const read: LeafOf["HasActed"] = { _tag: "HasActed", ...members };` and its `SignatureHistory.ts` twin. So neither file holds a Survived mutant on them in either group, and no EQUIVALENT entry names one.

The floors:

- `DecisionHistory.ts` closes at 85/85 and 131/131. Its floors are 86/86 and 132/132.
- `SignatureHistory.ts` closes at 122/122 and 157/157, counted with the EQUIVALENT ternary left out of valid. Its floors are 123/124 and 158/159.

## EQUIVALENT

The list is unchanged: one entry, carried from Phase 98 and matched at the base.

- `packages/core/src/SignatureHistory.ts`, ConditionalExpression -> `false`, `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),`. Reason: `makeResourceId` is `Brand.nominal<ResourceId>()`, which is the identity function at run time. Applied to an absent id, it returns the absent id. So the ternary's two arms give the same value for every row, and the guard exists only so that the type checker accepts `undefined`.

No entry was added, so `99-mutation.mjs` is not part of the close commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `records --close` refused the plan-required BEH-QD-695 retitle**
- **Found during:** pre-close correction, which the orchestrator asked for first.
- **Issue:** `judgeRecordIds` counted the changed heading `## BEH-QD-695: …` (`spec/behaviors/19-hydration.md:1227`) as a definition of an unreserved id.
- **Fix:** a heading that defines an AMENDED_RECORDS id counts as a restatement only in that record's own document. Its section must exist at phase_base and carry a CCR-QD-491 Amended blockquote. Five self-test cases were added. The case that should pass fails on the old judge (checked on a scratch clone). After the fix, `records --close` exits 0 and the self-test passes 881 cases.
- **Files modified:** `99-check.mjs`
- **Commit:** `e7655cac`

**2. [Rule 3 - Blocking] `compare` refused SignatureHistory.ts against its carried floors**
- **Found during:** Task 2, the first `compare`.
- **Issue:** `compare` reported "closes at 122/123 in the normal group, below its floor 123/124", and 157/158 against 158/159 in static. Deleting the carried survivor's line also deleted the killed ObjectLiteral mutant on that line. The floors were computed by taking out only the survivor. The file's one other open mutant is the EQUIVALENT ternary, so the score fell through a removed killed mutant alone. `compare`'s own rule lets such a fall pass. The floor check did not, and unlike the static judge it counted EQUIVALENT mutants as valid.
- **Fix:** `carriedCloseReasons` leaves each Survived or NoCoverage mutant that EQUIVALENT explains out of the close's valid count, and never leaves out a carried survivor. The floors are not changed. Four self-test cases were added. The case that should pass fails on the old judge (checked on a scratch clone). The refusals still fail: no equivalent entry, an unexplained survivor beside the equivalent one, and a Timeout no entry names. After the fix, `compare` exits 0 and the self-test passes 252 cases.
- **Files modified:** `99-mutation.mjs`
- **Commit:** `e7655cac`. The first commit, `4509ea2a`, was still HEAD, so it was amended. All six groups were then measured again at the amended HEAD before `record close`.

**3. [Process] `scratch-clean` ran once, after `record close`, not after the tracer**
- `scratch-clean` removes all of `<S>`, and that includes the run directories `record close` reads. Running it after the tracer would have deleted the react normal report. Each run deletes its own clone, and no `.stryker-tmp/` or `.vitest/` was ever left in the tree. So `scratch-clean` ran once, after the close was recorded, and `scratch-clean --check` passes.
- `<S>` also held `earlier-base`, a clone of `4173268a` left there before this plan started. It was removed with a plain `rm` before the first run.

**4. [Process] the plan's floor truth is now read over valid with EQUIVALENT mutants left out**
- The plan says `SignatureHistory.ts` closes at no less than 123/124 and 158/159. Read literally, over every valid mutant, it closes at 122/123 and 157/158. Read the way the corrected judge reads it, with the equivalent ternary left out, it closes at 122/122 and 157/157, which is above both floors. The plan text was not edited.

**Total deviations:** two judge corrections, both in the one optional `chore(99-14)` commit, and two process notes. **Impact:** no score was re-baselined, and no floor, base record or Stryker config was edited.

## Concurrency

Twelve Stryker runs were made in all: six at `4509ea2a` and six at `e7655cac`. They ran one at a time, each in the background with stdin closed, and each was waited on. `pgrep -fl stryker` found no other Stryker process before any run. Nothing from the owner's `qadi-audit-fixes` checkout overlapped. The worktree count is still 2.

## Verification

- `node <D>99-mutation.mjs compare < /dev/null`: exit 0.
- `node <D>99-mutation.mjs landed close < /dev/null`: `landed close: ok`.
- `node <D>99-check.mjs stray < /dev/null`: 46 commits, each explained.
- `node <D>99-check.mjs scratch-clean --check < /dev/null`: exit 0.
- `node <D>99-check.mjs records --close < /dev/null`: exit 0.
- Unchanged: `stryker.config.mjs`, `stryker.react.mjs`, `stryker.devtools.mjs` (no diff since phase_base) and `99-mutation-base.json` (no diff since `c25ab812`).

## Self-Check: PASSED

- `99-mutation-close.json` exists, and it is committed in `3c996ab6`.
- `e7655cac` and `3c996ab6` are both ancestors of HEAD.
