# ADR-QD-140 — A gate's write side is a leaf below the atom set, and its hook sits above it

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-140                                   |
> | Revision       | 1.7                                            |
> | Effective Date | 2026-11-11                                     |
> | Status         | Accepted — amends ADR-QD-111, ADR-QD-080; amended 2026-11-22 (ADR-QD-186); amended 2026-11-28 (ADR-QD-209: GateIdentity has no wraps, the module holds KIND_FACTS, and the React-free claim is a standing rule); amended 2026-12-05 (ADR-QD-239: the write side's leaf is core's GateRegistry.ts) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.7 (2026-12-05): Amendment note: the gate registry contract and the writer slot move to core, keyed by the policy's reference identity (ADR-QD-239, CCR-QD-536)<br>1.6 (2026-11-28): four dated notes: GateIdentity has no wraps and the React-free claim is a standing rule, a changed kind re-registers, KIND_FACTS is in GateWriter.ts again, and the amendment's item 2 reads the same (ADR-QD-209, CCR-QD-488)<br>1.5 (2026-11-26): note: the leaf imports DeveloperSignals.ts only and stays below the atom set (ADR-QD-204, CCR-QD-483)<br>1.4 (2026-11-22): Amendment item 2: reconcile relies on the writer's contract and handles no throw of its own (ADR-QD-186, CCR-QD-465)<br>1.3 (2026-11-22): Amendment: reconcile is keyed by gate id and updates each kept handle; the hook registers from one effect beside its teardown (ADR-QD-186, CCR-QD-465)<br>1.2 (2026-11-14): Amendment: the atom set's import edges gain SeededQuestion.ts and SweepScheduler.ts (ADR-QD-155, CCR-QD-433)<br>1.1 (2026-11-12): Consequences amended: the test-edit count describes the split alone (CCR-QD-427)<br>1.0 (2026-11-11): Initial (ARCH-76, CCR-QD-418) |

---

## Context

`GateWriter.ts` held two things that want opposite import directions. The **write side**
(the `GateInstance`, `GateHandle`, `GateWriter` and `GateRegistry` types, the registry
class with its private writer slot, `makeOwnedGateRegistry`, `gateWriterFor`) has to sit
below `GateRegistry.ts`, because `GateRegistry.ts` builds the registry through it and
`QadiAtoms.ts` imports `GateRegistry.ts`. The **hooks** (`useGates`, `useGateRegistrations`,
`GateScopeContext`, the per-kind table) want to see `QadiAtoms.ts`, because they read the
atom set's `decision` and `decisions`.

ADR-QD-111 resolved the conflict by keeping both in one file and writing the atom set's
shape twice: `GateAtoms`, a structural restatement of the two members the hooks use, with
a paragraph in the file's header explaining why it could not import `QadiAtoms`. The
restatement is a second statement of a signature the atom set already owns, and nothing
but a type test notices when they drift. The identity-lifecycle rules also lived inside one
effect of `useGateRegistrations`, reachable only by rendering a component.

ARCH-76's review proposed moving the registry types up into `GateRegistry.ts`. That does
not work as worded, and the correction is the reason this record exists:

- `GateRegistry.ts` is an `export *` barrel module, so whatever it exports is public. The
  writer must not be (ADR-QD-080, ADR-QD-111 D-49-a: a consumer able to reach the writer
  could register a `<Can>` that does not exist). The private slot works only inside its
  class body, so `gateWriterFor` must live in the module that declares the class. Putting
  the class in `GateRegistry.ts` publishes `gateWriterFor`.
- Keeping the class in a private module while its types move up to `GateRegistry.ts` makes
  that module import `GateRegistry.ts` for the types while `GateRegistry.ts` imports it for
  `makeOwnedGateRegistry`: a two-module cycle, and madge counts the type edge
  (ADR-QD-037).

What the restatement really answers to is narrower: one file holds both sides. Split along
that line and the hooks can import `QadiAtoms` as a type.

## Decision

The user decided this one (`.planning/phases/_DECISIONS-v1.2.md`, row 28-01 T1, D-01):

> `A` (useGateRegistration deleted). Split the React-free write side plus pure `reconcile`
> (private leaf below the registry) from the hooks (`useGate.ts`, above `QadiAtoms`);
> `GateAtoms` = `Pick<QadiAtoms, …>`; ADR-QD-140 amends ADR-QD-111's import rule.

The standing instruction that came with it: "the recommendation should be the cleanest
solution, not the simplest one; we can override any ADR if it causes us problems."

**`GateWriter.ts` is the React-free write side, a leaf below `GateRegistry.ts`; `useGate.ts`
holds the gate hook, its scope context and the registration lifecycle, above
`QadiAtoms.ts`.**

1. **`GateWriter.ts` imports nothing from React.** It holds the types, the registry class
   and its private slot, `makeOwnedGateRegistry`, `gateWriterFor`, `GateIdentity` (whose
   `marker` is typed `{ readonly current: HTMLSpanElement | null }`, so no React type is
   needed), `sameIdentity`, and `reconcile`. It stays out of the barrel, so the writer is
   still unreachable from a consumer.

> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).** `GateIdentity` holds `kind`, `atom`, `policy`,
> `resource` and `marker` and no `wraps`, and the module holds `KindFacts` and `KIND_FACTS` beside `GateKind`. "`GateWriter.ts`
> imports nothing from React" is enforced by the standing rule `react-free-write-side` in `scripts/check-house-style.mjs`
> ([ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md)).

2. **`reconcile` is a plain function.** It takes the writer, the live registrations, the
   wanted identities and each one's current policy, resource and state, calls only
   `writer.register` and `handle.unregister`, and returns the next live map. Its rules
   (first reconcile registers in wanted order; an unchanged identity makes no call; a
   changed `atom`, `kind`, `wraps` or `marker` unregisters then re-registers; a dropped id
   only unregisters; a new id only registers; a missing current entry falls back to the
   identity's own policy and `Pending`; a wrapping identity registers its marker's element
   and a non-wrapping one `undefined`) are tested against a recording fake writer, with no
   rendering (`GateWriter.reconcile.test.ts`).

> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).** A changed `atom`, `kind` or `marker` unregisters then
> re-registers, and a wrapping kind registers its marker's element while a non-wrapping kind registers `undefined`. The wrap
> fact is read from the kind, by `reconcile`'s one read of `KIND_FACTS[identity.kind].wraps` ([ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md)).

3. **`useGate.ts` holds the hooks.** `KIND_FACTS`, `GateScope`, `GateScopeContext`,
   `GateRead`, `Gates`, `useGates` and `useGateRegistrations` moved there from
   `GateWriter.ts`; `useGate` was already there. The file stays out of the barrel.
   `useGateRegistrations` calls `reconcile` from one effect and keeps the refs React needs.

> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).** `KIND_FACTS` is in `GateWriter.ts` again, beside
> `GateKind`, read by `reconcile` and imported by `useGates`; `GateScope`, `GateScopeContext`, `GateRead`, `Gates`, `useGates` and
> `useGateRegistrations` stay in `useGate.ts` ([ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md)).

4. **`GateAtoms = Pick<QadiAtoms, "decision" | "decisions">`.** The restatement and the
   header paragraph explaining it are gone. The `QadiAtoms` import is type-only and sits
   in the module nothing in `QadiAtoms.ts`'s import closure reaches, so no cycle forms
   (`pnpm circular` is green).
5. **`useGateRegistration` is removed.** It was a one-line wrapper over
   `useGateRegistrations` with no production caller. Its seven lifecycle cases were
   retargeted to `useGateRegistrations(writer, [identity], [state])` first, with unchanged
   assertions, so no lifecycle rule lost its only test.
6. **ADR-QD-080 and ADR-QD-111 hold in everything else.** The private slot, the override,
   the writer resolved once by the provider, off meaning absent, and
   `MissingQadiProviderError.ts` as a leaf module are unchanged.

## Consequences

- **No export is added or removed** (`pnpm spec:api`: 906 exports, no drift), and no
  rendered output changes, so the changeset is a `@qadi/react` patch. BEH-QD-068,
  BEH-QD-233, INV-QD-046 and INV-QD-064 hold as written; none was added or reworded.
- **The edge list after the split.** `GateRegistry.ts` imports `GateWriter.ts` and
  `DeveloperSignals.ts`. `QadiAtoms.ts` imports `GateRegistry.ts`, `HydrationEngine.ts`,
  `DeveloperSignals.ts`, `DecisionOutcome.ts` and `QuestionBook.ts`. `useGate.ts` imports
  `GateWriter.ts`, `QadiAtoms.ts` (type), `DecisionOutcome.ts`, `MissingQadiProviderError.ts`
  and `QuestionBook.ts`. `QadiProvider.tsx` imports `GateScopeContext` from `useGate.ts` and
  `gateWriterFor` from `GateWriter.ts`. `hooks.ts` and `components.tsx` import `useGate.ts`.
- **One moved block and two import lines per caller.** About 300 lines moved between two
  files; the only test edit is one import in `GateWriter.test.tsx`.
- **A future reviewer's proposal to publish the registry types from `GateRegistry.ts`
  has an answer on record**: the barrel publishes `gateWriterFor`, or the private slot
  moves elsewhere and closes a type cycle.
- **Per-file mutation scores redistribute**, because the hooks now count under
  `useGate.ts` and the write side with `reconcile` under `GateWriter.ts`. The comparison
  in `28-mutation-base.json` is per file and over the six files together.

> **Amended 2026-11-12 (CCR-QD-427).** "The only test edit is one import" counts the
> split alone. Over the whole change `GateWriter.test.tsx` also moved its `run` helper
> onto `useGateRegistrations(writer, [identity], [state])`, with its `describe` title
> and header, before the split, and the change added `GateWriter.reconcile.test.ts`
> and one `GateRegistry.store.test.ts` case. The Decision is unaffected.

## Alternatives considered

- **Extract `reconcile` only (option B).** The files and the import direction stay and
  `GateAtoms` stays structural. It removes the effect-only rules, and leaves the
  restated signature and the cycle paragraph. Rejected by the user's decision above.
- **Keep everything and record why (option C).** The barrel and the private slot are real
  constraints, but they forbid the review's form, not a split along the write-side and hook
  line. Rejected for the same reason.
- **The review's form: the registry types in `GateRegistry.ts`.** Publishes
  `gateWriterFor`, or closes a cycle; see Context.
- **Keep `useGateRegistration`.** A wrapper with no production caller, kept alive by the
  tests that drove it. Its tests now drive the hook it wrapped.

Related: [ADR-QD-037](037-circular-imports-and-type-level-tests-are-gates.md),
[ADR-QD-080](080-a-gate-registry-belongs-to-its-atom-set.md),
[ADR-QD-099](099-entry-points-are-a-closed-list.md),
[ADR-QD-111](111-a-gate-writer-is-resolved-once-by-its-provider.md),
[INV-QD-046](../invariants.md#inv-qd-046-instrumentation-never-changes-what-a-guard-renders),
[INV-QD-064](../invariants.md#inv-qd-064-a-guard-is-listed-only-by-the-registry-its-provider-writes-to).

## Amendment (2026-11-14, ADR-QD-155, CCR-QD-433)

The edge list under Consequences is as of the split. `QadiAtoms.ts` now also imports
`SweepScheduler.ts` ([ADR-QD-148](./148-the-atom-set-owns-its-eviction-sweep.md)) and
`SeededQuestion.ts` ([ADR-QD-155](./155-a-seeded-question-owns-its-computing-atom.md)).
`SeededQuestion.ts` imports `DeveloperSignals.ts`, `HydrationEvent.ts` and `SeededDecision.ts`
and nothing above it, and `HydrationEngine.ts` imports it as a type only. The split itself is
unchanged.

## Amendment (2026-11-22, ADR-QD-186, CCR-QD-465)

[ADR-QD-186](./186-gate-registration-is-one-keyed-reconcile.md) keys gate registration by gate id and moves the state update into
`reconcile`. The Decision above is history and stays as written; two items read as
follows now.

- **Item 2.** `reconcile` takes the writer, the live registrations and the wanted
  registrations keyed by gate id, each a `GateWanted` of identity and state. It tells
  each kept handle its wanted state, so there is no array of current entries and no
  fallback to `Pending`. A changed `atom`, `kind`, `wraps` or `marker` still unregisters
  then re-registers, a dropped id only unregisters and a new id only registers. It never
  mutates the live map. It relies on the writer's contract, that a writer's `register` and
  a handle's `update` and `unregister` do not throw, and handles no throw of its own
  ([ADR-QD-186](./186-gate-registration-is-one-keyed-reconcile.md) decision 6).

> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).** A changed `atom`, `kind` or `marker` unregisters then
> re-registers, and a wrapping kind registers its marker's element while a non-wrapping kind registers `undefined`. The wrap
> fact is read from the kind, by `reconcile`'s one read of `KIND_FACTS[identity.kind].wraps` ([ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md)).

- **Item 3.** `useGateRegistrations(writer, wanted)` keeps one ref and calls `reconcile`
  from one registration effect, beside the teardown keyed on `writer`; the state diff
  that was a third effect is gone.

> **Note (2026-11-26, ADR-QD-204, CCR-QD-483).** `makeGateRegistry` is declared in `GateWriter.ts`, so
> where this record says `GateRegistry.ts`, read `GateWriter.ts`. The leaf's one local import is
> `DeveloperSignals.ts`; it stays below the atom set and React-free ([ADR-QD-204](204-named-barrels-and-visibility-only-files-folded-away.md)).

> **Note (2026-12-05, ADR-QD-239, CCR-QD-536).** The write side's leaf is now `packages/core/src/GateRegistry.ts`, which holds
> `GateKind`, `GateInstance`, `GateHandle`, `GateWriter`, `GateRegistry`, `GateRegistryOptions`, the registry class with its
> private slot, `gateWriterFor` and `makeGateRegistry`, and imports only `effect/*` and four core modules (the standing rule
> `gate-registry-leaf`). Item 1's "it stays out of the barrel, so the writer is still unreachable from a consumer" no longer
> holds: core's barrel names `gateWriterFor` ([ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)
> states why that is accepted). React's `GateWriter.ts` keeps `KIND_FACTS`, `KindFacts`, `GateIdentity`, `sameIdentity`,
> `Registered`, `GateWanted` and `reconcile`, typed over core's `GateKind`, and stays React-free; `react-free-write-side` now
> covers three files. The cycle this record avoids is still avoided: core imports no binding, and each binding imports core.
