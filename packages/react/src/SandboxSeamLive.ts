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
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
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
export const sandboxSlot: SandboxSlotOf = (): SandboxSlot => {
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
      previous?.registry.dispose();
    }
  };

  const enter = ({ layer, subject }: SandboxEntry): void => {
    const atoms = makeQadiAtoms(layer);
    swap({ atoms, registry: AtomRegistry.make({ initialValues: [[atoms.subject, subject]] }), subject });
  };

  return {
    seam: {
      enter,
      leave: () => {
        if (override !== undefined) swap(undefined);
      },
      active: () => override !== undefined,
    },
    current: () => override,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
