---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 21
subsystem: coverage
tags: [coverage-close, line-weighted, earlier-phase-ledger, reconcile]
requires:
  - phase: QD-94 plan 02
    provides: the coverage base (100 on all four metrics, 23 files, `index.ts` unmeasured)
  - phase: QD-94 plan 20
    provides: the mutation close; no kill commit landed
provides:
  - 94-coverage-close.json, the audit coverage close (21 files, 100 on all four metrics, the seven close files)
  - the earlier-phase ledger confirmed against the landed commits with no correction
affects: [QD-94 plan 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 06cdba0e2e9b48dc0d320685f8ae73c32107b174
plan_head_after: cc78801681108aa003aa785164e72e65660c234b
commits: 1

actuals:
  tokens: 4200
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a coverage close is read as covered over total per close file, the two folded targets against the line-weighted sum of their sources, never as a rounded percentage"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-coverage-close.json
  modified: []

key-decisions:
  - "No ledger reconcile commit: `94-earlier-checks.mjs` (82 runs) and its `--self-test` (81) pass on the landed tree, no computed row printed other than its moved form, and no table commit without a `SUBJECT` key moved a row, so `chore(94-21): reconcile the earlier-phase ledger with the landed commits` does not exist (the plan's own condition: with no finding, make no commit) (decided autonomously)"
  - "The optional kill subject has no commit (plan 20 landed none) and needs no `SUBJECT` key; the script's own row asserting `SUBJECT` holds no `kill` key and `USED_SUBJECTS` no `test(94-20)` subject holds"

requirements-completed: []

duration: 6 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 21: The coverage close and the earlier-phase ledger Summary

Coverage on the folded tree is 100 on lines, functions, branches and statements over 21 audit files, every one of the seven close files covered in full, and the earlier-phase ledger needed no correction because every row already matches the landed commits.

## Accomplishments

- `node 94-mutation.mjs coverage close` ran alone with stdin closed, 37 test files and 749 tests passing, exit 0, report written to the system temp; it wrote `94-coverage-close.json`. No root `.vitest/` was left and the (gitignored) `coverage/` was not committed.
- Audit total at the close: lines 100, functions 100, branches 100, statements 100 (each at least 90; equal to the base). Files: 21, down from the base's 23 because `CodecMade.ts` and `UnwrittenRow.ts` are folded away.
- The seven close files, lines covered over total, close against the base side:
  - `AuditEntry.ts` 24/24 against 26/26 (`AuditEntry.ts` 20/20 plus `CodecMade.ts` 6/6, line-weighted)
  - `AuditWriteOutcome.ts` 15/15 against 15/15 (`AuditWriteOutcome.ts` 9/9 plus `UnwrittenRow.ts` 6/6, line-weighted)
  - `HostBatch.ts` 26/26 (27/27), `ArchiveFacts.ts` 28/28 (28/28), `Retention.ts` 37/37 (37/37), `AuditArchive.ts` 64/64 (64/64), `AuditWriteReport.ts` 58/58 (58/58)
  - every one is fully covered, so none fell below its base side (a file that is 100 at both ends cannot fall).
- `landed coverage-close` ok; `94-check.mjs commit "docs(94-21): record the coverage close"` ok; one trailer.
- Ledger: `94-earlier-checks.mjs --self-test` 81 passed; the plain run, "82 runs, all match their rows", exit 0. The rows whose printed output names a difference (`87-`, `88-`, `90-pinned-check.mjs`, `93-check.mjs records`) are the expected moved forms of earlier phases' checks, each equal to its ledger row.
- `94-check.mjs scratch-clean`: scratch directory removed; no `.vitest/` and no `.stryker-tmp/` in the repo.

## Task Commits

1. Task 1: `cc788016` `docs(94-21): record the coverage close` (`94-coverage-close.json`; one trailer).
2. Task 2: no commit, by the plan's own condition (no finding).

## Reconciled rows

None. No row had a predicted line falsified by a landed commit, and no row was moved by an unkeyed table commit (the kill commit does not exist), so no `SUBJECT` key was added and nothing was widened.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `94-coverage-close.json` exists; commit `cc788016` is an ancestor of HEAD, carrying exactly one trailer and exactly that one path.
- `landed coverage-close`, the plain earlier run and its self-test, and `scratch-clean` all exit 0.
