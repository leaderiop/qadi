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
import type * as Result from "effect/Result";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { QadiAtoms, QadiLayer } from "./QadiAtoms.ts";

/** What the island asks for: this subject's guards decided in this layer. */
export interface SandboxEntry {
  readonly layer: QadiLayer;
  readonly subject: AuthSubject;
}

/** Why a provider's seam took no override: the provider has unmounted, so the page has no seam any more. */
export type SandboxEnterRefusal = "NoBinding";

/**
 * The provider's override slot as the island reaches it, on the provider's feed.
 *
 * `enter` replaces any override already set, and is refused with `NoBinding` once the provider has unmounted (a seam kept past
 * its provider sets nothing); `leave` ends it, and does nothing when none is set. `yourself` is
 * the subject the provider was asked for, never the override's, and `undefined` while the provider has none.
 * `subscribe` tells a listener of every change of the override, an end the page caused (a change of the provider's
 * subject, the provider's unmount) included, so the island learns of an end it did not make. `reask(key)` waits
 * for the override's question under a hold's key to hold its first answer and then asks that question again, so a
 * `Rechecking` hold's second ask is the one that waits; the override's other questions keep their answers. A key the
 * override has not been asked is left alone.
 */
export interface SandboxSeam {
  readonly enter: (entry: SandboxEntry) => Result.Result<void, SandboxEnterRefusal>;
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
  /** Writing a question's reactivity key re-asks that question alone, through a cleared cache. */
  readonly invalidateQuestion: Atom.AtomResultFn<string, void>;
  readonly registry: AtomRegistry.AtomRegistry;
  readonly subject: AuthSubject;
  /** Completed when this override ends, so a render suspended on it is released rather than left waiting on a disposed registry. */
  readonly ended: Deferred.Deferred<void>;
}

/**
 * What a provider keeps from its slot: the seam it puts on its feed, and the override to render, with its subscription.
 *
 * `open` and `close` bracket the provider's mounted life, and `close` also ends the override, so a seam kept past an
 * unmount takes no override and disposes nothing it did not make. They are paired, not one-way: React's StrictMode runs
 * an effect's cleanup and setup again on the same instance, and the setup opens the slot again. `build` is the live
 * module's marker, carried on the slot so a bundle that holds it holds a live seam.
 */
export interface SandboxSlot {
  readonly build: SandboxSeamBuild;
  readonly seam: SandboxSeam;
  readonly current: () => SandboxOverride | undefined;
  readonly subscribe: (listener: () => void) => () => void;
  readonly open: () => void;
  readonly close: () => void;
}

/**
 * Which module made a slot: `"off"` outside development, the live module's own marker under it.
 *
 * The live marker names this binding, and keeps `qadi-sandbox-live` as its prefix, so every scan for the island's own
 * marker finds it too, and a scan that wants this binding's seam looks for the whole of it.
 */
export type SandboxSeamBuild = "off" | "qadi-sandbox-live:react";

/**
 * The function both modules export: a slot per provider, or `undefined` outside development.
 *
 * `yourself` reads the provider's own subject when the slot's seam is asked for it.
 */
export type SandboxSlotOf = (yourself: () => AuthSubject | undefined) => SandboxSlot | undefined;
