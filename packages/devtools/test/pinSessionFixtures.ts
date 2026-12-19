/**
 * What the pin session's tests share: a question, the parts of a pin made from it, an in-memory
 * `PinStorage` that records every call, and a sighting under a declared name.
 *
 * A fixtures module and not an export of `Pins.test.ts`, because importing a test file runs its tests again.
 */
import { hasPermission, permission } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { PolicySighting } from "../src/model/Catalogue.ts";
import { PinOrigin, PinStorageRead, makePin } from "../src/model/Pins.ts";
import type { Pin, PinParts, PinStorage } from "../src/model/Pins.ts";
import type { SimulationInput } from "../src/model/SimulationInput.ts";
import { sighting } from "./simulationFixtures.ts";

export const canRead: Policy = hasPermission(permission("doc", "read"));
export const canWrite: Policy = hasPermission(permission("doc", "write"));
/** Another revision of whatever `canRead` names: a different hash. */
export const canReadRevised: Policy = hasPermission(permission("doc", "archive"));

/** Holds `doc:read` only, and asks to read. */
export const question: SimulationInput = {
  subject: { id: "alice", permissions: ["doc:read"] },
  action: "read",
  resource: { id: "doc-1" },
};

export const named = (name: string, policy: Policy): PolicySighting => ({ ...sighting(policy), label: name });

/** What a host's catalogue declares when the rail lists these sightings by name: each label is a declared name. */
export const declaredFrom =
  (rail: { readonly getSnapshot: () => ReadonlyArray<PolicySighting> }) => (): Readonly<Record<string, Policy>> =>
    Object.fromEntries(rail.getSnapshot().map(({ label, policy }) => [label, policy]));

export const partsOf = (policy: Policy, name: string | undefined, input: SimulationInput = question): PinParts => ({
  policy,
  input,
  source: "Fixtures",
  name,
  origin: PinOrigin.Simulator(),
  unseeded: undefined,
});

/** A pin as the list holds it, made the way the session makes one. */
export const pinOf = (id: number, parts: PinParts): Pin => {
  const made = makePin(id, parts, 0);
  if (made._tag !== "Pinned") throw new Error(`expected Pinned, got ${made._tag}`);
  return made.pin;
};

export interface StorageCalls {
  readonly writes: Array<ReadonlyArray<Pin>>;
  readonly holds: Array<ReadonlyArray<Pin>>;
  clears: number;
}

/** A `PinStorage` over memory: it starts as `initial`, answers `held` with what it was last given, and logs each call. */
export const memoryStorage = (
  initial: PinStorageRead = PinStorageRead.Empty(),
  held: ReadonlyArray<Pin> = [],
): { readonly storage: PinStorage; readonly calls: StorageCalls; readonly external: (read: PinStorageRead) => void } => {
  const calls: StorageCalls = { writes: [], holds: [], clears: 0 };
  let kept = held;
  let now = initial;
  const listeners = new Set<() => void>();
  const storage: PinStorage = {
    mode: "Browser",
    read: () => now,
    changed: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    write: (pins) => {
      calls.writes.push(pins);
      kept = pins;
      return PinStorageRead.Stored({ pins });
    },
    hold: (pins) => {
      calls.holds.push(pins);
      kept = pins;
    },
    held: () => kept,
    clear: () => {
      calls.clears += 1;
      return PinStorageRead.Empty();
    },
  };
  /** Another tab changed the page's value: the store now reads `read`, and says so. */
  const external = (read: PinStorageRead): void => {
    now = read;
    listeners.forEach((listener) => listener());
  };
  return { storage, calls, external };
};
