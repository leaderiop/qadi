# Phase 104: Discussion Log

**Date:** 2026-11-28
**Mode:** `--auto` (autonomous): every question took the recommended option, with no AskUserQuestion. The log is for audit only.

[--auto] Selected all gray areas: the pending predicate, getting the prop to the gates, the mapping, raw-result surfaces, suspense, interplay with the seed rule, tests, spec.

- [auto] The pending predicate. Q: "How are the prop subject and the registry subject compared?"
  → Selected: "`subjectEquivalence`, `undefined` equal only to `undefined`" (recommended). Rejected: `===`, which flickers on an inline subject; and id-only, which shows stale answers on a role change.
- [auto] Getting the prop to the gates. Q: "How does the prop reach the gates without re-rendering every gate?"
  → Selected: "`GateScopeContext`, held stable by equivalence, with no render-phase write" (recommended).
- [auto] The mapping. Q: "Which outcomes map while pending?"
  → Selected: "Every outcome other than `Pending` maps to `Rechecking`" (recommended; from the roadmap's planning notes).
- [auto] Raw-result surfaces. Q: "What do `useDecision`, `useQuestions` and `usePolicies` return while pending?"
  → Selected: "The result marked waiting with `AsyncResult.waiting`" (recommended: one rule, and raw readers see the documented signal). Rejected: leaving raw results unmapped.
- [auto] Suspense. Q: "What does `useDecisionSuspense` do while pending?"
  → Selected: "Suspend, as `Rechecking` does" (recommended; BEH-QD-068).
- [auto] Seed interplay. Q: "Does the seed rule change?"
  → Selected: "No; a seeded outcome maps to `Rechecking` like any other" (recommended).
- [auto] `useSubject`. Q: "Does it map?"
  → Selected: "No, deferred" (recommended: scope).
- [auto] Tests. Q: "Which environments?"
  → Selected: "StrictMode, `<Activity>`, SSR and an inline subject, plus the newsroom e2e" (recommended; the roadmap's planning notes).
- [auto] Spec. Q: "Does the mapping get a new ADR?"
  → Selected: "Yes, from `next-id`" (recommended).

## Claude's Discretion
The holder's form, the suspense mechanism, and whether `awaitingSubject` takes an outcome or a result.

## Deferred Ideas
Moving the subject write out of the effect; `useSubject` returning the prop subject while pending.
