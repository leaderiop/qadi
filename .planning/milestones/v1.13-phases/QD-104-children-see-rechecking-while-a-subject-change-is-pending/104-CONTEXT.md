# Phase 104: Children see `Rechecking` while a subject change is pending - Context

**Gathered:** 2026-11-28
**Status:** Ready for planning
**Mode:** `--auto` under `/gsd-autonomous`: every grey area below was decided autonomously, taking the recommended option (the most complete, clean one). Each choice is logged in `104-DISCUSSION-LOG.md`.

<domain>
## Phase Boundary

This phase covers one window: from the render in which `QadiProvider`'s `subject` prop changes until the registry holds the new subject. During that window, no surface of `@qadi/react` shows the previous subject's outcome. Today the provider writes the subject in an effect (`QadiProvider.tsx`, the `owner.commit` effect). Child effects run first, so a child mounting in the same render as X → Y reads X's `Allowed` and can act on it in its own `useEffect`.

The fix is a mapping. While the pending predicate holds, every outcome other than `Pending` reads `Rechecking` on every surface and in the gate registry. The subject is still written in the effect: ticket 34 reverted a render-phase write.

Out of the boundary:
- Moving the subject write itself.
- Any change to the registry owner or the seed rule.
- Any new public API.
</domain>

<decisions>
## Implementation Decisions

### The pending predicate
- **D-01:** "Pending" means the provider's `subject` prop is not `subjectEquivalence`-equal to the registry's subject. It is not an `===` check and not an id-only check.
  - `undefined` equals only `undefined`, using the same `Option` lift `SubjectAtom.ts` uses.
  - A same-id change of roles or attributes is therefore pending as well. Its answers may change, and showing the old ones would be the same stale-allow defect.
- **D-02:** The registry's subject is read in render with a subscribed `useAtomValue(atoms.subject)`, the `@effect/atom-react` `useSyncExternalStore` snapshot. The prop subject is read from the provider's render.
  - Nothing is written in render: no registry write, no atom write. Ticket 34's comment in `QadiProvider.tsx` is the reason.
  - The newsroom e2e (`pnpm example`) must pass, because it is the bisected reproduction of that regression.

### Getting the prop to the gates
- **D-03:** The prop subject reaches the gates through `GateScopeContext`, held stable by `subjectEquivalence`. An inline subject recreated every render keeps the gate scope's identity, so it causes no flicker and no re-render of every gate per provider render.
  - The holder's exact form is the planner's choice, for example a `useMemo` keyed by an equivalence-stable reference. Constraint: a render React discards must not leave a subject the next render treats as committed.
  - The public `QadiContext` value does not change shape.

### The mapping
- **D-04:** While pending, every outcome other than `Pending` maps to `Rechecking`: `Allowed`, `Denied` and `Failed`, because the old subject's denial and failure are equally invalid. `Pending` stays `Pending`.
  - The mapping is one function, `awaitingSubject`, in `DecisionOutcome.ts`, beside `outcomeOf`. That file is the one `stryker.react.mjs` mutates and `DECISION_READ_BUDGET` budgets, and the budget stays unchanged.
- **D-05:** The surfaces that hand back a raw `DecisionResult` (`useDecision`, `useQuestions`, `usePolicies`) get the result marked waiting while pending (`AsyncResult.waiting`, a constructor, not a read).
  - A reader that goes through `outcomeOf` then sees `Rechecking`. A raw reader sees `waiting`, the documented "not a decision" signal (ADR-QD-017).
  - The outcome surfaces derive their outcome from the same marked result, so there is one rule. The researcher confirms that `AsyncResult.waiting(` is not a counted read under `DECISION_READ_BUDGET`. If it is, the mapping goes through `DecisionOutcome.ts` alone.
- **D-06:** Every surface reports through the mapping:
  - `<Can>` and `<Cannot>`
  - `useCan`, `useDecision`, `useProjected` (which projects to `{}` while pending)
  - `usePolicies`, `useQuestions`
  - `useDecisionSuspense`
  - the gate registry's recorded `state`
- **D-07:** `useDecisionSuspense` suspends while pending, as `Rechecking` already suspends (`suspendOnWaiting: true`, BEH-QD-068's "a re-checking one MUST still suspend"). It resolves once the registry holds the new subject and the decision settles.
  - The mechanism is the researcher's and planner's choice. It must not write in render, and it must not leave a thrown promise that never settles.
- **D-04a (amends D-04 and settles D-05's open question; decided autonomously at plan time, 2026-11-28):** `AsyncResult.waiting(` **is** a counted read. `RAW_DECISION_READ` in `scripts/lib/raw-decision-read.mjs` matches `\.waiting\b`, and the scan covers every line of `packages/*/src`, comments included. So, as D-05 already provided, the marking lives in `DecisionOutcome.ts` alone:
  - `awaitingSubject` makes the `AsyncResult.waiting(` call, and every surface gets its marked result from it. No other `src` file gains a counted token, and no comment spells one outside the budgeted files.
  - `DecisionOutcome.ts`'s count in `DECISION_READ_BUDGET` rises by exactly the tokens added. `awaitingSubject` joins `DECISION_READ_BUDGET_NAMES` in the same change, and AGENTS.md §13 names it if its wording lists the file's reads. The budget is still checked in both directions, and no third file joins it.
  - "The budget stays unchanged" in D-04 is withdrawn. The rule it protected is that the read of a raw result stays in the one file that owns that rule, and that still holds.
  - Rejected: a bare `waiting(x)` named import. It would evade the regex, hiding a stale-read marker from its own gate.
- **D-07a (settles D-07's mechanism; decided autonomously at plan time, 2026-11-28):** while pending, `useDecisionSuspense` reads the decision of its question **asked for the provider's subject** (`asked-subject-evaluation`). It suspends until that subject's own decision settles, which needs no commit, so a change made in a transition, or under a Suspense boundary above the provider, cannot hang. It never returns the outgoing subject's decision.
  - The per-question, per-asked-subject family is held by each provider in a ref. `makeSubjectDecisions(runtime)` builds it from the atom set's runtime, and it is rebuilt when the runtime changes by identity. It is handed to gates through the gate scope. It is not a `QadiAtoms` member, so there is no new public API (the boundary above). It is not module scope, so AGENTS.md §13 holds.
  - Accepted cost: two providers sharing one atom set hold two families, so a pending window may evaluate a question twice.
  - Rejected:
    - a `QadiAtoms` member (a public-surface change outside this phase's boundary);
    - a module-scope family or table (§13);
    - waiting on the commit (it hangs);
    - the settled read (it returns the outgoing subject's decision).

### Interplay and scope
- **D-08:** The seed rule (ADR-QD-217) is unchanged. While pending, a seeded outcome maps to `Rechecking` like any other, so no seed is shown for the previous subject during the window.
- **D-09:** `useSubject` keeps returning the registry's subject, which is the subject decisions are computed for. It is not mapped (Deferred).
- **D-10:** `RegistryOwner.ts`, `SubjectAtom.ts` and the commit effect are unchanged.

### Tests and evidence
- **D-11:** A RED regression on the phase base, kept as evidence: a child that mounts in the same render as X → Y reads `Rechecking`, not X's `Allowed`, and its own `useEffect` never observes X's allow.
  - Rows cover every surface in D-06, the gate registry's state, and an inline subject recreated each render that never reads `Rechecking`.
  - Rows also cover StrictMode, `<Activity>` (a hide and reveal across a subject change) and SSR (`renderToString` renders no `Rechecking` from a seeded subject).
  - Tests that cannot fail are not counted.
- **D-12:** Mutation covers `DecisionOutcome.ts`, measured at the base and at the close with the same invocation: the score must not fall, and the new mapping's lines carry no survivor. Any other mutated file the phase touches, such as `useGate.ts` if it is in `stryker.react.mjs`, is held the same way.
- **D-13:** An existing test expectation that moves is a finding for the owner, asked once (standing constraint).

### Spec
- **D-14:** New ids come from `node scripts/next-id.mjs` at the phase start: an ADR for the pending mapping, a CCR row, and a BEH for the window.
  - BEH-QD-067's "accepted one-frame window" text is rewritten, and INV-QD-094, INV-QD-046 and INV-QD-028 are restated.
  - The traceability rows, a `@qadi/react` patch changeset, and the website's `hooks.md` move where they describe the window.
  - No D-numbers, plan ids or phase numbers appear in shipped text (AX-08).

### Claude's Discretion
- The holder's form (D-03), the suspense mechanism (D-07), and whether `awaitingSubject` takes an outcome or a result (D-04, D-05), within the constraints stated.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### The window and the reverted write
- `packages/react/src/QadiProvider.tsx` — the `owner.commit` effect and the ticket 34 comment above it.
- `spec/behaviors/09-react.md` — BEH-QD-067 (the "accepted one-frame window", rev 2.8 note), BEH-QD-068 (the suspense requirements), BEH-QD-066 and BEH-QD-307 (the five outcomes).
- `spec/decisions/` ADR-QD-017 and ADR-QD-093 — "a decision being re-checked is not a decision" and `outcomeOf`.

### Surfaces and the outcome read
- `packages/react/src/DecisionOutcome.ts` — `outcomeOf`, `currentDecision`, the five outcomes.
- `packages/react/src/useGate.ts` — `useGates`, `GateScopeContext`, and the registry `state`.
- `packages/react/src/hooks.ts` and `packages/react/src/components.tsx` — every surface.
- `scripts/check-house-style.mjs` — `DECISION_READ_BUDGET`.
- `stryker.react.mjs` — the react mutation list.

### Invariants
- `spec/invariants.md` — INV-QD-094 (a re-check or a failure never reads as a verdict), INV-QD-046 (instrumentation never changes what a guard renders), INV-QD-028 (a seed never outlives the client's own answer).

### Prior phase
- `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md` and `.planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-VERIFICATION.md` — the one-frame window was deferred here from Phase 103.

### Planning
- `.planning/ROADMAP.md` (Phase 104) and `.planning/REQUIREMENTS.md` (SUBJ-01..04).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `subjectEquivalence` (`@qadi/core`) lifted over `Option`, as `SubjectAtom.ts`'s `subjectsEqual` does.
- `AsyncResult.waiting` (`effect/reactivity/AsyncResult.ts:395`) marks a result as re-checked without reading it.
- `useAtomValue` from `@effect/atom-react` gives the subscribed render-phase read.

### Established Patterns
- Every surface reads through `outcomeOf`. The gate registry records `outcome._tag` (`useGates`).
- `gateScope` is memoised on `[atoms, writer]` so that consumers do not re-render per provider render.

### Integration Points
- `useGates` is where each question's result and outcome are built. It is the one place the mapping applies to every surface.
- `useDecisionSuspense` reads its atom with `useAtomSuspense(..., { suspendOnWaiting: true })`.

</code_context>

<specifics>
## Specific Ideas
- The roadmap's success criterion 2 lists `useCans`. No such hook exists; it is read as `usePolicies`.
- `useGate.ts` is a high v1.12 conflict surface (v1.12's Phase 96), so keep the diff there minimal.
</specifics>

<deferred>
## Deferred Ideas
- Moving the subject write out of the effect, to close the window at its source instead of mapping it. Ticket 34's reverted attempt shows it needs its own investigation.
- `useSubject` returning the prop subject while pending.
</deferred>
