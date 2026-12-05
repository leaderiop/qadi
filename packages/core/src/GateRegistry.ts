/**
 * The gate registry contract: the types a registry holds, the store that builds one,
 * its private writer slot, and `gateKeyOf`, the key a development panel joins guards by.
 *
 * Every binding (`@qadi/react`, `@qadi/effect-ui`) registers its guards into a registry
 * built here, and `@qadi/devtools` reads the same type, so the contract is stated once
 * instead of once per package (ADR-QD-239). It sits in core because core is the one
 * package all three depend on.
 *
 * A registry owns its writer as an ES private slot, set once at construction, so there
 * is no module-scope table (ARCH-43) and no way to a writer except `gateWriterFor`
 * (ADR-QD-239 reverses ADR-QD-080's "the writer is package-private": a holder of a
 * registry can write a fake guard into it, which is accepted because the registry only
 * feeds a development panel, ADR-QD-053, and never holds a verdict). The slot is keyed
 * on the registry and not on an atom set, which is the `UnregisteredAtoms` defect
 * ADR-QD-078 removed for hydration.
 *
 * A leaf: its imports are held to an allow-list by `gate-registry-leaf` in
 * `scripts/check-house-style.mjs`, and no module of core but the barrel imports it
 * (ADR-QD-140). It imports nothing from a binding, from React or from the DOM, so
 * `element` is `object`, not `Element`.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type { GateState } from "./GateState.ts";
import { policyHashOf } from "./PolicyCatalog.ts";
import type { PolicyRefWire } from "./PolicyCatalog.ts";
import type { Policy } from "./Policy.ts";
import { canonicalKey } from "./PortKey.ts";
import type { Resource } from "./Resource.ts";

/** Which surface the instance is. */
export type GateKind =
  | "Can"
  | "Cannot"
  | "useCan"
  | "useDecision"
  | "useDecisionSuspense"
  | "usePolicies"
  | "useProjected"
  | "useQuestions";

/** Which binding registered the instance. */
export type GateBinding = "react" | "effect-ui";

/**
 * The policy a guard names: the body a React guard holds, or the reference an Effect UI
 * gate's prop names.
 *
 * An Effect UI gate carries only a `PolicyRefWire`, never the tree (ADR-QD-231), so a
 * reader that grouped guards by the body alone could join it with nothing. {@link gateKeyOf}
 * reads both to one key.
 */
export type GatePolicy = Data.TaggedEnum<{
  Body: { readonly policy: Policy };
  Ref: { readonly ref: PolicyRefWire };
}>;

/** The constructors of {@link GatePolicy}: `GatePolicy.Body({ policy })`, `GatePolicy.Ref({ ref })`. */
export const GatePolicy = Data.taggedEnum<GatePolicy>();

/**
 * One guard a registry lists.
 *
 * The state is core's {@link GateState}, stated once there for every reader (ADR-QD-162).
 * `Rechecking` is separate from `Pending` because one has never had an answer and the
 * other has one it no longer trusts, and neither carries the previous verdict
 * (ADR-QD-017).
 */
export interface GateInstance {
  /**
   * The binding's own id, unless it collided with a live entry in the same registry, in
   * which case it is disambiguated (`~n`). Unique within one `instances()` snapshot.
   */
  readonly id: string;
  readonly binding: GateBinding;
  readonly kind: GateKind;
  readonly policy: GatePolicy;
  /** Absent when the question was asked with no resource in scope. */
  readonly resource: Resource | undefined;
  readonly state: GateState;
  /**
   * The `evaluationId` of the client decision this instance renders, the identity a panel
   * links the guard to its record in the timeline by.
   *
   * `undefined` while the guard is pending or re-checking, for a seeded verdict (a seed
   * carries no evaluation id) and for a failure. An identity for a link and never a verdict
   * to reuse: the registry holds no decision (ADR-QD-017, ADR-QD-243).
   */
  readonly decisionId: string | undefined;
  /**
   * The marker element wrapping what this instance rendered.
   *
   * Present only for a kind that wraps (`Can` and `Cannot`): a hook returns a value to a
   * component that may render nothing, so it is enumerable and not locatable. The element
   * is carried rather than found by selector, because a string contract between two
   * packages that do not import each other fails silently when one side's spelling
   * drifts (ADR-QD-052). Core holds only what it was handed and calls no DOM API.
   */
  readonly element: object | undefined;
}

/**
 * One registration, and the only token that can change or end it.
 *
 * The handle closes over its own key, so a stale cleanup firing after a newer
 * registration for the same id can only ever touch the entry it made.
 */
export interface GateHandle {
  /**
   * Replaces the render state and the decision id in place. A no-op after `unregister`, or
   * when both are unchanged: a re-decision with the same verdict and a new id is a write.
   */
  readonly update: (state: GateState, decisionId: string | undefined) => void;
  /** Removes the entry. Idempotent. */
  readonly unregister: () => void;
}

/**
 * What a registry lets a binding do to it.
 *
 * `register`, and `update` and `unregister` on the {@link GateHandle} it returns, do not
 * throw: a binding's reconcile step handles no throw of its own and relies on that.
 */
export interface GateWriter {
  readonly register: (instance: GateInstance) => GateHandle;
}

/**
 * The read side of a gate registry: every live guard under one registry, while
 * instrumentation is on.
 *
 * Both members are plain functions with stable identity, safe to pass straight to
 * `useSyncExternalStore`. The write side is not on this interface: it is reached through
 * {@link gateWriterFor}.
 *
 * `QadiAtoms.asked()` says what has been asked, and a registry says who is asking
 * (ADR-QD-053). It holds no decision and no React state, and it is plain closure state,
 * never an `Atom` (ADR-QD-014).
 */
export interface GateRegistry {
  /** Every instance currently registered, in registration order. Same reference until a change. */
  readonly instances: () => ReadonlyArray<GateInstance>;
  /** Subscribes to registrations, removals and render-state changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
}

/**
 * A registry that holds its own writer in an ES private slot.
 *
 * Set once, in the constructor, so it can be neither forgotten nor replaced, and
 * unreachable by reflection (`Object.keys`, `getOwnPropertySymbols`). `#writer in
 * registry` is a language-level brand check: true only for an object this class
 * constructed, and TypeScript narrows it without a cast.
 */
class OwnedGateRegistry implements GateRegistry {
  readonly #writer: GateWriter;
  readonly instances: GateRegistry["instances"];
  readonly subscribe: GateRegistry["subscribe"];

  constructor(parts: GateRegistry & GateWriter) {
    this.#writer = { register: parts.register };
    this.instances = parts.instances;
    this.subscribe = parts.subscribe;
  }

  static writerOf(registry: object): GateWriter | undefined {
    return #writer in registry ? registry.#writer : undefined;
  }
}

/**
 * Builds an empty registry that owns its writer and reports through the reporters it is given.
 *
 * Not exported: the public constructor is {@link makeGateRegistry}, which hands it
 * reporters that cannot throw.
 *
 * **Ordering is whatever the binding's effects give it, and that is enough.** `register`
 * and the handle it returns apply in the order they happen to fire, with no sequence
 * number. The registry is eventually consistent and only feeds a panel, so a brief,
 * self-correcting glitch is nothing a consumer can observe. What is guaranteed is that two
 * live registrations never overwrite each other: a colliding id is disambiguated, and the
 * reporter hears about it once per id.
 *
 * **Every mutation is synchronous; nothing here ever yields.** A listener added during a
 * notification is visited in the same pass, because that is what iterating a `Set` one is
 * still adding to does. A future change that introduces a yield point needs to say so here
 * first.
 *
 * **It keeps the {@link GateWriter} contract: nothing it writes throws.** Each of
 * `register`, `update` and `unregister` is a synchronous `Map` and `Set` write, `changed`
 * isolates every listener and reports the first throw once, and neither reporter throws.
 */
const buildGateRegistry = (
  report: ((id: string, binding: GateBinding) => void) | undefined,
  reportListenerThrew: ((error: unknown) => void) | undefined,
): GateRegistry => {
  const entries = new Map<string, GateInstance>();
  const listeners = new Set<() => void>();
  const reported = new Set<string>();
  let collisions = 0;
  // Once per registry: a broken listener throws on every change, and a line per change
  // would bury what it says.
  let listenerThrowReported = false;

  // The cached array `useSyncExternalStore` compares by reference: rebuilt on the first
  // read after a change and not before, or React re-renders forever. `undefined` is
  // "changed since it was built", so there is no second flag to disagree with the array.
  let snapshot: ReadonlyArray<GateInstance> | undefined;

  const changed = (): void => {
    snapshot = undefined;
    // Isolated per listener: a subscriber's own bug must not stop the rest of the fan-out
    // from being notified, and must not propagate into the guard effect that triggered it.
    // Reported, not rethrown: the one exception to ADR-QD-177's rethrow.
    for (const listener of listeners) {
      try {
        listener();
      } catch (error) {
        if (!listenerThrowReported) {
          listenerThrowReported = true;
          reportListenerThrew?.(error);
        }
      }
    }
  };

  const register = (instance: GateInstance): GateHandle => {
    let key = instance.id;
    if (entries.has(key)) {
      // The suffixed key is itself checked: an id that already reads `x~1` may hold it.
      while (entries.has(key)) key = `${instance.id}~${++collisions}`;
      if (!reported.has(instance.id)) {
        reported.add(instance.id);
        report?.(instance.id, instance.binding);
      }
    }
    let current: GateInstance = { ...instance, id: key };
    entries.set(key, current);
    changed();

    // `live`, `key` and `current` are this registration's own: the handle is the
    // per-registration token, so a stale cleanup can only touch the entry it made, and an
    // update reads the entry it wrote rather than looking it up again.
    let live = true;
    return {
      update: (state: GateState, decisionId: string | undefined) => {
        if (!live || (current.state === state && current.decisionId === decisionId)) return;
        current = { ...current, state, decisionId };
        entries.set(key, current);
        changed();
      },
      unregister: () => {
        if (!live) return;
        live = false;
        entries.delete(key);
        changed();
      },
    };
  };

  return new OwnedGateRegistry({
    register,
    instances: () => (snapshot ??= [...entries.values()]),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  });
};

/**
 * The writer for a registry {@link makeGateRegistry} built, or `undefined` for anything else.
 *
 * `undefined` for a hand-built `{ instances, subscribe }`: guards under such a registry
 * register nothing and render no marker, so off means absent extends to a registry
 * nothing here can write to.
 */
export const gateWriterFor = (registry: object): GateWriter | undefined =>
  OwnedGateRegistry.writerOf(registry);

/** What {@link makeGateRegistry} takes: how a colliding id, and a listener that throws, are reported. */
export interface GateRegistryOptions {
  /**
   * Told once per id when two live registrations minted the same one, with the binding of the
   * registration that collided (the later one), so a binding's own advice is not given for another's.
   *
   * Absent reports nothing: core has no console (ADR-QD-041), and a binding that wants a
   * development warning supplies the reporter. One that throws is contained and its throw dropped.
   */
  readonly onIdCollision?: (id: string, binding: GateBinding) => void;
  /**
   * Told once per registry, with what a listener threw, the first time one throws.
   *
   * Every other listener is still told and the write stands: the registry never throws into
   * the guard that wrote to it (ADR-QD-177's one exception). Absent reports nothing; one
   * that throws is contained and its throw dropped.
   */
  readonly onListenerThrew?: (error: unknown) => void;
}

/**
 * A reporter that cannot throw, or `undefined` when there is none.
 *
 * What it throws is dropped and not reported on: core has no console, and a writer never
 * throws (the {@link GateWriter} contract), so a reporter's own bug stops here.
 */
const contained = <Told extends ReadonlyArray<unknown>>(
  report: ((...told: Told) => void) | undefined,
): ((...told: Told) => void) | undefined =>
  report === undefined
    ? undefined
    : (...told) => {
        try {
          report(...told);
        } catch {
          // Dropped on purpose; see above.
        }
      };

/**
 * Builds an empty gate registry.
 *
 * Build it once, at module scope, like an atom set, and hand it to every binding that
 * should register into it. The store's contract (ordering, synchrony, how a colliding id
 * is disambiguated) is stated on `buildGateRegistry`.
 */
export const makeGateRegistry = (options?: GateRegistryOptions): GateRegistry =>
  buildGateRegistry(contained(options?.onIdCollision), contained(options?.onListenerThrew));

/** What a policy ref carries in place of a hash when its policy has no key (`PolicyCatalog.ts`). */
const UNKEYABLE_HASH = "00000000";

/** The hash part of a ref, the eight digits after its last `#`; none for an unkeyable ref. */
const refHashOf = (ref: PolicyRefWire): Option.Option<string> => {
  const hash = ref.slice(ref.lastIndexOf("#") + 1);
  return hash === UNKEYABLE_HASH ? Option.none() : Option.some(hash);
};

const policyPartOf: (policy: GatePolicy) => Option.Option<string> = Match.type<GatePolicy>().pipe(
  Match.tagsExhaustive({
    Body: ({ policy }) => policyHashOf(policy),
    Ref: ({ ref }) => refHashOf(ref),
  }),
);

/**
 * The key a panel joins a guard to the question rows by: the policy's reference identity
 * joined with the resource's canonical key, as `<hash>:<resource part>`.
 *
 * A body and a reference to the same policy on the same resource are one key, and a
 * structurally equal policy built twice is one key. An absent resource's part is the empty
 * string, which `canonicalKey` never answers for a resource, so absent differs from `{}`.
 * `none` when the policy or the resource is unkeyable, never a shared fallback key, so
 * two unknowns cannot merge (ADR-QD-239). The subject is not in the key.
 */
export const gateKeyOf = (
  policy: GatePolicy,
  resource: Resource | undefined,
): Option.Option<string> =>
  Option.flatMap(policyPartOf(policy), (hash) =>
    Option.map(
      resource === undefined ? Option.some("") : Result.getSuccess(canonicalKey(resource)),
      (part) => `${hash}:${part}`,
    ),
  );
