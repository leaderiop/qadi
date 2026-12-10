/**
 * A hold set from the lens popover on a sandboxed React page (ADR-QD-248, BEH-QD-1038, INV-QD-480, DVEXR-03).
 *
 * The page is a `QadiProvider` with an instrumented `Can`, mounted by `<QadiDevtools>`. The renderer is wrapped only to read the
 * run's model and sandbox controller; the pick is the keyboard's click (`detail: 0`) on the guard's own marker element, because
 * happy-dom has no hit testing.
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EvaluationIdLive, attributeResolverFromRecord, gte, hasAttribute, makeSubject, portsLayer } from "@qadi/core";
import { Can, QadiProvider, makeQadiAtoms } from "@qadi/react";
import { CandidateSubject } from "@qadi/devtools";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";
import type { IslandInput } from "../../src/Mount.ts";
import { within } from "../support/within.ts";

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
  for (const host of document.body.querySelectorAll(".qd-lens-host")) host.remove();
});

const settle = (): Promise<void> =>
  act(async () => {
    await Effect.runPromise(Effect.forEach([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => Effect.yieldNow));
  });

const clearance = hasAttribute("clearance", gte(1));
const cleared = makeSubject({ id: "cleared", attributes: { clearance: 2 } });
const atoms = makeQadiAtoms(Layer.merge(portsLayer({ AttributeResolver: attributeResolverFromRecord({ clearance: 2 }) }), EvaluationIdLive));

const overlay = (): ReturnType<typeof within> => {
  const root = document.body.querySelector(".qd-lens-host")?.shadowRoot;
  if (root === undefined || root === null) throw new Error("no lens overlay");
  return within(root);
};

describe("Hold Pending from the popover on a sandboxed React page", () => {
  it("reads Pending on the guard, shows Release hold and Held Pending., settles on release, and drops the buttons when the sandbox ends", async () => {
    render(
      <QadiProvider atoms={atoms} subject={makeSubject({ id: "u1" })} instrument>
        <Can policy={clearance} pending="pending" fallback="denied" failure="failed">
          allowed
        </Can>
        <QadiDevtools />
      </QadiProvider>,
    );
    await settle();
    const input = rendered.inputs.at(-1);
    if (input === undefined) throw new Error("the dock was never rendered");
    const { sessions } = input;
    await Effect.runPromise(sessions.sandbox.start());
    await Effect.runPromise(sessions.sandbox.setSubject(CandidateSubject.Typed({ subject: cleared })));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();

    const shadow = input.root;
    // The dock opens, the lens turns on, and a keyboard click on the guard picks it.
    await act(async () => within(shadow).getByRole("button", /^Qadi devtools/).click());
    await act(async () => within(shadow).getByRole("button", "Lens").click());
    const guard = document.body.querySelector("[data-qadi-gate]");
    if (guard === null) throw new Error("no guard marker");
    await act(async () => {
      guard.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }));
    });
    const labels = ["Hold Pending", "Hold Rechecking", "Release hold"];
    expect(overlay().queryByRole("button", "Hold Pending")).not.toBeNull();
    expect(overlay().queryByRole("button", "Hold Rechecking")).not.toBeNull();

    await act(async () => overlay().getByRole("button", "Hold Pending").click());
    await settle();
    expect(screen.getByText("pending")).toBeDefined();
    expect(overlay().queryByRole("button", "Release hold")).not.toBeNull();
    expect(overlay().queryByRole("button", "Hold Pending")).toBeNull();
    expect(document.body.querySelector(".qd-lens-host")?.shadowRoot?.textContent).toContain("Held Pending.");

    await act(async () => overlay().getByRole("button", "Release hold").click());
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    expect(overlay().queryByRole("button", "Hold Pending")).not.toBeNull();

    await Effect.runPromise(sessions.sandbox.reset());
    await settle();
    for (const label of labels) expect(overlay().queryByRole("button", label)).toBeNull();
  });
});
