/**
 * Grouping live guards by the question they ask.
 *
 * The load-bearing property is that a group here is **exactly an atom** in
 * `@qadi/react`: the atom shares by `Equal.equals`, structural in Effect v4, and the group
 * by the policy's hash, which is the same for two structurally equal policies. If
 * they disagreed, the panel would claim two questions where the evaluator sees
 * one — which is the failure BEH-QD-217 was written to prevent, and this
 * increment preserves it rather than abandoning it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Option from "effect/Option";
import { GatePolicy, gateKeyOf, hasPermission, hasRole, permission } from "@qadi/core";
import type { GateInstance, GateState, Policy, Resource } from "@qadi/core";
import {
  GATE_STATES,
  displayOfGateState,
  gateGroups,
  instancesAsking,
  isLocatable,
  joinQuestions,
  locatableIds,
  AskedRead,
  RegistryRead,
} from "../../src/model/Gates.ts";
import type {
  AskedQuestionLike,
  GateGroup,
  GatesSnapshot,
  QuestionsSnapshot,
} from "../../src/model/Gates.ts";
import { displayOfNodeStatus, displayOfVerdict } from "../../src/model/Verdict.ts";
import { readPolicy, skewedState } from "../helpers.ts";

/** AGENTS.md §6 leaves no `!`, and an absent group is a failure worth naming. */
const only = (groups: ReadonlyArray<GateGroup>): GateGroup => {
  const first = groups[0];
  if (first === undefined) throw new Error("expected one group, got none");
  return first;
};

const isAdmin = hasRole("admin");

const instance = (
  fields: Omit<Partial<GateInstance>, "policy"> & { readonly id: string; readonly policy?: Policy },
): GateInstance => ({
  binding: "react",
  kind: "Can",
  state: "Allowed",
  decisionId: undefined,
  resource: undefined,
  element: undefined,
  ...fields,
  policy: GatePolicy.Body({ policy: fields.policy ?? readPolicy }),
});

describe("gateGroups", () => {
  it("groups two guards asking the same question", () => {
    const groups = gateGroups([instance({ id: "a" }), instance({ id: "b" })]);

    assert.strictEqual(groups.length, 1);
    assert.strictEqual(groups[0]?.instances.length, 2);
  });

  it("GROUPS A POLICY BUILT TWICE, because the key is the policy's reference identity", () => {
    // The property that makes a group an atom. Two separately constructed but
    // equal policies share one atom in `@qadi/react`; they must share one row
    // here, or the panel disagrees with the evaluator. The key is the policy's hash,
    // so a policy built twice is one key.
    const groups = gateGroups([
      instance({ id: "a", policy: hasPermission(permission("doc", "read")) }),
      instance({ id: "b", policy: hasPermission(permission("doc", "read")) }),
    ]);
    assert.strictEqual(groups.length, 1);
  });

  it("separates two different questions", () => {
    const groups = gateGroups([
      instance({ id: "a", policy: readPolicy }),
      instance({ id: "b", policy: isAdmin }),
    ]);
    assert.strictEqual(groups.length, 2);
  });

  it("separates the same policy with and without a resource", () => {
    // BEH-QD-217's surviving requirement: they are two questions.
    const groups = gateGroups([
      instance({ id: "a" }),
      instance({ id: "b", resource: { id: "invoice-42" } }),
    ]);
    assert.strictEqual(groups.length, 2);
  });

  it("separates two different resources", () => {
    const groups = gateGroups([
      instance({ id: "a", resource: { id: "one" } }),
      instance({ id: "b", resource: { id: "two" } }),
    ]);
    assert.strictEqual(groups.length, 2);
  });

  it("groups two equal resources built separately", () => {
    const groups = gateGroups([
      instance({ id: "a", resource: { id: "one" } }),
      instance({ id: "b", resource: { id: "one" } }),
    ]);
    assert.strictEqual(groups.length, 1);
  });

  it("keeps registration order, so rows do not jump", () => {
    const groups = gateGroups([
      instance({ id: "a", policy: isAdmin }),
      instance({ id: "b", policy: readPolicy }),
    ]);
    assert.deepStrictEqual(
      groups.map((group) => group.label),
      ["admin", "doc:read"],
    );
  });

  it("groups nothing from nothing", () => {
    assert.deepStrictEqual(gateGroups([]), []);
  });

  describe("counts", () => {
    it("reports only the states that occurred", () => {
      // The opposite call from `hydrationActivity`'s drop reasons, and
      // deliberately: there the closed set at zero is the reassurance, here a
      // row of zeros would be four fifths noise beside the instance list.
      const groups = gateGroups([
        instance({ id: "a", state: "Allowed" }),
        instance({ id: "b", state: "Allowed" }),
        instance({ id: "c", state: "Denied" }),
      ]);

      assert.deepStrictEqual(groups[0]?.counts, [
        { state: "Denied", count: 1 },
        { state: "Allowed", count: 2 },
      ]);
    });

    it("orders worst news first", () => {
      const orderedStates: ReadonlyArray<GateState> = ["Allowed", "Pending", "Rechecking", "Denied", "Failed"];
      // A reader opens this panel because something is missing.
      const groups = gateGroups(
        orderedStates.map((state, index) => instance({ id: String(index), state })),
      );
      assert.deepStrictEqual(
        groups[0]?.counts.map((count) => count.state),
        [...GATE_STATES],
      );
    });

    it("puts a state it does not know AFTER the ones it does", () => {
      // This package reads a structure it does not own. An unknown value is
      // shown as itself — a wrong label is visible, a missing row is not.
      const groups = gateGroups([
        skewedState(instance({ id: "a" }), "Somersault"),
        instance({ id: "b", state: "Failed" }),
      ]);
      assert.deepStrictEqual(
        groups[0]?.counts.map((count) => count.state),
        ["Failed", "Somersault"],
      );
    });
  });
});

describe("isLocatable", () => {
  it("is true for an instance carrying an element", () => {
    assert.isTrue(isLocatable(instance({ id: "a", element: {} })));
  });

  it("is false for a hook, which has no node of its own", () => {
    assert.isFalse(isLocatable(instance({ id: "a" })));
  });

  it("is false for a ref that was never attached", () => {
    // A ref holds `null`; the registry's type says absent. Both must read the
    // same way here or the panel offers a highlight that does nothing.
    // Core's type refuses `null` there, so a skewed registry's instance is built by intersection.
    assert.isFalse(isLocatable(Object.assign({}, instance({ id: "a" }), { element: null })));
  });
});

describe("locatableIds", () => {
  it("names only the instances the lens can point at", () => {
    const groups = gateGroups([
      instance({ id: "a", element: {} }),
      instance({ id: "b" }),
      instance({ id: "c", element: {} }),
    ]);
    assert.deepStrictEqual(locatableIds(only(groups).instances), ["a", "c"]);
  });

  it("counts them on the group, so a panel can say how many it cannot show", () => {
    const groups = gateGroups([instance({ id: "a", element: {} }), instance({ id: "b" })]);

    assert.strictEqual(groups[0]?.locatable, 1);
    assert.strictEqual(groups[0]?.instances.length, 2);
  });

  it("is empty where nothing can be pointed at", () => {
    const groups = gateGroups([instance({ id: "a", kind: "useCan" })]);
    // A caller must be able to tell "highlighted nothing" from "nothing to
    // highlight" — this is what makes that possible.
    assert.deepStrictEqual(locatableIds(only(groups).instances), []);
  });
});

/** The key an asked row joins by, as the join computes it. */
const keyOf = (policy: Policy, resource: Resource | undefined): string =>
  Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy }), resource));

describe("instancesAsking", () => {
  const groups = gateGroups([
    instance({ id: "a", policy: readPolicy }),
    instance({ id: "b", policy: readPolicy, resource: { id: "x" } }),
  ]);

  it("finds the guards asking one question", () => {
    assert.deepStrictEqual(
      instancesAsking(groups, keyOf(readPolicy, undefined)).map((one) => one.id),
      ["a"],
    );
  });

  it("distinguishes the resource-scoped question", () => {
    assert.deepStrictEqual(
      instancesAsking(groups, keyOf(readPolicy, { id: "x" })).map((one) => one.id),
      ["b"],
    );
  });

  it("is empty for a question nothing is mounted for", () => {
    // A real and common state, not an error: a component that asked and then
    // unmounted leaves its question behind in the atom layer.
    assert.deepStrictEqual(instancesAsking(groups, keyOf(isAdmin, undefined)), []);
  });
});

describe("displayOfGateState", () => {
  it("maps each of the five render states, a failure to Error and never to Deny", () => {
    assert.deepStrictEqual(
      ["Allowed", "Denied", "Failed", "Pending", "Rechecking"].map(displayOfGateState),
      ["Allow", "Deny", "Error", "Pending", "Rechecking"],
    );
  });

  it("calls a state this build does not know Unrecognised, not an answer", () => {
    assert.strictEqual(displayOfGateState("Suspended"), "Unrecognised");
    // A key every object inherits is still not a render state.
    assert.strictEqual(displayOfGateState("toString"), "Unrecognised");
    assert.strictEqual(displayOfGateState(""), "Unrecognised");
  });

  it("GATE_STATES lists exactly the mapped states, worst news first", () => {
    assert.deepStrictEqual([...GATE_STATES], ["Failed", "Denied", "Rechecking", "Pending", "Allowed"]);
    for (const state of GATE_STATES) {
      assert.notStrictEqual(displayOfGateState(state), "Unrecognised");
    }
  });
});

describe("displayOfNodeStatus and displayOfVerdict", () => {
  it("shows a node never resolved as not reached, never as a denial", () => {
    assert.deepStrictEqual(
      (["Allowed", "Denied", "NeverResolved"] as const).map(displayOfNodeStatus),
      ["Allow", "Deny", "NotReached"],
    );
  });

  it("shows each verdict as itself", () => {
    assert.deepStrictEqual(
      (["Allow", "Deny", "Error", "Unknown"] as const).map(displayOfVerdict),
      ["Allow", "Deny", "Error", "Unknown"],
    );
  });
});

describe("joinQuestions: the panel's rows, decided once", () => {
  const canWrite = hasPermission(permission("doc", "write"));

  /** The feed's snapshot from named parts, each defaulting to the empty case. */
  const feedWith = (parts: { readonly registry?: RegistryRead; readonly asked?: AskedRead } = {}): GatesSnapshot => ({
    registry: parts.registry ?? RegistryRead.Unwatched(),
    asked: parts.asked ?? AskedRead.Unhanded(),
  });

  /** The ids asking each question, row by row; `undefined` when the view is not `Rows`. */
  const askingIds = (snapshot: QuestionsSnapshot): ReadonlyArray<ReadonlyArray<string> | undefined> | undefined =>
    snapshot.questions._tag === "Rows"
      ? snapshot.questions.rows.map((row) => row.asking?.map((one) => one.id))
      : undefined;

  it("an absent registry is Absent, and its instances are one empty constant", () => {
    const first = joinQuestions(feedWith());
    const second = joinQuestions(feedWith());

    assert.strictEqual(first.gates._tag, "Absent");
    assert.deepStrictEqual(first.instances, []);
    assert.strictEqual(first.instances, second.instances);
  });

  it("an empty registry is Empty, not Absent, and its instances are that very array", () => {
    const none: ReadonlyArray<GateInstance> = [];
    const snapshot = joinQuestions(feedWith({ registry: RegistryRead.Read({ instances: none }) }));

    assert.strictEqual(snapshot.gates._tag, "Empty");
    assert.strictEqual(snapshot.instances, none);
  });

  it("a registry with guards is Listed, carrying the registry's own array", () => {
    const guards = [instance({ id: "a" }), instance({ id: "b", policy: isAdmin })];
    const snapshot = joinQuestions(feedWith({ registry: RegistryRead.Read({ instances: guards }) }));

    assert.strictEqual(snapshot.gates._tag, "Listed");
    assert.strictEqual(snapshot.instances, guards);
  });

  it("no question source handed reads Absent", () => {
    assert.strictEqual(joinQuestions(feedWith()).questions._tag, "Absent");
  });

  it("an empty list of questions is Empty", () => {
    assert.strictEqual(joinQuestions(feedWith({ asked: AskedRead.Read({ questions: [] }) })).questions._tag, "Empty");
  });

  it("pairs each question with the guards asking it, in registry order", () => {
    const questions: ReadonlyArray<AskedQuestionLike> = [
      { policy: readPolicy },
      { policy: isAdmin },
      { policy: readPolicy, resource: { id: "x" } },
      { policy: canWrite },
    ];
    const guards = [
      instance({ id: "a", policy: readPolicy }),
      // Built separately, equal by structure: the same question as `a`.
      instance({ id: "b", policy: hasPermission(permission("doc", "read")) }),
      // A state this build does not know is listed, not dropped.
      skewedState(instance({ id: "c", policy: isAdmin }), "Suspended"),
      instance({ id: "d", policy: readPolicy, resource: { id: "x" } }),
    ];

    const snapshot = joinQuestions(
      feedWith({ asked: AskedRead.Read({ questions }), registry: RegistryRead.Read({ instances: guards }) }),
    );

    assert.deepStrictEqual(askingIds(snapshot), [["a", "b"], ["c"], ["d"], []]);
    if (snapshot.questions._tag === "Rows") {
      assert.deepStrictEqual(
        snapshot.questions.rows.map((row) => row.question),
        questions,
      );
    }
  });

  it("a question with no registry is a row asked by nobody", () => {
    const snapshot = joinQuestions(feedWith({ asked: AskedRead.Read({ questions: [{ policy: readPolicy }] }) }));

    assert.deepStrictEqual(askingIds(snapshot), [[]]);
  });

  it("a registry that could not be read is Failed with its reason, lists no guard and makes no claim in any row", () => {
    const snapshot = joinQuestions(
      feedWith({
        asked: AskedRead.Read({ questions: [{ policy: readPolicy }] }),
        registry: RegistryRead.Failed({ reason: "boom" }),
      }),
    );

    assert.strictEqual(snapshot.gates._tag, "Failed");
    if (snapshot.gates._tag === "Failed") assert.strictEqual(snapshot.gates.reason, "boom");
    assert.deepStrictEqual(snapshot.instances, []);
    assert.deepStrictEqual(askingIds(snapshot), [undefined]);
  });

  it("a failed registry read forged to carry guards still lists none and makes no claim in any row", () => {
    const guards = [instance({ id: "a" })];
    // Not a fresh literal, so the extra field is past the compile-time check that refuses it there.
    const forged = { reason: "boom", instances: guards };
    const registry = RegistryRead.Failed(forged);

    assert.deepStrictEqual(Object.keys(registry).includes("instances"), true);

    const snapshot = joinQuestions(feedWith({ asked: AskedRead.Read({ questions: [{ policy: readPolicy }] }), registry }));

    assert.strictEqual(snapshot.gates._tag, "Failed");
    if (snapshot.gates._tag === "Failed") assert.strictEqual(snapshot.gates.reason, "boom");
    assert.deepStrictEqual(snapshot.instances, []);
    assert.deepStrictEqual(askingIds(snapshot), [undefined]);
  });

  it("a failed registry read leaves the questions view alone", () => {
    const registry = RegistryRead.Failed({ reason: "boom" });

    assert.strictEqual(joinQuestions(feedWith({ registry })).questions._tag, "Absent");
    assert.strictEqual(joinQuestions(feedWith({ registry, asked: AskedRead.Read({ questions: [] }) })).questions._tag, "Empty");
  });

  it("a failed read of the question source is stated with its reason", () => {
    const snapshot = joinQuestions(feedWith({ asked: AskedRead.Failed({ reason: "boom" }) }));

    assert.strictEqual(snapshot.questions._tag, "Failed");
    if (snapshot.questions._tag === "Failed") assert.strictEqual(snapshot.questions.reason, "boom");
  });

  it("the two failures are independent", () => {
    const guards = [instance({ id: "a" })];
    const onlyQuestions = joinQuestions(
      feedWith({
        registry: RegistryRead.Read({ instances: guards }),
        asked: AskedRead.Failed({ reason: "no questions" }),
      }),
    );

    assert.strictEqual(onlyQuestions.gates._tag, "Listed");
    assert.strictEqual(onlyQuestions.instances, guards);
    assert.strictEqual(onlyQuestions.questions._tag, "Failed");

    const onlyRegistry = joinQuestions(feedWith({ registry: RegistryRead.Failed({ reason: "no registry" }) }));

    assert.strictEqual(onlyRegistry.gates._tag, "Failed");
    if (onlyRegistry.gates._tag === "Failed") assert.strictEqual(onlyRegistry.gates.reason, "no registry");
    assert.strictEqual(onlyRegistry.questions._tag, "Absent");
    assert.deepStrictEqual(onlyRegistry.instances, []);

    const both = joinQuestions(
      feedWith({
        registry: RegistryRead.Failed({ reason: "no registry" }),
        asked: AskedRead.Failed({ reason: "no questions" }),
      }),
    );

    assert.strictEqual(both.gates._tag, "Failed");
    if (both.gates._tag === "Failed") assert.strictEqual(both.gates.reason, "no registry");
    assert.strictEqual(both.questions._tag, "Failed");
    if (both.questions._tag === "Failed") assert.strictEqual(both.questions.reason, "no questions");
    assert.deepStrictEqual(both.instances, []);
  });
});
