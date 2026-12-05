/**
 * The gate registry contract in core: one registry written by two bindings, read back,
 * and joined by key (DVMOD-05, ADR-QD-239).
 *
 * The store's own behaviours are in `GateRegistry.store.test.ts`.
 */
import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { GatePolicy, gateKeyOf, gateWriterFor, makeGateRegistry } from "../src/index.ts";
import type { GateInstance } from "../src/index.ts";
import { hasRole } from "../src/Policy.ts";
import { definePolicies } from "../src/PolicyCatalog.ts";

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
      element: undefined,
    };
    const ref: GateInstance = {
      id: "e1",
      binding: "effect-ui",
      kind: "Cannot",
      policy: GatePolicy.Ref({ ref: catalog.ref("admin") }),
      resource,
      state: "Allowed",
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
