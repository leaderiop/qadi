---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 10
subsystem: spec
tags: [behaviours, invariants, traceability, changeset, ccr]
requires:
  - phase: QD-111
    provides: "plan 09: ADR-QD-224 and the four amended ADRs, CCR-QD-504 opened"
provides:
  - "BEH-QD-858, 859, 861, 862 (evaluator) and BEH-QD-860 (predicates), each with a REQUIREMENT block in a plain fence"
  - "INV-QD-455 and INV-QD-456 with Source and Enforcement naming real files and tests"
  - "BEH-QD-606 to 610 restated with dated CCR-QD-504 notes; INV-QD-353, 354 and 446 amended in place"
  - "traceability rows for every new id and test file; the @qadi/core patch changeset; CCR-QD-504 completed"
affects: [QD-111 plans 11 to 13]
actuals:
  tokens: 22000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 54091240
plan_head_after: 8a66a5f56c99ac1f2892130005437d31d5308586
tech-stack:
  added: []
  patterns:
    - "a restated entry keeps its statement and gains one dated blockquote; a changed pin sentence names what pins it now"
key-files:
  created:
    - .changeset/core-leaf-judgement-stated-once.md
  modified:
    - spec/behaviors/05-evaluator.md
    - spec/behaviors/16-predicates.md
    - spec/behaviors/12-history.md
    - spec/behaviors/06-services.md
    - spec/behaviors/04-matchers.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
key-decisions:
  - "BEH-QD-837 and BEH-QD-839 name neither denyFor nor LEAF_UNDETERMINED, so both are untouched (git diff against fbfd6b9c is empty)."
requirements-completed: []
duration: 40min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 10: The Spec States the Judgement Summary

**Five behaviours and two invariants state the leaf judgement step and its two translations, the entries that named the old per-arm reading or the retired test are restated with dated notes, every new id is traced, the `@qadi/core` patch changeset exists, and CCR-QD-504 is complete with `Unused: none`.**

Commits: `eb520e80` (`docs(111-10): state the leaf judgement and restate the entries that named the old reading`), `8a66a5f5` (`docs(111-10): trace the leaf judgement, add its changeset, complete CCR-QD-504`). Each ends with one trailer line.

## New revisions

| Document | Revision | Change |
| -------- | -------- | ------ |
| `spec/behaviors/05-evaluator.md` | 1.23 to 1.24 | BEH-QD-858, 859, 861, 862 added; BEH-QD-606 restated |
| `spec/behaviors/16-predicates.md` | 1.11 to 1.12 | BEH-QD-860 added; BEH-QD-608 folds by the judgement's tag, not `isHeld` |
| `spec/behaviors/12-history.md` | 1.8 to 1.9 | BEH-QD-607 restated |
| `spec/behaviors/06-services.md` | 1.33 to 1.34 | BEH-QD-609 restated |
| `spec/behaviors/04-matchers.md` | 1.10 to 1.11 | BEH-QD-610 restated |
| `spec/invariants.md` | 1.269 to 1.270 | INV-QD-455, 456 added; INV-QD-353, 354, 446 amended |
| `spec/traceability.md` | 1.386 to 1.388 | 1.387 the two INV rows (commit 1), 1.388 the BEH rows, ranges, amended rows and test rows (commit 2) |
| `spec/README.md` | 1.485 to 1.486 | CCR-QD-504 completed, `Unused: none` |

## Changeset text

`.changeset/core-leaf-judgement-stated-once.md`, `"@qadi/core": patch`: "A leaf's answer is now judged in one step that both `evaluate` and `toPredicate` translate, so whether a denial is established or could not be established is decided once and no leaf can drop it. No export, type, decision, reason, mark or predicate changes." It has no id, no "Breaking" and no upgrade-guide entry. `git diff fbfd6b9c -- spec/overview.md packages/core/src/index.ts packages/core/test/surface.test.ts` is empty, and gate 13 reports 949 exports documented, unchanged.

## Gates

At each commit: `pnpm spec:verify:strict` (21 pass, 0 fail, 0 skip), `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs` (682 files clean) and `node scripts/check-api-surface.mjs`. `pnpm spec:examples` passed once after the behaviour edits; no `typescript` or `tsx` fence was added (every REQUIREMENT block is a plain fence).

## Phase close check

`grep -rn 'LeafVerdict.test.ts' spec` outside change history and CCR rows matches only: the dated `>` notes this plan wrote (BEH-QD-606, 607, 608, 609, 610 and INV-QD-354, each saying the file is retired into the golden), and two ADR files (`167-…md`, whose amendment says the golden pins what that file pinned, and `224-…md`, which quotes OA-1). No current statement names it as a pin. `LEAF_UNDETERMINED` and `denyFor` match no live line outside `>` blockquotes in `spec/behaviors` and `spec/invariants.md`; the remaining mentions in `spec/traceability.md` are Change History and the ADR-QD-214 row's historical summary. Beyond the plan's list, two traceability cells (the BEH-QD-841 source cell and the ADR-QD-215 summary) named `LEAF_UNDETERMINED` and were restated.

## Deviations from Plan

**1. [Rule 3 - Blocking] INV-QD-455 and INV-QD-456 traceability rows went into the first commit**
- **Found during:** Task 1
- **Issue:** `pnpm spec:verify` fails `invariants -> traceability` for any invariant with no row, and Task 1 adds both invariants. The plan puts the rows in Task 2, so Task 1's own verify could not pass, the same shape as plan 09's CCR row.
- **Fix:** the first commit also carries `spec/traceability.md` with only the two §2 rows (Rev 1.387); the second commit adds everything else the plan names for that document. The first commit therefore touches seven files, not six.
- **Commit:** `eb520e80`

**2. [Rule 1 - Slip, fixed before commit] Change-history wording and a no-op replace**
- The first `spec-revise.mjs` run used one generic line for all five behaviour documents; the entries were corrected by hand to name what each document changed before any commit, and `--check` was re-run. A replace of the BEH-QD-841 traceability cell did not match the first time (a backtick offset) and was redone with its exact text.

**3. Notes outside the plan's list.** The `Pinned by` sentences of BEH-QD-606 to 610 were rewritten as the plan says; BEH-QD-607 and BEH-QD-610 cite the six acted cells and the two attribute rows of the judgement-step matrix specifically, and INV-QD-354's amendment sits above its Enforcement paragraph.

## Known Stubs

None.

## Threat Flags

None. T-111-20 is mitigated (dated notes and amendment blockquotes keep the old statements' history; the verify check for stale current lines reports 0). T-111-21 is mitigated (a patch with no ids; no public name moved).

## Self-Check: PASSED

- `eb520e80` and `8a66a5f5` are ancestors of HEAD; the changeset file exists; BEH-QD-858 to 862 and INV-QD-455 and 456 each have a heading and a traceability row; the CCR-QD-504 row contains `Unused: none`.
