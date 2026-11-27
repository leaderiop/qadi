---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 10
subsystem: testing
tags: [earlier-phase-checks, ledger, rehearsal, planted-clone, evidence]
requires:
  - phase: QD-94 plan 08
    provides: 94-earlier-checks.mjs, its SUBJECT keys and the computed pinned rows
  - phase: QD-94 plan 09
    provides: Phase 93's runs and the computed 93-check.mjs records row
provides:
  - every computed row of the earlier-phase ledger seen moving on a cumulative planted clone, one run per planted commit, each at its predicted line
  - the earlier checks seen failing on three planted defects (a held audit test, a changed fixed row, a keyed subject landed twice), under ## Plan 10 of 94-RED-EVIDENCE.md
affects: [QD-94 plan 11, QD-94 plan 12, QD-94 plan 13, QD-94 plan 15, QD-94 plan 18, QD-94 plan 19, QD-94 plan 21]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 5ae71778d81586c946ae9efcc5c6110947180a2a
plan_head_after: 68bf72a9b12af0d0791f931d5146c655d537e258
commits: 1

actuals:
  tokens: 2400
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a ledger prediction accepted only after a cumulative planted clone, carrying each subject's exact text and the edits its plan makes, ran the judge once per planted commit and every run matched", "a defect variant for a script whose 'fixed' and 'computed' rows are both judged by set comparison"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-10-SUMMARY.md
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "No ledger correction was needed, so the optional chore(94-10) commit does not exist: every predicted line was measured true (decided autonomously)"
  - "The plan's example file for the held-file defect, RowListAdmission.test.ts, is not held by 89-pinned-check.mjs (it was added after Phase 89's base) and 91-pinned-check.mjs already prints it, so a line added to it moved no row; the first variant passed and was removed as not evidence, and the defect was redone on ArchiveRoundTrip.test.ts, which both pinned checks hold and no commit of the phase edits (decided autonomously)"
  - "The planted folds were applied as the real edits of plans 12, 13 and 15 (the type moved with its importers re-pointed, the record and its guard moved into AuditEntry.ts with CodecMade.ts deleted, the unwritten row moved into AuditWriteOutcome.ts with UnwrittenRow.ts deleted and the test files retargeted), and the spec commits used the real scripts/spec-revise.mjs, so the rehearsal tested the real shape and not a minimal plant (decided autonomously)"

requirements-completed: []
status: complete
---

# Phase 94 Plan 10: The earlier-phase checks rehearsed and seen failing Summary

**Every computed row of `94-earlier-checks.mjs` was seen moving to its predicted line on one cumulative planted clone (eight planted commits, eight runs, each exiting 0 with all 82 runs matching), and the earlier checks were seen failing on a held audit test, a reworded fixed row and a doubled keyed subject.**

## Performance

- **Tasks:** 2
- **Files modified:** 1 (`94-RED-EVIDENCE.md`, +113 lines); this summary
- **Commits:** 1 task commit (`68bf72a9`); no ledger correction commit

## Task 1: the rehearsal

One scratch clone of HEAD (`94-check.mjs scratch rehearsal`), then in table order one planted commit per `SUBJECT` key plus the changeset, each carrying the subject byte for byte and the one trailer. After each commit the clone's copy of the script ran from the clone root; each run exited 0 with `earlier-checks: 82 runs, all match their rows` (outputs kept in `<S>/rehearsal-1.txt` to `rehearsal-8.txt` and a final `--measure`, removed by `scratch-clean`, as the plan intends).

| Stage | Planted commit (as the plan makes it) | Row it moves | Predicted line | Measured |
| ----- | ------------------------------------- | ------------ | -------------- | -------- |
| 1 | `test(94-11)`: one `describe` with the fifteen-test loop appended to `ForeignRows.test.ts` | `91-pinned-check.mjs` and `--all-applied` | `ForeignRows.test.ts: changed by <sha> "<subject>", and phase 89's pinned check holds it (only "refactor(91-12)..." may)` | matched; the hash printed was `863b107c60`; `89-pinned-check.mjs` unmoved, as predicted |
| 2 | `refactor(94-12)`: `RowsRefusalCases` cut from `CodecMade.ts`, declared in `HostBatch.ts` after `NowRefusalCases`, `ArchiveFacts.ts`, `Retention.ts` and `HostBatch.tst.ts` re-pointed, comments re-worded; `CodecMade.ts`'s header untouched (it never named the fragment) | `89-pinned-check.mjs` | `CodecMade.ts: the text between regions differs from its base text at line <n> (between dataImport and rowsRefusal)` | matched (the region pair the plant of plan 08 produced is the one the real edit produces) |
| | | `91-pinned-check.mjs` and `--all-applied` | `HostBatch.tst.ts: differs from its base text at line <n>` | matched (line 16) |
| 3 | `refactor(94-13)`: `codecMade` and `isCodecMade` in `AuditEntry.ts`, the guard and imports of `HostBatch.ts`, the `AuditArchive.ts` comment, a pin added to `AuditEntry.tst.ts`, `CodecMade.ts` deleted | `89-pinned-check.mjs` | `CodecMade.ts was deleted` (replacing stage 2's line) and `AuditEntry.tst.ts: differs from its base text at line <n>` | matched (line 12) |
| | | `91-pinned-check.mjs` and `--all-applied` | `AuditEntry.tst.ts: differs from its base text at line <n>` | matched |
| 4 | `refactor(94-15)`: the row moved into `AuditWriteOutcome.ts` over the real union, `AuditWriteReport.ts` and the two unwritten row tests retargeted, `UnwrittenRow.ts` deleted | all three pinned rows | `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts: differs from its base text at line <n>` | matched (lines 12 and 9) |
| 5 | `chore(94-17)`: the audit patch changeset | none | no move | matched, nothing moved (run with the tree clean: the clone's own stash was used for the uncommitted spec edits of the next stage) |
| 6 | `docs(94-18)` decision: ADR 207 born, its index entry, `spec-revise.mjs` on `spec/README.md` and `spec/traceability.md`, one row each | `93-check.mjs records` | `spec/README.md gained 2 ...: 1.420, 1.419` and `spec/traceability.md gained 2 ...: 1.339, 1.338` | matched; the real tool bumped `1.419` to `1.420` and `1.338` to `1.339` |
| 7 | `docs(94-18)` amendments: `spec-revise.mjs` once on each of ADR 161, 190, 202, 204 with a dated note, the index statuses, the README row grown in place | none | no move | matched: the four ADRs and the born ADR gain one entry each, `index.yaml` carries none |
| 8 | `docs(94-19)`: `spec-revise.mjs` on `33-audit-pipeline.md` (`1.34` to `1.35`) and `invariants.md` (`1.238` to `1.239`), two sections each, README and traceability rows grown in place | `93-check.mjs records` | adds `spec/invariants.md gained 2 ...: 1.239, 1.238` | matched; README and traceability stay at the two lines of stage 6 (growing a row adds no entry); `33-audit-pipeline.md` gains one, which the check allows |

`--measure` on the final planted state printed 14 lines for `89-pinned-check.mjs` (its base 10, `CodecMade.ts` deleted, `AuditEntry.tst.ts`, `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts`), 78 for each of the two `91-pinned-check.mjs` rows (73 plus four differing tests and the commit line) and 3 for `93-check.mjs records`: exactly the sets `resolve(LEDGER, every subject)` expects.

The two risks the plans 08 and 09 handed over:

- `89-check.mjs entry-points-first` and every `records` row were judged fixed at every stage and held: the real fold edits leave the first statement of `archiveAuditTrail`, `verifySequenceIntegrity`, `planRetention`, `planPurge` and `verifiedArchiveFacts` alone, and no spec bump changes a pinned-by list.
- The `records` versions `1.420`, `1.339` and `1.239` are what the real `spec-revise.mjs` prints when each document is bumped once from Phase 93's version.

## Task 2: the three defects

Each on its own scratch clone, run through `94-check.mjs variant … script 94-earlier-checks.mjs`; each variant exited 0 (the run failed). The blocks are under `## Plan 10`.

- `earlier-held-file`: one line committed to `packages/audit/test/ArchiveRoundTrip.test.ts`; `89-pinned-check.mjs`, `91-pinned-check.mjs` and `--all-applied` each print an unexpected `differs from its base text` reason.
- `earlier-ledger-row`: the `85-check.mjs frame-reads-status` row of the clone's copy reads `only` for `alone`; the run prints `expected the line "...only", got "...alone"`.
- `earlier-twice`: two clone commits carry the foreign rows subject; the run stops before any copy with `2 commits carry the subject: ...`.

`evidence --plan 10 earlier-held-file earlier-ledger-row earlier-twice` exits 0, `--self-test` prints 81 passed, the plain run on the tree prints `earlier-checks: 82 runs, all match their rows`, `scratch-clean` and `scratch-clean --check` pass, and `94-check.mjs commit "docs(94-10): record the earlier-phase checks seen failing"` exits 0.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in the plan's text] The example file of the held-file defect was not held**
- **Found during:** Task 2
- **Issue:** The plan names `RowListAdmission.test.ts` "for example, once its membership in the held set is confirmed". It is not in Phase 89's base listing, so `89-pinned-check.mjs` does not hold it, and `91-pinned-check.mjs` already prints it as differing (the ledger holds that line), so a committed line there moved no row: the first variant read `passed, not evidence`.
- **Fix:** The block was removed and the defect redone on `ArchiveRoundTrip.test.ts`, which Phase 89 held at its base byte for byte, no commit of this phase edits, and the earlier checks print nothing about.
- **Files modified:** `94-RED-EVIDENCE.md`
- **Committed in:** `68bf72a9`

**Total deviations:** 1 auto-fixed (1 plan text corrected). **Impact:** none on the ledger; the evidence is of the defect the plan names.

## Decisions Made

See key-decisions. Plan 21's reconcile has nothing to correct from this rehearsal.

## Issues Encountered

A shell line of mine (`cat > file` with no input) waited on stdin for ten minutes before it was released; nothing in the repository or the clone was affected.

## Risk

- The `93-check.mjs records` moved lines hold on the date of the bump: Phase 93's five `Amended in CCR-QD-485 (..., 2026-11-27)` notes in `spec/invariants.md` are compared with the date of the newest revision. Measured on the clone with the invariants bump dated `2026-11-28`, the run printed five more lines, `spec/invariants.md: the note is dated 2026-11-27, the revision 1.239 is dated 2026-11-28`, so the ledger's set would be falsified. Plans 18 and 19 take `--date` from the day of the edit; if plan 19 runs on another day than 2026-11-27, plan 21 reconciles by adding those lines (five identical ones) for the `behaviours` subject with that reason, not by widening.
- The rowsFold line assumes plan 12 leaves `CodecMade.ts`'s header as it is (the header does not name the fragment, so the plan's "adjust only where it says" is a no-op). A rewrite of the header's four lines would move the `moduleDoc` region and add a second line.
- The planted bodies were not compiled or run (the earlier checks read text, the audit tests and the typechecks belong to plans 12, 13 and 15); only the files the checks read are claimed true.

## Known Stubs

None.

## Self-Check: PASSED

- `94-RED-EVIDENCE.md` holds `## Plan 10` with the three `seen failing` blocks and no `passed, not evidence` line below the first plan heading; `68bf72a9` is an ancestor of HEAD, holds exactly that file and the one trailer, and `94-check.mjs commit` accepts it.
- `94-earlier-checks.mjs` is unchanged (no correction was needed); `--self-test` and the plain run pass on the tree; `scratch-clean --check` passes; no tree source, test or spec file was edited.
