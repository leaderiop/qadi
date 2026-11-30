---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 14
subsystem: audit
tags: [evidence, codec-made, guard, variants, tstyche]
requires:
  - phase: QD-94 plan 13
    provides: the guard `isCodecMade` and its type pin in AuditEntry.ts / AuditEntry.tst.ts
  - phase: QD-94 plan 11
    provides: the foreign-rows block the variants are meant to turn red
provides:
  - guard-instanceof, guard-object, guard-structural blocks under ## Plan 14, each seen failing at the guard's new home
  - two guard-pin blocks, the type pin seen failing on `: boolean` and on `entry is object`
affects: [QD-94 plan 15]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 1982db98
plan_head_after: d6d9fde2cb2587c73e7cbeda9be4409386036c61
commits: 1

actuals:
  tokens: 5000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a guard that moved is seen failing on each weakening in a scratch clone of HEAD, one edit per clone"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-14-SUMMARY.md
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "Each variant edits only isCodecMade's body or annotation in its own scratch clone; nothing under packages/ changed in the repo"

requirements-completed: [AFOLD-02, WX-06]
status: complete
duration: 10 min
completed: 2026-11-27
---

# Phase 94 Plan 14: The codec-made guard seen failing at its new home Summary

The codec-made guard in `AuditEntry.ts` was seen refusing `instanceof`, a bare object check and a two-field structural check, and its type pin was seen failing on `boolean` and `entry is object`; five blocks recorded under `## Plan 14`.

## Accomplishments

Measured counts, each from a scratch clone of HEAD (`1982db98`) running `ForeignRows.test.ts` and `RowListAdmission.test.ts`:

| Variant | Body | Red | Green |
| ------- | ---- | --- | ----- |
| `guard-instanceof` | `entry instanceof AuditEntry` | 11: the existing prototype-with-fields row and the ten bare-prototype and prototype-with-fields rows (5 readers x 2) | the five structured-clone rows |
| `guard-object` | `Predicate.isObjectKeyword(entry)` | 27: ten existing foreign-row titles, every new row (15), X3 and X4 | none of the new rows |
| `guard-structural` | `hasProperty(entry, "record") && hasProperty(entry, "sequenceNumber")` | 17: five existing rows, ten prototype-with-fields and structured-clone rows, X3, X4 | the five bare-prototype rows (no fields to match) |
| `guard-pin` (boolean) | `(entry: unknown): boolean` | `the codec-made guard narrows an unknown entry to a row`, both tstyche passes | the other seven pins |
| `guard-pin` (object) | `entry is object` | the same title, both passes | the other seven pins |

The counts match the plan's D-12 description (instanceof: the existing imitation row plus ten bare-prototype and imitation rows red, clone rows green; structural: the five existing rows, imitation and clone rows, X3, X4); none was adjusted.

## Deviations from Plan

None - plan executed exactly as written. `variant` takes only a description in `--edit`, so each edit was applied to the clone's `AuditEntry.ts` by hand before the run (decided autonomously; the clone is outside the repo).

## Self-Check: PASSED

- `evidence --plan 14 guard-instanceof guard-object guard-structural guard-pin`: passed.
- `commit "docs(94-14): record the codec-made guard seen failing at its new home" <D>94-RED-EVIDENCE.md`: passed, one trailer.
- `scratch-clean --check`: passed; `git status --porcelain -- packages spec scripts`: empty.
