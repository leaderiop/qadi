/**
 * What a React guard brings to a gate registry: the facts each kind carries
 * (`KIND_FACTS`), the identity a guard registers under, and the one step that brings a
 * guard's wanted registrations, keyed by gate id, in line with the live ones.
 *
 * The registry's contract (its types, its store, its private writer slot and the key
 * guards are joined by) is `@qadi/core`'s `GateRegistry.ts`, stated once for every
 * binding and for the dock (ADR-QD-239, which amends ADR-QD-080 and ADR-QD-140). What is
 * left here is React's own: `KIND_FACTS` is typed over core's `GateKind` and is not part
 * of the contract (ADR-QD-209, amended by ADR-QD-239), and {@link reconcile} registers
 * the react binding with the policy body the guard holds (`GatePolicy.Body`).
 *
 * React-free and below the atom set: this module imports nothing from React, so
 * {@link reconcile} is tested without rendering. The hooks that read and register through
 * it are in `useGate.ts` (ARCH-76, ADR-QD-140).
 */
import type { GateHandle, GateKind, GateState, GateWriter, Policy, Resource } from "@qadi/core";
import { GatePolicy } from "@qadi/core";

/** What one kind is, as the two readers of {@link KIND_FACTS} need it. */
export interface KindFacts {
  /**
   * Whether the surface has a node to point at. Only `Can` and `Cannot` wrap children.
   *
   * A hook returns a value to a component that may render nothing, so it is
   * enumerable and not locatable.
   */
  readonly wraps: boolean;
  /**
   * Whether one hook instance asks several questions and so mints one id per entry
   * name (`usePolicies`, `useQuestions`).
   */
  readonly grouped: boolean;
}

/**
 * What each kind is, stated once.
 *
 * Two readers take a kind's facts: {@link reconcile} (whether an instance carries an
 * element) and `useGates` in `useGate.ts` (whether it renders a marker and how its id
 * is built). A fact two layers read lives in the lower one, and this module cannot
 * import the hooks.
 *
 * A `Record` over {@link GateKind}, so a ninth kind fails to compile until both facts
 * are decided and a row for a kind that does not exist is an excess-property error.
 * Indexed directly with no default row, because `kind` always comes from a literal
 * call site.
 */
export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = {
  Can: { wraps: true, grouped: false },
  Cannot: { wraps: true, grouped: false },
  useCan: { wraps: false, grouped: false },
  useDecision: { wraps: false, grouped: false },
  useDecisionSuspense: { wraps: false, grouped: false },
  usePolicies: { wraps: false, grouped: true },
  useProjected: { wraps: false, grouped: false },
  useQuestions: { wraps: false, grouped: true },
};

/**
 * What one guard is, as it renders.
 *
 * It has no id: the gate id is the key a {@link GateWanted} or a {@link Registered}
 * is stored under, so a key and an id cannot disagree. It has no wrap field either:
 * the kind decides whether the guard wraps a marker ({@link KIND_FACTS}), so a field
 * for it could only disagree with `kind`.
 */
export interface GateIdentity {
  readonly kind: GateKind;
  /**
   * The memoised decision atom for this question, looked up by `useGates` in
   * `useGate.ts`. {@link sameIdentity} compares it rather than the raw policy and
   * resource, so an inline policy does not churn registration.
   */
  readonly atom: object;
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  readonly marker: { readonly current: HTMLSpanElement | null };
}

/**
 * Whether two identities register as the same instance: `kind`, `atom` and `marker`.
 *
 * The wrap fact needs no term of its own: it is `KIND_FACTS[kind].wraps`, so it cannot
 * differ while `kind` is equal, and the `kind` term is what makes a change of the fact
 * re-register. `policy` and `resource` are left out because the atom changes with the
 * question, so a different question is a different atom. Not exported: `reconcile` is
 * the one place identities are compared.
 */
const sameIdentity = (a: GateIdentity, b: GateIdentity): boolean =>
  a.kind === b.kind && a.atom === b.atom && a.marker === b.marker;

/** One live registration: the identity it was made for, and the handle that ends it. */
export interface Registered {
  readonly identity: GateIdentity;
  readonly handle: GateHandle;
}

/**
 * One guard as the committed render wants it registered.
 *
 * Its gate id is the key it is stored under.
 */
export interface GateWanted {
  readonly identity: GateIdentity;
  readonly state: GateState;
  /** The id of the decision the guard renders, from `decisionIdOf` on the same read as `state`. */
  readonly decisionId: string | undefined;
}

/**
 * Brings `live` in line with `wanted` in one step and returns the next live
 * registrations.
 *
 * Each live id is visited in `live` order: one that `wanted` holds with the same
 * identity is kept, the same {@link Registered} object, and its handle is told the
 * wanted state; any other unregisters. Then each wanted id that was not kept
 * registers, in `wanted` order, with its identity's kind, policy and resource, the
 * wanted state and the marker's element. Unregistering runs before registering, so a
 * changed identity re-registers under its own id without colliding with itself.
 *
 * It tells every kept handle its state and decision id and compares nothing: whether
 * either changed is decided once, in the handle's `update` (core's registry). It acts
 * only through the writer and the handles it is handed.
 *
 * It relies on the {@link GateWriter} contract and handles no throw: a writer that
 * breaks it propagates the throw part-way, with the steps before it applied. It never
 * mutates `live` and returns a new `Map`.
 *
 * Model logic that imports nothing from React, so it is tested against a fake writer
 * without rendering (ARCH-76, ADR-QD-140). See ADR-QD-186.
 */
export const reconcile = (
  writer: GateWriter,
  live: ReadonlyMap<string, Registered>,
  wanted: ReadonlyMap<string, GateWanted>,
): Map<string, Registered> => {
  const next = new Map<string, Registered>();
  for (const [id, entry] of live) {
    const want = wanted.get(id);
    if (want !== undefined && sameIdentity(want.identity, entry.identity)) {
      next.set(id, entry);
      entry.handle.update(want.state, want.decisionId);
    } else {
      entry.handle.unregister();
    }
  }
  for (const [id, { identity, state, decisionId }] of wanted) {
    if (next.has(id)) continue;
    const handle = writer.register({
      id,
      kind: identity.kind,
      binding: "react",
      policy: GatePolicy.Body({ policy: identity.policy }),
      resource: identity.resource,
      state,
      decisionId,
      // Read when React has attached it. `?? undefined` because a ref holds
      // `null` and the registry's type says absent.
      element: KIND_FACTS[identity.kind].wraps ? (identity.marker.current ?? undefined) : undefined,
    });
    next.set(id, { identity, handle });
  }
  return next;
};
