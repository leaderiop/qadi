---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 12
subsystem: audit
tags: [fold, refusal-fragment, host-batch, codec-made, madge]
requires:
  - phase: QD-94 plan 04
    provides: 94-check.mjs shape, comments, fold and circular modes
  - phase: QD-94 plan 10
    provides: the earlier-phase ledger rehearsed to move at this commit
  - phase: QD-94 plan 11
    provides: the foreign rows, green before the fold
provides:
  - RowsRefusalCases declared in HostBatch.ts directly after NowRefusalCases, members and member docs byte-identical to the base
  - one doc stating both refusal fragments beside the checks that answer them
  - CodecMade.ts holding only the record and its guard
  - ArchiveFacts.ts, Retention.ts and test/HostBatch.tst.ts importing the type from HostBatch.ts, their comments naming HostBatch.ts or the question isCodecMade
  - the fold's nine-step proof (madge none, 246 files) in 94-FOLDS.md and its madge line under ## Plan 12 of 94-RED-EVIDENCE.md
affects: [QD-94 plan 13, QD-94 plan 14]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 71d8855e2d9298aeba841aa838aaae0cf55db5ac
plan_head_after: dffdcf4ae90e9ec3909b1c949f0c9d61c9252419
commits: 2

actuals:
  tokens: 6500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a shared refusal fragment is stated beside the step that answers it, both fragments in one module and one doc"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-12-SUMMARY.md
  modified:
    - packages/audit/src/HostBatch.ts
    - packages/audit/src/CodecMade.ts
    - packages/audit/src/ArchiveFacts.ts
    - packages/audit/src/Retention.ts
    - packages/audit/test/HostBatch.tst.ts
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "ArchiveFacts.ts and Retention.ts comments that named the record name the question isCodecMade, not a file (decided autonomously)"
  - "The CodecMade.ts module header was left untouched: it names no fragment, so the earlier-checks ledger line for this commit held with no correction"

requirements-completed: []

duration: 12 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 12: The rows refusal fragment beside the now fragment Summary

`RowsRefusalCases` moved from `CodecMade.ts` into `HostBatch.ts` beside `NowRefusalCases`, its three importers re-pointed, and the
fold proved acyclic at 246 files by all nine steps.

## Accomplishments

- `HostBatch.ts`: `export type RowsRefusalCases` follows `NowRefusalCases` with nothing between; its two members and their docs are
  unchanged. The old second paragraph comparing the now fragment with the other file's is replaced by one statement of both
  fragments, and the `./CodecMade.ts` type import is gone (the `isCodecMade` value import stays; the mark fold moves it).
- `CodecMade.ts`: the type and its doc are deleted; the module header named no fragment, so it needed no edit.
- `ArchiveFacts.ts`, `Retention.ts`, `test/HostBatch.tst.ts`: `RowsRefusalCases` added to the existing `HostBatch.ts` type import in
  ASCII order, the `CodecMade.ts` type import deleted, no re-export anywhere.
- `94-ROWS.md`: the five `HostBatch.tst.ts` base titles are `retargeted`.
- Fold proof (`94-FOLDS.md`, commit `56f61756`): circular none; 246 files, build, typecheck, house-style (653 files clean),
  spec-package, `surface-diff: equal` (948 exports over 10 entries), api-surface 943, vitest 749/749, tstyche, all `ok`.
- `shape --stage rows`, `comments --stage rows`, `rows`, `scan-ids`, `scan-forbidden`, `foreign-held`, `fold`, `circular`,
  `scratch-clean --check` and `94-earlier-checks.mjs` (82 runs, all match) exit 0.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Commits

- `56f61756` refactor(94-12): state the rows refusal fragment beside the now fragment
- `dffdcf4a` docs(94-12): record the rows fragment fold's proof

## Self-Check: PASSED
