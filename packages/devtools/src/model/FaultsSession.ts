/**
 * The faults the dock is pretending, as one store the model holds (ADR-QD-248, BEH-QD-1032, INV-QD-500).
 *
 * One store for every feature that may be faulted, never one per feature: three lists to reset is a reset nobody can trust
 * (ADR-QD-248). The Simulator, the matrix and who-can read it and record what they ran under in `measuredUnder.faults`; no evidence
 * entry point reads it, and none takes a fault set by type (T-126-09).
 *
 * **One fault per port.** The set is a `HashMap` keyed by `PortName`, so arming a port that already holds a fault replaces it, and
 * no key can fall outside the five ports. An arm that changes nothing (the fault the port already holds, a disarm of a port that
 * holds none, a reset of an empty set) notifies no one, so a held result is not marked stale for a pretence that did not move.
 *
 * **It refuses nothing itself.** Whether a dock may arm the store is the island's `#sandbox` condition, which hands its renderer this
 * store only from the development controller (INV-QD-501); the headless model has no build condition, as the sandbox model in this
 * package has none, and a headless caller that arms a fault arms its own sealed runs, which state the faults they ran under
 * (INV-QD-500, INV-QD-504).
 *
 * **It lives as long as the model and persists nothing** (ADR-QD-248, T-126-76). A fault is never written to a storage, a new model starts
 * with none (a `subjectKey` change and a reload each build a new model), and closing the model's scope empties it.
 */
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as HashMap from "effect/HashMap";
import type * as Scope from "effect/Scope";
import type { PortName } from "@qadi/core";
import { makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { NO_FAULTS } from "./PortFaults.ts";
import type { FaultSet, PortFault } from "./PortFaults.ts";

/** The armed faults, read as a store, and the three commands that change them. */
export interface FaultsSession extends ReadableStore<FaultSet> {
  /** Arms `fault` on `port`, replacing the fault it held; the fault it already holds changes nothing. */
  readonly arm: (port: PortName, fault: PortFault) => void;
  /** Disarms `port`; a port that holds no fault changes nothing. */
  readonly disarm: (port: PortName) => void;
  /** Disarms every fault in one update; an empty set changes nothing. */
  readonly reset: () => void;
}

/** Builds the store in the caller's scope; closing the scope empties it. */
export const makeFaultsSession = Effect.fn("qadi.devtools.makeFaultsSession")(function* (): Effect.fn.Return<
  FaultsSession,
  never,
  Scope.Scope
> {
  const store = makeExternalStore<FaultSet>(NO_FAULTS);
  /** Holds `next` and tells every listener once, unless it equals what is held. */
  const move = (next: FaultSet): void => {
    if (!Equal.equals(next, store.getSnapshot())) store.set(next);
  };
  // A listener that throws cannot fail a scope's close: the set is held before any listener runs.
  yield* Effect.addFinalizer(() => Effect.try(() => move(NO_FAULTS)).pipe(Effect.ignore));
  return {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    arm: (port, fault) => move(HashMap.set(store.getSnapshot(), port, fault)),
    disarm: (port) => move(HashMap.remove(store.getSnapshot(), port)),
    reset: () => move(NO_FAULTS),
  };
});
