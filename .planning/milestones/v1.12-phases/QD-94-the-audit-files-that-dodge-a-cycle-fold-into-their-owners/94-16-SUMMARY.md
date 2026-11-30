---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 16
subsystem: audit
tags: [evidence, unwritten-row, type-pin, tstyche, phase-check]
requires:
  - phase: QD-94 plan 15
    provides: the unwritten row folded into AuditWriteOutcome.ts and the identity row of UnwrittenRow.tst.ts
  - phase: QD-94 plan 04
    provides: 94-check.mjs shape and comments modes
provides:
  - two unwritten-pin blocks under ## Plan 16, each seen failing (reader widened, reader narrowed)
  - three shape blocks and one comments block under ## Plan 16, each seen failing at the full stage
affects: [QD-94 plan 17]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 703aafd646cdfc1ea42c645e44ac6be6ed87ccd7
plan_head_after: fa28a08b46199c38e50b3b79c089c2913cfee7ec
commits: 1

actuals:
  tokens: 3000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a pin or a phase-check stage is seen failing on one planted defect in its own scratch clone before it backs a claim"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-16-SUMMARY.md
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "Planted shape and comments defects were committed in each clone before its run, as the plan describes; the main tree was never edited"
  - "The narrowed-reader block records tstyche's failure only: tsc in a clone with no built project references reports unrelated TS6305 noise, so a caller refusal is not claimed (decided autonomously)"

requirements-completed: []

duration: 10 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 16: The unwritten row pin and the check's full stages seen failing Summary

The identity row of `UnwrittenRow.tst.ts` is seen refusing both a reader widened to any `_tag` and one narrowed without `Staged`, and `94-check.mjs shape` (full stage) and `comments --stage code` are each seen failing on a planted defect.

## Accomplishments

- `unwritten-pin: the reader widened to any tag`: the reader annotated `(self: { readonly _tag: string }) => UnwrittenRow` fails the identity row (`the reader takes exactly the unwritten staging variants`) and `a fourth variant is refused`, in both tstyche passes.
- `unwritten-pin: the reader narrowed without Staged`: the reader over `Exclude<UnwrittenStaging, Staged>` with that arm dropped fails the identity row.
- `shape: UnwrittenTag kept beside the real union` (`UnwrittenTag appears in packages/audit/src/AuditWriteOutcome.ts`), `shape: a second caller of the guard` (`Retention.ts names isCodecMade: only HostBatch.ts may`), `shape: a moved name re-exported` (`AuditWriteReport.ts re-exports LostWord`): all exit 1 at the full stage. Both modes pass on HEAD before the plants.
- `comments: a comment names the deleted row module`: `comments --stage code` exits 1 naming `AuditWriteReport.ts:279`.
- Evidence commit `fa28a08b` holds exactly `94-RED-EVIDENCE.md`; `evidence --plan 16 unwritten-pin shape comments` passes; `scratch-clean --check` passes; `git status --porcelain -- packages spec scripts` is empty; `unchanged` passes (15 paths equal phase_base).

## Deviations from Plan

None - plan executed exactly as written. `variant --edit` records only a description, so each edit was applied to its clone by hand (decided autonomously; the clones are outside the repo).

## Known Stubs

None.

## Commits

- `fa28a08b` docs(94-16): record the unwritten row pin and the check's full stages seen failing

## Self-Check: PASSED

- `94-RED-EVIDENCE.md` holds two `unwritten-pin`, three `shape` and one `comments` block under `## Plan 16`, each `seen failing`.
- `fa28a08b` is an ancestor of HEAD and ends with exactly one trailer.
