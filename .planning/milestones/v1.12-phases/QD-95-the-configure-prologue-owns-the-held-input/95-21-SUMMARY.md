---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 21
subsystem: testing
tags: [phase-close, merge-gate, trailers, stray]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the mutation and coverage closes (plans 19, 20), the phase check and the earlier checks (plans 03 to 08)
provides:
  - the phase close verdicts, the merge gate, the phase check's close and the earlier checks on one HEAD
affects: []

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 3cf11110ddfd4546cfe9d038b234762758e203d1
plan_head_after: 3cf11110ddfd4546cfe9d038b234762758e203d1
commits: 0
status: complete

actuals:
  tokens: 4000
  tasks: 2
  commits: 0

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-21-SUMMARY.md
  modified: []

key-decisions:
  - "The one leftover scratch child of the coverage close was removed with the phase check's own scratch-clean mode, with HEAD unchanged, and the close re-run on that HEAD"

requirements: [WX-01, WX-07]
---

# Phase QD-95 Plan 21: The phase close Summary

`pnpm check:pr`, `95-check.mjs close` (57 checks) and `95-earlier-checks.mjs` (90 runs) all exit 0 on one HEAD, `3cf11110ddfd4546cfe9d038b234762758e203d1`; every one of the phase's 50 commits carries the one trailer and is explained.

## Task 1: the merge gate, the phase close and the earlier checks on one HEAD

HEAD at the start and at every later check: `3cf11110ddfd4546cfe9d038b234762758e203d1` (`git status --porcelain` listed only the owner's ` M README.md`, ` M .planning/config.json` and the untracked `.agents/`, `.codex/`, `.planning/state.json`, `assets/`, `.planning/milestones/` and `*.iter*.md` files).

| Command | Exit |
| --- | --- |
| `pnpm check:pr < /dev/null` (run alone, 18 of 19 steps; `pnpm mutation` skipped by design; last step `pnpm surface:self-test`: 25 passed) | 0 |
| `node 95-check.mjs close < /dev/null` (first run) | 1: `scratch-clean --check` found `coverage-close-devtools/coverage-summary.json` under the scratch root, left by the plan 20 coverage close (written before this plan began) |
| `node 95-check.mjs scratch-clean < /dev/null` (removes only the scratch root outside the repository; no commit, no tracked file) | 0 |
| `node 95-check.mjs close < /dev/null` (second run, same HEAD) | 0: `close: 57 checks pass on one HEAD` |
| `node 95-earlier-checks.mjs < /dev/null` | 0: `earlier-checks: 90 runs, all match their rows` |

The close's passing lines, in order: `base`, `trailers` (50 commits), `unchanged` (14 paths equal `phase_base`), one `commit` line for each of the 30 table commits, `stray` (50 commits, each explained), `scan-ids`, `scan-forbidden` (1011 added source and test lines), `net-held` (136 test files byte-identical), `base-pins-held`, `shape`, `comments`, `proof` (5 code commits, each one block of 9 steps at exit 0), `circular` (5 code commits, 244 files, no cycle), `barrel`, `stryker`, `rows --close` (13 base titles, none open), `changesets`, `records --close`, `evidence` for plans 05, 06, 08, 10, 11, 13 and 15, `scratch-clean --check` (last among the tree checks), then `95-mutation.mjs landed close: ok` and `landed coverage-close: ok`.

The earlier checks' rows that read `exit 1` (`93-check.mjs records`, `94-check.mjs records`: `spec/README.md` has gained more Change History entries since each earlier phase's base than that phase's check counts) are the rows the ledger predicts for the landed commits; the run's verdict is that all 90 match.

The phase's commits, in order (`git log --format='%h %s' e32704f0..HEAD`, oldest first):

- `2e37523d` docs(95-01): record the mutation base
- `7301d449` docs(95-01): complete the mutation base plan
- `5c5ade40` docs(95-02): record the coverage base
- `317b140a` docs(95-02): record the surface base
- `a6829e19` docs(95-02): complete the coverage and surface base plan
- `c9488aea` chore(95-03): add the phase check's shared modes
- `d9f44323` docs(95-03): complete the phase check's shared modes plan
- `6072f673` chore(95-04): add the phase check's net, rows, shape and proof modes
- `391c98eb` docs(95-04): complete the phase check's net, rows, shape and proof modes plan
- `c0e9cad9` docs(95-05): record the base titles of the edited test files
- `7f04b903` docs(95-05): record the phase check's shared modes seen failing
- `4c23e483` docs(95-05): complete the base titles and shared modes plan
- `22cd012a` chore(95-06): add the phase check's barrel, stryker, changesets, records and close modes
- `23ff45dc` docs(95-06): record the phase check's phase modes seen failing
- `5c7f2eb9` docs(95-06): complete the phase check's late modes plan
- `ef4cfc3f` chore(95-07): add the earlier-phase checks
- `4fba9260` docs(95-07): complete the earlier-phase checks plan
- `e8412b03` chore(95-08): correct the earlier-phase ledger the rehearsal falsified
- `427fbac3` docs(95-08): record the earlier-phase checks seen failing
- `28d8aaa3` docs(95-08): complete the earlier-phase rehearsal plan
- `97d00cbb` test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure
- `ac1ad10d` docs(95-09): record the base pins' proof
- `44d84811` docs(95-09): complete the base pins plan
- `35986cba` docs(95-10): record the base pins seen failing
- `b4c8b398` docs(95-10): complete the base pins' red-evidence plan
- `950e3356` refactor(95-11): state the unchanged-pair rule once as a writer over the parts
- `09e64d0d` docs(95-11): record the pair writer's proof and its pins seen failing
- `be823742` docs(95-11): complete the pair writer plan
- `a615307a` refactor(95-12): move each feed's held inputs and closed guard into the configure prologue
- `a5b4bb9c` docs(95-12): record the prologue move's proof
- `01d3f3f3` docs(95-12): complete the prologue move plan
- `8b31ad17` docs(95-13): record the held-input pins seen failing across the move
- `69d5224e` docs(95-13): complete the prologue variants plan
- `ebcb4ef1` refactor(95-14): publish the gates snapshot through the pair writer
- `d0c22dcd` docs(95-14): record the gates publish's proof
- `ba462a3f` docs(95-14): complete the gates publish plan
- `602bd22d` refactor(95-15): keep each gates source's previous failure in one memo
- `bbbb45ae` docs(95-15): record the failure memo's proof and its table seen failing against it
- `f08fbd62` docs(95-15): complete the gates failure memo plan
- `15a132a5` chore(95-16): add the devtools patch changeset
- `6481b114` docs(95-16): complete the devtools patch changeset plan
- `5d730c9a` docs(95-17): record the configure prologue decision
- `25012c24` docs(95-17): note the decisions the prologue move amends
- `eba9a2d0` docs(95-17): complete the configure prologue decision plan
- `684ad7a0` docs(95-18): state that the configure prologue holds each feed's inputs
- `0ca9fb16` docs(95-18): complete the configure prologue records plan
- `376f63ed` docs(95-19): record the mutation close
- `26087860` docs(95-19): complete the mutation close plan
- `76c29d9d` docs(95-20): record the coverage close
- `3cf11110` docs(95-20): complete the coverage close plan

## Task 2: the metadata commit and the trailer and stray rules

Before the metadata commit: `95-check.mjs trailers` printed `trailers: 50 commits since phase_base, each with the one trailer` and `stray` printed `stray: 50 commits since phase_base, each explained`, both exit 0. The verdicts after the metadata commit (`trailers`, `stray`, `scan-ids`, the `arch-wave-16` branch, no push) are in the executor's return, as the plan requires, not in a second commit.

## Deviations from Plan

**1. [Rule 3 - Blocking] A scratch child left by the previous plan failed the close's last tree check**
- **Found during:** Task 1, the first `close` run
- **Issue:** `scratch-clean --check` failed on `<S>/coverage-close-devtools/coverage-summary.json`, mtime before this plan began, so it was left by the plan 20 coverage close and not by `pnpm check:pr`.
- **Fix:** ran the phase check's own `scratch-clean` mode (it removes only the scratch root under the system temp directory, never a repository file), confirmed HEAD unchanged and the repository tree unchanged, then re-ran `close` on that same HEAD: exit 0. `pnpm check:pr` was not re-run, since nothing in the repository changed.
- **Files modified:** none
- **Commit:** none

**Total deviations:** 1 auto-fixed (1 blocking, outside the repository). **Impact:** none on the tree or the verdicts; the close was run twice on one HEAD and the second run is the one recorded.

## Known Stubs

None.

## Threat Flags

None. No package was added and no install ran (T-95-SC); nothing was pushed, merged, tagged, released or published (T-95-36); only explicit paths are staged (T-95-37).

## Self-Check: PASSED

- All three commands exit 0 on `3cf11110ddfd4546cfe9d038b234762758e203d1`, and HEAD was read unchanged between them.
- `trailers` and `stray` pass over the 50 commits before this plan's metadata commit.
