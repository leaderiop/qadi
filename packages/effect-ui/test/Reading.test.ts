/**
 * The readers as pure functions (BEH-QD-893): `gate`'s table over every outcome and every arm
 * present or absent, a waiting seed read for its own key and for another, an unknown subject, and
 * the visibility readers. Results are built by hand, so each row names the exact shape it reads.
 */
import { assert, describe, it } from "@effect/vitest";
import { DecisionUnavailable, SubjectKey, obligation } from "@qadi/core";
import type { ClientDecision, DecisionResult } from "@qadi/core";
import { makeSeededAllow, makeSeededDeny, subjectState } from "@qadi/testing";
import * as Cause from "effect/Cause";
import * as Option from "effect/Option";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { gate, isAllowed, isVisible, visibleOf } from "../src/Reading.ts";
import type { GateArms } from "../src/Reading.ts";

const keyA = SubjectKey.make(`alice#${"A".repeat(43)}`);
const keyB = SubjectKey.make(`bob#${"B".repeat(43)}`);
const stateA = subjectState({ key: keyA });
const stateB = subjectState({ key: keyB });

const unavailable = new DecisionUnavailable({ reason: "Evaluation" });

type Result = DecisionResult<DecisionUnavailable>;
const settled = (decision: ClientDecision): Result => AsyncResult.success(decision);
const rechecking = (decision: ClientDecision): Result => AsyncResult.success(decision, { waiting: true });

/** An allow seed for subject A, with the obligations given. */
const allowFor = (obligations: ReadonlyArray<ReturnType<typeof obligation>> = [], visibleFields?: ReadonlyArray<string>) =>
  makeSeededAllow({ subjectKey: keyA, obligations, ...(visibleFields === undefined ? {} : { visibleFields }) });

type ArmName = "denied" | "obligated" | "pending" | "failed";

/** Every optional arm named renders its own name; `allowed` always does. */
const armsNamed = (names: ReadonlyArray<ArmName>): GateArms<string> => ({
  allowed: () => "allowed",
  ...(names.includes("denied") ? { denied: () => "denied" } : {}),
  ...(names.includes("obligated") ? { obligated: () => "obligated" } : {}),
  ...(names.includes("pending") ? { pending: () => "pending" } : {}),
  ...(names.includes("failed") ? { failed: () => "failed" } : {}),
});

const EVERY: ReadonlyArray<ArmName> = ["denied", "obligated", "pending", "failed"];

/** One outcome, and what `gate` renders for each set of optional arms present (every other set renders nothing). */
interface Row {
  readonly outcome: string;
  readonly result: Result;
  readonly renders: ReadonlyArray<readonly [ReadonlyArray<ArmName>, string | undefined]>;
}

const rows: ReadonlyArray<Row> = [
  {
    outcome: "Pending (a first ask)",
    result: AsyncResult.initial(true),
    renders: [[["pending"], "pending"], [EVERY.filter((n) => n !== "pending"), undefined], [[], undefined]],
  },
  {
    outcome: "Rechecking (a failure being asked again)",
    result: AsyncResult.fail(unavailable, { waiting: true }),
    renders: [[["pending"], "pending"], [EVERY.filter((n) => n !== "pending"), undefined], [[], undefined]],
  },
  {
    outcome: "Allowed",
    result: settled(allowFor()),
    renders: [[[], "allowed"], [EVERY, "allowed"], [["denied"], "allowed"]],
  },
  {
    outcome: "Allowed with only advisory obligations",
    result: settled(allowFor([obligation("note", {}, { advisory: true })])),
    renders: [[[], "allowed"], [EVERY, "allowed"]],
  },
  {
    outcome: "Allowed with a binding obligation",
    result: settled(allowFor([obligation("audit")])),
    renders: [
      [["obligated"], "obligated"],
      [["obligated", "denied"], "obligated"],
      [["denied"], "denied"],
      [["pending", "failed"], undefined],
      [[], undefined],
    ],
  },
  {
    outcome: "Allowed with an advisory and a binding obligation",
    result: settled(allowFor([obligation("note", {}, { advisory: true }), obligation("audit")])),
    renders: [[["obligated"], "obligated"], [["denied"], "denied"], [[], undefined]],
  },
  {
    outcome: "Denied",
    result: settled(makeSeededDeny({ subjectKey: keyA })),
    renders: [
      [["denied"], "denied"],
      [["denied", "obligated", "pending", "failed"], "denied"],
      [["obligated", "pending", "failed"], undefined],
      [[], undefined],
    ],
  },
  {
    outcome: "Failed",
    result: AsyncResult.fail(unavailable),
    renders: [
      [["failed"], "failed"],
      [["failed", "denied"], "failed"],
      [["denied"], "denied"],
      [["obligated", "pending"], undefined],
      [[], undefined],
    ],
  },
];

describe("gate: every outcome against every arm present and absent", () => {
  for (const row of rows) {
    for (const [present, expected] of row.renders) {
      it(`${row.outcome} with [${present.join(", ")}] renders ${expected ?? "nothing"}`, () => {
        assert.strictEqual(gate(row.result, armsNamed(present), stateA), expected);
      });
    }
  }

  it("a failure is never rendered through the allowed arm", () => {
    assert.isFalse(isAllowed(AsyncResult.fail(unavailable), stateA));
    assert.isUndefined(gate(AsyncResult.fail(unavailable), { allowed: () => "allowed" }, stateA));
  });

  it("a failure's previous allow is never shown while it is being asked again", () => {
    const previous = AsyncResult.success(allowFor());
    const again: Result = AsyncResult.fail(unavailable, { previousSuccess: Option.some(previous), waiting: true });
    assert.strictEqual(gate(again, armsNamed(EVERY), stateA), "pending");
    assert.isFalse(isAllowed(again, stateA));
  });

  it("an allow being re-checked is pending, not allowed", () => {
    // An evaluated allow is not a seed, so its key does not matter: a re-check is not a decision.
    const evaluated: Result = rechecking(allowFor());
    assert.strictEqual(gate(evaluated, armsNamed(["pending"]), stateB), "pending");
  });

  it("the denied arm receives the outcome it stands in for", () => {
    const seen = (result: Result): string | undefined =>
      gate(result, { allowed: () => "allowed", denied: (outcome) => outcome._tag }, stateA);
    assert.strictEqual(seen(settled(makeSeededDeny({ subjectKey: keyA }))), "Denied");
    assert.strictEqual(seen(AsyncResult.fail(unavailable)), "Failed");
    assert.strictEqual(seen(settled(allowFor([obligation("audit")]))), "Allowed");
  });

  it("the failed arm receives the cause, and the allowed and obligated arms the decision", () => {
    const failedWith = gate(
      AsyncResult.fail(unavailable),
      { allowed: () => "", failed: (cause) => Option.getOrUndefined(Cause.findErrorOption(cause))?.reason },
      stateA,
    );
    assert.strictEqual(failedWith, "Evaluation");
    const allow = allowFor();
    assert.strictEqual(gate(settled(allow), { allowed: (decision) => decision._tag }, stateA), "SeededAllow");
    const owed = allowFor([obligation("audit")]);
    assert.strictEqual(
      gate(settled(owed), { allowed: () => "", obligated: (decision) => decision.obligations[0]?.id }, stateA),
      "audit",
    );
  });
});

describe("a waiting seed is read for its own subject key", () => {
  const waitingSeed: Result = rechecking(allowFor());

  it("a waiting seed reads as its verdict for its own key and pending for another", () => {
    assert.strictEqual(gate(waitingSeed, armsNamed(["pending"]), stateA), "allowed");
    assert.strictEqual(gate(waitingSeed, armsNamed(["pending"]), stateB), "pending");
    assert.isTrue(isAllowed(waitingSeed, stateA));
    assert.isFalse(isAllowed(waitingSeed, stateB));
  });

  it("a waiting denial reads as a denial for its own key and pending for another", () => {
    const waitingDeny: Result = rechecking(makeSeededDeny({ subjectKey: keyA }));
    assert.strictEqual(gate(waitingDeny, armsNamed(["denied", "pending"]), stateA), "denied");
    assert.strictEqual(gate(waitingDeny, armsNamed(["denied", "pending"]), stateB), "pending");
  });

  it("a waiting seed that carries no key is pending for every subject", () => {
    const keyless: Result = rechecking(makeSeededAllow());
    assert.strictEqual(gate(keyless, armsNamed(["pending"]), stateA), "pending");
  });
});

describe("an unknown subject reads pending in every reader", () => {
  const results: ReadonlyArray<readonly [string, Result]> = [
    ["a settled allow", settled(allowFor(undefined, ["title"]))],
    ["a settled denial", settled(makeSeededDeny({ subjectKey: keyA }))],
    ["a waiting seed", rechecking(allowFor())],
    ["a failure", AsyncResult.fail(unavailable)],
  ];

  for (const [name, result] of results) {
    it(`${name}: gate is pending, isAllowed false, nothing visible`, () => {
      assert.strictEqual(gate(result, armsNamed(EVERY), undefined), "pending");
      assert.isFalse(isAllowed(result, undefined));
      assert.isUndefined(visibleOf(result, undefined));
      assert.isFalse(isVisible(result, "title", undefined));
    });
  }
});

describe("isAllowed", () => {
  it("isAllowed is false for an obligated allow", () => {
    assert.isFalse(isAllowed(settled(allowFor([obligation("audit")])), stateA));
  });

  it("isAllowed is true for an allow with no obligation or only advisory ones", () => {
    assert.isTrue(isAllowed(settled(allowFor()), stateA));
    assert.isTrue(isAllowed(settled(allowFor([obligation("note", {}, { advisory: true })])), stateA));
  });

  it("isAllowed is false for a denial, a failure and a first ask", () => {
    assert.isFalse(isAllowed(settled(makeSeededDeny({ subjectKey: keyA })), stateA));
    assert.isFalse(isAllowed(AsyncResult.fail(unavailable), stateA));
    assert.isFalse(isAllowed(AsyncResult.initial(true), stateA));
  });
});

describe("visibility", () => {
  it("visibleOf is the allowed decision's visibleFields and undefined otherwise", () => {
    assert.deepStrictEqual(visibleOf(settled(allowFor(undefined, ["title", "body"])), stateA), ["title", "body"]);
    assert.deepStrictEqual(visibleOf(settled(allowFor(undefined, [])), stateA), []);
    assert.isUndefined(visibleOf(settled(makeSeededDeny({ subjectKey: keyA })), stateA));
    assert.isUndefined(visibleOf(AsyncResult.fail(unavailable), stateA));
    assert.isUndefined(visibleOf(AsyncResult.initial(true), stateA));
    assert.isUndefined(visibleOf(rechecking(allowFor(undefined, ["title"])), stateB));
  });

  it("an obligated allow is not visible: visibleOf is undefined and isVisible false (D-13b)", () => {
    const owed = settled(allowFor([obligation("audit")], ["title"]));
    assert.isUndefined(visibleOf(owed, stateA));
    assert.isFalse(isVisible(owed, "title", stateA));
    assert.isFalse(isVisible(settled(allowFor([obligation("audit")])), "title", stateA));
    const mixed = settled(allowFor([obligation("note", {}, { advisory: true }), obligation("audit")], ["title"]));
    assert.isUndefined(visibleOf(mixed, stateA));
    assert.isFalse(isVisible(mixed, "title", stateA));
  });

  it("an allow with only advisory obligations still shows its fields (D-13b)", () => {
    const advisory = settled(allowFor([obligation("note", {}, { advisory: true })], ["title"]));
    assert.deepStrictEqual(visibleOf(advisory, stateA), ["title"]);
    assert.isTrue(isVisible(advisory, "title", stateA));
    assert.isFalse(isVisible(advisory, "body", stateA));
  });

  it("isVisible is true for a listed field of an allow and false for the others", () => {
    const result = settled(allowFor(undefined, ["title"]));
    assert.isTrue(isVisible(result, "title", stateA));
    assert.isFalse(isVisible(result, "body", stateA));
  });

  it("an allow that names no restriction shows every field, and an empty list none", () => {
    assert.isTrue(isVisible(settled(allowFor()), "anything", stateA));
    assert.isFalse(isVisible(settled(allowFor(undefined, [])), "anything", stateA));
  });

  it("isVisible is false outside Allowed", () => {
    assert.isFalse(isVisible(settled(makeSeededDeny({ subjectKey: keyA })), "title", stateA));
    assert.isFalse(isVisible(AsyncResult.fail(unavailable), "title", stateA));
    assert.isFalse(isVisible(AsyncResult.initial(true), "title", stateA));
    assert.isFalse(isVisible(rechecking(allowFor(undefined, ["title"])), "title", stateB));
  });
});
