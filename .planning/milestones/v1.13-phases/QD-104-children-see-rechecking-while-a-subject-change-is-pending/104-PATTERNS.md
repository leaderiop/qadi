# Phase 104: Children see Rechecking while a subject change is pending - Pattern Map

**Mapped:** 2026-11-28
**Files analyzed:** 14 (CONTEXT.md only; no RESEARCH.md)
**Analogs found:** 14 / 14 (all tracked under `packages/react`, `spec`, `scripts`)

## Key finding: is `AsyncResult.waiting(` a counted read? YES

`scripts/lib/raw-decision-read.mjs` line 28 defines the one pattern the budget uses:

```js
export const RAW_DECISION_READ =
  /\.waiting\b|\.previousSuccess\b|\bAsyncResult\.(?:isSuccess|isFailure|isInitial|isNotInitial|isWaiting|value|getOrElse|getOrThrow|match|matchWithError|matchWithWaiting|toExit)\(/g;
```

`check-house-style.mjs` ~1338 runs `line.match(RAW_DECISION_READ)` per line of every `packages/*/src` file. Comments are NOT stripped in that scan (only the doc-fence gate strips them). It counts one hit per match.

- `.waiting\b` matches the text `AsyncResult.waiting(` and `.pipe(AsyncResult.waiting())`, because `\b` holds between `g` and `(`. The constructor is therefore counted, same as `result.waiting`.
- A prose mention such as `result.waiting` in a `//` comment inside `packages/react/src` also counts. `DecisionOutcome.ts` currently budgets 2 (`AsyncResult.isInitial(` and `result.waiting` in `outcomeOf`). Watch the new doc comments too.
- `import { waiting } from ".../AsyncResult"` followed by a bare `waiting(x)` would evade the regex. Do not use it: it hides a stale-read marker from the gate it exists for.

Budget table (`scripts/check-house-style.mjs` lines 642-663):

```js
const DECISION_READ_BUDGET = {
  "packages/react/src/DecisionOutcome.ts": 2,
  "packages/react/src/SeededQuestion.ts": 2,
};
const DECISION_READ_BUDGET_NAMES = {
  "packages/react/src/DecisionOutcome.ts": ["outcomeOf"],
  "packages/react/src/SeededQuestion.ts": ["makeSeededQuestion"],
};
```

Planner options (CONTEXT D-05 says fall back to "mapping through `DecisionOutcome.ts` alone"):
1. Put `awaitingSubject` and every `AsyncResult.waiting(` call in `DecisionOutcome.ts`, and raise its count 2 -> 3 (or more) in `DECISION_READ_BUDGET`, in the same change, with the reason updated in the comment. The budget is checked both directions, so the count must be exact. The `_NAMES` row must also name `awaitingSubject` (the rename guard checks each name appears verbatim). This contradicts D-04's "budget stays unchanged", so it is an owner-visible deviation. Ask once or record it.
2. Keep the budget at 2: `awaitingSubject` works on the outcome (`DecisionOutcome -> DecisionOutcome`, `Pending` stays, else `RECHECKING`), with no `AsyncResult` call. Then the raw-result surfaces (`useDecision`, `useQuestions`, `usePolicies`) cannot be marked and a raw reader would still see the old result. That fails D-05.
3. Mark the result inside `DecisionOutcome.ts` through a helper that adds no matching token, which is the evasion above, so not recommended.

Recommended: option 1. Its budget edit is the smallest honest change. Update the AGENTS.md §13 text ("two budgeted files") only if the file set changes (it does not).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `packages/react/src/DecisionOutcome.ts` (add `awaitingSubject`) | utility (pure mapping) | transform | itself: `outcomeOf` / `currentDecision` | exact |
| `packages/react/src/useGate.ts` (`GateScope` gains prop subject; `useGates` maps) | hook | request-response (render-phase read) | itself: `useGates`, `GateScope` | exact |
| `packages/react/src/QadiProvider.tsx` (hold prop subject in `gateScope`) | provider | event-driven (effect commit) | itself: `gateScope` useMemo, line 316 | exact |
| `packages/react/src/hooks.ts` (`useDecisionSuspense` suspends while pending) | hook | request-response | itself: `useDecisionSuspense` | exact |
| `packages/react/src/components.tsx` | component | request-response | no change expected: reads `outcome` from `useGate` | n/a (verify) |
| `scripts/check-house-style.mjs` (`DECISION_READ_BUDGET` + `_NAMES`) | config (gate) | batch | itself, lines 642-663 | exact |
| `stryker.react.mjs` | config | batch | itself, mutate list line 67 (`DecisionOutcome.ts` already listed; `useGate.ts` is not) | exact |
| `packages/react/test/DecisionOutcome.test.ts` | test | transform | itself | exact |
| `packages/react/test/QadiProvider.subject.test.tsx` (new sibling for the window RED rows) | test | event-driven | itself (`SUBJ1`, Activity hide/reveal) | role-match |
| `packages/react/test/GateWriter.useGates.test.tsx`, `hooks.test.tsx`, `ServerRender.test.tsx`, `QadiProvider.seed.test.tsx` | test | request-response | same files for per-surface, registry-state, SSR and seed rows | role-match |
| `spec/behaviors/09-react.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/decisions/` (new ADR), CCR row | spec | n/a | ADR-QD-217 file, prior phase's edits (`git log -- spec/behaviors/09-react.md`) | role-match |
| `.changeset/*.md` (`@qadi/react` patch) | config | n/a | newest file in `.changeset/` | role-match |
| website `hooks.md` | docs | n/a | the page itself; doc fences are gated (see Shared Patterns) | exact |

## Pattern Assignments

### `packages/react/src/DecisionOutcome.ts` (utility, transform)

**Analog:** itself.

**Imports present** (lines 38-44): `Data`, `Match`, `AsyncResult` (already imported, so `AsyncResult.waiting` needs no new import).

**Shared constants** (lines 70-71):
```ts
const PENDING: DecisionOutcome = DecisionOutcome.Pending();
const RECHECKING: DecisionOutcome = DecisionOutcome.Rechecking();
```

**Core read to sit beside** (lines 100-103):
```ts
export const outcomeOf = (result: DecisionResult): DecisionOutcome =>
  AsyncResult.isInitial(result) ? PENDING : result.waiting ? RECHECKING : settled(result);
```

**Shape to add** (planner's discretion on signature): a result form for D-05 and an outcome form for the rest, so there is one rule:
```ts
// result form: pending -> mark non-Initial results waiting, so outcomeOf reads Rechecking
export const awaitingSubject = (result: DecisionResult, pending: boolean): DecisionResult =>
  pending && !AsyncResult.isInitial(result) ? AsyncResult.waiting(result) : result;
```
Notes: `AsyncResult.isInitial(` and `AsyncResult.waiting(` are both counted reads (see Key finding). `Initial` must stay `Initial` so `Pending` stays `Pending` (D-04). `AsyncResult.waiting` is `(self) => self` data-last-or-first with an optional `{touch}` (`node_modules/effect/src/reactivity/AsyncResult.ts:~389`). Check that on a `Failure` it keeps the failure (it sets `waiting: true`), so `outcomeOf` then reads `Rechecking` before `settled`, never `Failed`.

**Doc comment shape:** summary line first, why after (AGENTS.md). The module comment's "the only `waiting` read in `@qadi/react`" sentence (line ~96) must be reworded, and avoid writing `.waiting` literally in new prose inside `src`.

**Tests (existing analog):** `packages/react/test/DecisionOutcome.test.ts` drives real atoms through an `AtomRegistry` and has a state-describing helper at line ~93 (`Success+waiting(...)`). Add rows: pending x {Initial, Success Allow, Success Deny, Failure, seeded} -> {Pending, Rechecking x4}; not pending -> unchanged.

---

### `packages/react/src/useGate.ts` (hook, render-phase read)

**Analog:** itself. Keep the diff minimal (v1.12 conflict surface).

**Scope type to extend** (lines 130-133):
```ts
export interface GateScope {
  readonly atoms: GateAtoms;
  readonly writer: GateWriter | undefined;
}
```
Add the prop subject here (`AuthSubject | undefined`, D-03). `GateScope` is internal, `QadiContextValue` is not touched.

**Where the mapping applies** (lines 233-258): `useGates` builds `result`, `outcome` and `state: outcome._tag` once per question, so one change covers every surface and the registry:
```ts
const result = results[name] ?? NOT_YET;
const outcome = outcomeOf(result);
...
state: outcome._tag,
```
Change: `const result = awaitingSubject(results[name] ?? NOT_YET, pending)`, then `outcomeOf(result)` is unchanged. `entries.question.result` is what `useDecision` returns, and `Gates.results` (line 270, returned raw to `usePolicies`/`useQuestions`) must also be the marked record. Build it from the same marked values so the grouped hooks do not return the unmarked `results`.

**Pending predicate (D-01, D-02):** copy the equivalence from `packages/react/src/SubjectAtom.ts` lines 95-98:
```ts
const subjectsEqual = Equivalence.mapInput(
  Option.makeEquivalence(subjectEquivalence),
  Option.fromUndefinedOr<AuthSubject | undefined>,
);
```
It is local to `makeSubjectAtom`. Either export a package-private helper from `SubjectAtom.ts` (D-10 says that file is unchanged, so prefer a tiny new helper in `DecisionOutcome.ts` or `useGate.ts`) or restate it. Do not duplicate the doc paragraph.

**Registry subject read:** `useAtomValue` is already imported in `useGate.ts` (line 27, from `@effect/atom-react/Hooks`), used for `useAtomValue(group)` at line 214. Use `useAtomValue(scope.atoms.subject)`; `QadiAtoms.subject` exists (`QadiAtoms.ts:83`, `Atom.Writable<AuthSubject | undefined>`). `GateAtoms` (line 119) is `Pick<QadiAtoms, "decision" | "decisions">`, so add `"subject"` to the Pick.

**Hooks-order rule:** `useGates` calls hooks unconditionally; keep the new `useAtomValue` before any early return (the only throw is `useGateScope`).

---

### `packages/react/src/QadiProvider.tsx` (provider, effect commit)

**Analog:** itself, lines 313-322.
```tsx
const gateScope = useMemo(() => ({ atoms, writer }), [atoms, writer]);
...
<GateScopeContext.Provider value={gateScope}>{children}</GateScopeContext.Provider>
```
Holder for D-03: the scope must keep identity across equal subjects. Pattern to follow: a `useRef` holding the last equivalent subject, updated only when `!subjectsEqual(held, subject)`, with the ref written during render only if that is safe under a discarded render. D-03's constraint says a discarded render must not leave a subject the next render treats as committed. Safer: `useMemo` keyed on a stable reference (a ref updated in render is the risk to avoid; consider `useState` initial + comparing to the committed value; planner decides). Nothing may write to the registry or an atom in render (ticket 34 comment, lines 255-272; do not touch it, `owner.commit` effect at lines 272-274 is unchanged, D-10).

The `[atoms, writer]` memo comment ("Memoised, or every render ... re-renders the whole guarded subtree", lines 308-311) states why identity matters; mirror it.

---

### `packages/react/src/hooks.ts` (`useDecisionSuspense`)

**Analog:** itself, lines 63-75.
```ts
const { atom } = useGate("useDecisionSuspense", policy, resource);
return useAtomSuspense(atom, { suspendOnWaiting: true }).value;
```
`useAtomSuspense` reads the atom, not the marked result, so it does not see the pending mark. D-07 needs a suspend while pending. Constraints from CONTEXT: no render writes, no promise that never settles. Likely: when `outcome._tag` is `Rechecking` because of pending, suspend on a promise that resolves when the registry subject atom equals the prop subject (subscribe through the registry; resolve on change). Check `RegistryContext` and `registry.subscribe` usage elsewhere in `packages/react/src` before inventing. If the mechanism adds a raw read, check against the regex above (no `.waiting`).

`useDecision` (line 36: `useGate(...).result`), `useCan` (line 53, `outcome._tag === "Allowed"`), `useProjected` (lines 141-144, `outcome._tag === "Allowed" ? ... : {}`) already follow from the mapped `outcome`/`result`, so no edits expected. `usePolicies`/`useQuestions` (line 90: `useGates(kind, questions).results`) need the marked record, as noted.

---

### `packages/react/src/components.tsx` (component)

No change expected. `Can` (line 118) and `Cannot` (line 173) read `outcome` from `useGate` and `$match` over it (`Rechecking` already renders `pending`). Verify only.

---

### `scripts/check-house-style.mjs` and `stryker.react.mjs` (config)

See Key finding for the budget edit. For Stryker: `stryker.react.mjs` line ~67 lists `DecisionOutcome.ts` in the mutate set; `useGate.ts` and `QadiProvider.tsx` are not in the list shown (lines 67-74 are `DecisionOutcome`, `QuestionBook`, `HydrationEvent`, `SweepScheduler`, `RegistryLease`, `RegistryOwner`, `SeedStanding`, `SubjectAtom`; confirm the full list with `sed -n 60,90p stryker.react.mjs`). D-12: if the predicate helper lives in `useGate.ts`, either move it into `DecisionOutcome.ts` (already mutated) or add the file with a reason, as the file's own header explains the list policy.

---

### Tests (RED regression, D-11)

**Analog for window rows:** `packages/react/test/QadiProvider.subject.test.tsx` (imports at lines 10-17; `Can`, `QadiProvider`, `makeQadiAtoms`, `settle` from `./support/settle.ts`, `Activity` for hide/reveal, subjects built with `makeSubject({ id, permissions: ["doc:read"] })`, `rerender(ui(...))` pattern). Reuse its `reader`/`nobody` and `canRead = hasPermission(permission("doc","read"))`.

Row sources:
- Child mounting in the same render as X -> Y: render `<QadiProvider subject={reader}>` then rerender with `nobody` plus a newly mounted child whose own `useEffect` records `outcome`/`useCan`. Assert it never records X's allow.
- Inline subject recreated each render: rerender with a fresh `makeSubject({id:"u1",...})` each time and assert no `Rechecking` frame.
- Gate registry state: `GateWriter.useGates.test.tsx` and `GateRegistry.test.tsx`.
- SSR: `ServerRender.test.tsx`, `QadiProvider.seed.test.tsx`.
- StrictMode: `QadiProvider.lifetime.test.tsx`.

Kept as evidence: RED on the phase base first, committed before the fix (standing constraint; amending an existing RED expectation needs one owner question).

## Shared Patterns

### Outcome read is single-sourced
`outcomeOf` is the only reader; `useGates` records `outcome._tag` and the surface renders from the same object (`useGate.ts` lines 201-203, 256). Apply the mapping before `outcomeOf`, in `useGates`, and nowhere per surface.

### Raw-read gates (two scopes)
- `packages/*/src`: `DECISION_READ_BUDGET` (above), exact counts, both directions.
- Doc fences that import `@qadi/react` (website `hooks.md`, `spec/` fences): `findRawDecisionReads` refuses any `RAW_DECISION_READ` hit unless the fence has `// qadi:raw-decision-read — <reason>`. So any website or spec example written for the new window must read through `outcomeOf`/`currentDecision`, not `.waiting`. Prose outside fences is not scanned. Run only `typescript`/`tsx` fences for examples (AGENTS.md §12).

### Spec ids
D-14: reserve ids with `node scripts/next-id.mjs` (read-only to reserve? it may write; the executor, not this mapper, runs it). `[no-numbering-placeholder]` bans `ADR-QD-NEXT` and siblings in shipped text. No D-numbers or phase numbers in shipped text (AX-08).

### House rules for new code
Namespace imports for `effect/*` with `.ts` relative extensions; `Match` not `switch`; no `as`, no `any`, no `!`; no `Date.now`/`console`; `"use client"` files stay as they are (`DecisionOutcome.ts` has none and must not gain one).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| suspend-while-pending mechanism in `hooks.ts` | hook | event-driven | No existing hook suspends on a registry-subject change; `useAtomSuspense` only reads decision atoms. Planner designs it (D-07) from `RegistryContext` + atom `subscribe`. |
| prop-subject holder in `QadiProvider.tsx` | provider | transform | No ref-held equivalence-stable value exists in this package; the only render-safe analog is the `useMemo` at line 316. |

## Metadata

**Analog search scope:** `packages/react/src`, `packages/react/test`, `scripts/check-house-style.mjs`, `scripts/lib/raw-decision-read.mjs`, `node_modules/effect/src/reactivity/AsyncResult.ts`.
**Files scanned:** about 12 read or grepped.
**Pattern extraction date:** 2026-11-28
