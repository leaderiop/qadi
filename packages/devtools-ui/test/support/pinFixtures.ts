/**
 * What the island's pin tests share: a policy and a question to pin, the pin command over a model, and the models the
 * real renderer is handed. Copied for the island from `@qadi/devtools`' `pinSessionFixtures.ts`, because a test file
 * of another package is not importable and importing a test file runs its tests.
 */
import { afterEach, vi } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { DockModel, SimulationInput } from "@qadi/devtools";
import { dockRenderer } from "../../src/dock/Renderer.tsx";

export const canRead: Policy = hasPermission(permission("doc", "read"));

/** Holds `doc:read` only, and asks to read. */
export const question: SimulationInput = {
  subject: { id: "alice", permissions: ["doc:read"] },
  action: "read",
  resource: { id: "doc-1" },
};

/** Puts `canRead` and `question` in the Simulator and pins them: the one question every island pin test asks. */
export const pinOne = (model: DockModel) => {
  model.simulation.choosePolicy(canRead);
  model.simulation.edit(question);
  return model.pins.pinSimulator();
};

const spies: Array<{ readonly mockRestore: () => void }> = [];

afterEach(() => {
  for (const spy of spies.splice(0)) spy.mockRestore();
});

/**
 * Watches the real renderer: `latest()` is the model it was last handed, the run on screen. The call goes through,
 * so the dock mounts as it does for a host.
 */
export const watchModels = () => {
  const spy = vi.spyOn(dockRenderer, "render");
  spies.push(spy);
  return {
    latest: (): DockModel => {
      const input = spy.mock.calls.at(-1)?.[0];
      if (input === undefined) throw new Error("the renderer was not handed a model");
      return input.model;
    },
  };
};
