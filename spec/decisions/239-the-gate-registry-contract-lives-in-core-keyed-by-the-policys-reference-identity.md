# ADR-QD-239 — The gate registry contract lives in core, keyed by the policy's reference identity

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-239                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-080, ADR-QD-140, ADR-QD-053, ADR-QD-209, ADR-QD-204; amended 2026-12-05 (ADR-QD-243: the instance gains `decisionId`) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-06): the decisionId note says a settled seed answers its own evaluation id (ADR-QD-243, CCR-QD-544)<br>1.1 (2026-12-05): Note: amended by ADR-QD-243 (CCR-QD-544)<br>1.0 (2026-12-05): accepted (CCR-QD-536)                            |

---

## Context

A gate registry is how a development panel learns which guards are mounted and what each rendered. Its contract has had one
home and one restatement. `@qadi/react` declares it (`GateWriter.ts`: `GateInstance`, `GateRegistry`, the writer, the store),
and `@qadi/devtools` restates it structurally (`GateInstanceLike`, `GateRegistryLike`) because devtools does not import react
([ADR-QD-053](./053-a-gate-can-be-found.md), [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md),
[ADR-QD-162](./162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md)).

`@qadi/effect-ui` is a second binding that needs to register its `Can` and `Cannot`, and it breaks the contract in two
places (DVMOD-05).

- **It holds no policy body.** An Effect UI gate carries a `PolicyRefWire`, the reference its prop names
  ([ADR-QD-231](./231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md)), never the tree. The dock groups guards by
  `Equal.equals` on the policy body (BEH-QD-217), so a gate with no body can join nothing.
- **It cannot import react.** The write side is React-free by rule (`react-free-write-side`,
  [ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md)), and a contract that lives in react would make every
  second binding depend on the first, or restate the contract a third time.

The writer is the constraint that shaped this record. [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md) keeps it
package-private so that no consumer can register a `<Can>` that does not exist. A contract in core with a writer only react
can reach needs core to import a binding, which is the cycle [ADR-QD-140](./140-a-gates-write-side-is-a-leaf-below-the-atom-set.md)
exists to avoid. Something has to give, and this record says what, and why it is acceptable.

## Decision

**The registry contract, its store and its writer slot move to `@qadi/core`, the join key is the policy's reference identity
plus the resource's canonical key, and react, effect-ui and devtools all read the one contract.** Each point below states the
change this release makes and what it rejects.

### 1. One core module holds the contract

`packages/core/src/GateRegistry.ts` is new. These names move to it from `packages/react/src/GateWriter.ts`: `GateKind`,
`GateInstance`, `GateHandle`, `GateWriter`, `GateRegistry`, `GateRegistryOptions`, the `OwnedGateRegistry` class with its
ES-private `#writer` slot, `buildGateRegistry`, `gateWriterFor` and `makeGateRegistry`. `GateRenderState` is deleted: it was
an alias of core's `GateState`, and the contract names `GateState` directly. `buildGateRegistry` and `OwnedGateRegistry` stay
inside the module; the barrel names the rest (point 7).

React keeps what is its own rendering facts, typed over core's `GateKind`: `KIND_FACTS`, `KindFacts`, `GateIdentity`,
`sameIdentity`, `Registered`, `GateWanted` and `reconcile`, all in `GateWriter.ts`.

The contract gains four members.

```ts
export type GateBinding = "react" | "effect-ui";

// A closed Data.taggedEnum: react holds the body, effect-ui holds only the reference its prop names.
export type GatePolicy = Data.TaggedEnum<{
  Body: { readonly policy: Policy };
  Ref: { readonly ref: PolicyRefWire };
}>;

export interface GateInstance {
  readonly id: string;
  readonly binding: GateBinding;
  readonly kind: GateKind; // still the closed union of the eight surfaces
  readonly policy: GatePolicy;
  readonly resource: Resource | undefined;
  readonly state: GateState;
  readonly element: object | undefined;
}

export const gateKeyOf: (policy: GatePolicy, resource: Resource | undefined) => Option.Option<string>;
```

`element` is `object`, not `Element`: core compiles with `lib: ["ESNext"]` and no DOM. `Resource` covers react's `Resource` and
effect-ui's `ResourceWire`, because a JSON object is a `Resource`. effect-ui registers `Can` and `Cannot` only; the other six
kinds stay react's.

### 2. The writer is reachable only from the registry a binding is handed

Core exports `gateWriterFor(registry)`. It answers the private slot's writer for a registry `makeGateRegistry` built, and
`undefined` for anything else, so a hand-built `{ instances, subscribe }` registers nothing, as before. There is no
module-scope table and no other path to a writer.

**This reverses [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md)'s "the writer is package-private".** A consumer
holding a registry can now write a fake guard into it. That is accepted for three reasons that hold together: the registry
feeds only a development panel ([ADR-QD-053](./053-a-gate-can-be-found.md)); it is opt-in twice, because the host passes
`instrument` and then hands the registry over; and it never decides anything, because it holds who is asking and never a
verdict ([ADR-QD-017](./017-stale-decisions-are-not-decisions.md)).

Rejected: keeping the writer private to react. That needs core to import a binding, which is the cycle ADR-QD-140 exists to
avoid, and leaves effect-ui to restate the contract. Rejected: a separate binding subpath, `@qadi/core/binding`. An `exports`
row and a packed probe would carry the same slot with no safety the private slot does not already give.

### 3. The join is keyed by the policy's reference identity plus the resource's canonical key

`gateKeyOf(policy, resource)` answers an `Option<string>`:

- `Body { policy }` uses `policyHashOf(policy)`, the eight hex digits a declared catalog's `name#hash` ref ends in.
- `Ref { ref }` uses the eight hex digits after the ref's last `#`. `#00000000`, a catalog's unkeyable ref, has no key, as
  `PolicyCatalog.resolve` refuses it.
- Either is joined with `canonicalKey(resource)`, with a fixed empty part for an absent resource. So a body and a reference
  to the same policy on the same resource are one key, and a structurally equal policy built twice is one key.
- `none` when the policy or the resource is unkeyable. Such an instance is listed alone in its own group, flagged
  `Unkeyable`, and joins no asked row.

The key is the policy's identity, not its name. A react guard with no declared name and an effect-ui gate naming
`canRead#3fa2...` for the same policy join; the name is display only (point 6).

A 32-bit hash can collide. A group whose `Body` members are not `Equal.equals` is flagged `collided`, and the view says so; a
collision is never merged silently. A `Ref` member cannot be checked against a body, and the behaviour states that limit.

Subject keys are not in the key. An atom set and an Effect UI page each ask for one subject, and `asked()` rows carry none.
Putting the subject in the join is the view-as phase's work.

Rejected, each for its own reason:

- **Keeping `Equal.equals` grouping.** It cannot join an effect-ui gate, which has no body.
- **Keying by the full `name#hash` text.** It splits a named effect-ui gate from an unnamed react guard on one policy, and a
  react host with no declared catalog loses every join.
- **The resource id alone.** It merges two questions the evaluator sees as different, which BEH-QD-217's rule already kept apart.

### 4. Core reports nothing by default

`makeGateRegistry(options?: GateRegistryOptions)` keeps `onIdCollision` and `onListenerThrew`. Absent, core reports nothing:
core has no console, and console output has one confinement point ([ADR-QD-041](./041-a-mismatch-is-announced.md)). A supplied reporter that throws is
contained, so `register` still never throws.

React's atom set passes its `DeveloperSignals.ts` reporters, resolved under `makeQadiAtoms`'s own option names, to core's
`makeGateRegistry`. React's public `makeGateRegistry` is removed with no wrapper: one constructor, one name. A host-built
shared registry passes its reporters explicitly, and the upgrade note says so. The `UnwritableGateRegistry` warning text is
unchanged; it still names `makeGateRegistry()`, now core's.

The module's own store builder, `buildGateRegistry`, takes the two reporters positionally, but it is not exported from the
barrel (point 7 does not list it). React therefore calls `makeGateRegistry({ onIdCollision, onListenerThrew })` with the
reporters already resolved. The behaviour is the same as calling the builder.

### 5. Leaf and layering rules, enforced

- `GateRegistry.ts` imports only `effect/*`, `./GateState.ts`, `./PolicyCatalog.ts` (`PolicyRefWire`, `policyHashOf`),
  `./PortKey.ts` (`canonicalKey`) and the types of `./Policy.ts` and `./Resource.ts`. No core module imports it except the
  barrel. A new house-style rule, `gate-registry-leaf`, holds the list, built like `signature-row-leaf` with its self-test
  lines, because `pnpm circular` alone does not hold an import list (ADR-QD-210).
- `react-free-write-side` is repointed to three files: `packages/core/src/GateRegistry.ts`, `packages/react/src/GateWriter.ts`
  and effect-ui's registration module. Its self-test lines move with it.
- Core's named barrel gets one value group and one type group for `GateRegistry.ts`. React's loses the moved names, and
  devtools' loses `GateInstanceLike` and `GateRegistryLike` ([ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md)).

### 6. Devtools reads core's types

`GateInstanceLike` and `GateRegistryLike` are deleted. `Gates.ts`, `GatesFeed.ts` and `DockModel.ts` take core's `GateInstance`
and `GateRegistry`. `AskedQuestionLike` stays: it mirrors react's `atoms.asked()`, not the registry.

- `gateGroups` groups by `gateKeyOf` through a `Map`, linear where the `Equal.equals` scan was quadratic. An asked row's key is
  `gateKeyOf(GatePolicy.Body({ policy }), resource)`, and `instancesAsking(groups, key)` takes the key.
- A `Ref` group is labelled with the ref's name. A `Body` group is labelled with the declared name when the dock's
  `catalogue.policies` names exactly one, otherwise with `policyLabel(policy)`.
- `displayOfGateState` keeps its `Unrecognised` arm, for a skewed core.

Breaking for `@qadi/devtools` and `@qadi/react`.

### 7. The surface this change makes, stated before the code

The API surface comparison (`scripts/surface-diff.mjs compare`) must equal this list, and a difference is a finding.

- Removed from `@qadi/react`: `makeGateRegistry`, `GateRegistryOptions`, `GateInstance`, `GateKind`, `GateRegistry`,
  `GateRenderState`.
- Added to `@qadi/core`: `makeGateRegistry`, `gateWriterFor`, `gateKeyOf`, `GatePolicy` (value and type), `GateBinding`,
  `GateHandle`, `GateInstance`, `GateKind`, `GateRegistry`, `GateRegistryOptions`, `GateWriter`.
- Removed from `@qadi/devtools`: `GateInstanceLike`, `GateRegistryLike`.
- The additions to `@qadi/devtools` that the dock-model decision makes, listed the same way in its own record.

Every added name gets a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value line where it is a value, and
a packed probe in the package-install check (`scripts/check-package-install.mjs`).

## Consequences

**Breaking for `@qadi/react` and `@qadi/devtools`**, with no shim: the registry names move to `@qadi/core`,
`makeGateRegistry` is core's, `GateRenderState` is removed, and devtools groups guards by `gateKeyOf`. The changeset and the
upgrade notes are written with the rest of the phase's changesets.

**A registry is writable by anything that holds one.** Point 2 states why that is accepted. A host that hands a registry to a
binding trusts that binding to write only what is mounted.

**Both AGENTS.md section 13 rules still hold.** Decisions are not in React state, and a registry holds who is asking and what
each guard rendered, never a verdict. Off still means absent: with `instrument` off, no guard registers.

**The restatement is gone.** Devtools reads one declaration, so a field added to `GateInstance` is a compile error in the dock
and not a silent gap in a structural copy.

**Records amended.** [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md) (the writer reachable from the registry),
[ADR-QD-140](./140-a-gates-write-side-is-a-leaf-below-the-atom-set.md) (the write side's leaf is core's; react's `GateWriter.ts`
keeps `reconcile`), [ADR-QD-053](./053-a-gate-can-be-found.md) (two bindings, a `binding` field, key-based grouping in place
of BEH-QD-217's `Equal.equals` grouping), [ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md) (`KIND_FACTS` is typed
over core's `GateKind` and no longer sits beside it) and [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md)
(the named-barrel lists). BEH-QD-217 and BEH-QD-233's keying sentences are restated, and INV-QD-474 states "one key,
`gateKeyOf`, for every join of a guard".

## Alternatives considered

- **A binding subpath, `@qadi/core/binding`.** Rejected in point 2: an entry point and a packed probe for no safety the private
  slot does not give.
- **A react `makeGateRegistry` wrapper with development defaults.** Rejected: two constructors of one value under one name in
  two packages.
- **A `GateInstance` union per binding.** Rejected: every reader would match on the binding for the fields the bindings share.
- **Leaving the contract in react and giving effect-ui its own registry.** Rejected: the dock would read two registries and
  join them itself, which is the join this record makes one key.

## Related

[ADR-QD-017](./017-stale-decisions-are-not-decisions.md), [ADR-QD-041](./041-a-mismatch-is-announced.md),
[ADR-QD-053](./053-a-gate-can-be-found.md), [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md),
[ADR-QD-099](./099-entry-points-are-a-closed-list.md), [ADR-QD-140](./140-a-gates-write-side-is-a-leaf-below-the-atom-set.md),
[ADR-QD-162](./162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md),
[ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md), [ADR-QD-209](./209-the-gate-kind-facts-live-beside-gatekind.md),
[ADR-QD-231](./231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md). BEH-QD-918 to BEH-QD-920 and INV-QD-474 state what it
decides.

> **Note (2026-12-05, ADR-QD-243, CCR-QD-544).** A `GateInstance` gains `readonly decisionId: string | undefined`, the `evaluationId` of the decision the instance renders (`undefined` while pending or re-checking and for a failure; a settled seed answers its own evaluation id, as amended 2026-12-06), filled by each binding from the same `outcomeOf` read its render uses. A change of `decisionId` alone is a registry write. It is an identity for a link, never a verdict to reuse. The text above is history and stays as written. See [ADR-QD-243](./243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md).
