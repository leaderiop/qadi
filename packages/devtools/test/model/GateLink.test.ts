/**
 * A gate's link to the decision it renders, and the top of that decision's explanation
 * (DVISL-07, ADR-QD-243): one gate registered with the id of its decision, joined to the
 * timeline entry that holds it, with the first level of its explanation worded in the model.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Option from "effect/Option";
import { Decided, GatePolicy, allOf, definePolicies, gateKeyOf, hasCustom, hasPermission, permission } from "@qadi/core";
import type { GateInstance, GateState } from "@qadi/core";
import {
  GateDecisionLink,
  explanationTopOf,
  gateDecisionLink,
  gateLinkReason,
  redecidedGates,
} from "../../src/model/GateLink.ts";
import { emptyTimeline, entryKey, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { allow, allowTrace, decisionRecord, failedRecord, guard, obligationRecord, readPolicy, skewedState } from "../helpers.ts";

const write = permission("doc", "write");
const both = allOf([readPolicy, hasPermission(write)]);

/** A guard that rendered the decision with this evaluation id. */
const rendering = (decisionId: string): GateInstance => ({ ...guard("g", both), decisionId });

const decided = (evaluationId: string) =>
  decisionRecord({
    evaluationId,
    policy: both,
    outcome: new Decided({
      decision: allow({
        evaluationId,
        trace: { policyTag: "AllOf", allowed: true, children: [allowTrace, allowTrace], obligations: [] },
      }),
    }),
  });

const entryOf = (entries: ReadonlyArray<TimelineEntry>, evaluationId: string): TimelineEntry => {
  const entry = entries.find((candidate) => candidate.evaluationId === evaluationId);
  if (entry === undefined) return assert.fail(`no entry for ${evaluationId}`);
  return entry;
};

describe("a registered gate, end to end (DVISL-07, ADR-QD-243)", () => {
  it("links the guard that rendered decision e-1 to the timeline entry the log gave e-1, and words the top of its explanation", () => {
    const timeline = ingestAll(emptyTimeline(), [decided("e-0"), decided("e-1")]);
    const entry = entryOf(timeline.entries, "e-1");

    assert.deepStrictEqual(
      gateDecisionLink(rendering("e-1"), timeline),
      GateDecisionLink.Linked({ evaluationId: "e-1", entryKey: entryKey(entry) }),
    );
    assert.deepStrictEqual(explanationTopOf(entry), {
      lines: ["Allowed: doc:read (permission)", "Allowed: doc:write (permission)"],
      more: 0,
    });
  });
});

describe("a gate's link, whatever it holds (DVISL-07, ADR-QD-243)", () => {
  const timeline = ingestAll(emptyTimeline(), [decided("e-1"), obligationRecord({ evaluationId: "ghost" })]);
  const withState = (state: GateState): GateInstance => ({ ...guard("g", both, { state }), decisionId: undefined });

  it("an id the log lacks is NotInLog, and so is one only an orphan carries", () => {
    assert.deepStrictEqual(gateDecisionLink(rendering("e-9"), timeline), GateDecisionLink.NotInLog({ evaluationId: "e-9" }));
    assert.deepStrictEqual(
      gateDecisionLink(rendering("ghost"), timeline),
      GateDecisionLink.NotInLog({ evaluationId: "ghost" }),
    );
  });

  it("no id reads the gate's state: pending, re-checking and failed each say so", () => {
    assert.strictEqual(gateDecisionLink(withState("Pending"), timeline)._tag, "Pending");
    assert.strictEqual(gateDecisionLink(withState("Rechecking"), timeline)._tag, "Rechecking");
    assert.strictEqual(gateDecisionLink(withState("Failed"), timeline)._tag, "Failed");
  });

  it("a settled or unrecognised state with no id is Unreported, never a seed or a pending", () => {
    assert.strictEqual(gateDecisionLink(withState("Allowed"), timeline)._tag, "Unreported");
    assert.strictEqual(gateDecisionLink(withState("Denied"), timeline)._tag, "Unreported");
    assert.strictEqual(gateDecisionLink(skewedState(withState("Allowed"), "Newer"), timeline)._tag, "Unreported");
  });

  it("an id wins over the state, even a failed one", () => {
    const failedWithId: GateInstance = { ...withState("Failed"), decisionId: "e-1" };
    assert.strictEqual(gateDecisionLink(failedWithId, timeline)._tag, "Linked");
  });

  it("each case states its reason, and Linked states none", () => {
    assert.deepStrictEqual(
      [
        GateDecisionLink.Linked({ evaluationId: "e", entryKey: "k" }),
        GateDecisionLink.NotInLog({ evaluationId: "e" }),
        GateDecisionLink.Pending(),
        GateDecisionLink.Rechecking(),
        GateDecisionLink.Failed(),
        GateDecisionLink.Unreported(),
      ].map(gateLinkReason),
      [
        undefined,
        "not in this log: evicted or not yet arrived",
        "waiting for its first decision",
        "re-checking",
        "failed",
        "this gate reported no decision id",
      ],
    );
  });
});

describe("the top of an explanation (DVISL-07)", () => {
  const nodes = (n: number) => Array.from({ length: n }, (_, index) => hasPermission(permission("doc", `p${index}`)));
  const decisionOf = (n: number) =>
    ingestAll(emptyTimeline(), [
      decisionRecord({
        evaluationId: "e",
        policy: allOf(nodes(n)),
        outcome: new Decided({
          decision: allow({
            evaluationId: "e",
            trace: { policyTag: "AllOf", allowed: true, children: nodes(n).map(() => allowTrace), obligations: [] },
          }),
        }),
      }),
    ]).entries[0];

  it("answers at most three lines and the count of the rest", () => {
    const entry = decisionOf(5);
    if (entry === undefined) return assert.fail("no entry");
    const top = explanationTopOf(entry);
    assert.strictEqual(top.lines.length, 3);
    assert.strictEqual(top.more, 2);
  });

  it("answers nothing for an orphan and for a failed evaluation, never an empty tree", () => {
    const { entries } = ingestAll(emptyTimeline(), [obligationRecord({ evaluationId: "o" }), failedRecord({ evaluationId: "f" })]);
    assert.strictEqual(entries.length, 2);
    for (const entry of entries) assert.deepStrictEqual(explanationTopOf(entry), { lines: [], more: 0 });
  });
});

describe("the flash fold, by example (DVISL-07, ADR-QD-243)", () => {
  // Each gate asks of its own resource: the memory is held by the gate's key (WR-60), and one policy on
  // one resource is one key.
  const holding = (id: string, decisionId: string | undefined): GateInstance => ({
    ...guard(id, both, { resource: { gate: id } }),
    decisionId,
  });

  it("a same-verdict re-decision flashes", () => {
    const first = redecidedGates(new Map(), [holding("g", "e-1")]);
    assert.deepStrictEqual([...first.flashed], []);
    const second = redecidedGates(first.last, [holding("g", "e-2")]);
    assert.deepStrictEqual([...second.flashed], ["g"]);
  });

  it("a first decision does not flash", () => {
    assert.deepStrictEqual([...redecidedGates(new Map(), [holding("g", "e-1")]).flashed], []);
  });

  it("an undefined interlude between two ids flashes on the second id only", () => {
    const one = redecidedGates(new Map(), [holding("g", "e-1")]);
    const rechecking = redecidedGates(one.last, [holding("g", undefined)]);
    assert.deepStrictEqual([...rechecking.flashed], []);
    assert.deepStrictEqual([...rechecking.last.values()].map((held) => [...held]), [["e-1"]]);
    const two = redecidedGates(rechecking.last, [holding("g", "e-2")]);
    assert.deepStrictEqual([...two.flashed], ["g"]);
  });

  it("the same instances read twice flash nothing the second time", () => {
    const instances = [holding("a", "e-2"), holding("b", "e-5")];
    const once = redecidedGates(redecidedGates(new Map(), [holding("a", "e-1")]).last, instances);
    assert.deepStrictEqual([...once.flashed], ["a"]);
    assert.deepStrictEqual([...redecidedGates(once.last, instances).flashed], []);
  });

  it("a gate that left is forgotten, so a gate returning with the same id as before does not flash", () => {
    const gone = redecidedGates(redecidedGates(new Map(), [holding("g", "e-1")]).last, []);
    assert.strictEqual(gone.last.size, 0);
    assert.deepStrictEqual([...redecidedGates(gone.last, [holding("g", "e-1")]).flashed], []);
  });
});

describe("the flash fold joins a gate by its stable key (WR-60, ADR-QD-240, ADR-QD-243)", () => {
  const catalogue = definePolicies({ canRead: readPolicy });
  // An Effect UI gate re-registers under a new instance id each time its decision changes.
  const effectUi = (id: string, decisionId: string | undefined): GateInstance => ({
    ...guard(id, readPolicy),
    binding: "effect-ui",
    policy: GatePolicy.Ref({ ref: catalogue.ref("canRead") }),
    decisionId,
  });

  it("an Effect UI gate re-registered with a new decision id under a new instance id flashes, as the new instance", () => {
    const first = redecidedGates(new Map(), [effectUi("qadi-effect-ui-gate-1", "e-1")]);
    const second = redecidedGates(first.last, [effectUi("qadi-effect-ui-gate-2", "e-2")]);
    assert.deepStrictEqual([...second.flashed], ["qadi-effect-ui-gate-2"]);
  });

  it("an Effect UI gate re-registered with the same decision id does not flash", () => {
    const first = redecidedGates(new Map(), [effectUi("qadi-effect-ui-gate-1", "e-1")]);
    const second = redecidedGates(first.last, [effectUi("qadi-effect-ui-gate-2", "e-1")]);
    assert.deepStrictEqual([...second.flashed], []);
  });

  it("two guards on one question holding different ids flash nothing on a re-read", () => {
    const instances = [{ ...guard("a", readPolicy), decisionId: "e-1" }, { ...guard("b", readPolicy), decisionId: "e-2" }];
    const once = redecidedGates(new Map(), instances);
    assert.deepStrictEqual([...redecidedGates(once.last, instances).flashed], []);
  });

  it("an unkeyable gate is held by its instance id", () => {
    const custom = hasCustom("fn", { run: () => true });
    const unkeyable = (id: string, decisionId: string): GateInstance => ({
      ...guard(id, custom),
      policy: GatePolicy.Ref({ ref: definePolicies({ fn: custom }).ref("fn") }),
      decisionId,
    });
    assert.isTrue(Option.isNone(gateKeyOf(unkeyable("g", "e-1").policy, undefined)));
    const first = redecidedGates(new Map(), [unkeyable("g", "e-1")]);
    assert.deepStrictEqual([...redecidedGates(first.last, [unkeyable("g", "e-2")]).flashed], ["g"]);
    assert.deepStrictEqual([...redecidedGates(first.last, [unkeyable("h", "e-2")]).flashed], []);
  });
});
