/**
 * The dock joins guards by core's key (DVMOD-05, ADR-QD-239): the policy's reference identity
 * joined with the resource's canonical key, so a react guard holding a body and an Effect UI
 * gate holding only a reference are one question.
 *
 * The tracer runs through the dock model's questions store, the one place a join is read from.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { definePolicies, GatePolicy } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { dockModelOf } from "../builtFeeds.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { guard, readPolicy } from "../helpers.ts";

const catalogue = definePolicies({ canRead: readPolicy });

/** An Effect UI gate: the reference its prop names, never the body. */
const refGuard = (id: string, resource?: GateInstance["resource"]): GateInstance => ({
  ...guard(id, readPolicy, { resource }),
  binding: "effect-ui",
  policy: GatePolicy.Ref({ ref: catalogue.ref("canRead") }),
});

describe("the dock joins guards by the policy's key (DVMOD-05)", () => {
  it.effect("a body guard and a ref instance on one question are one group joining one asked row", () =>
    Effect.gen(function* () {
      const registry = makeGateRegistryDouble([guard("body", readPolicy), refGuard("ref")]);
      const model = yield* dockModelOf({
        gates: registry.registry,
        reading: { questions: [{ policy: readPolicy }] },
      });

      const snapshot = model.questions.getSnapshot();

      assert.strictEqual(snapshot.groups.length, 1);
      assert.deepStrictEqual(snapshot.groups[0]?.instances.map((one) => one.id), ["body", "ref"]);
      assert.strictEqual(snapshot.questions._tag, "Rows");
      const rows = snapshot.questions._tag === "Rows" ? snapshot.questions.rows : [];
      assert.deepStrictEqual(rows[0]?.asking?.map((one) => one.id), ["body", "ref"]);
    }));
});
