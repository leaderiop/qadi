---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 07
subsystem: testing
tags: [folds, madge, pre-verdict, scratch-clone, audit]
requires:
  - phase: QD-94 plan 04
    provides: the fold mode of 94-check.mjs and what it reads in 94-FOLDS.md
  - phase: QD-94 plan 06
    provides: the fold blocks seen failing
provides:
  - 94-FOLDS.md, born with the base madge row, the measured pre-verdict and an empty folds section
affects: [QD-94 plans 12, 13, 15]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 23569a6facb0bb9ef48249e82f8ecce6b9108b74
plan_head_after: 46bfc15b8dc8091c61639e7a66446f2b9af014e9
commits: 1

actuals:
  tokens: 25000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["the three folds applied cumulatively to a scratch clone of phase_base, each step measured with madge, tsc -b and the audit vitest project"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md
  modified: []

key-decisions:
  - "Task 1 and Task 2 share the plan's one commit, because both name 94-FOLDS.md as their only file and the plan's output is a single commit holding exactly it (decided autonomously)"
  - "The mark fold was applied to the clone without its tstyche pin and the unwritten-row fold with its identity pin row only as a text edit, as the plan states; the clone ran no tstyche, so no pre-verdict cell depends on either (decided autonomously)"

requirements: [AFOLD-04]
requirements-completed: []

duration: 20 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 07: The fold verdicts measured on a clone of the phase base Summary

**The three audit folds, applied cumulatively to a clone of `phase_base`, read madge none at 246, 245 and 244 files, `tsc -b` exit 0 each time and 734/734 audit tests after the mark and the unwritten row, and `94-FOLDS.md` is born with those rows.**

## Accomplishments

- Measured on a fresh clone at `22967ce9` on 2026-11-27, nothing under `packages/` touched in the repository:

  | Step | Madge | Audit `tsc -b` | Audit vitest |
  | ---- | ----- | -------------- | ------------ |
  | Base | none; 246 files | n/a | n/a |
  | Rows fragment | none; 246 files | exit 0 | — |
  | Mark | none; 245 files | exit 0 | 734/734 (37 files) |
  | Unwritten row | none; 244 files | exit 0 | 734/734 (37 files) |

- Every cell equals D-25's table from `fcd195f5`; the vitest count is the audit project's count at `phase_base` (no probe rows were added), so the order of D-23 stands on a re-measured base. The rows fragment's 246 is the empty case, recorded as measured: it removes import edges and deletes no file.
- `94-FOLDS.md` holds a header, `## Base` (`none; 246 files` at the full `phase_base` sha), `## Pre-verdict` (the table above, in ADR-QD-204's columns, with the clone's sha and the date) and an empty `## Folds`. `94-check.mjs fold` passes before and after the commit, `base` passes, `commit` judges the one commit with its one trailer.
- The tree is unchanged outside `.planning/` (`git status --porcelain -- packages spec scripts` is empty), the clone was removed with `scratch-clean`, and `scratch-clean --check` passes.

## Task Commits

1. Tasks 1 and 2: `46bfc15b` - `docs(94-07): record the fold verdicts measured on a clone of the phase base`

## Deviations from Plan

None - plan executed exactly as written. (Every measured step matched D-25, so the stop condition for a differing count did not arise.)

## Known Stubs

None.

## Next Phase Readiness

Plans 12, 13 and 15 each append their nine-step proof under `## Folds` with `fold --record`; `fold` already holds the three madge counts 246, 245 and 244 they must read.

## Self-Check: PASSED

- `94-FOLDS.md` exists; commit `46bfc15b` is an ancestor of HEAD and carries the one trailer.
