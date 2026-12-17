/**
 * A react guard registers the id of the decision it renders (DVISL-07, ADR-QD-243).
 *
 * The id comes from `decisionIdOf` on the outcome the render already read, so it is an
 * identity for a link and never a verdict. A re-decision with the same verdict and a new id
 * is a registry write, and an unchanged id with an unchanged state is none.
 */
import { gateWriterFor, makeGateRegistry } from "@qadi/core";
import type { GateState } from "@qadi/core";
import { render, renderHook, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Can } from "../src/components.tsx";
import { useGateRegistrations } from "../src/useGate.ts";
import type { GateIdentity, GateWanted } from "../src/GateWriter.ts";
import { QadiProvider } from "../src/QadiProvider.tsx";
import { newCanRead, notificationsOf } from "./support/gates.ts";
import { alice, atoms, canRead } from "./support/trees.tsx";

const marker = createRef<HTMLSpanElement>();
const identity: GateIdentity = {
  kind: "useCan",
  atom: {},
  policy: newCanRead(),
  resource: undefined,
  marker,
};

interface Props {
  readonly state: GateState;
  readonly decisionId: string | undefined;
}

describe("a guard registers the id of the decision it renders (DVISL-07)", () => {
  const setup = (initialProps: Props = { state: "Allowed", decisionId: "e-1" }) => {
    const registry = makeGateRegistry();
    const writer = gateWriterFor(registry);
    if (writer === undefined) throw new Error("registry has no writer");
    const view = renderHook(
      (p: Props) =>
        useGateRegistrations(writer, new Map<string, GateWanted>([["g1", { identity, ...p }]])),
      { initialProps },
    );
    return { registry, view, notifications: notificationsOf(registry) };
  };

  it("registers the evaluation id of an Allow, and undefined while pending", () => {
    const { registry, view } = setup({ state: "Pending", decisionId: undefined });
    expect(registry.instances().map((one) => one.decisionId)).toEqual([undefined]);

    view.rerender({ state: "Allowed", decisionId: "e-1" });
    expect(registry.instances().map((one) => one.decisionId)).toEqual(["e-1"]);
  });

  it("a re-decision with the same verdict and a new id is one update carrying the new id", () => {
    const { registry, view, notifications } = setup();
    const before = notifications();

    view.rerender({ state: "Allowed", decisionId: "e-2" });

    expect(notifications()).toBe(before + 1);
    expect(registry.instances().map((one) => [one.state, one.decisionId])).toEqual([
      ["Allowed", "e-2"],
    ]);
  });

  it("an unchanged id and state is no write", () => {
    const { view, notifications } = setup();
    const before = notifications();

    view.rerender({ state: "Allowed", decisionId: "e-1" });

    expect(notifications()).toBe(before);
  });

  it("a rendered Can registers the id of its settled decision", async () => {
    const set = atoms();
    render(
      <QadiProvider atoms={set} subject={alice} instrument>
        <Can policy={canRead}>yes</Can>
      </QadiProvider>,
    );
    await waitFor(() => {
      const [one] = set.gates.instances();
      expect(one?.state).toBe("Allowed");
      expect(typeof one?.decisionId).toBe("string");
    });
  });
});
