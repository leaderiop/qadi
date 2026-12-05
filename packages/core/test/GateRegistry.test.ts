/**
 * The gate registry contract in core: one registry written by two bindings, read back,
 * and joined by key (DVMOD-05, ADR-QD-239).
 *
 * The store's own behaviours are in `GateRegistry.store.test.ts`.
 */
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { describe, expect, it, vi } from "vitest";
import { GatePolicy, gateKeyOf, gateWriterFor, makeGateRegistry } from "../src/index.ts";
import type { GateInstance } from "../src/index.ts";
import { hasCustom, hasRole } from "../src/Policy.ts";
import { definePolicies, policyHashOf } from "../src/PolicyCatalog.ts";
import { canonicalKey } from "../src/PortKey.ts";

const admin = hasRole("admin");
const catalog = definePolicies({ admin });
const resource = { id: "doc-1", owner: "ada" };

const writerOf = (registry: object) => {
  const writer = gateWriterFor(registry);
  if (writer === undefined) throw new Error("registry has no writer");
  return writer;
};

describe("one registry, two bindings (DVMOD-05)", () => {
  it("lists a react body and an effect-ui ref in registration order, and joins them by key", () => {
    const registry = makeGateRegistry();
    const writer = writerOf(registry);
    const body: GateInstance = {
      id: "r1",
      binding: "react",
      kind: "Can",
      policy: GatePolicy.Body({ policy: admin }),
      resource,
      state: "Pending",
      decisionId: undefined,
      element: undefined,
    };
    const ref: GateInstance = {
      id: "e1",
      binding: "effect-ui",
      kind: "Cannot",
      policy: GatePolicy.Ref({ ref: catalog.ref("admin") }),
      resource,
      state: "Allowed",
      decisionId: undefined,
      element: undefined,
    };
    writer.register(body);
    writer.register(ref);

    expect(registry.instances()).toEqual([body, ref]);
    const keys = registry.instances().map((one) => gateKeyOf(one.policy, one.resource));
    expect(Option.isSome(keys[0] ?? Option.none())).toBe(true);
    expect(keys[0]).toEqual(keys[1]);
  });

  it("answers no writer for a hand-built registry", () => {
    expect(gateWriterFor({ instances: () => [], subscribe: () => () => {} })).toBeUndefined();
  });
});

describe("the writer is reachable only through gateWriterFor (ADR-QD-239)", () => {
  it("answers no writer for any object that is not a registry makeGateRegistry built", () => {
    const registry = makeGateRegistry();
    expect(gateWriterFor({})).toBeUndefined();
    expect(gateWriterFor([])).toBeUndefined();
    expect(gateWriterFor(() => undefined)).toBeUndefined();
    expect(gateWriterFor({ ...registry })).toBeUndefined();
    expect(gateWriterFor(registry)).toBeDefined();
  });
});

describe("gateKeyOf joins a body and a reference by the policy's identity (ADR-QD-239)", () => {
  // No default for the resource: an absent one is a case under test, and a default would swallow it.
  const key = (policy: GatePolicy, at: Readonly<Record<string, unknown>> | undefined) =>
    gateKeyOf(policy, at);
  const body = (policy = admin) => GatePolicy.Body({ policy });
  const ref = () => GatePolicy.Ref({ ref: catalog.ref("admin") });

  it("gives a body and its own name#hash reference one key", () => {
    expect(Option.isSome(key(body(), resource))).toBe(true);
    expect(key(body(), resource)).toEqual(key(ref(), resource));
  });

  it("states the key as the policy's hash, a colon and the resource's canonical key", () => {
    const hash = Option.getOrThrow(policyHashOf(admin));
    const part = Result.getOrThrow(canonicalKey(resource));
    expect(key(body(), resource)).toEqual(Option.some(`${hash}:${part}`));
    expect(key(body(), undefined)).toEqual(Option.some(`${hash}:`));
  });

  it("gives two structurally equal policies built separately one key", () => {
    expect(key(body(hasRole("admin")), resource)).toEqual(key(body(hasRole("admin")), resource));
  });

  it("gives a different policy, and a different resource, a different key", () => {
    expect(key(body(hasRole("editor")), resource)).not.toEqual(key(body(), resource));
    expect(key(body(), { id: "doc-2" })).not.toEqual(key(body(), resource));
  });

  it("tells an absent resource from an empty one", () => {
    expect(key(body(), undefined)).not.toEqual(key(body(), {}));
  });

  it("never answers the empty string for a resource's canonical key", () => {
    FastCheck.assert(
      FastCheck.property(FastCheck.object(), (value) => {
        const canonical = canonicalKey(value);
        return Result.isFailure(canonical) || canonical.success !== "";
      }),
    );
  });

  it("answers none for a #00000000 reference and for a body no key can name", () => {
    const fn = hasCustom("fn", { run: () => true });
    const unkeyable = definePolicies({ fn });
    expect(key(GatePolicy.Ref({ ref: unkeyable.ref("fn") }), resource)).toEqual(Option.none());
    expect(key(body(fn), resource)).toEqual(Option.none());
  });

  it("answers none for a resource canonicalKey refuses, and never a shared fallback key", () => {
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    expect(key(body(), { run: () => true })).toEqual(Option.none());
    expect(key(body(), cyclic)).toEqual(Option.none());
  });
});

describe("a supplied reporter that throws is contained (ADR-QD-239)", () => {
  const boom = (): never => {
    throw new Error("boom");
  };
  const gate = (id: string): GateInstance => ({
    id,
    binding: "react",
    kind: "Can",
    policy: GatePolicy.Body({ policy: admin }),
    resource: undefined,
    state: "Pending",
    decisionId: undefined,
    element: undefined,
  });

  it("leaves register, update and unregister not throwing, and the writes standing", () => {
    const registry = makeGateRegistry({ onIdCollision: boom, onListenerThrew: boom });
    registry.subscribe(boom);
    const writer = writerOf(registry);
    const first = writer.register(gate("x"));
    const second = writer.register(gate("x"));
    expect(registry.instances().map((one) => one.id)).toEqual(["x", "x~1"]);
    expect(() => second.update("Allowed", undefined)).not.toThrow();
    expect(registry.instances().map((one) => one.state)).toEqual(["Pending", "Allowed"]);
    expect(() => first.unregister()).not.toThrow();
    expect(() => second.unregister()).not.toThrow();
    expect(registry.instances()).toEqual([]);
  });

  it("reports nothing by default, whatever collides or throws", () => {
    const said = [vi.spyOn(console, "warn"), vi.spyOn(console, "error"), vi.spyOn(console, "log")];
    try {
      const registry = makeGateRegistry();
      registry.subscribe(boom);
      const writer = writerOf(registry);
      writer.register(gate("x"));
      writer.register(gate("x"));
      expect(said.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0]);
    } finally {
      for (const spy of said) spy.mockRestore();
    }
  });
});
