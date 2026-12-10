/**
 * The types of the provider's sandbox seam: what the island enters, and what the provider reads back.
 *
 * Package-private and out of the barrel (AGENTS.md section 9). `QadiProvider.tsx` resolves a slot per provider
 * from this package's `imports` map, the same way `@qadi/devtools-ui` resolves its sandbox controller: the live
 * module (`SandboxSeamLive.ts`) under `development`, and one answering no slot (`SandboxSeamOff.ts`) under every
 * other condition, so a production page carries no seam and its feed has nothing for a script to reach
 * (ADR-QD-248, INV-QD-501, T-126-14).
 *
 * This module holds no value, so the off module, which imports it, carries nothing of the live build. The seam
 * takes a layer and a subject and nothing from `@qadi/devtools`, so this package gains no dependency on it: the
 * island builds the layer.
 */
import type { AuthSubject } from "@qadi/core";
import type * as Deferred from "effect/Deferred";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { QadiAtoms, QadiLayer } from "./QadiAtoms.ts";

/** What the island asks for: this subject's guards decided in this layer. */
export interface SandboxEntry {
  readonly layer: QadiLayer;
  readonly subject: AuthSubject;
}

/**
 * The provider's override slot as the island reaches it, on the provider's feed.
 *
 * `enter` replaces any override already set; `leave` ends it, and does nothing when none is set. `yourself` is
 * the subject the provider was asked for, never the override's, and `undefined` while the provider has none.
 * `subscribe` tells a listener of every change of the override, an end the page caused (a change of the provider's
 * subject, the provider's unmount) included, so the island learns of an end it did not make. `reask(key)` waits
 * for the override's question under a hold's key to hold its first answer and then asks the override's questions
 * again, so a `Rechecking` hold's second ask is the one that waits (the atoms of one set share one reactivity key, so
 * the others are asked again with it and answer at once); a key the override has not been asked is left alone.
 */
export interface SandboxSeam {
  readonly enter: (entry: SandboxEntry) => void;
  readonly leave: () => void;
  readonly active: () => boolean;
  readonly yourself: () => AuthSubject | undefined;
  readonly subscribe: (listener: () => void) => () => void;
  readonly reask: (key: string) => void;
}

/**
 * An override while it is set: a fresh atom set and a registry of its own, seeded with the sandbox subject only.
 *
 * Nothing in it is the host's, and no hydration seed reaches it: the atom set is new and the registry holds one
 * initial value, the subject, so a seed of the real subject cannot answer for the sandbox subject (INV-QD-463).
 */
export interface SandboxOverride {
  readonly atoms: QadiAtoms;
  readonly registry: AtomRegistry.AtomRegistry;
  readonly subject: AuthSubject;
  /** Completed when this override ends, so a render suspended on it is released rather than left waiting on a disposed registry. */
  readonly ended: Deferred.Deferred<void>;
}

/** What a provider keeps from its slot: the seam it puts on its feed, and the override to render, with its subscription. */
export interface SandboxSlot {
  readonly seam: SandboxSeam;
  readonly current: () => SandboxOverride | undefined;
  readonly subscribe: (listener: () => void) => () => void;
}

/** Which module made a slot: `"off"` outside development, the live module's own marker under it. */
export type SandboxSeamBuild = "off" | "qadi-sandbox-live";

/**
 * The function both modules export: a slot per provider, or `undefined` outside development.
 *
 * `yourself` reads the provider's own subject when the slot's seam is asked for it.
 */
export type SandboxSlotOf = (yourself: () => AuthSubject | undefined) => SandboxSlot | undefined;
