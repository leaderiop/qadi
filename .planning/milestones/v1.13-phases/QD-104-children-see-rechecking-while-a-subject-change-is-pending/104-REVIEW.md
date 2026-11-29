---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
reviewed: 2026-11-28T14:10:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - packages/react/src/DecisionOutcome.ts
  - packages/react/src/QadiProvider.tsx
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/SubjectAtom.ts
  - packages/react/src/useGate.ts
  - packages/react/src/hooks.ts
  - packages/react/test/QadiProvider.pending.test.tsx
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/hooks.rerender.test.tsx
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase QD-104: Code Review Report (iteration 2)

**Reviewed:** 2026-11-28
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Summary

I re-read the whole current code of the nine files and the review-fix diff (`73faa432..HEAD`). I checked each first-review finding against the code, not the fix report. I then traced the four risks the fixes could have introduced. I found no fail-open path, so there are no Critical findings. The phase is shippable on correctness. One spec statement is now false, and two minor notes remain.

Checks I ran:
- `pnpm vitest run --project react`: 48 files, 887 tests pass.
- `pnpm circular`: no cycle.
- `node scripts/check-house-style.mjs`: 656 files clean.
- `tsc -b` on the react package: clean.
- Necessity findings were not assessed (I did not load `necessity-review.md`), so no `necessity:` count is emitted.

### Risks introduced by the fixes

**(a) The shared never-settling atom for "no subject" (WR-04 fix, `SeededQuestion.ts:296-325`).**
- **No leak across providers.** `noSubject` is created inside `makeSubjectDecisions`. The provider holds the family in a ref keyed by `atoms.runtime` (`QadiProvider.tsx:320-333`). Two providers, even on the same atom set, each build their own, and each has its own registry.
- **A runtime swap rebuilds it correctly.** A swap builds a new family and a new `noSubject`, and `gateScope` re-memoises on `subjectDecision`. A reader suspended on the old `noSubject` re-renders with the new read. The old subscription (`atomToPromise` never disposes it) stays on the old atom's node until the registry is reset. That is one node per swap with a suspended no-subject reader, bounded by swaps and not by questions (IN-02).
- **It can never resolve with a previous subject's decision.** `noSubject` is `Effect.never` and carries no seed or value. It is selected only when the asked subject is `undefined` and a change is pending. Once the commit effect lands, `pending` is false and the reader reads the gate's own atom, which is `Initial` for no subject. A sign-in then reads `family(subject)` for the asked subject only. The sign-out row and the "stays initial" row in `SeededQuestion.test.ts` still pass.
- **Types are sound.** The family key narrowed to `AuthSubject`, and `noSubject` is `Atom<AsyncResult<never, never>>`, assignable to the declared return type.

**(b) The `useMemo` in `useGates` (WR-01 fix, `useGate.ts:233-236`).**
- **No stale record is possible.** The memo's only inputs are `results` and `pending`, and both are in the dependency list. The callback reads nothing else. When `pending` flips, the record is recomputed. When `results` changes identity, it is recomputed. An unpending record is `results` itself, so identity is unchanged outside the window.
- **Hook order is unconditional.** The new `held` const and the memo add no conditional hook.
- **The test is meaningful.** The new `hooks.rerender` row holds a pending window open with a nested scope, re-renders three times, and asserts `toBe`.

**(c) The shared `subjectsEqual` (WR-02 fix, `SubjectAtom.ts:95-102`).**
- **The semantics are the same.** The expression is identical to the old closure copy and to `DecisionOutcome.ts`'s deleted `sameSubject`: `Equivalence.mapInput(Option.makeEquivalence(subjectEquivalence), Option.fromUndefinedOr)`. `QadiProvider.tsx` now calls `!subjectsEqual(...)` directly, which is identical to the old `subjectPending(...)` and also fixes IN-01.
- **No import cycle.** `DecisionOutcome` imports `SubjectAtom`, which imports `SeedStanding`, which imports only `@qadi/core` types and `effect/Match`. `pnpm circular` is clean.
- **Server-render claim holds.** `DecisionOutcome.ts` still pulls no React or atom-react module. `SubjectAtom.ts` brings only `effect/reactivity/Atom`, which `DecisionOutcome` already depended on through `AsyncResult`.

**(d) The dropped assertion in WR-03's test (A's resolver asked once more after the swap).** It is harmless to children. The cause is pre-existing design in `RegistryOwner.commit`: it writes the new subject to every carried atom set (`carried`, ADR-QD-217). That write invalidates A's still-mounted decision nodes, so A's resolver is called once on its way out. No child reads those nodes, because every child reads atom set B or the asked-subject family from B's runtime. The test still fails if the family is built from A's runtime, because the reader would resolve `Allow` from A's resolver and the `not.toContain("Allow")` assertion would catch it. The only residue is a wasted old-runtime evaluation for the new subject on a swap. That belongs to ADR-QD-217, not this phase.

## Prior findings

| ID | Status | Verified against the code |
| -- | ------ | ------------------------ |
| WR-01 (new identity each render while pending) | Resolved | `useGate.ts:233-236` memoises on `[results, pending]`; the new `hooks.rerender` test pins `toBe` across three re-renders. |
| WR-02 (duplicated "same subject" equality) | Resolved | One exported `subjectsEqual` in `SubjectAtom.ts`; the atom's `withEquality` and `subjectPending` both use it, and no copy remains. The ADR text was updated, but see WR-01 below for what that edit left false. |
| WR-03 (no test for the runtime-change rebuild) | Resolved | A new row in `QadiProvider.pending.test.tsx` swaps atom set and subject, and asserts the reader resolves `Deny`, never logs `Allow`, and that B's resolver answered. |
| WR-04 (never-settling family atom retained per question) | Resolved | The family is keyed by `AuthSubject` only, and "no subject" returns one atom built once per family. `SeededQuestion.test.ts` pins that two questions share it. A residual of one node per swap is IN-02. |
| IN-01 (`subjectPending` reused for "did the prop move") | Resolved | `QadiProvider.tsx:314` uses `subjectsEqual` directly. |
| IN-02 (hook in an argument; subject subscribed twice) | Resolved in part, accepted | `held` is a named const in both `useGates` and `useDecisionSuspense`. `useDecisionSuspense` still computes `pending` a second time. The fixer declined to widen `Gates`. React's snapshot tearing check makes the two reads agree, so this is not a defect and I do not re-raise it. |

## Warnings

### WR-01: ADR-QD-218 says `SubjectAtom.ts` is unchanged, and it was changed

**File:** `spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md:128` and `:174`; `spec/README.md:426` (the CCR-QD-497 row's file list)
**Issue:** Two statements in the ADR say `RegistryOwner.ts`, `SubjectAtom.ts` and the commit effect are "unchanged". Commit 6dc64e18 edited `SubjectAtom.ts`: it lifted `subjectsEqual` out of `makeSubjectAtom` and exported it. The write behaviour is the same, but the file claim is false, and the CCR-QD-497 row lists the changed files without `packages/react/src/SubjectAtom.ts`. `spec/` is normative (AGENTS.md §11). The same ADR's (a) paragraph and its research table already describe the new `subjectsEqual`, so the document contradicts itself.
**Fix:** Reword (h) and the consequences line to name what really stays put: "`RegistryOwner.ts`, the commit effect, and `SubjectAtom.ts`'s write and build are unchanged; `SubjectAtom.ts` only exports its equality". Add `packages/react/src/SubjectAtom.ts` to the CCR-QD-497 row, using `scripts/spec-revise.mjs` as the fixer did.

## Info

### IN-01: `makeSubjectDecisions`'s doc says the no-subject read carries the decision key's reactivity

**File:** `packages/react/src/SeededQuestion.ts:285-289` (doc), `:320` (code)
**Issue:** The doc says the family "carries the computing atom's no-subject rule ... and its decision key's reactivity". After the WR-04 fix, the no-subject atom is a bare `runtime.atom(...)` with no `withReactivity([DECISIONS_KEY])`. It never settles, so nothing observable differs, but the sentence is no longer true for that branch.
**Fix:** Say that the reactivity belongs to the per-subject entries, and that the no-subject atom has none because it never answers.

### IN-02: A suspended no-subject reader keeps one node per atom-set swap

**File:** `packages/react/src/QadiProvider.tsx:327-332`, `packages/react/src/SeededQuestion.ts:320`
**Issue:** On a runtime swap the family and its `noSubject` are replaced. A reader that suspended on the old `noSubject` keeps its `atomToPromise` subscription, which never disposes while the result is `Initial`. That is one retained node per swap, until the registry's next reset. The WR-04 fix removed the per-question growth, so this is bounded by swaps, which are rare. ADR-QD-218's consequences line says "one shared atom per provider", which is exact only for a provider whose atom set never changes.
**Fix:** No code change needed. If it is worth stating, say "one per atom set a provider has carried" in that consequences line when WR-01 is fixed.

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
