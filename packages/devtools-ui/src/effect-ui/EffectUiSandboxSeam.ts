/**
 * The decision layer's sandbox seam as the island's controller reaches it.
 *
 * `@qadi/effect-ui`'s seam is `sandboxSeamOf(gates)`: a seam while a client-role `decisionLayer({ gates })` is open under
 * `development`, and `undefined` otherwise. This renames its enter refusal to the controller's closed word and adds no
 * branch of its own: every other member is the layer's own (ADR-QD-248, INV-QD-478).
 */
import * as Effect from "effect/Effect";
import type { GateRegistry } from "@qadi/core";
import { sandboxSeamOf } from "@qadi/effect-ui";
import type { SandboxSeam } from "../sandbox/Sandbox.ts";

/** The neutral seam over `gates`' decision layer, or `undefined` when none is open for it. */
export const effectUiSandboxSeam = (gates: GateRegistry): SandboxSeam | undefined => {
  const seam = sandboxSeamOf(gates);
  return seam === undefined
    ? undefined
    : {
        enter: (entry) => seam.enter(entry).pipe(Effect.mapError((refusal) => refusal.reason)),
        leave: seam.leave,
        active: seam.active,
        yourself: seam.yourself,
        subscribe: seam.subscribe,
        reask: seam.reask,
        ownKey: seam.ownKey,
      };
};
