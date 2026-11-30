---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 05
subsystem: testing
tags: [earlier-phase-checks, rehearsal, planted-commits, red-evidence, ledger]

requires:
  - phase: QD-93 plan 04
    provides: "93-earlier-checks.mjs with its three computed pinned rows keyed on the exact subjects of narrow, retarget and retire"
  - phase: QD-93 plan 02
    provides: "93-check.mjs scratch, variant and scratch-clean, and the evidence file with its plan headings"
provides:
  - "Every SUBJECT of 93-earlier-checks.mjs rehearsed on a planted clone (16 runs, all matching the ledger); no prediction falsified, so no correction commit"
  - "93-RED-EVIDENCE.md Plan 05: the rehearsal's account and four blocks seen failing (earlier-held-file, earlier-ledger-row, earlier-twice, earlier-pair)"
affects: [QD-93 plan 18]

actuals:
  tokens: 21000
  tasks: 2
  commits: 1
plan_head_before: 195fcdbe073a9a35018894597dca6926a2f88306
plan_head_after: b708cf9474ed6b00202b8a56479ae82a853f15bc

tech-stack:
  added: []
  patterns: ["a ledger's computed rows rehearsed by planting one commit per subject in a scratch clone, running the script before the first and after every one, and again with a deletion staged but not yet committed under its subject"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-05-SUMMARY.md
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "No correction commit: every prediction held on the plain rehearsal, so 93-earlier-checks.mjs is untouched and the optional chore(93-05) subject is not used (decided autonomously)"
  - "The git rename-pairing risk plan 04 named was measured with a second clone and recorded as a fourth failing block; the retire row is not widened to accept the moved-to wording, because the rows the phase writes are rewritten as plan rows and conformance tables, not copied (decided autonomously)"
  - "The variants pass 93-earlier-checks.mjs as a bare script name, the only form the variant kind accepts for a script of the phase directory (decided autonomously)"

requirements-completed: []

duration: 40min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 05: The earlier-phase checks rehearsed and seen failing Summary

**Every one of the 15 `SUBJECT`s of `93-earlier-checks.mjs` was planted as an exact-subject commit on a scratch clone and the script matched its ledger after each of 16 runs, with the pinned rows moving only on `narrow`, `retarget` and `retire`; the script was then seen failing on a held file, a changed ledger row, a duplicated subject and git's rename pairing.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b
commit: b708cf94 (docs(93-05): record the earlier-phase checks seen failing)

## Rehearsal (Task 1)

Clone: `node 93-check.mjs scratch earlier-rehearsal` at `195fcdbe`. A driver kept outside the repository planted one commit per subject in the table's order (subject text read from the script's own `SUBJECT`, which the script checks against the plan table), each with the one trailer, and ran `93-earlier-checks.mjs` from the clone's root before the first and after every one. The planted edits are the phase commit's effect on what a kept run reads, using the real file text where one exists: the engine's planners exported, the seeded question's import and call renamed, the house-style budget literal and the AGENTS.md table, the stryker list and header, the three spec documents restated and the drop-event test deleted with `git rm`.

| Run | Result |
| --- | ------ |
| no subject | exit 0, 73 runs, all match their rows |
| after `export` | exit 0, all match |
| after `seam` | exit 0, all match |
| after `golden` | exit 0, all match |
| after `conformance` | exit 0, all match |
| after `narrow` | exit 0, all match (the three pinned rows hold `HydrationEvent.test.ts`) |
| after `pins` | exit 0, all match |
| after `retarget` | exit 0, all match (the three pinned rows hold the engine and seed fields tests) |
| after `retire` | exit 0, all match (the three pinned rows hold `HydrationDropEvents.test.ts was deleted`) |
| after `fold` | exit 0, all match |
| after `stryker` | exit 0, all match |
| after `decision` | exit 0, all match |
| after `amendments` | exit 0, all match |
| after `behaviours` | exit 0, all match |
| after `changeset` | exit 0, all match (the unjudged plant of plan 04, now judged) |
| after `kill` | exit 0, all match |

The D-06 boundary was run in both directions. Between `retarget` and `retire` the run passes with the unmoved lines and after `retire` with the moved line. The first pass also stopped on the deletion (a driver error left it staged but not committed): with the subject absent the three pinned rows printed `HydrationDropEvents.test.ts was deleted` and the script failed naming each as an unexpected reason; after the commit that carries the subject the same run passed. A moved line before its subject is therefore a finding, as the row requires.

`behaviours` restates every `HydrationDropEvents.test.ts` mention in the spec as `HydrationConformance.test.ts` and adds BEH-QD-801 and INV-QD-431 headings: no earlier `records` mode fails, between `retire` and `behaviours` (where `spec/invariants.md` still names the deleted file, lines 2024, 4479 and 4491) or after. The prediction in the header, that no kept run reads those paragraphs, is measured.

The rename-pairing risk plan 04 named was reproduced on a second clone (`earlier-pair`) by planting `HydrationConformance.test.ts` as a near copy of the deleted file: each pinned row then prints `packages/react/test/HydrationDropEvents.test.ts moved to packages/react/test/HydrationConformance.test.ts` in place of `was deleted`, the script exits 1 naming the missing and the unexpected reason in each of the three rows. The conformance and plan tests of this phase are table and value rewrites of the file's rows, not copies, so the pairing is not expected. If plan 18's run shows it, the correction is a reviewed edit of the `retire` line in `93-earlier-checks.mjs`, not a widened row. The header sentence "a risk the rehearsal could not test" is left as written; the evidence file now records the measured wording.

## Seen failing (Task 2)

Four blocks under `## Plan 05` in `93-RED-EVIDENCE.md`, each `result: seen failing`:

| Label | What | Failing text |
| ----- | ---- | ------------ |
| `earlier-held-file` | `QuestionBook.test.ts`, held by both pinned checks and equal to its base, gains a line | `86-pinned-check.mjs: unexpected reason "…QuestionBook.test.ts is reported as M against its base, not unchanged"`, and 91's two rows `differs from its base text at line 364` |
| `earlier-ledger-row` | the clone's copy of the script has `React` changed to `Vue` in the `no-react-in-model` row | `expected the line "…imports Vue", got "…imports React"` |
| `earlier-twice` | two empty commits carry the `export` subject | `2 commits carry the subject: refactor(93-06): export the two hydration planners and name their plans` |
| `earlier-pair` | the deleted drop-event file is paired with an added near copy | `missing reason "…was deleted"` and `unexpected reason "…moved to …HydrationConformance.test.ts"` |

The scratch root was removed with `scratch-clean`; `scratch-clean --check` passes and `git status --short -- packages spec scripts stryker.react.mjs AGENTS.md .changeset` is empty.

## Task Commits

1. **Task 1: the rehearsal** - no commit (every prediction held; no correction was needed)
2. **Task 2: the earlier checks seen failing** - `b708cf94` (docs)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The variant's script argument**
- **Found during:** Task 2
- **Issue:** the plan names the script by its repository path; `variant ... script` accepts a script of the phase directory only as a bare name.
- **Fix:** `93-earlier-checks.mjs` as the argument.
- **Commit:** `b708cf94`

### Departures from the plan's text (decided autonomously)

- The plan's verify greps `label: <name>$`; blocks are written as `### <label>` headings (the shape `evidenceBlock` and the close's reader use, as plan 03 did), so each of the three labels was checked as `### <label>: `.
- A fourth block (`earlier-pair`) was added beyond the three the plan names, because the risk plan 04 handed on could be reproduced.
- The label of each block starts with its name followed by `: <what>`, as plan 03's convention requires.

**Total deviations:** 1 auto-fixed (Rule 3), 3 departures from the plan's text. **Impact:** none on the ledger; `93-earlier-checks.mjs` is unchanged.

## Issues Encountered

None. A driver slip left the retire deletion staged but uncommitted for one run; it produced the before-subject failure recorded above and was then committed.

## Risk

- The rehearsal plants stand-in edits where no kept run reads a file's body; a real commit that edits a file in a way an earlier `records` mode reads (a pinned-by list naming a test that does not exist) would still be caught only by plan 18's run on the real commits.
- The pinned rows (86 to 91) read the earlier phases' bases from the local `arch-wave-16` branch; deleting it fails them with git's own error.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

Plan 06 may land the first phase commits. After each, `node <D>93-earlier-checks.mjs` should answer as the rehearsal did; plan 18 runs it on the real commits and corrects a prediction only then.

## Self-Check: PASSED

- `node 93-earlier-checks.mjs --self-test`: `self-test: 62 passed`; the run on the tree exits 0 (`73 runs, all match their rows`).
- `node 93-check.mjs commit "docs(93-05): record the earlier-phase checks seen failing" 93-RED-EVIDENCE.md` exits 0; `b708cf94` is an ancestor of HEAD with exactly one trailer.
- `scratch-clean --check` passes; the tree is clean outside `.planning/`.

---
*Phase: QD-93-hydration-is-tested-through-its-plan*
*Completed: 2026-11-27*
