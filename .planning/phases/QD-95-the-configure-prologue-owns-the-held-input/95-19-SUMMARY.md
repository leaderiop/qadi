---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 19
subsystem: testing
tags: [mutation, stryker, configure-prologue, pair-writer, failure-memo, devtools]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the mutation base (plan 01), the scorer, and the five code commits the close measures (plans 11, 12, 14, 15)
provides:
  - 95-mutation-close.json, the close of the five touched devtools model files, taken by the base invocation exactly
  - the hand run with the static mutants on over ConfigurePrologue.ts, ExternalStore.ts and GatesFeed.ts, recorded in the scorer
affects: [QD-95 plan 20 (the coverage close), plan 21 (the final check)]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 0ca9fb16731de721d377e7debfd7b3594c831875
plan_head_after: 376f63edbe94238d67d768487184332338587a0a
commits: 1

actuals:
  tokens: 2900
  tasks: 3
  commits: 1

tech-stack:
  added: []
  patterns: ["a hand run recorded as a comment on the scorer's EXAMINED list when it finds nothing to examine, so the commit that records the close still holds the scorer"]

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation-close.json
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation.mjs

key-decisions:
  - "No kill commit: the close found no Survived, NoCoverage or Timeout mutant in any of the five files, so no test file was added and no source file moved"
  - "EXAMINED and STATIC_PROVEN stay empty: the hand run found no Ignored mutant of the close on a line added or changed since phase_base"
  - "The one static survivor (UNREADABLE_KEY to an empty string) is on a base line the phase did not touch, and is reported here rather than killed in this plan"

requirements: [WX-05]
requirements-completed: []

duration: 12 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 19: The mutation close over the five touched files, and the static run by hand Summary

**The close of the five touched devtools model files is 285 killed of 285 valid with no Survived, NoCoverage or Timeout mutant, `compare` and `landed close` exit 0, and the static hand run over the three moved files killed 223 of 224 with its one survivor on a line the phase never touched.**

## Performance

- **Duration:** about 12 min (the close run 2 min 16 s, the static run 2 min 33 s)
- **Started:** 2026-11-28T00:37Z
- **Completed:** 2026-11-28
- **Tasks:** 3 (Task 3 took its no-open-mutant path: no kill commit)
- **Files modified:** 2, both under the phase directory

## Accomplishments

- **Task 1, the close.** `pnpm exec stryker run stryker.devtools.mjs --mutate <the five files>` (the base invocation, `EXACT.close`) ran alone on a clean tree at `0ca9fb16`; `record close` wrote `95-mutation-close.json` with `groups.devtools.head` equal to that commit, and `compare` exited 0. Open mutants named by `compare`: none.
- **Task 2, the static hand run.** A scratch config under the session scratch directory (`.../scratchpad/qd95/static/stryker.static.mjs`, outside the tree) spread `stryker.devtools.mjs` with `ignoreStatic: false`, `mutate` over the three files, the JSON report and the temp directory beside it. `examined` printed no entry: no Ignored mutant of the close stands on a line added or changed since `phase_base`, so `EXAMINED` and `STATIC_PROVEN` stay empty. The hand run's result is recorded as a comment on `EXAMINED`; `--self-test` ends `self-test: 203 passed`, oxlint is clean, `compare` exits 0.
- **Task 3, the record.** No open mutant, so no kill commit. `docs(95-19): record the mutation close` (`376f63ed`) holds exactly the close record and the scorer, with the one trailer; `landed close` exits 0.

### The close against the base (killed over valid, all with 0 Survived, 0 NoCoverage, 0 Timeout)

| File | Base | Close | Ignored (base, close) |
| ---- | ---- | ----- | --------------------- |
| `ConfigurePrologue.ts` | 7/7 | 9/9 | 1, 0 |
| `ExternalStore.ts` | 84/84 | 94/94 | 3, 3 |
| `TimelineFeed.ts` | 26/26 | 24/24 | 11, 11 |
| `DiagnosticsFeed.ts` | 51/51 | 44/44 | 14, 14 |
| `GatesFeed.ts` | 121/121 | 114/114 | 4, 4 |

Every score is 100 per cent, so each equals its base by cross-product; the drops in `TimelineFeed.ts`, `DiagnosticsFeed.ts` and `GatesFeed.ts` are mutants removed with the moved code, all killed at the base. `ConfigurePrologue.ts` holds no Ignored mutant at the close, one fewer than its base.

### The static run (`ignoreStatic: false`)

| File | Killed | Survived |
| ---- | ------ | -------- |
| `ConfigurePrologue.ts` | 9 | 0 |
| `ExternalStore.ts` | 97 | 0 |
| `GatesFeed.ts` | 117 | 1 |

The survivor: `GatesFeed.ts`, `const UNREADABLE_KEY = "unreadable";`, StringLiteral to `""`. The line is unchanged since `phase_base` and is one of the four Ignored mutants of the base (listed in `static_unmeasured` of the base record). The scorer's rule (D-35) reaches only Ignored mutants on added or changed lines, so it is not examined or entered anywhere, and an entry for an unchanged line would read as stale. It differs observably only when a throw whose key cannot be read follows or precedes a throw whose own key is the empty string. Left as it was; a decision for the review round if wanted.

## The expected survivor in `makeFailureMemo`

Stryker generated no mutant for `key = undefined;` in `makeFailureMemo` (no mutator applies to an assignment of `undefined`), so the close holds no survivor there and the close-clean rule was never tripped. Read by hand, the line is redundant, not unpinned:

- A `Failed` in the store always came from the memo's own last failure output (a new `Failed` or the unchanged `previous`), and every memo output is published: `tick`, `onRegistry` and the configure step each hand the read straight to `publish`, and the pair writer compares by identity, so a new `Failed` or `Read` always publishes.
- So `isFailed(previous)` implies the memo's last failure was `previous`, whose key is the one the closure holds. After a success `previous` is a `Read`, never a `Failed`, so a stale key is never consulted. Clearing the key on a read, per read or on success only, therefore changes nothing a feed can show, and no feed-level test can reach it.
- Option (b), a test through the feed, does not exist. Option (a), dropping the line (the memo then reads `const same = isFailed(previous) && key === outcome.failure.key; key = outcome.failure.key;`, success returning without touching `key`), is a source edit of `GatesFeed.ts`. The commit-subject table has no plan-19 subject for a source edit (`test(95-19)` holds test files and the evidence file; `docs(95-19)` holds the close record and the scorer), so, as instructed, nothing was invented: no source or test file changed. If it is wanted, it needs its own plan with a subject, then `shape --stage memo` (which does not require the line: it reads `.failure.key` and `.reason` only inside `failedOf`), `comments --stage memo`, the doc comment's "forgets the key first" sentence reworded, `proof --record`, `net-held`, `base-pins-held` and `95-earlier-checks.mjs`.

## Task Commits

1. **Tasks 1 to 3: the close record and the scorer** - `376f63ed` (docs)

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation-close.json` - the close of the five files, `phase_base` as the base record, group `devtools` at head `0ca9fb16`
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-mutation.mjs` - the doc comment on `EXAMINED` records the hand run (7 lines); no constant changed

## Decisions Made

See `key-decisions`. No source, test, spec or config file moved; `stryker.devtools.mjs` and every threshold are as at `phase_base`.

## Deviations from Plan

### Auto-fixed Issues

None needed a fix. Two departures from the plan's literal text, neither affecting a result:

**1. [Plan text] Task 1's `<verify>` reads a top-level `head`** - the scorer writes the head under `groups.devtools.head` (the shape plan 01 gave it), so the one-liner as written would fail on a correct record. The same check was run on `groups.devtools.head` and equals HEAD (`0ca9fb16`); `landed close` then checks it against the commit's parent.
**2. [Task 2] The scorer is edited though `EXAMINED` stays empty** - `landed close` requires `95-mutation.mjs` in the close commit, so the hand run's null result is recorded as a comment on `EXAMINED` rather than leaving the file unchanged.

**Total deviations:** 0 auto-fixed, 2 plan-text notes. **Impact:** none on the close.

## Issues Encountered

None. The root `.stryker-tmp/` was removed after the close; the static run's temp directory and report lived under the scratch directory, and `reports/` is ignored.

## Known Stubs

None.

## Threat Flags

None. No file outside the phase directory changed, and `unchanged` holds `stryker.devtools.mjs`, `package.json` and `pnpm-lock.yaml` at `phase_base` (T-95-34, T-95-SC).

## Next Phase Readiness

Ready for plan 20 (the coverage close). The memo's redundant clear and the `UNREADABLE_KEY` static survivor are the two findings for the review round.

## Self-Check: PASSED

- `95-mutation-close.json`, `95-mutation.mjs`: found; commit `376f63ed`: found, no deletions.
- `node 95-mutation.mjs compare`, `landed close`, `--self-test` (203 passed) and oxlint: pass.
