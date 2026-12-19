/**
 * What the island's Diff view tests share: a loaded policy, a draft that lets one more role in, the question that
 * role asks, and the steps that hold the draft and run the diff over a mounted dock.
 */
import * as Effect from "effect/Effect";
import { expect, vi } from "vitest";
import { anyOf, hasRole, labeled, toJson } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { dockText } from "@qadi/devtools";
import type { SimulationInput } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";

export const loaded: Policy = labeled("docs.edit", hasRole("editor"));
export const widened: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));

/** Holds a role the loaded policy refuses and the draft lets in. */
export const carol: SimulationInput = { subject: { id: "carol", roles: ["contractor"] }, action: "read" };

/** A dock open on the Policies tab with `carol`'s question pinned, over the catalogue's one policy; `options` reach the mount. */
export const policiesDock = async (options: Parameters<typeof mountDock>[0] = {}): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ catalogue: { policies: { docsEdit: loaded } }, ...options }));
  await openDock(dock);
  const pinned = await inAct(() => {
    dock.model.simulation.choosePolicy(loaded);
    dock.model.simulation.edit(carol);
    return dock.model.pins.pinSimulator();
  });
  expect(pinned?._tag).toBe("Pinned");
  await goTo(dock, /^Policies/);
  return dock;
};

/** Loads `policy` as the explorer's pasted draft. */
export const holdDraft = (dock: MountedDock, policy: Policy): Promise<void> =>
  inAct(() => {
    dock.model.explorer.editJson(Effect.runSync(toJson(policy)));
    dock.model.explorer.load();
  });

/** The one button of the dock named exactly `name`. */
export const button = (dock: MountedDock, name: string): HTMLButtonElement => {
  const found = Array.from(dock.root.querySelectorAll<HTMLButtonElement>("button")).filter((one) => one.textContent?.trim() === name);
  const [only] = found;
  if (found.length !== 1 || only === undefined) throw new Error(`expected one button ${name}, found ${String(found.length)}`);
  return only;
};

export const press = (node: HTMLElement): Promise<void> => inAct(() => node.click());

/** The element a test id names, or `null`. */
export const one = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid=${id}]`);

/** Opens the Diff view over the held draft and runs the diff, waiting for its result. */
export const runDiff = async (dock: MountedDock): Promise<void> => {
  await press(button(dock, dockText.diff.diff));
  await press(button(dock, dockText.diff.run));
  await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-diff-summary")).not.toBeNull()));
};
