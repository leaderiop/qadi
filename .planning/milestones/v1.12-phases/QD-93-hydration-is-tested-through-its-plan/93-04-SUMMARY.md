---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 04
subsystem: testing
tags: [earlier-phase-checks, ledger, scratch-copies, pinned-checks, rehearsal]

requires:
  - phase: QD-93 plan 01
    provides: "phase_base a79258fa533ee4dbf8e249d06378d1b60444eb8b and the commit subject table the computed rows key on"
  - phase: QD-93 plan 02
    provides: "93-check.mjs (scratch, scratch-clean, commit) the ledger is measured and committed through"
provides:
  - "93-earlier-checks.mjs: 73 runs of Phase 85 to 92's tree-judging modes and self-tests from scratch copies, judged by a ledger measured at phase_base, with three computed rows keyed on exact subjects"
affects: [QD-93 plan 05, QD-93 plan 18]

actuals:
  tokens: 23000
  tasks: 2
  commits: 1
plan_head_before: 5f01a8146cab1f4157c2fa8024eaa7e5ec8cc621
plan_head_after: db15e193802006e7f7bca8d137c5978919626b3c

tech-stack:
  added: []
  patterns: ["a phase script that copies earlier scripts to scratch, runs them from the repository root and judges each against a base-measured ledger whose moved rows are keyed on exact commit subjects, with the predictions rehearsed on planted commits before the script is committed"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-earlier-checks.mjs
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-04-SUMMARY.md
  modified: []

key-decisions:
  - "Phase 92's modes run are golden-held, gatesfeed-body-held, shape, pins and records plus the three self-tests; pins is kept although the plan would drop it for reading commit history, because the history it reads (73dc1a62..HEAD) is an ancestor of this branch (decided autonomously)"
  - "The plan's planning-time prediction that no pinned check holds a touched test was wrong: 86-pinned-check.mjs and 91-pinned-check.mjs (plain and --all-applied) hold every react test at their bases, so three rows are computed on narrow, retarget and retire (decided autonomously)"
  - "Every row of 85 to 91 is a fixed row at this base: each equals the row 92-earlier-checks.mjs computes once every Phase 92 subject exists, so no row moved for a reason that is this phase's (decided autonomously)"

requirements-completed: []

duration: 50min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 04: The earlier-phase checks Summary

**`93-earlier-checks.mjs` re-runs 73 tree-judging modes and self-tests of the Phase 85 to 92 checks from scratch copies against a ledger measured on a clone at `phase_base`, with the three pinned rows that hold the react tests keyed on the exact subjects of `narrow`, `retarget` and `retire`.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b
commit: db15e193 (chore(93-04): add the earlier-phase checks)

## What was built

One file, ported from `92-earlier-checks.mjs`: it copies each earlier phase's scripts to `<S>/earlier/p85` to `p92` (Phases 90, 91 and 92 as repository-shaped copies with `git init` and `node_modules` linked; Phase 92's copy keeps its `QD-92-` prefix and holds `92-01-PLAN.md`, `92-mutation-base.json` and `92-ROWS.md` beside its scripts, with no library and no branch-pin rewrite, because Phase 92 worked on `arch-wave-17`), runs them from the repository root, and judges each against `LEDGER`. `--measure` prints the rows, `--self-test` drives every judge on planted text (62 cases), and `--base <rev>` names the commit the subjects are counted from for a clone where `93-mutation-base.json` does not exist yet. The run on the tree exits 0: `earlier-checks: 73 runs, all match their rows`.

## The run list (73)

| Phase | Modes run | Self-tests |
| ----- | --------- | ---------- |
| 85 to 91 | the 65 runs `92-earlier-checks.mjs` ledgers | 28 |
| 92 | `golden-held`, `gatesfeed-body-held`, `shape`, `pins`, `records` | 3 (`92-check.mjs`, `92-mutation.mjs`, `92-earlier-checks.mjs`) |

Dropped for Phase 92, each with its reason in the script's header: `base`, `commit`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `changesets`, `records --close`, `close` (they would judge this phase's commits by Phase 92's rules), `rows` (the ledger of the join test's titles, which only Phase 92's commits change), `circular` and `barrel` (`pnpm` and a build), `scratch`, `scratch-clean`, `variant`, `madge-probe`, `seen-failing` (clone, write or vitest). Every history mode of 85 to 91 stays dropped (v1.11 reached `main` as one squash commit, so none of their bases is an ancestor).

## Rows that differ from Phase 92's ledger

Measured on a clone at `phase_base`, every row of 85 to 91 equals the row `92-earlier-checks.mjs` computes once every subject of Phase 92 exists (compared line by line with a scratch script: no line differs, only the eight rows of Phase 92 are new). The rows that differ from `92-earlier-checks.mjs`'s ledger at Phase 92's own base are `85-check.mjs three-predicates` (exit 1 with two reasons, from `refactor(92-09)`) and the pinned rows of 87, 88, 90 and 91 (the devtools test files Phase 92's `refactor(92-08)`, `test(92-07)`, `refactor(92-09)` and `test(92-11)` edited). They are fixed rows here, and the header names each commit. Nothing was widened.

## Computed rows (written from what each earlier check reads)

The plan's planning-time grep said no pinned check of 85 to 91 holds a touched test file. That was wrong: `86-pinned-check.mjs` holds every path under `packages/react/test` at its base (`git diff -M --name-status`), and `91-pinned-check.mjs`, plain and with `--all-applied`, holds the same directory. Measured on a clone with planted commits that carry the exact subjects (no other row moved after any of the 14 subjects that exist in `SUBJECT`):

| Row | Base | Moves at | Moved line |
| --- | ---- | -------- | ---------- |
| `86-pinned-check.mjs` | exit 1, 21 reasons | `refactor(93-09): split the hydration events into one closed union per side` | `packages/react/test/HydrationEvent.test.ts is reported as M against its base, not unchanged` |
| | | `test(93-11): drive the engine tests through the public dehydrate entry point` | the same for `HydrationEngine.test.ts` and `HydrationSeedFields.test.ts` |
| | | `test(93-11): retire the drop-event file now that each row has one seam` | `packages/react/test/HydrationDropEvents.test.ts was deleted` |
| `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied` | exit 1, 69 reasons (one set for both) | the same three subjects | `<file>: differs from its base text at line <n>` for the three edited files, `was deleted` for the fourth |

`export`, `seam`, `golden`, `conformance`, `pins`, `fold`, `stryker`, `decision`, `amendments`, `behaviours`, `changeset` and `kill` stay in `SUBJECT` and move no row (files they add are not held; the files they edit are read by no kept run, or read in a way they leave passing). Each reading is written in the header, including `86-check.mjs owner-shape`'s read of `stryker.react.mjs`'s `mutate` list, which naming `HydrationEngine.ts` leaves passing.

## Rehearsal done before the commit

On a fresh clone at `phase_base` the script judged `73 runs, all match their rows` with no subject, and again after each of the 14 planted commits in order (`export`, `seam`, `golden`, `conformance`, `narrow`, `pins`, `retarget`, `retire`, `fold`, `stryker`, `decision`, `amendments`, `behaviours`, `changeset`), each exiting 0 with the computed rows moved as predicted. Plan 05 still owns the formal rehearsal and the seen-failing evidence.

## Task Commits

1. **Tasks 1 and 2: the script and its measured ledger** - `db15e193` (chore). The two tasks edit one file and the plan names one commit for it, so they share it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan's prediction that no pinned check holds a touched test**
- **Found during:** Task 1 (the grep of every copied script, then the planted-commit measure)
- **Issue:** 86-pinned and 91-pinned hold the four react test files this phase edits or deletes.
- **Fix:** three computed rows keyed on `narrow`, `retarget` and `retire`, rehearsed on planted commits.
- **Commit:** `db15e193`

### Departures from the plan's text (decided autonomously)

- `pins` of Phase 92 is run, not dropped: it reads only Phase 92's own pin commit, an ancestor of this branch, and holds the `NOT_CALLABLE_PIN_BUDGET` row and its AGENTS.md row in two files this phase edits. The same holds for `golden-held`, which the plan keeps.
- Plain `92-check.mjs records` is run (the plan names only `records --close` as dropped); it reads `spec/behaviors/28-devtools-screens.md` and `spec/invariants.md`, the files plan 15 edits.
- `SUBJECT` holds 15 subjects, the plan's "at least" list: `export`, `seam`, `golden`, `conformance`, `narrow`, `pins`, `retarget`, `retire`, `fold`, `stryker`, `decision`, `amendments`, `behaviours`, `changeset`, `kill`.
- Tasks 1 and 2 were committed together as the plan's one commit.

**Total deviations:** 1 auto-fixed (Rule 1), 4 departures from the plan's text. **Impact:** the ledger judges more rows than the plan listed, all of them rows that answer on this branch.

## Issues Encountered

None. One measure run took over two minutes (a pinned check running a TypeScript child); the rerun took seconds.

## Risk

- The pinned rows (86 to 91) read the earlier phases' base commits through `git show` and `git diff`, reachable only from the local `arch-wave-16` branch. If that branch is deleted and the objects collected, those rows fail with git's own error and say nothing about this phase.
- A prediction the rehearsal could not test: when the deleted drop-event file's rows live on in an added test file, `git diff -M` may pair the two and each row would read `moved to` with both paths. That is a reviewed edit in plan 18, not a widened row.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

Plan 05 rehearses the three computed rows on a planted clone (`node <D>93-earlier-checks.mjs --base <rev>` for a clone without the base record) and sees the script fail on a moved line and on an unrowed run. `<S>` was removed with `scratch-clean`, `scratch-clean --check` passes and `git status --porcelain -- packages spec scripts` is empty.

## Self-Check: PASSED

- `node 93-earlier-checks.mjs --self-test`: `self-test: 62 passed`; the run on the tree exits 0 with `earlier-checks: 73 runs, all match their rows`.
- `node 93-check.mjs commit "chore(93-04): add the earlier-phase checks" 93-earlier-checks.mjs` exits 0; `db15e193` is an ancestor of HEAD with exactly the one trailer.

---
*Phase: QD-93-hydration-is-tested-through-its-plan*
*Completed: 2026-11-27*
