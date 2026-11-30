---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 19
subsystem: spec
tags: [behaviours, invariants, traceability, spec-revise, records]
requires:
  - phase: QD-94 plan 18
    provides: ADR-QD-207, the CCR-QD-486 row and traceability row at 1.339, scan-ids reading a Change History row by its newest entry
  - phase: QD-94 plans 13, 15
    provides: the codec-made record in AuditEntry.ts, the unwritten row in AuditWriteOutcome.ts, the foreign-row block and the two type pins the records cite
provides:
  - BEH-QD-806 and BEH-QD-807 in 33-audit-pipeline.md (Rev 1.35)
  - INV-QD-433 and INV-QD-434 in invariants.md (Rev 1.239)
  - six restatements plus INV-QD-399, each with one Amended in CCR-QD-486 blockquote
  - the traceability rows, test-map rows and the CCR-QD-486 row grown in place
affects: [QD-94 plan 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: c99dc0c1a79a3de8fc05e2c3a328efdddd0a9e7c
plan_head_after: bc299f125346f4566d10a84f6bdb523dd779d3eb
commits: 1

actuals:
  tokens: 26000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a normative line that named a deleted file is restated in place and followed by one dated amendment blockquote; the record stays one spec-revise bump per document"]

key-files:
  created: []
  modified:
    - spec/behaviors/33-audit-pipeline.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "INV-QD-399's Source also named CodecMade.ts, which the plan's list did not include; it is restated and given an Amended in CCR-QD-486 blockquote, because `comments` refuses a Source naming a deleted file (decided autonomously)"
  - "INV-QD-400's Enforcement is restated to what ForeignRows.test.ts gives: the writer takes a parsed row, a plain row, an imitation, null and a string; the sequence check, planRetention and planPurge each take one named foreign value; the new block gives the five readers the three foreign values (D-13) (decided autonomously)"
  - "INV-QD-433 states that a second copy refusing this copy's rows is held by the construction and that no test loads two copies, rather than naming a test that does not exist (decided autonomously)"
  - "The ADR-QD-207 traceability row (written in plan 18) now says 'the record's own file, its mark and its second guard' instead of naming the deleted files, so `comments` finds no non-history line naming one (decided autonomously)"
  - "Plan 18's README Change History entry ('so far') is left as is; only the CCR-QD-486 row was grown, naming the two new document revisions"

requirements-completed: []

duration: 30 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 19: Where the codec-made record and the unwritten row live Summary

BEH-QD-806 and BEH-QD-807 and INV-QD-433 and INV-QD-434 state where the codec-made record and the unwritten row live and what refuses a foreign row, and every normative line that named `CodecMade.ts` or `UnwrittenRow.ts` is restated to `AuditEntry.ts` and `AuditWriteOutcome.ts`.

## Accomplishments

- Commit `bc299f12` `docs(94-19): state where the codec-made record and the unwritten row live` (the one subject the table fixes; both tasks land in it, as the plan's task 2 commits the four paths).
- `spec/behaviors/33-audit-pipeline.md` 1.34 to 1.35, one bump: BEH-QD-806 (the five readers refuse a bare prototype, a prototype with its fields and a structured clone at their index; decided by `isCodecMade` in `AuditEntry.ts`, asked by `admitRows`; pinned by the `ForeignRows.test.ts` block) and BEH-QD-807 (`unwrittenRow` takes exactly `UnwrittenStaging`; the claim is a type identity; pinned by the identity row and the fourth-variant row of `UnwrittenRow.tst.ts`). BEH-QD-578 and BEH-QD-722 restated with one amendment blockquote each; the BEH-QD-722 `ts` listing declares `RowsRefusalCases` in the `HostBatch.ts` block and drops the `CodecMade.ts` comment.
- `spec/invariants.md` 1.238 to 1.239, one bump: INV-QD-433 (module-private `codecMade`, one writer, one reader, a `const`, no registry, one per loaded copy) and INV-QD-434 (`isCodecMade` is the only predicate narrowing to `AuditEntry`; its Enforcement is the type pin in `AuditEntry.tst.ts` plus the phase check's `shape` count, named as a check of the change and not a standing gate, the counting rule deferred). INV-QD-106, 341, 399, 400 and 424 restated, each with one amendment blockquote.
- `spec/traceability.md` (Rev 1.339, no new Change History entry, its entry text grown): the audit-pipeline line of section 1, new rows for BEH-QD-806/807 and INV-QD-433/434, the INV-QD-341, 399 and 400 rows re-read, the ADR-QD-207 row's ids linked, and the section 4 rows of `ForeignRows.test.ts`, `AuditEntry.tst.ts` and `UnwrittenRow.tst.ts`. `spec/README.md`'s CCR-QD-486 row grown to name the two new revisions.
- Checks: `94-check.mjs records --close` (it ran `check-doc-examples.mjs` and `spec:verify:strict`), `comments` (no stage), `scan-ids`, `commit`, `trailers` (45 commits), `unchanged spec/overview.md`, `spec-revise.mjs --check`, `94-earlier-checks.mjs` (82 runs, all match; the `93-check.mjs records` row prints its moved form for `spec/README.md`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] INV-QD-399's Source named `CodecMade.ts`**
- **Found during:** Task 2, `94-check.mjs comments`.
- **Issue:** the plan's restatement list omitted INV-QD-399, whose Source said "the first entry `CodecMade.ts` does not hold"; `comments` refuses it.
- **Fix:** restated the clause to `codecMade` in `AuditEntry.ts`, read through `isCodecMade`, with one `Amended in CCR-QD-486` blockquote.
- **Files modified:** `spec/invariants.md`. **Commit:** `bc299f12`.

**2. [Rule 3 - Blocking] The ADR-QD-207 traceability row named the deleted files**
- **Found during:** Task 2, `comments`.
- **Issue:** plan 18's row listed `markCodecMade`, `isCodecMadeRow`, `CodecMade.ts`, `UnwrittenTag` and `UnwrittenRow.ts` in a non-blockquote, non-history line.
- **Fix:** reworded to "the record's own file, its mark and its second guard" and "the row's own file and its structural copy of the three tags".
- **Files modified:** `spec/traceability.md`. **Commit:** `bc299f12`.

**Total deviations:** 2 auto-fixed (2 blocking). **Impact:** no shipped file changed; the spec has no normative line naming a deleted file or symbol.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `spec/behaviors/33-audit-pipeline.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` exist and hold the new ids.
- Commit `bc299f12` is an ancestor of HEAD with exactly one trailer, and `94-check.mjs commit` accepts its subject.
