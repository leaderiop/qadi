---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 05
subsystem: testing
tags: [earlier-phase-checks, rehearsal, planted-commits, red-evidence]

requires:
  - phase: QD-92 plan 04
    provides: "92-earlier-checks.mjs and its seven computed rows keyed on exact subjects"
  - phase: QD-92 plan 02
    provides: "92-check.mjs scratch, scratch-clean and variant"
provides:
  - "every computed row of 92-earlier-checks.mjs rehearsed on a clone at phase_base with the table's later subjects planted in order: each flips at exactly its subject, no prediction falsified"
  - "92-RED-EVIDENCE.md: the earlier-phase checks seen failing on a moved line before its subject and on a run no row names"
affects: [QD-92 plan 16]

actuals:
  tokens: 1500
  tasks: 2
  commits: 1
plan_head_before: 6c32cf46ab9aed5c13871e3ba4a812725226111c
plan_head_after: 9503095e0b804f379f9e031792cbec075d26d830

tech-stack:
  added: []
  patterns: ["a planted-commit rehearsal: a scratch clone at the base, the script copied in uncommitted, one commit per table subject, the judging run after each"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "No correction commit: the rehearsal falsified no prediction, so `chore(92-05): correct the earlier-phase ledger the rehearsal falsified` does not exist (decided autonomously)"
  - "The rehearsal planted every table subject from plan 06 on, nineteen commits, not only the ten the script keys on, so a commit of another plan cannot move a row unnoticed (decided autonomously)"
  - "The rehearsal driver lives in the session scratchpad, not the repository: it is a one-off, and the committed script already judges each state the driver builds (decided autonomously)"

requirements-completed: []

duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 05: The earlier-phase checks rehearsed and seen failing Summary

**Every computed row of `92-earlier-checks.mjs` flips at exactly its own subject on a clone with nineteen planted commits, so no prediction needed correcting, and the script is seen failing on a moved line before `join` and on an unrowed run.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
commit: 9503095e (docs(92-05): record the earlier-phase checks seen failing)

## The rehearsal (Task 1)

`92-check.mjs scratch earlier-rehearsal --at phase_base` gave a clone at the base; the committed script was copied into its phase directory uncommitted. A driver (scratchpad, not committed) planted one commit per row of the subject table from plan 06 to plan 16 in table order (nineteen commits, the exact subjects), each carrying the edit its subject makes to what the rows read, and ran `92-earlier-checks.mjs --base <phase_base>` (judging) and `--measure` after the base and after every commit. All 20 judging runs exited 0 with `earlier-checks: 65 runs, all match their rows`. Because each run is judged against the ledger resolved for the subjects present at that point, a row that moved early or late, or did not move, would have failed there.

What each subject moved (the computed rows only; counts are the reasons each row prints):

| Subject | Rows moved | Added reason |
| ------- | ---------- | ------------ |
| base | none | `85 three-predicates` exit 0; 87: 5, 88: 3, 90: 12 (13 with `--all-applied`), 91: 63 |
| `test(92-06)` golden | none | a new test file only |
| `test(92-07)` quiet | 87, 88, 90, 90 `--all-applied`, 91, 91 `--all-applied` | `DockModel.test.ts: differs from its base text at line <n>` |
| `refactor(92-08)` move | the same six | `ConfigureRule.test.ts: differs from its base text at line <n>` (the barrel and `src/index.ts` print at the base already, so no line is added for them) |
| `refactor(92-09)` join | `85 three-predicates` and the six | exit 1 with the two reasons (guard read 0 times, `isUnsampled(` call outside the guard); `Gates.test.ts`, `Lens.adapter.test.tsx`, `Lens.questions.characterisation.test.tsx` |
| `test(92-11)` pins | 88, 90, 90 `--all-applied`, 91, 91 `--all-applied`; 87 unchanged | `surface.tst.ts: differs from its base text at line <n>` (88: `before the region stop-ledger-refusals`) |
| `docs(92-12)` x2, `docs(92-13)`, `docs(92-14)`, `chore(92-14)`, every docs/test/chore commit of plans 07 to 16 that carries no key | none | none |

Every non-computed row (`feeds-supply-only-engine`, `barrels --text`, `rule`, `onfailure-gone`, every `records`, the self-tests) held at every one of the 20 states, so the predictions plan 04 left "unmoved by prediction" held under the planted edits too: the planted `move` regrouped the barrel into the four lines of the barrel regroup and moved the feed's three declarations out of `GatesFeed.ts` into `Gates.ts`.

At the end state the pinned rows print 87: 10, 88: 9, 90: 18 (19), 91: 69, and `three-predicates` its two reasons: the base set plus exactly the moved lines of the table, no line twice.

## The two variants (Task 2)

Recorded in `92-RED-EVIDENCE.md` under `## Plan 05`, each a scratch clone run through `92-check.mjs variant ... script 92-earlier-checks.mjs`:

1. `earlier-moved-early`: in a clone at HEAD, `supplied === undefined && isUnsampled(status)` replaced by `isUnsampled(status)` in `DockModel.ts` and committed under a subject outside the table. Seen failing, exit 1: `85-check.mjs three-predicates: expected exit 0, got exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once`.
2. `earlier-unrowed`: one run (`mk("p86", "86-check.mjs", "owner-shape", "--again")`) added to `RUNS` with no `LEDGER` row. Seen failing, exit 1: `unexpected run: 86-check.mjs owner-shape --again`.

Neither block says `result: passed, not evidence` (the one match of that phrase is the file's own header text). The scratch root was removed with `scratch-clean` and `scratch-clean --check` exits 0.

## Task Commits

1. **Task 1: the rehearsal** - no commit (nothing falsified)
2. **Task 2: the earlier-phase checks seen failing** - `9503095e` (docs); `92-check.mjs commit` confirms exactly one commit with that subject, exactly `92-RED-EVIDENCE.md`, and the one trailer.

**Plan metadata:** the `docs(92-05): complete` commit that carries this file.

## Decisions Made

Decided autonomously (autonomous run): see `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug, in the rehearsal's own planted edit, not in the ledger] The first rehearsal planted a wrongly grouped barrel**
- **Found during:** Task 1
- **Issue:** my first planted `refactor(92-08)` edit wrote a second type group for `./model/Gates.ts` and put it before the value group. `91-check.mjs rule` (the `named-barrel` rule) rightly failed from that commit on, sixteen runs in all.
- **Fix:** the plant now writes the four lines the barrel regroup specifies (value group, then the one type group holding `GatesSnapshot`, then the feed's two groups); the rehearsal was run again from a fresh clone and all 20 runs passed. The failure was in the planted edit, not in a prediction: no ledger row was touched.
- **Files modified:** none in the repository
- **Commit:** none

### Departures from the plan's text

- `git status --porcelain -- .planning/milestones` is not empty: it lists `.review-diagnostics/` under QD-62 and `.gitkeep` under QD-68.1 and the `*.iter*.md` files, all untracked and present before this plan (plan 04's summary names them). This plan edited nothing under `.planning/milestones/`; `git status --porcelain -- packages spec scripts` is empty.
- The rehearsal planted all nineteen table subjects after plan 05's, not only the ten keyed ones.

**Total deviations:** 1 (Rule 1, in scratch). **Impact:** none on the repository.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

Plan 06 pins the join's input combinations. The ledger is rehearsed: plan 16 runs the script on the real tree after the commits exist and reconciles only if the real edits differ from the planted ones (its optional `chore(92-16)` commit). The real commits may edit more files than the planted ones; any further held file a real commit touches would show as an `unexpected reason` there.

## Self-Check: PASSED

- `node 92-earlier-checks.mjs --self-test`: `self-test: 63 passed`; the run on the tree: `earlier-checks: 65 runs, all match their rows`.
- `node 92-check.mjs commit "docs(92-05): record the earlier-phase checks seen failing" 92-RED-EVIDENCE.md` exits 0; `9503095e` is an ancestor of HEAD; `scratch-clean --check` exits 0; `git status --porcelain -- packages spec scripts` is empty.

---
*Phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions*
*Completed: 2026-11-27*
