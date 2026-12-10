/**
 * A React page sandboxed end to end through `<QadiDevtools>` (ADR-QD-248, BEH-QD-1033, BEH-QD-1036, INV-QD-501).
 *
 * The island is mounted by the wrapper inside a `QadiProvider`, which hands it the provider's sandbox seam. The
 * renderer is wrapped only to read what it was handed (the model and the run's sandbox controller), because the
 * Sandbox tab that drives them is a later plan's panel.
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EvaluationIdLive, attributeResolverFromRecord, gte, hasAttribute, makeSubject, portsLayer } from "@qadi/core";
import { Can, QadiProvider, makeQadiAtoms } from "@qadi/react";
import { PortFault } from "@qadi/devtools";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";
import type { IslandInput } from "../../src/Mount.ts";

// What the renderer was handed, newest last: the test reads the run's model and controller through it.
const rendered = vi.hoisted((): { inputs: Array<IslandInput> } => ({ inputs: [] }));
vi.mock("../../src/dock/Renderer.tsx", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/dock/Renderer.tsx")>();
  return {
    ...actual,
    dockRenderer: {
      render: (input: Parameters<typeof actual.dockRenderer.render>[0]) => {
        rendered.inputs.push(input);
        return actual.dockRenderer.render(input);
      },
    },
  };
});

afterEach(() => {
  cleanup();
  rendered.inputs.length = 0;
});

const input = (): IslandInput => {
  const last = rendered.inputs.at(-1);
  if (last === undefined) throw new Error("the dock was never rendered");
  return last;
};

const settle = (): Promise<void> =>
  act(async () => {
    await Effect.runPromise(Effect.forEach([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => Effect.yieldNow));
  });

const clearance = hasAttribute("clearance", gte(1));
// The page holds no clearance itself: its host reads it through the attribute port, which is where a fault lands.
const page = makeSubject({ id: "u1" });
/** A host that knows the page's clearance, so its own verdict is an allow. */
const hostAtoms = () =>
  makeQadiAtoms(Layer.merge(portsLayer({ AttributeResolver: attributeResolverFromRecord({ clearance: 2 }) }), EvaluationIdLive));

const tree = () => (
  <QadiProvider atoms={hostAtoms()} subject={page}>
    <Can policy={clearance} pending="pending" fallback="denied" failure="failed">
      allowed
    </Can>
    <QadiDevtools />
  </QadiProvider>
);

describe("a React page sandboxed through <QadiDevtools>", () => {
  it("starts as yourself with an armed fault, shows the guard's failed arm, records the lane's origin, and a reset restores the host's verdict", async () => {
    render(tree());
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    const { model, sessions } = input();

    // As yourself on fixtures the page has no clearance, so the sandbox denies where the host allowed.
    expect(await Effect.runPromise(sessions.sandbox.start())).toEqual({ _tag: "Done" });
    await settle();
    expect(screen.getByText("denied")).toBeDefined();

    // An armed fault is entered at once, and the guard's attribute read fails.
    model.faults.arm("AttributeResolver", PortFault.Fail());
    await settle();
    expect(screen.getByText("failed")).toBeDefined();
    const lane = model.sandboxLane.getSnapshot();
    expect(lane.length).toBeGreaterThan(0);
    expect(lane.every((row) => row.origin.subjectPhrase === "yourself (u1)")).toBe(true);

    expect(await Effect.runPromise(sessions.sandbox.reset())).toEqual({ _tag: "Done" });
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    expect(HashMap.size(model.faults.getSnapshot())).toBe(0);
  });
});
