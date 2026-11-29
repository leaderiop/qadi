---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
reviewed: 2026-11-28T13:30:00Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - packages/react/src/DecisionOutcome.ts
  - packages/react/src/QadiProvider.tsx
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/hooks.ts
  - packages/react/src/useGate.ts
  - packages/react/test/DecisionOutcome.test.ts
  - packages/react/test/QadiProvider.pending.test.tsx
  - packages/react/test/QadiProvider.test.tsx
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/hooks.rerender.test.tsx
  - scripts/check-house-style.mjs
findings:
  critical: 0
  warning: 4
  info: 2
  total: 6
status: issues_found
---

# Phase QD-104: Code Review Report

**Reviewed:** 2026-11-28
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

I traced every path by which the previous subject's allow, denial or failure could reach a child. I found no stale-allow leak and no fail-open path, so there are no Critical findings.

- **Gate surfaces:** every gate surface goes through `useGates`, which applies `awaitingSubject` once. `useDecisionSuspense` never returns the registry's result while pending.
- **Provider refs:** the `asked` ref and the family ref hold only the asked subject and a factory, never a verdict. A discarded render cannot make the next render read a discarded subject as committed, because every render re-compares against the registry through `useAtomValue(scope.atoms.subject)`.
- **Equality:** an equal-but-new subject is not pending, and a same-id subject with changed roles is.
- **Gate checks:** the house-style budget edit is correct. I ran `scripts/check-house-style.mjs` and it passes (656 files). The `DecisionOutcome.ts` count of 3 is isInitial, `result.waiting` and `AsyncResult.waiting(`, and no comment adds a `.waiting` token.
- **Test runs:** the full react project passes under the root vitest (48 files, 884 tests). `tsc -b` on the react package is clean and oxlint reports nothing.
- **Standalone vitest:** `SeededQuestion.test.ts` fails with `Cannot read properties of undefined (reading 'config')` when vitest is run from `packages/react`. It passes from the repo root, so this is a config-resolution quirk and not a defect in the change.
- **Not assessed:** necessity findings. I did not load `necessity-review.md` for this pass, so no `necessity:` count is emitted.

The warnings are robustness and verification gaps around the new code. WR-01 is an identity regression while pending. WR-02 is two copies of one equality rule. WR-03 is an untested branch that matters for authorization correctness. WR-04 is a leak.

## Warnings

### WR-01: Marked results get a new identity on every render while pending

**File:** `packages/react/src/useGate.ts:229-232` (also `:254`, `:288`)
**Issue:** While `pending` is true, `Record.map(results, …)` builds a new record on every render. `awaitingSubject` calls `AsyncResult.waiting(result)`, which allocates a new `AsyncResult` for any result that is not already waiting. So `useQuestions`/`usePolicies` return a new record, and `useDecision` returns a new result object, on every render in the window.
- `hooks.rerender.test.tsx` pins the opposite promise for the non-pending case ("keeps the very record it returned"). The new second test there pins keys and tags only, not identity.
- A consumer with `useEffect(() => { setX(derive(results)) }, [results])` that sets a fresh object re-renders itself without end until React's update-depth guard throws. The window lasts until the provider's commit effect runs. It does not end while the effect is disconnected, for example in a hidden `<Activity>`.
- `useDecisionSuspense`'s `useGate` call also builds these records, but its result is unused.

**Fix:** Memoise the marked record on its inputs, so identity is stable for as long as the inputs are.
```ts
const marked = useMemo(
  () => (pending ? Record.map(results, (result) => awaitingSubject(result, true)) : results),
  [results, pending],
);
```
Add a test to `hooks.rerender.test.tsx` that re-renders the same pending provider and asserts `toBe` on the returned record.

### WR-02: The "same subject" equivalence is duplicated, so drift fails open or livelocks

**File:** `packages/react/src/DecisionOutcome.ts:131-134` and `packages/react/src/SubjectAtom.ts:95-98`
**Issue:** `sameSubject` is a verbatim copy of `subjectsEqual`, which backs `Atom.withEquality` on the registry's subject atom. The correctness of ADR-QD-218 depends on the two agreeing exactly.
- If `subjectPending` becomes weaker than the atom's equality, a subject change the registry has not yet committed reads as not pending. That is the stale allow again.
- If it becomes stricter, a subject the atom treats as equal reads as pending forever, because the commit effect's write is ignored as equal. Every gate then reads `Rechecking` permanently.

Nothing ties the copies together except a comment. The ADR says "exactly as `SubjectAtom.ts` lifts it", and it is currently true only by coincidence.
**Fix:** Export one `subjectsEqual` and use it in both places. `SubjectAtom.ts` imports only `SeedStanding`, so `DecisionOutcome.ts` can import it without an import cycle. Alternatively, define it in `DecisionOutcome.ts` and import it into `SubjectAtom.ts`. Then have `subjectPending` be `!subjectsEqual(asked, held)`.

### WR-03: The runtime-change rebuild of the decision family has no test

**File:** `packages/react/src/QadiProvider.tsx:320-333`
**Issue:** The family is rebuilt when `atoms.runtime` changes identity, so a pending suspending reader evaluates in the runtime of the current atom set. If that rebuild were wrong or dropped, the asked-subject evaluation would run in the previous atom set's runtime, which has the old ports and attribute resolvers. The reader would then return a decision computed against the wrong services.
- `QadiProvider.pending.test.tsx` has no atoms-swap row. The only atoms-swap test (DA-06 in `QadiProvider.test.tsx`) predates the family and asserts only the warning.
- The code in `QadiProvider.tsx` is in no file Stryker mutates (the ADR says so), so the mutation run cannot catch this either.

**Fix:** Add a row to `QadiProvider.pending.test.tsx`. Mount the provider with `atomsA`, then re-render with `atomsB` and a changed subject. `atomsA` and `atomsB` use different attribute resolvers, so the same policy gives different answers. Mount a `useDecisionSuspense` reader and assert that it resolves to `atomsB`'s answer and never `atomsA`'s. If the same resolver can be supplied by two atom sets, also assert that `atomsA`'s resolver is not called after the swap.

### WR-04: A family atom that never settles is never released, with no sweep to reclaim it

**File:** `packages/react/src/SeededQuestion.ts:302-317`, working with `useAtomSuspense` (`@effect/atom-react` `Hooks.ts` `atomToPromise`)
**Issue:** For a sign-out (`subject === undefined`) the family atom is `Effect.never`, so it stays `Initial`. `atomToPromise` disposes its `registry.subscribe` only when the result leaves `Initial` or `waiting`. After a pending sign-out window where a suspending reader rendered, one subscription per distinct `(policy, resource)` therefore stays on the registry for the registry's lifetime. It keeps its node, its parked `Effect.never` fiber, and its family key, including the `resource` object, alive.
- The registry's other decision nodes are bounded by the question book and its `maxTrackedQuestions` sweep. This family has no sweep: the book does not track it, by design.
- With many items rendered through `useDecisionSuspense(policy, item)` across repeated sign-outs, retention grows by one node and one key per distinct item per sign-out.
- The ADR says an entry is "released when nothing holds its atom". That does not hold for the never-settling case.

**Fix:**
- Short: do not let a `subject === undefined` key reach `useAtomSuspense` with a never-settling atom. For example, throw one provider-level never-settling promise, or a shared atom keyed only on `{}`, instead of opening a per-question atom.
- Or: give the family atoms a bounded lifetime, using the registry's `setIdleTTL` for them.
- Either way, add a test that counts `registry.getNodes()` after N sign-outs, to pin the bound.

## Info

### IN-01: `subjectPending` is reused for a different question in the provider

**File:** `packages/react/src/QadiProvider.tsx:313-315`
**Issue:** `if (subjectPending(asked.current, subject)) asked.current = subject;` asks "did the prop move since the last render", not "is the registry behind the prop". The name and the doc comment of `subjectPending` ("Whether the subject the provider was asked for is not yet the one the registry holds") do not describe this use, so a reader trying to follow the invariant is misled. Under WR-02's single `subjectsEqual` the intent reads directly: `if (!subjectsEqual(asked.current, subject)) asked.current = subject;`.
**Fix:** Use the shared equality directly here.

### IN-02: Hook called inside an argument expression, and the registry's subject is subscribed twice per suspending reader

**File:** `packages/react/src/useGate.ts:229`, `packages/react/src/hooks.ts:69`
**Issue:** `subjectPending(scope.subject, useAtomValue(scope.atoms.subject))` hides a hook call inside a function-call argument. It is legal, but easy to miss when someone later adds a conditional around it. `useDecisionSuspense` subscribes to `atoms.subject` a second time (once through `useGate`'s `useGates`, once directly), so the subject is read in two places, and the pending decision can differ between them within one render only if the registry changes between the two `useSyncExternalStore` snapshots. React's tearing check forces a sync re-render in that case, so this is not a correctness bug, only duplicated logic.
**Fix:** Read once into a named `const held = useAtomValue(scope.atoms.subject)` in `useGates`. Consider having `useGates` return `pending`, and have `useDecisionSuspense` use it instead of recomputing.

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
