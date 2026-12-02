---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
fixed_at: 2026-12-02T00:00:00Z
review_path: .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase QD-111: Code Review Fix Report

**Fixed at:** 2026-12-02
**Source review:** `.planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 4 (WR-01, IN-03, IN-04, IN-05 spec part; scope decided by the orchestrator)
- Fixed: 4
- Skipped: 0

Every fix is a comment or spec statement. No code statement in `packages/*/src` changed, no test expectation changed, and `workflow.use_worktrees` is `false`, so the fixes were committed in the main checkout. Verification ran in the main checkout, not a worktree.

## Fixed Issues

### WR-01: `isHeld`'s doc and the module header still say `evaluate` and `toPredicate` share it

**Files modified:** `packages/core/src/LeafNeeds.ts`
**Commit:** 4a892972
**Applied fix:** `isHeld`'s doc now says it is the held test of a single outcome that the barrel exports and `@qadi/devtools`' `Remedies.ts` reads, and that neither interpreter calls it. It points at `judgementOf`, translated by `LEAF_TRACE` (`Walk.ts`) and `LEAF_JUDGED` (`Predicate.ts`). The module header gained a clause saying `judgementOf` states what each answer means for both interpreters. The "Package-private except `isHeld` and `LeafOutcome`" sentence is unchanged in meaning.

### IN-03: The `LeafRowAgreement.test.ts` header edit adds a claim the file does not satisfy

**Files modified:** `packages/core/test/LeafRowAgreement.test.ts`
**Commit:** 4c7dd78e
**Applied fix:** Removed the `LEAF_VERDICTS` sentences. The header now says the readers answer a bare outcome, not a judgement, through `signatureOutcomeOf` and `ACTED_ROWS`. It is re-wrapped under 100 columns. Comment only.

### IN-04: `toPredicate` does not pass a column leaf through the one judgement step

**Files modified:** `.changeset/core-leaf-judgement-stated-once.md`, `spec/behaviors/16-predicates.md` (Rev 1.13), `spec/invariants.md` (Rev 1.271), `spec/decisions/224-a-leafs-judgement-is-stated-once-for-both-interpreters.md` (Rev 1.2)
**Commit:** 3a961ed4
**Applied fix:**
- **Changeset:** states the `HasResourceAttribute` column exception in `toPredicate`, held in step by the golden.
- **BEH-QD-860:** names `HasResourceAttribute`'s fold through `columnJudged` as the one leaf outside `LEAF_JUDGED`, and names the keeper: the golden rows `HasResourceAttribute/ReferenceAbsent`, `/Incomparable` and `/ValueAbsent`.
- **INV-QD-455:** the same exception and keeper, in its statement.
- **ADR-QD-224:** a dated note (2026-12-02, code review, finding IN-04). The decision text is not rewritten. The note records the exception the wording left implicit.
- **Left alone:** BEH-QD-858, BEH-QD-859, BEH-QD-861 and BEH-QD-862 and INV-QD-456. They concern the rows, `evaluate` or the judgement step itself, and were already exact.

### IN-05 (spec part): BEH-QD-841 describes the removed table

**Files modified:** `spec/behaviors/04-matchers.md` (Rev 1.12)
**Commit:** 44f5e7c0
**Applied fix:**
- **Text:** the sentence now says `Compare.ts` states the open verdicts once, as the type `OpenVerdict`. `VERDICT_UNDETERMINED` is annotated by it, and `LEAF_JUDGEMENTS` is hand-written and typed by it through `UndeterminedOutcome`, so the two cannot disagree.
- **Note:** a dated note (2026-12-02, CCR-QD-504, review finding IN-05) records that `LEAF_UNDETERMINED` is gone and what replaced it.

## Skipped Issues

None in scope.

## Out of scope (recorded, not applied)

- **IN-01:** the three `??` fallbacks in `Walk.ts` are kept. The reviewer agrees.
- **IN-02:** merging `Plan.Constant` and `Plan.Column` is an optional source refactor and would invalidate the mutation close.
- **IN-05, test half:** `LeafNeeds.test.ts:574` keeps `"LEAF_UNDETERMINED"` in its "not exported" list. It pins that the deleted name stays absent from the barrel.

## Verification

Run in the main checkout. After the `packages/` edits, `vitest --project core LeafNeeds.test.ts LeafRowAgreement.test.ts` passed 36 of 36. After the spec edits, `node scripts/check-house-style.mjs` was clean (682 files), `node scripts/spec-revise.mjs --check` was clean, and `pnpm spec:verify:strict` was 21 pass, 0 fail, 0 skip. `git status --porcelain -- packages spec .changeset` is empty after the commits.

---

_Fixed: 2026-12-02_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
