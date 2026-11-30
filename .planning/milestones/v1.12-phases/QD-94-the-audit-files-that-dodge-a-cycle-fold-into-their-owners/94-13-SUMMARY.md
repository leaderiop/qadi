---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 13
subsystem: audit
tags: [fold, codec-made, weakset, type-guard, madge]
requires:
  - phase: QD-94 plan 04
    provides: 94-check.mjs shape, comments, fold and circular modes
  - phase: QD-94 plan 10
    provides: the earlier-phase ledger rehearsed to move at this commit
  - phase: QD-94 plan 12
    provides: the rows fragment fold, CodecMade.ts reduced to the record and its guard
provides:
  - the module-private `codecMade` WeakSet in AuditEntry.ts, with the record's whole rationale in one doc
  - madeByCodec freezing the record, freezing the row, then adding the row to the set
  - the one guard `isCodecMade(entry: unknown): entry is AuditEntry` in AuditEntry.ts
  - HostBatch.ts calling that guard, isCodecMadeRow and CodecMade.ts deleted
  - a type pin on the guard in AuditEntry.tst.ts
  - the fold's nine-step proof (madge none, 245 files) in 94-FOLDS.md and its madge line under ## Plan 13 of 94-RED-EVIDENCE.md
affects: [QD-94 plan 14]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: ab74609a0a2ac3c21e2c26c067ad41fa7e359a74
plan_head_after: d47189223230f74ebbd75428feb564657f6185f9
commits: 2

actuals:
  tokens: 6000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["the record of the rows a codec made lives in the row's own module, written by its one maker and read by its one guard, and is never exported"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-13-SUMMARY.md
  modified:
    - packages/audit/src/AuditEntry.ts
    - packages/audit/src/HostBatch.ts
    - packages/audit/src/AuditArchive.ts
    - packages/audit/test/AuditEntry.tst.ts
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md
  deleted:
    - packages/audit/src/CodecMade.ts

key-decisions:
  - "The guard's doc folds the old two-guard explanation into one statement: a true answer means madeByCodec recorded the entry, and the codec makes only AuditEntrys (decided autonomously)"
  - "The set stays typed WeakSet<object>, with the doc saying why: the guard asks it of a value narrowed only to object"
  - "The one-copy-per-loaded-module limit is stated in the record's doc and not lifted, no globalThis registry (flagged assumption, backstopped)"

requirements-completed: []

duration: 14 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 13: The mark fold Summary

The codec-made record became module-private to `AuditEntry.ts` with one guard narrowing to `AuditEntry`; `CodecMade.ts`,
`markCodecMade` and `isCodecMadeRow` are gone, and the fold is proven acyclic at 245 files by all nine steps.

## Accomplishments

- `AuditEntry.ts`: `import * as Predicate` added, `./CodecMade.ts` import removed, `const codecMade = new WeakSet<object>()` declared
  directly after `export type { AuditEntry };`, not exported, with one doc carrying the rationale once (identity not `instanceof`,
  no row held alive, one writer and one reader, not exported, one record per loaded copy, the `globalThis` registry refused).
  `madeByCodec` freezes, then `codecMade.add(row)`, then returns the row. `isCodecMade` follows it as an expression-bodied guard
  `entry is AuditEntry`. The class doc and `madeByCodec`'s doc point at `codecMade`.
- `HostBatch.ts`: `isCodecMadeRow` and its doc deleted; `admitRows` calls `isCodecMade(entry)`; the value and the type import of
  `AuditEntry.ts` are two lines.
- `AuditArchive.ts`: its comment names the question `isCodecMade`, not the deleted file.
- `AuditEntry.tst.ts`: `the codec-made guard narrows an unknown entry to a row` pins the guard with `toBe` on the function value,
  so no `NOT_CALLABLE_PIN_BUDGET` row moved.
- `94-ROWS.md`: the seven `AuditEntry.tst.ts` base titles are `kept`, the new title is listed under `### added`.
- Fold proof (`94-FOLDS.md`, commit `8e03b446`): circular none; 245 files, build, typecheck, house-style (652 files clean),
  spec-package, `surface-diff: equal` (948 exports over 10 entries), api-surface 943, vitest 749/749, tstyche, all `ok`.
- `shape --stage mark`, `comments --stage mark`, `rows`, `scan-ids`, `scan-forbidden`, `foreign-held`, `unchanged`, `barrel`, `fold`,
  `circular`, `scratch-clean` and `94-earlier-checks.mjs` (82 runs, all match) exit 0.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Commits

- `8e03b446` refactor(94-13): keep the codec-made record and its one guard in the row's module
- `d4718922` docs(94-13): record the mark fold's proof

## Self-Check: PASSED

- `packages/audit/src/CodecMade.ts` absent; `AuditEntry.ts`, `HostBatch.ts`, `AuditArchive.ts`, `AuditEntry.tst.ts` present.
- Both commits are ancestors of HEAD and each ends with exactly one trailer.
