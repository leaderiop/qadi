---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 19
subsystem: testing
tags: [coverage, close, merge-gate, trailers, stray, earlier-checks]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: "the coverage base (plan 02), the phase check and the earlier checks (plans 03 to 08), the facts move and derivation (plans 12 to 14), the records (plan 17), the mutation close (plan 18)"
provides:
  - "96-coverage-close.json: the react totals and the per-file figures of both gate files, taken at 0341799e"
  - "the merge gate, the surface, the phase close and the earlier checks read on one HEAD"
affects: []

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 0341799e17b1301d6d8edb1ada62461b85e4b3a7
plan_head_after: 8db293e85216643e0c0059a173bc3932904f5620
commits: 1
date: 2026-11-28

actuals:
  tokens: 6000
  tasks: 3
  commits: 1

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-coverage-close.json
  modified: []

key-decisions:
  - "No ledger reconciliation commit: the earlier checks reported every run matching its row on the landed commits, so no prediction was falsified and `96-earlier-checks.mjs` is untouched."

requirements: [WX-01, WX-05, WX-07]
requirements-completed: []

duration: about 20 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 19: The coverage close, the merge gate and the phase close Summary

**The react coverage close equals its base to the figure (totals 99.5, 98.68, 99.04, 99.54; both gate files at or above their base), `pnpm check:pr`, `barrel` and the earlier checks pass on one HEAD, and `96-check.mjs close` fails on exactly the one carried `scan-ids` line, which the review fixes.**

## HEAD

All four heavy commands ran on `8db293e85216643e0c0059a173bc3932904f5620` (`docs(96-19): record the coverage close`), with no commit between them and `git rev-parse HEAD` unchanged after each.

## Commands and exits

| Command | Exit | Result |
| ------- | ---- | ------ |
| `node <D>96-mutation.mjs coverage close` | 0 | 19 files, lines 99.5, functions 98.68, branches 99.04, statements 99.54 (twice: the second run, with no pipe, to read the exit) |
| `node <D>96-mutation.mjs landed coverage-close` | 0 | ok (commit `8db293e8` holds the one record) |
| `node <D>96-earlier-checks.mjs` (before the merge gate) | 0 | `earlier-checks: 98 runs, all match their rows` |
| `pnpm check:pr` | 0 | `run-check: ran 18 of 19 steps; "pnpm mutation" was skipped` |
| `node <D>96-check.mjs barrel` | 0 | the built surface equals the base snapshot, gate 13 documents 943, the built entry names none of the hidden names |
| `node <D>96-check.mjs close` | 1 | stops at its first failing child, `scan-ids`; see below |
| `node <D>96-check.mjs scan-forbidden` | 0 | judged 252 added source and test lines |
| `node <D>96-check.mjs scratch-clean --check` | 0 after `scratch-clean` | see Deviations |
| `node <D>96-mutation.mjs landed close` | 0 | ok |
| `node <D>96-mutation.mjs landed coverage-close` | 0 | ok |
| `node <D>96-earlier-checks.mjs` (after the close) | 0 | `earlier-checks: 98 runs, all match their rows` |
| `node <D>96-check.mjs trailers` / `stray` (before the metadata commit) | 0 / 0 | 47 commits since `phase_base`, each with the one trailer, each explained |

## The close's output

`close` runs its children in order and stops at the first that exits non-zero. Everything before `scan-ids` printed `ok`: `base`, `trailers` (47 commits), `stray` (47), `unchanged` (140 files of 7 paths equal, 2 grown by the rule's commit only), a `commit` check for each of the 29 table commits that exist (including `docs(96-19): record the coverage close`), `net-held` (64 test files), `literals`, `base-pins-held`, `shape --stage derived`, `comments --stage derived` (89 files), `rows --close` (36 base titles of 3 files, none open), `rule`, `stryker`, `changesets`, `records --close`, `proof` (4 code commits, 7 steps each), `circular` (3 code commits, 244 files, no cycle) and the evidence of plans 05, 06, 08, 10, 11, 13 and 15.

The one reason it printed (the known and expected one, two lines):

```
96-check.mjs scan-ids exited 1
scripts/check-house-style.mjs:360 has phase-relative wording: // behaviour test sees, and until now the claim was a sentence in a decision
```

The children after `scan-ids` did not run inside that process, so each was run alone on the same HEAD and passed: `scan-forbidden` (0), `scratch-clean --check` (0), `landed close` (0), `landed coverage-close` (0) and the earlier checks (0). There is no other close reason. The orchestrator's review fix for line 360 and a re-run of `close` (after a `scratch-clean`, see below) completes it.

## Coverage close against its base

| Scope | Base | Close |
| ----- | ---- | ----- |
| react totals (lines / functions / branches / statements) | 99.5 / 98.68 / 99.04 / 99.54 | 99.5 / 98.68 / 99.04 / 99.54 |
| `GateWriter.ts` lines | 58 / 58 | 59 / 59 |
| `GateWriter.ts` functions | 14 / 14 | 14 / 14 |
| `GateWriter.ts` branches | 26 / 26 | 25 / 25 |
| `GateWriter.ts` statements | 61 / 61 | 62 / 62 |
| `useGate.ts` lines | 41 / 41 | 39 / 39 |
| `useGate.ts` functions | 14 / 14 | 14 / 14 |
| `useGate.ts` branches | 13 / 14 (92.85) | 13 / 14 (92.85) |
| `useGate.ts` statements | 48 / 48 | 46 / 46 |

`GateWriter.ts` holds 100 on all four metrics and `useGate.ts` holds 100, 100, 92.85 and 100. No root `.vitest/` or `.stryker-tmp/` remained.

## Mutation close against its base (plan 18's record, re-judged by `landed close`)

`GateWriter.ts` normal 85/85 to 81/81, `useGate.ts` normal 44/45 to 44/45 (the one equivalent survivor), static pooled 147/158 to 153/154; no open mutant outside the one equivalent entry.

## The phase's commits in order (`git log --reverse --format='%h %s' 860c43e9..HEAD`)

47 commits at the time of this summary: plans 01 to 18 as listed by `git log` (the table's required rows with their plan-completion metadata commits) and `8db293e8 docs(96-19): record the coverage close`. The optional rows were not made: no kill commit (plan 18), no ledger reconciliation, and the review-round rows (the review fixes' madge verdicts, the measures re-taken after the review, a judge corrected after the review) belong to the review round after this plan.

## Measured, not expected

- The planning context counted 31 test titles in the three edited files; the base ledger and `rows --close` hold 36 base titles of 3 files, each with its fate and none open. The ledger's figure is the measured one.
- The earlier checks needed no reconciliation: the three predicted ledger rows (`86-pinned-check.mjs`, `91-pinned-check.mjs` and its `--all-applied` run) move as predicted and all 98 runs match their rows, so there is no `chore(96-19)` commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The coverage close left its scratch reports directory under the scratch root**
- **Found during:** Task 2 (`scratch-clean --check`, run alone after the close stopped at `scan-ids`)
- **Issue:** `96-mutation.mjs coverage close` writes its reports directory to `<S>/coverage-close-react` and leaves it, so `scratch-clean --check` (the close's last tree check) fails with `still has coverage-close-react` until the root is cleaned.
- **Fix:** ran `node <D>96-check.mjs scratch-clean`, which removes `<S>` and nothing in the repository, then `scratch-clean --check` exited 0. No tracked file touched.
- **Files modified:** none
- **Commit:** none

**Total deviations:** 1 auto-fixed (1 blocking, no file change). **Impact:** a re-run of `close` after the review needs `scratch-clean` first if any scorer run happens between.

## Known Stubs

None.

## Threat Flags

None. No push, merge, tag, release, publish or `changeset version` was run; `arch-wave-16` is kept.

## Self-Check: PASSED

- `96-coverage-close.json` exists; `8db293e8` is an ancestor of HEAD; `landed coverage-close` exits 0.
- `trailers` and `stray` pass on the 47 commits before this metadata commit; their verdicts after it are in the executor's return.
