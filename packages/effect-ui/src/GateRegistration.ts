/**
 * How a mounted `Can` or `Cannot` registers itself in a core gate registry: the service
 * `decisionLayer({ gates })` provides, and the one keyed Subscription a gate declares.
 *
 * A gate registers only through `decisionLayer({ gates })`, only on the client, and only through this
 * module (ADR-QD-240). The service is absent without a registry that has a writer and under the server
 * role, and a gate reads it with `Effect.serviceOption`, so off means absent: no registration, no
 * cost. This module is the third file of the React-free write side (`react-free-write-side`): it
 * imports nothing from React, and what it registers is only the state a gate already renders.
 *
 * The mechanism is `Subscription.make(name, deps, build)`: the runtime closes a key's Scope when the
 * key leaves the list and starts the new key in a child Scope, so a gate unregisters when its
 * component unmounts, is interrupted or has its state change, and the build never runs on the server.
 * A state change is therefore a close and a start, not an in-place `update`: the entry keeps no id
 * across it and moves to the end of the registry's order, which only a panel sorting by state and
 * id can see. `Subscription.make` sees only its deps, never the Model, so everything the entry
 * needs is a dep.
 *
 * Ids come from a counter held in the layer's construction closure, under a prefix React's `useId`
 * cannot produce, so no module-scope state is added (`MODULE_STATE_BUDGET`) and two layers over
 * one registry mint ids the registry disambiguates.
 *
 * No `"use client"`: a server render reads the module and never registers.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";
import { Subscription } from "effect/ui";
import { GatePolicy, gateWriterFor } from "@qadi/core";
import type { GateKind, GateRegistry, GateState, GateWriter, PolicyRefWire, ResourceWire } from "@qadi/core";

/** What the registration service holds: the registry's writer, and the next id this layer mints. */
export interface GateRegistrationShape {
  readonly writer: GateWriter;
  readonly nextId: () => string;
}

/**
 * The registration service a gate reads with `Effect.serviceOption`.
 *
 * Package-private: out of the barrel. `decisionLayer` provides it only when a registry with a
 * writer is handed under the client role, so a reader must treat its absence as the normal case.
 */
export class GateRegistration extends Context.Service<GateRegistration, GateRegistrationShape>()(
  "qadi/effect-ui/GateRegistration",
) {}

/** The prefix every id this module mints starts with: React's `useId` forms (`:r…`, `«r…`) cannot start so. */
const ID_PREFIX = "qadi-effect-ui-gate-";

/**
 * The layer that provides {@link GateRegistration} for `gates`, or provides nothing when `gates` has no writer.
 *
 * Typed `Layer<never>` on purpose: the service is optional and read with `Effect.serviceOption`, so no
 * requirement of it may leak into a gate's or a page's type. A hand-built `{ instances, subscribe }` registry has no writer (`gateWriterFor`), so guards
 * under it register nothing: off means absent extends to a registry nothing here can write to.
 */
export const gateRegistrationLayer = (gates: GateRegistry): Layer.Layer<never> =>
  Option.match(Option.fromNullishOr(gateWriterFor(gates)), {
    onNone: (): Layer.Layer<never> => Layer.empty,
    onSome: (writer) =>
      Layer.sync(GateRegistration, () => {
        // The counter lives in this closure, one per layer build, never at module scope.
        let next = 0;
        return { writer, nextId: () => `${ID_PREFIX}${++next}` };
      }),
  });

/** What one gate registers: its kind, the question it asks and the state it renders now. */
export interface GateRegistrationEntry {
  readonly kind: Extract<GateKind, "Can" | "Cannot">;
  readonly policy: PolicyRefWire;
  readonly resource: ResourceWire | undefined;
  readonly state: GateState;
  /** `decisionIdOf` on the outcome `state` was read from: the id of the decision the gate renders, if it has one (ADR-QD-243). */
  readonly decisionId: string | undefined;
}

/**
 * The Subscription that keeps `entry` registered while the gate is mounted.
 *
 * Its deps are everything the entry holds, so a changed state, decision id, policy or resource closes the old
 * registration before the new one starts. The stream emits nothing: it registers when it starts,
 * holds, and unregisters when its Scope closes. Without a {@link GateRegistration} it is empty.
 * Resources key by their JSON text, which only costs a needless re-registration when a producer
 * reorders keys.
 */
export const gateRegistration = (entry: GateRegistrationEntry): Subscription.Subscription<never> =>
  Subscription.make(
    "qadi/effect-ui/gate",
    [entry.kind, entry.policy, JSON.stringify(entry.resource ?? null), entry.state, entry.decisionId ?? null],
    () =>
      Stream.unwrap(
        Effect.gen(function* () {
          const registration = yield* Effect.serviceOption(GateRegistration);
          if (Option.isNone(registration)) return Stream.empty;
          const { writer, nextId } = registration.value;
          yield* Effect.acquireRelease(
            Effect.sync(() =>
              writer.register({
                id: nextId(),
                binding: "effect-ui",
                kind: entry.kind,
                policy: GatePolicy.Ref({ ref: entry.policy }),
                resource: entry.resource,
                state: entry.state,
                decisionId: entry.decisionId,
                element: undefined,
              }),
            ),
            (handle) => Effect.sync(handle.unregister),
          );
          return Stream.never;
        }),
      ),
  );
