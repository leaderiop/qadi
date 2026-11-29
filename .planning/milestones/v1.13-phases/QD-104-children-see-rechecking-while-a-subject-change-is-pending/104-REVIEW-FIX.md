---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
fixed_at: 2026-11-28T13:40:00Z
review_path: .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase QD-104: Code Review Fix Report

**Fixed at:** 2026-11-28
**Source review:** .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 4 (WR-01 to WR-04); IN-01 and IN-02 fell out of WR-02 and WR-01
- Fixed: 4
- Skipped: 0

Verification ran in the main checkout (`workflow.use_worktrees` is `false`, so no worktree was made). After the last commit: `pnpm vitest run --project react` 48 files / 887 tests pass, `pnpm typecheck`, `pnpm lint` (oxlint and house style, 656 files), `pnpm circular`, `pnpm spec:verify:strict` (21 pass) and `pnpm spec:gates` are clean.

## Fixed Issues

### WR-02: The "same subject" equivalence is duplicated (with IN-01)

**Files modified:** `packages/react/src/SubjectAtom.ts`, `packages/react/src/DecisionOutcome.ts`, `packages/react/src/QadiProvider.tsx`
**Commit:** 6dc64e18
**Applied fix:** `SubjectAtom.ts` exports one module-scope `subjectsEqual` (the lift of `subjectEquivalence` over `Option`), which the subject atom's `withEquality` uses. `DecisionOutcome.ts` drops its copy and the three imports it needed, and `subjectPending` is `!subjectsEqual(asked, held)`. The provider's asked-subject ref uses `subjectsEqual` directly (IN-01), so `subjectPending` is no longer reused for "did the prop move". `DecisionOutcome.ts`'s "leaf" header is now "near leaf", because it imports `SubjectAtom.ts`, which does not reach `QadiAtoms.ts`. `pnpm circular` is clean. The decision-read budget is unchanged.

### WR-01: Marked results get a new identity on every render while pending (with IN-02)

**Files modified:** `packages/react/src/useGate.ts`, `packages/react/test/hooks.rerender.test.tsx`
**Commit:** 4195c2e1
**Applied fix:** `useGates` memoises the marked record on `[results, pending]`, and reads the registry's subject into a named `held` const (IN-02's first half). The new test, "keeps the very record it returned across renders that change nothing", keeps a change pending with a nested gate scope whose asked subject differs from the registry's, so the commit effect cannot close the window. It then re-renders three times and asserts `toBe` on the record. It passes with the fix and fails with a memo that never hits (`Math.random()` in the dependency list). IN-02's second half (having `useGates` return `pending` for `useDecisionSuspense`) was not done: it widens the `Gates` interface for no behaviour change.

### WR-03: The runtime-change rebuild of the decision family has no test

**Files modified:** `packages/react/test/QadiProvider.pending.test.tsx`
**Commit:** e019987b
**Applied fix:** A new row mounts a suspending reader under atom set A (attribute resolver answers "good"), then re-renders with atom set B (resolver answers "bad") and a changed subject. It asserts the reader resolves `Deny`, never logs `Allow`, and that B's resolver is the one asked. It fails when the family is not rebuilt for the new runtime (checked by temporarily changing the rebuild condition). Observation: A's resolver is asked once more after the swap, from A's own registry node. That is not the reader's read and the reader never sees it, so the row asserts nothing about A's call count.

### WR-04: A family atom that never settles is never released

**Files modified:** `packages/react/src/SeededQuestion.ts`, `packages/react/test/SeededQuestion.test.ts`, `spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md`
**Commit:** e22a71a6
**Applied fix:** `makeSubjectDecisions` keys its family by an `AuthSubject` only and returns one shared never-settling atom (`runtime.atom(Effect.never)`, built once per family) for "no subject", so a sign-out retains no node or key per question. BEH-QD-068 is unchanged: a change to no subject still leaves the reader suspended, and the existing sign-out row and the existing "stays initial for no subject" row pass unchanged. A new test pins that two distinct questions with no subject share one atom. ADR-QD-218 gains the rule in (f), a dated amendment note, the consequences line, and the stale `SubjectAtom.ts:95-98` citation replaced. It moved to Rev 1.3 through `scripts/spec-revise.mjs`.

## Mutation close

`DecisionOutcome.ts` changed, so the close was re-measured with the same invocation as before, run alone and with no vitest running: `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/DecisionOutcome.ts`, exit 0. `104-mutation-base.json` and `stryker.react.mjs` were not touched.

- `104-mutation.mjs record close`: `score 100  open 0`, exit 0
- `104-mutation.mjs compare`: `base 100  close 100`, exit 0
- `104-mutation.mjs fresh`: `added lines 41  mutants on them 3  open 0`, exit 0

Counts at the close are unchanged (9 killed, none survived, 13 ignored). The added-line count fell from 46 to 41, so ADR-QD-218 (Rev 1.4) and the CCR-QD-497 row (`spec/README.md`, Rev 1.442) now say 41. **Commit:** 45ce623f (close and fresh records by name, with those two spec edits).

---

_Fixed: 2026-11-28_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Iteration 2 (re-review of the fix commits)

The re-review (`104-REVIEW.md`, iteration 2; iteration 1 kept as `104-REVIEW.iter1.md`) found every prior finding resolved
(IN-02 in part, accepted: React's tearing check keeps the two pending reads consistent) and no fail-open path. Its three new
findings were documentation only, fixed by the orchestrator in one commit:

| Finding | Disposition | Commit |
| ------- | ----------- | ------ |
| WR-01 ADR-QD-218 and CCR-QD-497 said `SubjectAtom.ts` was unchanged | fixed: ADR (h) and Consequences name its exported equality; the CCR row lists the file; ADR Rev 1.5, README Rev 1.443 | see `fix(104): name SubjectAtom.ts's shared equality…` |
| IN-01 `makeSubjectDecisions` doc said the no-subject read carries reactivity | fixed: only the keyed atoms carry it | same commit |
| IN-02 one retained node per atom-set swap for a suspended no-subject reader | fixed in text: the ADR states one shared atom per atom set, one node per swap, never per question; bounded, no code change | same commit |

Gates after the commit: react vitest 48 files / 887 tests pass; `node scripts/check-house-style.mjs` clean;
`pnpm spec:verify:strict` 21 PASS / 0 FAIL / 0 SKIP (exit 0); `node scripts/spec-revise.mjs --check` exit 0. No source
behaviour changed (a doc comment only), so no further re-review iteration and no mutation re-run.
