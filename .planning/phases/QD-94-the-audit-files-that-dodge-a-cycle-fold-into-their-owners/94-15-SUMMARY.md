---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 15
subsystem: audit
tags: [fold, unwritten-row, match, type-pin, madge]
requires:
  - phase: QD-94 plan 04
    provides: 94-check.mjs shape, comments, fold and circular modes
  - phase: QD-94 plan 10
    provides: the earlier-phase ledger rehearsed to move at this commit
  - phase: QD-94 plan 13
    provides: the mark fold, madge at 245 files
provides:
  - LostWord, UnwrittenRow and unwrittenRow in AuditWriteOutcome.ts, the reader built over Match.type<UnwrittenStaging>()
  - UnwrittenTag and UnwrittenRow.ts deleted
  - an identity pin on the reader's parameter in UnwrittenRow.tst.ts
  - the fold's nine-step proof (madge none, 244 files) in 94-FOLDS.md and its madge line under ## Plan 15 of 94-RED-EVIDENCE.md
affects: [QD-94 plan 16]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 593f09d1f7d907bf5c49740b4ed72f4a7da6317d
plan_head_after: a84234160f9fd74134bdea6b862e8e2daa6a358f
commits: 2

actuals:
  tokens: 5000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a row reader is typed by the real union it reads, declared in the module that owns the union, so a new variant is a compile error in the reader"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-15-SUMMARY.md
  modified:
    - packages/audit/src/AuditWriteOutcome.ts
    - packages/audit/src/AuditWriteReport.ts
    - packages/audit/test/UnwrittenRow.test.ts
    - packages/audit/test/UnwrittenRow.tst.ts
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md
  deleted:
    - packages/audit/src/UnwrittenRow.ts

key-decisions:
  - "The three arms, the builders and their comment are byte-identical to the base; only the parameter type changed from the structural UnwrittenTag to the real UnwrittenStaging"
  - "The header's structural-tags paragraph is not carried, since the cycle it explained is gone (decided autonomously)"
  - "spec/ text that still names UnwrittenRow.ts is left for the phase's spec plan, as 94-CONTEXT assigns it; the plan lists no spec file"

requirements-completed: []

duration: 12 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 15: The unwritten row fold Summary

The unwritten row is now read over the real `UnwrittenStaging` inside `AuditWriteOutcome.ts`; `UnwrittenTag` and `UnwrittenRow.ts` are gone, the reader's first type pin says it takes exactly the staging union, and the fold is proven acyclic at 244 files by all nine steps.

## Accomplishments

- `AuditWriteOutcome.ts`: `LostWord`, `UnwrittenRow` (two literal variants), the module-private `lostRow` and `STAGING_ONLY`, and `unwrittenRow: (self: UnwrittenStaging) => UnwrittenRow = Match.type<UnwrittenStaging>().pipe(Match.tagsExhaustive(...))` sit directly after `UnwrittenStaging`'s constructor value, before `Durability`. The `./UnwrittenRow.ts` import is gone and `durabilityOf`'s doc names `unwrittenRow`.
- `AuditWriteReport.ts`: `unwrittenRow` on a value import from `./AuditWriteOutcome.ts`, `LostWord` in the existing type import; no cycle forms.
- `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` keep their names and titles and import from `../src/AuditWriteOutcome.ts`; row 1 of the type test is now `expect<Reader>().type.toBe<UnwrittenStaging>()`, titled `the reader takes exactly the unwritten staging variants`. Rows 2-4 are word for word. `AuditWriteOutcome.tst.ts` untouched.
- `94-ROWS.md`: all eight `UnwrittenRow.test.ts` titles and rows 2-4 of the type test `retargeted`; row 1 `renamed`.
- Fold proof (`94-FOLDS.md`, commit `6fdb8780`): nine steps `ok`, circular none, 244 files; madge line under `## Plan 15` in `94-RED-EVIDENCE.md`.
- Checks green: `shape`, `comments --stage code`, `rows`, `unchanged`, `scan-ids`, `scan-forbidden`, `foreign-held`, `barrel` (surface equal to base, api-surface 943), `fold`, `circular` (4 code commits), `scratch-clean`, `94-earlier-checks.mjs` (82 runs match), `check-house-style` (651 files clean), `vitest --project audit` 749/749, both tstyche passes.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Commits

- `6fdb8780` refactor(94-15): read the unwritten row over the staging union it answers
- `a8423416` docs(94-15): record the unwritten row fold's proof

## Self-Check: PASSED

- `packages/audit/src/UnwrittenRow.ts` absent; `AuditWriteOutcome.ts`, `AuditWriteReport.ts`, `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts` present.
- Both commits are ancestors of HEAD and each ends with exactly one trailer.
