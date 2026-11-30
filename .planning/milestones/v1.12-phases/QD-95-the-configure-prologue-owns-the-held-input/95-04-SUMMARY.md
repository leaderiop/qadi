---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 04
subsystem: testing
tags: [phase-check, net, base-pins, rows-ledger, shape, comments, per-commit-proof, madge]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: 95-check.mjs shared modes and its self-test (plan 03), the 95-01 subject table, phase_base
provides:
  - net-held, base-pins-held, rows, shape, comments and proof modes of 95-check.mjs, each a pure judge with planted self-test cases (566 passed)
  - the 95-COMMITS.md proof record format, written by `proof --record` (born with its header on the first record)
affects: [QD-95 plans 05, 06, 07, 09, 11, 12, 14, 15, 19, 20, 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: d9f44323e83816a14c853bb1d90986474d393530
plan_head_after: 6072f6738fe703012cd2bdacc7b52e3b94d59c0b
commits: 1
phase_check_commit: 6072f6738fe703012cd2bdacc7b52e3b94d59c0b

actuals:
  tokens: 60000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["pure judge per mode over planted trees, a thin reader beside it", "stage-cumulative shape rules read from blanked code", "a per-commit proof block with the madge verdict taken from a clone of the commit's own sha"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs

key-decisions:
  - "shape finds a hand comparison only as two fields of one object each compared with a bare name and joined by `&&` (or `!==` joined by `||`); a rule held in a pure judge a test can plant, and the shortcut limit (regex literals are not understood by the blanker) is stated in the script header"
  - "proof --record also writes 95-COMMITS.md (header on first record, one block per code commit, a second record of one subject refused), so the script's own-source guard allows that one extra write target"
  - "a step's recorded last line is the last line of its output matching the summary pattern (vitest `Tests`, tstyche `Tests:`), falling back to the last line, so the block shows the verdict and not a trailing hint"

requirements: [CPRO-01, WX-01]
requirements-completed: []

duration: not timed (two sessions, one context compaction)
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 04: The phase check's net, rows, shape and proof modes Summary

**`95-check.mjs` now judges the test net, the base pins, the rows ledger, the staged shape of the pair writer, the prologue and the failure memo, the comments, and a per-commit proof, each planted both ways in a 566-case self-test.**

## Accomplishments

- `net-held`: every devtools test file at `phase_base` except `ConfigurePrologue.test.ts` and `ExternalStore.tst.ts` stays byte-identical in the working tree; an edit, a deletion or a rename is a reason, and a new file beside them passes. Tree: 136 files byte-identical.
- `base-pins-held`: the two base pins must each have been added by the one commit whose subject is the plan 09 test row of the table and be byte-identical to its text there; before that commit exists both are reported absent.
- `rows [--inventory|--close]`: one row per base title of the two edited test files, one fate each (`open|kept|retargeted|renamed|moved|deleted`), a kept title's body unchanged, a moved or renamed title present in its target, a deleted title's holder named in backticks, no `open` in a file changed since `phase_base`, none at all with `--close`. `--inventory` prints 13 base titles of 2 files.
- `shape --stage pair|prologue|publish|memo` (cumulative, the last with no flag) reads blanked code: the writer declared once and called only in the feeds, no hand comparison of two parts of one snapshot, the prologue's three interfaces and key sets, `makeConfigure(owner, rule, steps)` with its guard, normaliser, sameness, write and steps in order, no `let held`, `hold` or `closed:` in the feeds, each feed's first argument its own run, the gates publish through the writer and after the cadence, one module-scope `makeFailureMemo` over `effect/Result` called twice.
- `comments --stage ...`: the store header names the writer, the diagnostics feed keeps its one-publish line, and no line of devtools source or tests names a symbol a stage up to the one named removes.
- `proof [--record "<subject>"]`: `proof` passes only when each code commit (6 subjects derived from the table) has exactly one `95-COMMITS.md` block with nine steps at exit 0, the api figure 943, an equal surface and madge 244 files. `--record` requires HEAD to be that commit on a clean tree and writes the block only when every step passed.
- Tree state: `unchanged` and `net-held` pass; `shape --stage pair` and `comments --stage prologue` fail on the base texts, as they must; `proof` passes with no code commit yet.

## Failing direction

- The self-test plants a tree per stage (base, pair, prologue, publish, memo) and runs every stage against every tree (fails before its move, passes from it), then 60-odd single mutations of the passing tree (a fourth rule key, `hold` kept, memo comparing `.reason`, a third memo, a nested memo, publish before cadence, and so on), plus false-positive controls (other model files with ordinary comparisons).
- Twenty mutations of the script itself were each run on a scratch clone: net new-file and deletion handling, pin subject, kept body, extra row, open-in-changed-file, the `undefined` bare-name exclusion, order, the publish file set, module scope, feed `hold`, first argument, memo reason, cumulative stages, header, api figure, madge count, non-code block, non-zero step. Nineteen turned the self-test red at once; one survived (a heading that is no block did not end the block before it), so a case was added that kills it.
- Readers were probed on scratch clones: a committed edit, deletion and rename of a net file fail `net-held`, an edit of an edited file plus a new file passes; the rows modes fail on an edited kept title and on all-open after an edit; the pin mode fails on absent, edited and wrongly-born pins and passes on the table's subject.
- A full `proof --record` ran end to end on a scratch clone with a planted code commit: all nine steps at exit 0, madge 244 files from a clone of its own sha, the block written, `proof` then passes, a second record of the same subject is refused. One real defect found there and fixed: the vitest and tstyche steps recorded a trailing hint line instead of their summary line.

## Task Commits

1. **Tasks 1 (tracer) and 2: the phase modes** - `6072f673` `chore(95-04): add the phase check's net, rows, shape and proof modes` (holds exactly `95-check.mjs`, one trailer; `commit`, `trailers`, `stray`, `scan-ids` and `scan-forbidden` pass on it)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs` - grew from 1502 to 2568 lines

## Decisions Made

See `key-decisions` above. No context decision was re-decided.

## Deviations from Plan

None - plan executed exactly as written. The vitest/tstyche last-line fix was found by the scratch end-to-end run and made before the commit; it is inside the plan's own `proof` contract, not a deviation from it.

## Issues Encountered

- `scratch-clean --check` still fails on plan 01 and 02 leftovers in `<S>` (`coverage-base-devtools`, `phase_base`, `stryker-base.log`); plan 05's `scratch-clean` removes them. This plan's own probes (`p04`, `p04b`, `circ-*`, `surface-*.json`) were removed.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 05 (the seen-failing evidence for the shared and early modes). Requirements CPRO-01 and WX-01 are not marked complete; they close at verification.

## Self-Check: PASSED

- `95-check.mjs` exists; commit `6072f673` is an ancestor of HEAD, holds exactly that path and the one trailer.
- `95-check.mjs --self-test` ends `self-test: 566 passed`; `pnpm exec oxlint` on the script is clean; the script names no literal phase directory; no `.vitest/`, `.stryker-tmp/` or scratch probe is left; nothing outside `.planning/` changed.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-27*
