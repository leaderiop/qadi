# ADR-QD-053 — A guard can say that it exists, and be found on the page

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-053                                   |
> | Revision       | 1.12                                            |
> | Effective Date | 2026-10-07                                     |
> | Status         | Accepted — amended by ADR-QD-080, ADR-QD-093, ADR-QD-103, ADR-QD-111, ADR-QD-140; amended 2026-10-08 (the devtools feed); amended 2026-11-16 (the dock subscribes, ADR-QD-162); amended 2026-11-28 (ADR-QD-209: KIND_FACTS is declared in GateWriter.ts beside GateKind); amended 2026-12-05 (ADR-QD-239: the contract is core's, with two bindings and key-based grouping); amended 2026-12-05 (ADR-QD-242: the dock is no longer a React component of `@qadi/devtools`); amended 2026-12-07 (ADR-QD-245: the `@qadi/devtools-ui` to `@qadi/react` edge) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.12 (2026-12-07): Note: amended by ADR-QD-245 (CCR-QD-551)<br>1.11 (2026-12-05): Note: amended by ADR-QD-242 (CCR-QD-544)<br>1.10 (2026-12-05): Amendment note: the gate registry contract and the writer slot move to core, keyed by the policy's reference identity (ADR-QD-239, CCR-QD-536)<br>1.9 (2026-11-28): a dated note: KIND_FACTS is declared in GateWriter.ts beside GateKind and useGates reads it there (ADR-QD-209, CCR-QD-488)<br>1.8 (2026-11-26): a dated note says GateRegistry.ts is folded into GateWriter.ts (ARCH-138, CCR-QD-483)<br>1.7 (2026-11-16): Amended: the dock's model subscribes to the registry, and the feed hands it over (ADR-QD-162, CCR-QD-440)<br>1.6 (2026-11-12): Amendment: useGates moved from GateWriter.ts to useGate.ts (ADR-QD-140, CCR-QD-427)<br>1.5 (2026-11-08): Amended by ADR-QD-111 — registration goes through one internal useGates over a writer the provider resolves once (ARCH-49, CCR-QD-388)<br>1.4 (2026-10-08): amendment — `@qadi/react` produces the devtools feed, built runtime included; devtools still consumes it structurally (BEH-QD-327, CCR-QD-240)<br>1.3 (2026-10-07): `GateKind` gains `usePolicies` and `useQuestions`; a hook asking several questions registers one instance per question (ADR-QD-103, CCR-QD-201)<br>1.2 (2026-10-05): `GateRenderState` is derived from `DecisionOutcome`'s tag, not restated; amended by ADR-QD-093 (CCR-QD-175)<br>1.1 (2026-10-04): the registry is no longer module-scope; amended by ADR-QD-080 (CCR-QD-160)<br>1.0 (2026-08-24): Initial release (CCR-QD-073) |

---

## Context

The devtools React panel was scoped on a conclusion this decision withdraws.
`02-screens.md` asked for "every `<Can>`/`<Cannot>`/`useCan`/`useDecisionSuspense`
instance with its render state" and a highlight lens, and the gap note answered:

> Per-instance enumeration and DOM highlighting are not unimplemented; they are
> **unobtainable** without adding an instance registry, which is a design change
> to `@qadi/react` and not a devtools feature.

BEH-QD-217 then made it normative — *"A per-instance count MUST NOT be
claimed"* — and the panel said so on screen, adding that "an instance registry
would breach AGENTS.md §13 twice over."

**The premise is true and the conclusion does not follow.** `Atom.family`
compares with `Equal.equals`, so ten `<Can policy={isAdmin}>` in different places
are one atom. What that establishes is that the **atom layer** cannot
distinguish instances. It was read as establishing that nothing can. A component
knows perfectly well that it exists; nothing was asking it.

Nor does a registry breach §13. Both rules it was said to breach survive intact,
and are checked rather than asserted — see **Consequences**.

The question that motivates all of this is one a reader arrives at the panel
holding: **why is this button missing?** A list of questions cannot answer it. A
list of the components asking, with what each rendered and where it is, can.

## Decision

**A guard records that it exists, when the host asks for it, and the devtools can
point at it.**

### The registry

> **Amended by ADR-QD-080.** The registry is no longer module-scope: each atom
> set owns one (`atoms.gates`, built by `makeGateRegistry`), written through a handle
> only `@qadi/react` can reach, so "asked" and "asking" share one scope. The sentence
> below is the original decision and is kept for the record.

`GateRegistry.ts` is a module-scope `Map` a guard writes to from an effect. An
entry carries
the instance's `useId`, which surface it is, its policy, its resource, what it
rendered, and the marker element.

**Registration goes through one internal `useGate`.** The five surfaces nest:
`Can` reads a decision exactly as `useDecision` does, and `useCan` did so by
calling it. Registering in the primitive and again in its callers would report
one `<Can>` as two instances, the inner one labelled a hook its author never
wrote. Every surface calls `useGate` naming itself, and `useDecision` is simply
the case whose name is `"useDecision"`.

> **Amended by ADR-QD-093.** What an entry records as "what it rendered" is
> `GateRenderState = DecisionOutcome["_tag"]` — derived from the one read of the
> result (`outcomeOf`), not a restated union kept in step with a second reader, so
> the registry records exactly the outcome the guard rendered from.

> **Amended by ADR-QD-111.** Registration, the read, the identity and the marker
> rule now live in one internal `useGates` (`GateWriter.ts`), which every surface
> reaches through `useGate`, or through the grouped hooks' shared body, naming
> itself; `useGate` is no longer the primitive. The provider resolves the writer
> once and hands it to gates through an internal context, so no guard looks it up.
> One instance still registers exactly once, under the surface its author wrote.

> **Amended 2026-11-12 (CCR-QD-427, [ADR-QD-140](./140-a-gates-write-side-is-a-leaf-below-the-atom-set.md)).**
> `useGates` is in `useGate.ts` now, beside `useGate`, `useGateRegistrations` and `KIND_FACTS`;
> `GateWriter.ts` is the React-free write side. The paragraph above is history and stays as written.

> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).** `KIND_FACTS` is in `GateWriter.ts` again, beside
> `GateKind`, and `useGates` in `useGate.ts` reads it there ([ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md)).

### Opt-in, and off means absent

`QadiProvider` takes `instrument`, defaulting to `false`. With it off no guard
registers and **no wrapper element is rendered** — not a wrapper with a no-op
style, no wrapper ([INV-QD-046](../invariants.md)). A consumer's DOM must not
change because they upgraded this package.

It is carried on the context rather than read from a global, so it is per
authorization context and a test can turn it on without touching process state.

On a production page an instance list tells any script what the current user may
and may not do, so it is guarded the way the dock itself is.

### The marker is `display: contents`

That is the whole reason a marker is affordable: it generates **no box**, so
children lay out exactly as if it were not there — flex, grid, margin collapsing
and adjacency selectors all unchanged.

The direct consequence is that the marker has no rect of its own, so
`marker.getBoundingClientRect()` returns zeros and a lens built on it would draw
every overlay in the top-left corner. **The lens measures a `Range` over the
marker's contents**, which measures what is actually there, text nodes included.

A guard that rendered nothing measures as a zero-area rect, and that is the case
the lens exists for rather than one to filter away: it is a **place with no thing
in it**, which is where the missing button would have been. It gets a caret and
its own colour, because a 0×0 overlay draws nothing and would report success.

### The element is carried, never looked up

The registry entry holds the element React's ref filled in. A `data-qadi-gate`
attribute is rendered for a person reading the DOM in a browser inspector and is
explicitly **not** the lookup — including for the pick direction, which walks up
from `elementFromPoint` comparing **identity** against the registry's own
entries.

This repository has already paid for the alternative once.
[ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md) found that
a metric re-declared with a description differing by a word gives a reader its
own registry entry and reads zero, silently. A selector agreed between two
packages that do not import each other is the same shape, and a reference cannot
drift. The first draft of `gateIdAt` used the selector; a test now pins that an
element carrying the attribute but not registered is not found.

### `@qadi/react` calls no DOM API

It renders a span and holds a ref. Measuring, drawing and hit-testing are
`@qadi/devtools`'s `react/Lens.ts` — the only file in either package that touches
`document`, kept in one named module for the reason `HydrationWarning.ts` confines
`console`.

## Consequences

**The panel shows both views, and they are different questions.** `asked()` says
what has been **asked** — the atom's view, keyed by question, unchanged and still
required by BEH-QD-217. `gateInstances()` says who is **asking**, listed
underneath. `gateGroups` groups through the same `Equal.equals` the atom family
uses, so a group is exactly an atom and the panel cannot claim two questions where
the evaluator sees one.

**Both §13 rules survive, and the survival is checked.** Decisions stay out of
React state: the registry holds who is asking, never what the answer was, and
nothing re-renders because a guard registered. The React glue is still **one**
`useSyncExternalStore` call in `QadiProvider.tsx` — the registry exposes
`subscribe` and a snapshot for exactly that purpose.

> **Correction.** The sentence above is itself now stale, for a reason
> unrelated to the correction that follows it: CCR-QD-150 swapped
> `QadiProvider.tsx`'s hand-rolled `useSyncExternalStore` binding for
> `@effect/atom-react`'s own `useAtomValue`, so `QadiProvider.tsx` contains
> **zero** `useSyncExternalStore` calls today, not one. The registry's
> `subscribe`/`snapshot` pair is unaffected by that swap — it was never what
> `QadiProvider.tsx` called — and remains exactly what a host wires up with its
> own `useSyncExternalStore`, which the correction below describes.

> **Correction.** This paragraph previously went on to say present-tense "and
> it is `@qadi/devtools`, a DOM package already, that subscribes." `@qadi/devtools`
> has no dependency on `@qadi/react` — `GateRegistry.ts` lives in `@qadi/react` —
> and `DevtoolsDock.tsx` takes `gates` as a plain, one-shot prop, not a
> subscription. The `useSyncExternalStore(subscribeGates, gateInstances,
> gateInstances)` call is the **host**'s to make, wiring the two packages
> together — `examples/nextjs-newsroom/src/client/Dock.tsx` does exactly this.
> That is the correct place for it: `@qadi/devtools`'s panel is meant to render
> for a host with no `@qadi/react` at all, fed `gates` from wherever it likes.

> **Correction (2026-10-04, ADR-QD-080).** The host call is now `useGateInstances()`
> inside the provider, or `useSyncExternalStore(atoms.gates.subscribe,
> atoms.gates.instances, atoms.gates.instances)` outside it. The module-scope
> `subscribeGates`/`gateInstances` pair no longer exists.

> **Note (2026-11-26, ADR-QD-204, CCR-QD-483).** `GateRegistry.ts` is folded into `GateWriter.ts`, in
> `@qadi/react`: `makeGateRegistry` and the gate types are declared there, beside the store `buildGateRegistry`.
> Where this record names `GateRegistry.ts`, read `GateWriter.ts`
> ([ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md)).

**Enumerable is not the same as locatable.** A hook has no node of its own, so it
appears in the list and its highlight is disabled with the reason on it. A panel
that offered the button anyway would offer one that silently does nothing.

**Picking swallows a click only when it found a guard.** Otherwise the dock's own
controls would stop working the moment the mode was on. It has three exits — the
pick, `Escape`, unmount — because a debugging mode that can be entered and not
left makes the page unusable until it is reloaded.

**Two stale claims in ADR-QD-014 were found while amending it** and are corrected
there: policies are keyed **structurally**, not by reference, so inline does not
defeat sharing; and the citation for that claim pointed at BEH-QD-069, which is
about invalidation.

## Alternatives considered

**Leave it unobtainable.** The honest reading of the original note, and the one
this decision reverses. It answers "what has been asked" to a reader who came
asking "where is my button".

**Key the panel by instance instead of by question.** Would break BEH-QD-217's
surviving requirement and make the panel disagree with the evaluator about how
many questions exist. The two views coexist; neither replaces the other.

**A wrapper `<div>` or `<span>` with default styling.** Changes layout the moment
somebody starts debugging, so the bug moves. `display: contents` is not a
convenience here, it is the enabling condition.

**Always instrument, and let a bundler drop it.** Nothing to drop: the
registration is reachable code and the marker is rendered. It would also publish
a live authorization map on every production page.

**A `[data-qadi-gate]` selector for both directions.** Rejected on ADR-QD-052's
evidence, and the first draft of `gateIdAt` had already made the mistake.

> **Amended in ADR-QD-103 (2026-10-07).** `usePolicies` read through a family of its own
> and registered nothing, so a question it asked appeared in `asked()` with no instance
> under it and the lens had nothing to point at. `GateKind` is now the closed union
> `Can | Cannot | useCan | useDecision | useDecisionSuspense | usePolicies | useProjected |
> useQuestions`, and a hook asking several questions registers **one instance per named
> question**, each `id` being the hook's `useId`, a `/`, and the entry's name. `GateInstance`'s
> shape is unchanged, so `@qadi/devtools` needs no change: it already reads `kind` as a string
> and shows an unknown one as itself.

> **Amended 2026-10-08 (CCR-QD-240): `@qadi/react` produces the devtools feed.** The
> producer/consumer split this ADR drew for gates now covers the rest of what a panel
> reads off an atom set. `useDevtoolsFeed(extra)` returns `gates` (the provider's
> effective registry, read through `useGateInstances`), `onInvalidate`, and a
> `diagnostics` whose `layer` is the registry's own built runtime context and whose
> `questions` is `atoms.asked`; `runtimeLayer(atoms, registry)` is the headless
> function under it ([BEH-QD-327](../behaviors/09-react.md#beh-qd-327-a-devtools-feed-reads-the-providers-own-runtime)).
> The context is the one the decisions evaluate in, so no stateful service is built
> twice: the dock's wiring read used to build the application layer in a memo map of
> its own and report an empty cache ([ADR-QD-047](./047-a-headless-devtools-model.md),
> CCR-QD-200). Nothing else moves. The feed reads no decision (it uses
> `AtomRegistry.getResult`, an Effect) and writes no gate, `instrument` still decides
> whether any gate exists, and `@qadi/devtools` takes all of it structurally with no
> dependency on `@qadi/react`, because `DiagnosticsDockOptions.layer` is a
> `Layer<never, unknown>` and `GateInstanceLike` and `AskedQuestionLike` are
> structural. Devtools gained no API: a second `context` input beside `layer` was
> rejected as two inputs that can disagree, and would have needed a raw `AsyncResult`
> read in `@qadi/react`, which `DECISION_READ_BUDGET` refuses.

> **Amended 2026-11-16 (ADR-QD-162, CCR-QD-440).** The host no longer subscribes for the dock. The dock's model subscribes to the
> registry in its own scope, and `useDevtoolsFeed` hands the registry over as `gates` instead of reading it through
> `useGateInstances`, so the two wiring sentences above ("a plain, one-shot prop, not a subscription" and `gates` "read through
> `useGateInstances`") are history. The decision stands: `@qadi/devtools` takes the registry structurally, as
> `GateRegistryLike`, with no dependency on `@qadi/react`.

> **Amended 2026-12-05 (ADR-QD-239, CCR-QD-536).** There are two bindings and one contract. The registry's contract lives in
> `@qadi/core` (`GateRegistry.ts`), and each instance carries `binding` (`"react"` or `"effect-ui"`) and a `GatePolicy`: `Body`
> when the binding holds the policy, `Ref` when it holds only the reference its prop names, as `@qadi/effect-ui`'s `Can` and
> `Cannot` do. `@qadi/devtools` reads core's `GateInstance` and `GateRegistry` and no longer restates them as
> `GateInstanceLike` and `GateRegistryLike`, so "takes the registry structurally" is history. The dock groups guards by
> `gateKeyOf`, the policy's reference identity joined with the resource's canonical key, and that replaces BEH-QD-217's
> `Equal.equals` grouping; a group of unkeyable guards is flagged and a group whose bodies are not equal is flagged collided.
> `GateRenderState` is deleted, and the contract names core's `GateState` directly. Opt-in, and off means absent, are unchanged
> ([ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)).

> **Note (2026-12-05, ADR-QD-242, CCR-QD-544).** The dock is no longer a React component of `@qadi/devtools`: it is the island, `mountDevtools` in `@qadi/devtools-ui`, mounted into an open shadow root. A guard still records only that it exists, what it renders now and where, and never a retained verdict. The text above is history and stays as written. See [ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md).

> **Note (2026-12-07, ADR-QD-245, CCR-QD-551).** `@qadi/devtools` stays free of `@qadi/react`: the new edge is `@qadi/devtools-ui` to `@qadi/react`, an optional peer of the React wrapper (`./react`) only, which reads the provider's feed through a non-throwing `useProvidedDevtoolsFeed`. `@qadi/react` still depends on no development tool, and a guard still records only that it exists, what it renders now and where. The text above is history. See [ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).
