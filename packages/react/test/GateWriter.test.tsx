/**
 * `useGateRegistrations` driven directly, with no provider and no `<Can>`.
 *
 * The lifecycle wiring `useGate` delegates to, tested against a bare registry:
 * the narrower surface the old module-scope design could not offer.
 */
import { GatePolicy, gateWriterFor, makeGateRegistry } from "@qadi/core";
import type { GateState, GateWriter } from "@qadi/core";
import { render, renderHook } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { describe, expect, it } from "vitest";
import { Can } from "../src/components.tsx";
import { useGateRegistrations } from "../src/useGate.ts";
import type { GateIdentity, GateWanted } from "../src/GateWriter.ts";
import { newCanRead, notificationsOf } from "./support/gates.ts";
import { atoms, canRead, providerTree } from "./support/trees.tsx";

// One marker ref per hook instance, as `useGate` has: a fresh ref per render
// would be a changed identity.
const marker = createRef<HTMLSpanElement>();

const identityFor = (atom: object, overrides?: Partial<GateIdentity>): GateIdentity => ({
  kind: "useCan",
  atom,
  policy: newCanRead(),
  resource: undefined,
  marker,
  ...overrides,
});

const setup = () => {
  const registry = makeGateRegistry();
  const writer = gateWriterFor(registry);
  if (writer === undefined) throw new Error("registry has no writer");
  return { registry, writer, notifications: notificationsOf(registry) };
};

interface Props {
  readonly writer: GateWriter | undefined;
  readonly identity: GateIdentity;
  readonly state: GateState;
}

const wantedOf = (p: Props): ReadonlyMap<string, GateWanted> =>
  new Map([["g1", { identity: p.identity, state: p.state, decisionId: undefined }]]);

const run = (props: Props, wrapper?: typeof StrictMode) =>
  renderHook((p: Props) => useGateRegistrations(p.writer, wantedOf(p)), {
    initialProps: props,
    wrapper,
  });

describe("useGateRegistrations (one identity)", () => {
  it("registers on mount", () => {
    const { registry, writer } = setup();
    run({ writer, identity: identityFor({}), state: "Pending" });
    expect(registry.instances().map((one) => [one.id, one.kind, one.state])).toEqual([
      ["g1", "useCan", "Pending"],
    ]);
  });

  it("a state change updates in place: one notification, the same id", () => {
    const { registry, writer, notifications } = setup();
    const identity = identityFor({});
    const view = run({ writer, identity, state: "Pending" });
    const afterMount = notifications();

    view.rerender({ writer, identity, state: "Allowed" });

    expect(notifications()).toBe(afterMount + 1);
    expect(registry.instances().map((one) => [one.id, one.state])).toEqual([
      ["g1", "Allowed"],
    ]);
  });

  it("an unchanged state makes no notification and keeps the id", () => {
    const { registry, writer, notifications } = setup();
    const identity = identityFor({});
    const view = run({ writer, identity, state: "Pending" });
    const afterMount = notifications();
    const [mounted] = registry.instances();

    view.rerender({ writer, identity, state: "Pending" });

    expect(notifications()).toBe(afterMount);
    expect(registry.instances().map((one) => [one.id, one.state])).toEqual([
      ["g1", "Pending"],
    ]);
    expect(registry.instances()[0]).toBe(mounted);
  });

  it("an equal-but-fresh policy with the same atom does not re-register", () => {
    // Ticket 141's property, provable here without rendering a `<Can>`.
    const { writer, notifications } = setup();
    const atom = {};
    const view = run({ writer, identity: identityFor(atom), state: "Allowed" });
    const afterMount = notifications();

    view.rerender({
      writer,
      identity: identityFor(atom, { policy: newCanRead(), resource: { id: "doc-1" } }),
      state: "Allowed",
    });

    expect(notifications()).toBe(afterMount);
  });

  it("a different atom re-registers", () => {
    const { registry, writer, notifications } = setup();
    const view = run({ writer, identity: identityFor({}), state: "Allowed" });
    const afterMount = notifications();

    view.rerender({ writer, identity: identityFor({}), state: "Allowed" });

    // Unregister, then register: two notifications, one live entry.
    expect(notifications()).toBe(afterMount + 2);
    expect(registry.instances()).toHaveLength(1);
  });

  it("GW-S1 under StrictMode a different atom re-registers with the non-strict notification count", () => {
    const { registry, writer, notifications } = setup();
    const view = run({ writer, identity: identityFor({}), state: "Allowed" }, StrictMode);
    const afterMount = notifications();

    view.rerender({ writer, identity: identityFor({}), state: "Allowed" });

    // The same unregister then register as without StrictMode: two notifications.
    expect(notifications()).toBe(afterMount + 2);
    expect(registry.instances()).toHaveLength(1);
  });

  it("the writer going undefined unregisters", () => {
    const { registry, writer } = setup();
    const identity = identityFor({});
    const view = run({ writer, identity, state: "Allowed" });
    expect(registry.instances()).toHaveLength(1);

    view.rerender({ writer: undefined, identity, state: "Allowed" });

    expect(registry.instances()).toEqual([]);
  });

  it("unmount unregisters", () => {
    const { registry, writer } = setup();
    const view = run({ writer, identity: identityFor({}), state: "Allowed" });
    view.unmount();
    expect(registry.instances()).toEqual([]);
  });

  it("an undefined writer registers nothing", () => {
    const { registry } = setup();
    run({ writer: undefined, identity: identityFor({}), state: "Allowed" });
    expect(registry.instances()).toEqual([]);
  });
});

describe("a react guard under an atom set that builds its registry with core's makeGateRegistry", () => {
  it("DVMOD-05 a mounted <Can> is core's GateInstance: binding react, a GatePolicy.Body of its policy", () => {
    const set = atoms();
    render(providerTree(set, <Can policy={canRead}>allowed</Can>, { instrument: true }));
    expect(set.gates.instances().map((one) => [one.binding, one.kind, one.policy])).toEqual([
      ["react", "Can", GatePolicy.Body({ policy: canRead })],
    ]);
  });
});
