/**
 * The characterisation's one input seam for the live guards, copied for the island from `@qadi/devtools`'s
 * `gatesProp.ts`.
 *
 * It builds the registry the dock takes (core's `GateRegistry`): `instances` answers the guards the cell names, always
 * the same array, and nothing ever changes, so `subscribe` has nothing to announce. The questions panel's byte-pinned
 * cells pass every `gates` they hand the dock through here and nothing else.
 *
 * `skewedState` gives a guard a render state core does not know, by intersection and with no cast: the dock must name
 * what it was handed, so the cells that feed one build it here.
 */
import { GatePolicy } from "@qadi/core";
import type { GateInstance, GateRegistry, Policy } from "@qadi/core";

export const gatesProp = (guards: ReadonlyArray<GateInstance>): GateRegistry => ({
  instances: () => guards,
  subscribe: () => () => {},
});

/** A page element a guard can be located at. It never reaches the serialised markup. */
export const marker = (): HTMLElement => {
  const element = document.createElement("span");
  document.body.appendChild(element);
  return element;
};

/** One guard: a `Can` over `policy` in the `Allowed` state, with `fields` over those defaults. */
export const gate = (
  policy: Policy,
  fields: Omit<Partial<GateInstance>, "policy"> & { readonly id: string },
): GateInstance => ({
  binding: "react",
  kind: "Can",
  state: "Allowed",
  decisionId: undefined,
  resource: undefined,
  element: undefined,
  ...fields,
  policy: GatePolicy.Body({ policy }),
});

/** A guard in a render state core does not know, as a skewed core would write one. */
export const skewedState = (instance: GateInstance, state: string): GateInstance => Object.assign({}, instance, { state });
