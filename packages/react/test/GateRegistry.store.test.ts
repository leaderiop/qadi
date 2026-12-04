/**
 * The gate registry's store contract, with no React and no DOM.
 *
 * Every test builds its own registry, so nothing resets process state: that is
 * the point of ADR-QD-080. The render-level behaviour is in `GateRegistry.test.tsx`
 * and `GateWriter.test.tsx`.
 */
import { EvaluationServicesNone, hasPermission, permission } from "@qadi/core";
import * as FastCheck from "fast-check";
import { describe, expect, it, vi } from "vitest";
import { makeGateRegistry } from "../src/GateWriter.ts";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";
import type { GateInstance, GateRegistry, GateRenderState } from "../src/GateWriter.ts";
import { gateWriterFor } from "../src/GateWriter.ts";
import { inEnvironment, said } from "./support/environment.ts";
import type { Environment } from "./support/environment.ts";
import { listenTo, notificationsOf } from "./support/gates.ts";
import { threw } from "./support/reporterThrew.ts";

const canRead = hasPermission(permission("doc", "read"));

const instance = (id: string, state: GateRenderState): GateInstance => ({
  id,
  kind: "Can",
  policy: canRead,
  resource: undefined,
  state,
  element: undefined,
});

const writerOf = (registry: object) => {
  const writer = gateWriterFor(registry);
  if (writer === undefined) throw new Error("registry has no writer");
  return writer;
};

describe("the snapshot", () => {
  it("is the same reference until something changes", () => {
    // `useSyncExternalStore` compares by reference. A fresh array per call
    // re-renders forever.
    const registry = makeGateRegistry();
    writerOf(registry).register(instance("a", "Pending"));
    expect(registry.instances()).toBe(registry.instances());
  });

  it("is a new reference after a change", () => {
    const registry = makeGateRegistry();
    const handle = writerOf(registry).register(instance("a", "Pending"));
    const before = registry.instances();
    handle.update("Allowed");
    expect(registry.instances()).not.toBe(before);
  });

  it("starts empty", () => {
    expect(makeGateRegistry().instances()).toEqual([]);
  });
});

describe("subscribing", () => {
  it("tells a subscriber on register, update and unregister", () => {
    const registry = makeGateRegistry();
    const told = notificationsOf(registry);
    const handle = writerOf(registry).register(instance("a", "Pending"));
    expect(told()).toBe(1);
    handle.update("Allowed");
    expect(told()).toBe(2);
    handle.unregister();
    expect(told()).toBe(3);
  });

  it("does not notify for an unchanged state", () => {
    const registry = makeGateRegistry();
    const handle = writerOf(registry).register(instance("a", "Pending"));
    const told = notificationsOf(registry);
    handle.update("Pending");
    expect(told()).toBe(0);
  });

  it("stops telling a subscriber that unsubscribed", () => {
    const registry = makeGateRegistry();
    const { told, unsubscribe } = listenTo(registry);
    unsubscribe();
    writerOf(registry).register(instance("a", "Pending"));
    expect(told()).toBe(0);
  });

  it("a listener that throws makes none of register, update or unregister throw", () => {
    const registry = makeGateRegistry({ onListenerThrew: () => undefined });
    registry.subscribe(() => {
      throw new Error("subscriber bug");
    });
    const heard: Array<number> = [];
    registry.subscribe(() => {
      heard.push(registry.instances().length);
    });

    // A throw out of `register` fails the test where it is raised.
    const handle = writerOf(registry).register(instance("a", "Pending"));
    expect(() => handle.update("Allowed")).not.toThrow();
    expect(() => handle.unregister()).not.toThrow();

    // The subscriber after the throwing one still heard each of the three.
    expect(heard).toEqual([1, 1, 0]);
  });
});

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
    handle.update("Allowed");
    handle.unregister();
  };

  it("onListenerThrew is told the first value thrown, once, however many listeners and changes throw", () => {
    const told: Array<unknown> = [];
    const first = new Error("first");
    threeThrowingChanges(makeGateRegistry({ onListenerThrew: (error) => told.push(error) }), first, "second");
    expect(told).toEqual([first]);
    expect(told[0]).toBe(first);
  });

  it("a value that is not an Error, even undefined, is what onListenerThrew is told", () => {
    const told: Array<unknown> = [];
    threeThrowingChanges(makeGateRegistry({ onListenerThrew: (error) => told.push(error) }), undefined, null);
    expect(told).toEqual([undefined]);
  });

  it("two registries each report their own first throw", () => {
    const told: Array<unknown> = [];
    const onListenerThrew = (error: unknown): void => {
      told.push(error);
    };
    threeThrowingChanges(makeGateRegistry({ onListenerThrew }), "one", "x");
    threeThrowingChanges(makeGateRegistry({ onListenerThrew }), "two", "y");
    expect(told).toEqual(["one", "two"]);
  });

  it("a registry whose listeners do not throw reports nothing", () => {
    const told: Array<unknown> = [];
    const gates = makeGateRegistry({ onListenerThrew: (error) => told.push(error) });
    gates.subscribe(() => undefined);
    writerOf(gates).register(instance("a", "Pending")).unregister();
    expect(told).toEqual([]);
  });

  it("with no reporter, warns once in development, in the exact words", () => {
    const lines = inEnvironment("development", () =>
      said(() => threeThrowingChanges(makeGateRegistry(), new TypeError("feed boom"), "second")),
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
      said(() => threeThrowingChanges(makeGateRegistry(), new Error("boom"), "second")),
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
    it(`a throwing onListenerThrew is named onListenerThrew in ${environment}, and the writes stand`, () => {
      const heard: Array<number> = [];
      const lines = inEnvironment(environment, () =>
        said(() => {
          const gates = makeGateRegistry({
            onListenerThrew: () => {
              throw new Error("boom");
            },
          });
          gates.subscribe(() => {
            throw new Error("listener");
          });
          gates.subscribe(() => {
            heard.push(gates.instances().length);
          });
          writerOf(gates).register(instance("a", "Pending"));
        }),
      );
      expect(lines).toEqual([threw("onListenerThrew", "Error: boom")]);
      expect(heard).toEqual([1]);
    });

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

describe("interleaving: applied in firing order, eventually consistent", () => {
  it("an update firing after the matching unregister stays a no-op", () => {
    const registry = makeGateRegistry();
    const handle = writerOf(registry).register(instance("a", "Pending"));
    handle.unregister();
    handle.update("Allowed");
    expect(registry.instances()).toEqual([]);
  });

  it("unregister still evicts after an update replaced the stored object (regression)", () => {
    // `update` stores a brand-new object, not a mutation of the registered one.
    // A cleanup that compared the stored object by reference would never evict.
    const registry = makeGateRegistry();
    const handle = writerOf(registry).register(instance("a", "Pending"));
    handle.update("Allowed");
    expect(registry.instances()).toEqual([instance("a", "Allowed")]);
    handle.unregister();
    expect(registry.instances()).toEqual([]);
  });

  it("unregister is idempotent", () => {
    const registry = makeGateRegistry();
    const first = writerOf(registry).register(instance("a", "Pending"));
    first.unregister();
    const second = writerOf(registry).register(instance("a", "Allowed"));
    first.unregister();
    expect(registry.instances()).toEqual([instance("a", "Allowed")]);
    second.unregister();
  });

  it("a stale handle's update after a same-id re-registration does not touch the new entry", () => {
    // The key is free again after an unregister, so the new registration reuses it:
    // the old handle's own `live` flag is the only thing keeping its update out.
    const registry = makeGateRegistry();
    const first = writerOf(registry).register(instance("a", "Pending"));
    first.unregister();
    writerOf(registry).register(instance("a", "Pending"));

    first.update("Allowed");

    expect(registry.instances()).toEqual([instance("a", "Pending")]);
  });

  it("re-registering an id after an unregister resurrects it cleanly", () => {
    const registry = makeGateRegistry();
    writerOf(registry).register(instance("a", "Pending")).unregister();
    writerOf(registry).register(instance("a", "Allowed"));
    expect(registry.instances()).toEqual([instance("a", "Allowed")]);
  });

  it("of two updates, the last wins", () => {
    const registry = makeGateRegistry();
    const handle = writerOf(registry).register(instance("a", "Pending"));
    handle.update("Allowed");
    handle.update("Denied");
    expect(registry.instances()).toHaveLength(1);
    expect(registry.instances()[0]?.state).toBe("Denied");
  });

  it("a stale handle's unregister after a newer same-id registration does not evict it", () => {
    // Under handles that race is a collision: both are listed, the newer under
    // a disambiguated id, and ending the older leaves only the newer.
    const registry = makeGateRegistry();
    const older = writerOf(registry).register(instance("a", "Pending"));
    writerOf(registry).register(instance("a", "Allowed"));
    expect(registry.instances().map((one) => one.id)).toEqual(["a", "a~1"]);

    older.unregister();

    expect(registry.instances()).toEqual([{ ...instance("a", "Allowed"), id: "a~1" }]);
  });
});

describe("scope and collisions", () => {
  it("two registries are independent", () => {
    const one = makeGateRegistry();
    const other = makeGateRegistry();
    writerOf(one).register(instance("a", "Allowed"));
    expect(one.instances()).toHaveLength(1);
    expect(other.instances()).toEqual([]);
  });

  it("disambiguates a colliding id and reports it once per id", () => {
    const reported: Array<string> = [];
    const registry = makeGateRegistry({ onIdCollision: (id) => reported.push(id) });
    const writer = writerOf(registry);
    writer.register(instance("x", "Allowed"));
    writer.register(instance("x", "Denied"));
    writer.register(instance("x", "Pending"));

    const ids = registry.instances().map((one) => one.id);
    expect(ids).toEqual(["x", "x~1", "x~2"]);
    expect(reported).toEqual(["x"]);
  });

  it("a registry built with no options warns once per colliding id in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const writer = writerOf(makeGateRegistry());
      writer.register(instance("x", "Allowed"));
      writer.register(instance("x", "Denied"));
      writer.register(instance("x", "Pending"));
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain("identifierPrefix");
    } finally {
      warn.mockRestore();
    }
  });

  it("says nothing in production unless onIdCollision is supplied", () => {
    const previous = process.env.NODE_ENV;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.NODE_ENV = "production";
    try {
      const silent = writerOf(makeGateRegistry());
      silent.register(instance("x", "Allowed"));
      silent.register(instance("x", "Denied"));
      expect(warn).not.toHaveBeenCalled();

      const reported: Array<string> = [];
      const loud = writerOf(makeGateRegistry({ onIdCollision: (id) => reported.push(id) }));
      loud.register(instance("y", "Allowed"));
      loud.register(instance("y", "Denied"));
      expect(reported).toEqual(["y"]);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = previous;
      warn.mockRestore();
    }
  });

  it("a disambiguated entry updates and unregisters under its own handle", () => {
    const registry = makeGateRegistry();
    const writer = writerOf(registry);
    writer.register(instance("x", "Allowed"));
    const second = writer.register(instance("x", "Pending"));
    second.update("Denied");
    expect(registry.instances().map((one) => one.state)).toEqual(["Allowed", "Denied"]);
    second.unregister();
    expect(registry.instances().map((one) => one.id)).toEqual(["x"]);
  });

  it("a hand-built registry has no writer", () => {
    const foreign = { instances: () => [], subscribe: () => () => {} };
    expect(gateWriterFor(foreign)).toBeUndefined();
  });

  it("a registry's writer is reachable by neither names nor symbols", () => {
    const registry = makeGateRegistry();
    expect(Object.getOwnPropertyNames(registry).sort()).toEqual(["instances", "subscribe"]);
    expect(Object.getOwnPropertySymbols(registry)).toEqual([]);
    expect(gateWriterFor({ ...registry })).toBeUndefined();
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

  it("a throwing onIdCollision on makeGateRegistry is named onIdCollision in development", () => {
    const run = collide("development", () => makeGateRegistry({ onIdCollision: boom }));
    saidOnly(run.lines, "onIdCollision");
    expect(run.ids).toEqual(["x", "x~1"]);
  });

  it("a throwing onIdCollision on makeGateRegistry is named onIdCollision in production", () => {
    const run = collide("production", () => makeGateRegistry({ onIdCollision: boom }));
    saidOnly(run.lines, "onIdCollision");
    expect(run.ids).toEqual(["x", "x~1"]);
  });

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

type Operation =
  | { readonly kind: "register"; readonly id: string; readonly state: GateRenderState }
  | { readonly kind: "update"; readonly slot: number; readonly state: GateRenderState }
  | { readonly kind: "unregister"; readonly slot: number };

const states: ReadonlyArray<GateRenderState> = [
  "Pending",
  "Rechecking",
  "Allowed",
  "Denied",
  "Failed",
];
const stateArbitrary = FastCheck.constantFrom(...states);
const operationArbitrary: FastCheck.Arbitrary<Operation> = FastCheck.oneof(
  FastCheck.record({
    kind: FastCheck.constant("register" as const),
    id: FastCheck.constantFrom("a", "b", "c"),
    state: stateArbitrary,
  }),
  FastCheck.record({
    kind: FastCheck.constant("update" as const),
    slot: FastCheck.nat(3),
    state: stateArbitrary,
  }),
  FastCheck.record({
    kind: FastCheck.constant("unregister" as const),
    slot: FastCheck.nat(3),
  }),
);

describe("against a reference model", () => {
  it("instances() equals the model's live handles, and ids stay pairwise distinct", () => {
    FastCheck.assert(
      FastCheck.property(FastCheck.array(operationArbitrary, { maxLength: 40 }), (operations) => {
        const registry = makeGateRegistry();
        const writer = writerOf(registry);
        // Every handle ever made, and the model's ordered list of live ones.
        const handles: Array<{ readonly unregister: () => void; readonly update: (s: GateRenderState) => void }> = [];
        const live: Array<{ handle: number; baseId: string; state: GateRenderState }> = [];

        for (const operation of operations) {
          if (operation.kind === "register") {
            handles.push(writer.register(instance(operation.id, operation.state)));
            live.push({ handle: handles.length - 1, baseId: operation.id, state: operation.state });
          } else {
            const target = handles[operation.slot];
            if (target === undefined) continue;
            const entry = live.find((one) => one.handle === operation.slot);
            if (operation.kind === "update") {
              target.update(operation.state);
              if (entry !== undefined) entry.state = operation.state;
            } else {
              target.unregister();
              const at = live.findIndex((one) => one.handle === operation.slot);
              if (at >= 0) live.splice(at, 1);
            }
          }

          const snapshot = registry.instances();
          expect(snapshot.map((one) => [one.id.split("~")[0], one.state])).toEqual(
            live.map((one) => [one.baseId, one.state]),
          );
          expect(new Set(snapshot.map((one) => one.id)).size).toBe(snapshot.length);
        }
      }),
    );
  });
});
