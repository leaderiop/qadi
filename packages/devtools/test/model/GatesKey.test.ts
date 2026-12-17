/**
 * The dock joins guards by core's key (DVMOD-05, ADR-QD-239): the policy's reference identity
 * joined with the resource's canonical key, so a react guard holding a body and an Effect UI
 * gate holding only a reference are one question.
 *
 * The tracer runs through the dock model's questions store, the one place a join is read from.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import { definePolicies, GatePolicy, gateKeyOf, hasPermission, permission, policyHashOf } from "@qadi/core";
import type { GateInstance, Policy } from "@qadi/core";
import { dockModelOf } from "../builtFeeds.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { guard, readPolicy } from "../helpers.ts";
import { policyLabel } from "../../src/model/Catalogue.ts";
import { gateGroups, joinQuestions, AskedRead, RegistryRead } from "../../src/model/Gates.ts";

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

/** A resource `canonicalKey` refuses: a function has no canonical text. */
const unkeyableResource = { id: "x", cleanup: () => undefined };

describe("a guard with no key stands alone (DVMOD-05)", () => {
  it("is a group of its own with key none, and is never merged with another unknown", () => {
    const groups = gateGroups([
      guard("a", readPolicy, { resource: unkeyableResource }),
      guard("b", readPolicy, { resource: unkeyableResource }),
      guard("c", readPolicy),
    ]);

    assert.deepStrictEqual(
      groups.map((group) => [group.instances.map((one) => one.id), Option.isSome(group.key)]),
      [[["a"], false], [["b"], false], [["c"], true]],
    );
  });

  it("joins no asked row, even one asked on the same unkeyable resource", () => {
    const snapshot = joinQuestions({
      registry: RegistryRead.Read({ instances: [guard("a", readPolicy, { resource: unkeyableResource })] }),
      asked: AskedRead.Read({ questions: [{ policy: readPolicy, resource: unkeyableResource }] }),
    });

    assert.isTrue(Option.isNone(gateKeyOf(GatePolicy.Body({ policy: readPolicy }), unkeyableResource)));
    assert.deepStrictEqual(
      snapshot.questions._tag === "Rows" ? snapshot.questions.rows.map((row) => row.asking) : undefined,
      [[]],
    );
  });
});

// Two policies whose hashes agree, found by a one-off search over `hasPermission("doc", "p-<n>")`
// for n up to 1.2 million and pinned as literals: a 32-bit hash collides by chance, and the
// group has to say so.
const collidingA: Policy = hasPermission(permission("doc", "p-59829"));
const collidingB: Policy = hasPermission(permission("doc", "p-1204976"));

describe("a hash collision is flagged and never merged silently (DVMOD-05)", () => {
  it("the pinned pair are two policies with one hash", () => {
    assert.isFalse(Equal.equals(collidingA, collidingB));
    assert.deepStrictEqual(policyHashOf(collidingA), policyHashOf(collidingB));
    assert.isTrue(Option.isSome(policyHashOf(collidingA)));
  });

  it("two Body guards on the pair are one group flagged collided", () => {
    const groups = gateGroups([guard("a", collidingA), guard("b", collidingB)]);

    assert.deepStrictEqual(groups.map((group) => [group.instances.length, group.collided]), [[2, true]]);
  });

  it("two guards on structurally equal policies are not flagged", () => {
    const groups = gateGroups([
      guard("a", hasPermission(permission("doc", "read"))),
      guard("b", hasPermission(permission("doc", "read"))),
    ]);

    assert.deepStrictEqual(groups.map((group) => group.collided), [false]);
  });

  it("a Ref member is not checked against a body", () => {
    const groups = gateGroups([guard("a", readPolicy), refGuard("b")]);

    assert.deepStrictEqual(groups.map((group) => [group.instances.length, group.collided]), [[2, false]]);
  });
});

describe("a group's label (DVMOD-05)", () => {
  const declared = { canRead: readPolicy };

  it("a Ref group is the ref's name", () => {
    assert.strictEqual(gateGroups([refGuard("a")])[0]?.label, "canRead");
  });

  it("a Body group is the declared name when the catalogue names exactly one", () => {
    assert.strictEqual(gateGroups([guard("a", readPolicy)], declared)[0]?.label, "canRead");
  });

  it("a Body group is its own label when no name is declared, or two names declare it", () => {
    const two = { canRead: readPolicy, mayRead: hasPermission(permission("doc", "read")) };

    assert.strictEqual(gateGroups([guard("a", readPolicy)])[0]?.label, policyLabel(readPolicy));
    assert.strictEqual(gateGroups([guard("a", readPolicy)], {})[0]?.label, policyLabel(readPolicy));
    assert.strictEqual(gateGroups([guard("a", readPolicy)], two)[0]?.label, policyLabel(readPolicy));
  });

  it.effect("the dock's catalogue reaches the label, and a catalogue that moves relabels the group", () =>
    Effect.gen(function* () {
      const registry = makeGateRegistryDouble([guard("a", readPolicy)]);
      const model = yield* dockModelOf({ gates: registry.registry, catalogue: { policies: declared } });
      const labels = () => model.questions.getSnapshot().groups.map((group) => group.label);

      assert.deepStrictEqual(labels(), ["canRead"]);

      model.configure({ gates: registry.registry, catalogue: { policies: { renamed: readPolicy } } });
      assert.deepStrictEqual(labels(), ["renamed"]);

      model.configure({ gates: registry.registry });
      assert.deepStrictEqual(labels(), [policyLabel(readPolicy)]);
    }));
});
