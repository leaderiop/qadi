/**
 * What a react atom set's gate registry does with its developer signals, with no React
 * and no DOM.
 *
 * The registry's store contract (snapshots, subscribing, interleaving, scope, collisions,
 * the reference model) is core's, pinned in `packages/core/test/GateRegistry.store.test.ts`
 * (ADR-QD-239). What stays here is what the atom set adds: the development warnings and the
 * option name a throwing reporter is told by, both resolved through `DeveloperSignals.ts`.
 * The render-level behaviour is in `GateRegistry.test.tsx` and `GateWriter.test.tsx`.
 */
import { EvaluationServicesNone, GatePolicy, gateWriterFor, hasPermission, permission } from "@qadi/core";
import type { GateInstance, GateRegistry, GateState } from "@qadi/core";
import { describe, expect, it, vi } from "vitest";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";
import { inEnvironment, said } from "./support/environment.ts";
import type { Environment } from "./support/environment.ts";
import { threw } from "./support/reporterThrew.ts";

const canRead = hasPermission(permission("doc", "read"));

const instance = (id: string, state: GateState): GateInstance => ({
  id,
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: canRead }),
  resource: undefined,
  state,
  decisionId: undefined,
  element: undefined,
});

const writerOf = (registry: object) => {
  const writer = gateWriterFor(registry);
  if (writer === undefined) throw new Error("registry has no writer");
  return writer;
};

/** An atom set's own registry, with the development defaults its signals carry. */
const atomsGates = (): GateRegistry => makeQadiAtoms(EvaluationServicesNone).gates;

describe("a listener that throws is reported, once per registry (ADR-QD-177's exception)", () => {
  /** Three changes, with two listeners that throw `first` and `second` on each. */
  const threeThrowingChanges = (gates: GateRegistry, first: unknown, second: unknown): void => {
    gates.subscribe(() => {
      throw first;
    });
    gates.subscribe(() => {
      throw second;
    });
    const handle = writerOf(gates).register(instance("a", "Pending"));
    handle.update("Allowed", undefined);
    handle.unregister();
  };

  it("with no reporter, warns once in development, in the exact words", () => {
    const lines = inEnvironment("development", () =>
      said(() => threeThrowingChanges(atomsGates(), new TypeError("feed boom"), "second")),
    );
    expect(lines).toEqual([
      "[qadi] a listener of a gate registry threw (TypeError: feed boom). Every other " +
        "listener was still told and the guard's registration stands; a registry says " +
        "this once. A gate registry's listeners are usually @qadi/devtools' feeds: fix " +
        "the listener.",
    ]);
  });

  it("with no reporter, says nothing in production", () => {
    const lines = inEnvironment("production", () =>
      said(() => threeThrowingChanges(atomsGates(), new Error("boom"), "second")),
    );
    expect(lines).toEqual([]);
  });

  it("an atom set's registry reports through onGateListenerThrew", () => {
    const told: Array<unknown> = [];
    const gates = makeQadiAtoms(EvaluationServicesNone, {
      onGateListenerThrew: (error) => told.push(error),
    }).gates;
    threeThrowingChanges(gates, "atoms", "x");
    expect(told).toEqual(["atoms"]);
  });

  for (const environment of ["development", "production"] satisfies ReadonlyArray<Environment>) {
    it(`a throwing onGateListenerThrew on makeQadiAtoms is named onGateListenerThrew in ${environment}`, () => {
      const lines = inEnvironment(environment, () =>
        said(() => {
          const gates = makeQadiAtoms(EvaluationServicesNone, {
            onGateListenerThrew: () => {
              throw new Error("boom");
            },
          }).gates;
          gates.subscribe(() => {
            throw new Error("listener");
          });
          writerOf(gates).register(instance("a", "Pending"));
        }),
      );
      expect(lines).toEqual([threw("onGateListenerThrew", "Error: boom")]);
    });
  }
});

describe("scope and collisions", () => {
  it("a registry built with no options warns once per colliding id in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const writer = writerOf(atomsGates());
      writer.register(instance("x", "Allowed"));
      writer.register(instance("x", "Denied"));
      writer.register(instance("x", "Pending"));
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain("identifierPrefix");
    } finally {
      warn.mockRestore();
    }
  });

  it("an Effect UI gate's collision is explained in its own words, not as two React roots", () => {
    const lines = inEnvironment("development", () =>
      said(() => {
        const writer = writerOf(atomsGates());
        writer.register({ ...instance("qadi-effect-ui-gate-1", "Allowed"), binding: "effect-ui" });
        writer.register({ ...instance("qadi-effect-ui-gate-1", "Denied"), binding: "effect-ui" });
      }),
    );
    expect(lines).toEqual([
      '[qadi] an Effect UI gate minted the gate id "qadi-effect-ui-gate-1" while a live gate in the same ' +
        "registry already held it, as two decision layers sharing one registry do. Both " +
        "gates are kept, the second under a disambiguated panel id; nothing needs fixing.",
    ]);
  });

  it("a supplied onGateIdCollision is told an Effect UI collision too, and replaces the warning", () => {
    const reported: Array<string> = [];
    const lines = inEnvironment("development", () =>
      said(() => {
        const writer = writerOf(makeQadiAtoms(EvaluationServicesNone, { onGateIdCollision: (id) => reported.push(id) }).gates);
        writer.register(instance("z", "Allowed"));
        writer.register({ ...instance("z", "Denied"), binding: "effect-ui" });
      }),
    );
    expect(reported).toEqual(["z"]);
    expect(lines).toEqual([]);
  });

  it("says nothing in production unless onIdCollision is supplied", () => {
    const previous = process.env.NODE_ENV;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.NODE_ENV = "production";
    try {
      const silent = writerOf(atomsGates());
      silent.register(instance("x", "Allowed"));
      silent.register(instance("x", "Denied"));
      expect(warn).not.toHaveBeenCalled();

      const reported: Array<string> = [];
      const loud = writerOf(
        makeQadiAtoms(EvaluationServicesNone, { onGateIdCollision: (id) => reported.push(id) }).gates,
      );
      loud.register(instance("y", "Allowed"));
      loud.register(instance("y", "Denied"));
      expect(reported).toEqual(["y"]);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = previous;
      warn.mockRestore();
    }
  });
});

describe("a throwing collision reporter is named by the option it was passed through", () => {
  const boom = (): never => {
    throw new Error("boom");
  };

  /** Fails with the lines the console received, which a whole-array diff would elide. */
  const saidOnly = (lines: ReadonlyArray<string>, option: string): void => {
    expect(lines.join("\n"), `the console received ${JSON.stringify(lines)}`).toBe(
      threw(option, "Error: boom"),
    );
  };

  /** Registers `x` twice on `gates`, and returns the console lines and the listed ids. */
  const collide = (
    environment: Environment,
    build: () => { readonly instances: () => ReadonlyArray<GateInstance> },
  ) => {
    const ids: Array<string> = [];
    const lines = inEnvironment(environment, () =>
      said(() => {
        const gates = build();
        const writer = writerOf(gates);
        writer.register(instance("x", "Allowed"));
        writer.register(instance("x", "Denied"));
        ids.push(...gates.instances().map((one) => one.id));
      }),
    );
    return { lines, ids };
  };

  it("a throwing onGateIdCollision on makeQadiAtoms is named onGateIdCollision in development", () => {
    const run = collide(
      "development",
      () => makeQadiAtoms(EvaluationServicesNone, { onGateIdCollision: boom }).gates,
    );
    saidOnly(run.lines, "onGateIdCollision");
    expect(run.ids).toEqual(["x", "x~1"]);
  });

  it("a throwing onGateIdCollision on makeQadiAtoms is named onGateIdCollision in production", () => {
    const run = collide(
      "production",
      () => makeQadiAtoms(EvaluationServicesNone, { onGateIdCollision: boom }).gates,
    );
    saidOnly(run.lines, "onGateIdCollision");
    expect(run.ids).toEqual(["x", "x~1"]);
  });
});
