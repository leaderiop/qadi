/**
 * The provider's sandbox slot: an override atom set in its own registry, development only (ADR-QD-248, INV-QD-501).
 *
 * Resolved by `#sandbox` under `development`. `enter` builds a fresh atom set over the layer it is given and a
 * registry of its own seeded with the sandbox subject; the provider renders its guards from that pair while it is
 * set and leaves the host's atom set, registry, subject, sink and cache alone (T-126-11). `leave` ends it and
 * disposes its registry, and so does `enter` over an override already set. No hydration seed is ever put in the
 * registry, and the atom set is built new, so a seed of the real subject is never read for the sandbox subject
 * (T-126-16).
 *
 * `build` is the sentinel `qadi-sandbox-live`: a value a minifier keeps in a development build and no production
 * build holds, so the bundle checks and gate 14 find a live slot where none belongs. The state is the closure of
 * one slot, never the module's, so two providers hold two overrides.
 */
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { GatePolicy, gateKeyOf, outcomeOf } from "@qadi/core";
import type { DecisionResult } from "@qadi/core";
import { makeQadiAtoms } from "./QadiAtoms.ts";
import type {
  SandboxEntry,
  SandboxOverride,
  SandboxSeamBuild,
  SandboxSlot,
  SandboxSlotOf,
} from "./SandboxSeam.ts";

/** Which module this is. */
export const build: SandboxSeamBuild = "qadi-sandbox-live";

/** A slot for one provider. Building it opens nothing, so a render React discards leaves nothing behind. */
export const sandboxSlot: SandboxSlotOf = (yourself): SandboxSlot => {
  let override: SandboxOverride | undefined = undefined;
  const listeners = new Set<() => void>();

  // Listeners hear the change before the old registry goes, so a reader leaves it before it is disposed;
  // the disposal runs even if a listener throws.
  const swap = (next: SandboxOverride | undefined): void => {
    const previous = override;
    override = next;
    try {
      for (const listener of Array.from(listeners)) listener();
    } finally {
      if (previous !== undefined) Deferred.doneUnsafe(previous.ended, Effect.void);
      previous?.registry.dispose();
    }
  };

  const enter = ({ layer, subject }: SandboxEntry): void => {
    const atoms = makeQadiAtoms(layer);
    swap({
      atoms,
      registry: AtomRegistry.make({ initialValues: [[atoms.subject, subject]] }),
      subject,
      ended: Deferred.makeUnsafe<void>(),
    });
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  // Each question under `key` is refreshed once, as soon as it holds an answer: a refresh before the first answer
  // would restart that ask and leave a re-check with no verdict to read over (ADR-QD-248). The question is read through
  // `outcomeOf`, the one read of a result.
  const asksAgain = (result: DecisionResult): boolean => {
    const outcome = outcomeOf(result)._tag;
    return outcome !== "Pending" && outcome !== "Rechecking";
  };
  // The atoms of one atom set share a single reactivity key, so asking one question again is asking every question of the
  // override again: the override's own `invalidate`, which clears its cache first. A question not held answers at once.
  const reaskAll = (current: SandboxOverride): void => {
    const release = current.registry.mount(current.atoms.invalidate);
    current.registry.set(current.atoms.invalidate, undefined);
    release();
  };
  const reask = (key: string): void => {
    const current = override;
    if (current === undefined) return;
    for (const question of current.atoms.asked()) {
      const questionKey = gateKeyOf(GatePolicy.Body({ policy: question.policy }), question.resource);
      if (!Option.isSome(questionKey) || questionKey.value !== key) continue;
      const atom = current.atoms.decision(question.policy, question.resource);
      if (asksAgain(current.registry.get(atom))) {
        reaskAll(current);
        continue;
      }
      const stop = current.registry.subscribe(atom, (result) => {
        if (!asksAgain(result)) return;
        stop();
        reaskAll(current);
      });
    }
  };

  return {
    seam: {
      enter,
      leave: () => {
        if (override !== undefined) swap(undefined);
      },
      active: () => override !== undefined,
      yourself,
      subscribe,
      reask,
    },
    current: () => override,
    subscribe,
  };
};
