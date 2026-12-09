/**
 * Impact replay end to end (ADR-QD-247, BEH-QD-1010 to BEH-QD-1013): a recorded decision is seeded,
 * calibrated and run against a draft, a draft that asks what the record never answered is refused rather
 * than guessed, every record that cannot be answered is named by reason, and Y is the base revision's
 * decisions only.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import {
  Failed,
  MissingResource,
  MissingResourceId,
  Withheld,
  allOf,
  gte,
  hasAction,
  hasAttribute,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  isAllowed,
  labeled,
  not,
  policyHashOf,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import {
  REPLAY_FLIP_BOUND,
  ReplayResult,
  impactReplay,
  impactReplayPlan,
  replayAgainst,
} from "../../src/model/ImpactReplay.ts";
import { UnreplayableReason, replaySeed } from "../../src/model/ReplaySeed.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { editorReads } from "../coverageFixtures.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";
import { decisionOf, entriesOf, recorded } from "../replayFixtures.ts";

const base: Policy = hasRole("editor");

const reading: SimulationInput = { ...editorReads, resource: { id: "doc-1", level: 3 } };

describe("impactReplay, one record end to end", () => {
  it.effect("answers a draft that asks only what the record answered, and refuses one that asks more", () =>
    Effect.gen(function* () {
      const record = yield* recorded(base, editorReads, { evaluationId: "ev-1" });
      const plan = impactReplayPlan({ policy: base }, entriesOf([record]));
      assert.strictEqual(plan.records, 1);
      assert.strictEqual(plan.maxEvaluations, 2);

      // The record's trace never held `admin`, so what the draft says of it would be a guess.
      const guessed = yield* impactReplay(hasRole("admin"), plan);
      assert.strictEqual(guessed.calibrated, 1);
      assert.strictEqual(guessed.changed, 0);
      assert.strictEqual(guessed.same, 0);
      assert.deepStrictEqual(guessed.unreplayable, [{ reason: "UnrecordedLeaf", evaluationIds: ["ev-1"] }]);
      const seed = yield* replaySeed(decisionOf(record));
      if (seed._tag !== "Calibrated") throw new Error("expected the record to calibrate");
      assert.deepStrictEqual(
        yield* replayAgainst(seed, hasRole("admin")),
        ReplayResult.Unreplayable({ evaluationId: "ev-1", reason: UnreplayableReason.UnrecordedLeaf({ count: 1 }) }),
      );

      // `editor` is the one leaf the record answered, so denying it is the draft's own flip.
      const flipped = yield* impactReplay(not(hasRole("editor")), plan);
      assert.deepStrictEqual(flipped.unreplayable, []);
      assert.strictEqual(flipped.changed, 1);
      assert.strictEqual(flipped.same, 0);
      const [flip] = flipped.flips;
      if (flip === undefined) throw new Error("expected one flip");
      assert.strictEqual(flip.kind, "verdict");
      assert.strictEqual(flip.evaluationId, "ev-1");
      assert.isTrue(isAllowed(flip.before.decision));
      assert.isFalse(isAllowed(flip.after.decision));
    }));
});

describe("impactReplay answers", () => {
  it.effect("reads a draft equal to the record's policy as Same", () =>
    Effect.gen(function* () {
      const plan = impactReplayPlan({ policy: base }, entriesOf([yield* recorded(base, editorReads)]));
      const report = yield* impactReplay(base, plan);
      assert.strictEqual(report.same, 1);
      assert.strictEqual(report.changed, 0);
      assert.deepStrictEqual(report.flips, []);
    }));

  it.effect("answers a HasAction leaf, and a HasResourceAttribute leaf on a resource that kept every field", () =>
    Effect.gen(function* () {
      const plan = impactReplayPlan({ policy: base }, entriesOf([yield* recorded(base, reading)]));

      const action = yield* impactReplay(allOf([base, hasAction("write")]), plan);
      assert.deepStrictEqual([action.changed, action.unreplayable], [1, []]);

      const attribute = yield* impactReplay(allOf([base, hasResourceAttribute("level", gte(5))]), plan);
      assert.deepStrictEqual([attribute.changed, attribute.unreplayable], [1, []]);
      assert.strictEqual(attribute.flips[0]?.kind, "verdict");
    }));

  it.effect("refuses the same attribute leaf on a record whose redaction erased a resource field", () =>
    Effect.gen(function* () {
      const erased = yield* recorded(base, reading, { evaluationId: "ev-e", erased: { resourceFields: 1 } });
      const plan = impactReplayPlan({ policy: base }, entriesOf([erased]));

      const report = yield* impactReplay(allOf([base, hasResourceAttribute("level", gte(5))]), plan);

      assert.deepStrictEqual(report.unreplayable, [{ reason: "Erased", evaluationIds: ["ev-e"] }]);
      assert.deepStrictEqual([report.calibrated, report.same, report.changed], [0, 0, 0]);
    }));

  it.effect("names every reason, with the evaluation ids, in a fixed order", () =>
    Effect.gen(function* () {
      const gate = not(hasAttribute("clearance", gte(5)));
      const records = [
        decisionRecord({ evaluationId: "ev-w", policy: gate, outcome: new Withheld({ kept: "Allow" }) }),
        decisionRecord({
          evaluationId: "ev-f",
          policy: gate,
          outcome: new Failed({ error: new MissingResource({ attribute: "clearance" }) }),
        }),
        yield* recorded(gate, { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } }, {
          evaluationId: "ev-x",
          erased: { resourceId: 1 },
        }),
        yield* recorded(gate, { subject: { id: "bob", attributes: { clearance: 1 } }, action: "read" }, { evaluationId: "ev-n" }),
        yield* recorded(gate, { subject: { id: "carol" }, action: "read" }, { evaluationId: "ev-u" }),
      ];
      const plan = impactReplayPlan({ policy: gate }, entriesOf(records));
      assert.strictEqual(plan.records, 5);

      const report = yield* impactReplay(allOf([gate, hasRole("admin")]), plan);

      assert.deepStrictEqual(report.unreplayable, [
        { reason: "Withheld", evaluationIds: ["ev-w"] },
        { reason: "RecordedFailure", evaluationIds: ["ev-f"] },
        { reason: "Erased", evaluationIds: ["ev-x"] },
        { reason: "DoesNotReproduce", evaluationIds: ["ev-n"] },
        { reason: "UnrecordedLeaf", evaluationIds: ["ev-u"] },
      ]);
      assert.deepStrictEqual([report.calibrated, report.same, report.changed, report.failed], [1, 0, 0, []]);
    }));

  it.effect("reports a draft whose evaluation fails as Failed, never Same and never a denial", () =>
    Effect.gen(function* () {
      const plan = impactReplayPlan({ policy: base }, entriesOf([yield* recorded(base, editorReads, { evaluationId: "ev-b" })]));
      const draft = allOf([base, hasRelationship("blocked")]);

      const report = yield* impactReplay(draft, plan);

      assert.deepStrictEqual(report.failed, ["ev-b"]);
      assert.deepStrictEqual([report.same, report.changed, report.unreplayable], [0, 0, []]);
      const [entry] = plan.entries;
      const seed = entry === undefined ? undefined : yield* replaySeed(entry);
      if (seed?._tag !== "Calibrated") throw new Error("expected the record to calibrate");
      assert.deepStrictEqual(
        yield* replayAgainst(seed, draft),
        ReplayResult.Failed({ evaluationId: "ev-b", error: new MissingResourceId({}) }),
      );
    }));
});

describe("impactReplayPlan", () => {
  it.effect("counts the base revision's decisions as Y and the other revisions of its name apart", () =>
    Effect.gen(function* () {
      const v1 = labeled("editors", hasRole("editor"));
      const v2 = labeled("editors", hasRole("contributor"));
      const records = [
        yield* recorded(v2, editorReads, { evaluationId: "a", at: 1 }),
        yield* recorded(v2, editorReads, { evaluationId: "b", at: 2 }),
        yield* recorded(v2, editorReads, { evaluationId: "c", at: 3 }),
        yield* recorded(v1, editorReads, { evaluationId: "d", at: 4 }),
        yield* recorded(v1, editorReads, { evaluationId: "e", at: 5 }),
        obligationRecord({ evaluationId: "orphan" }),
      ];

      const plan = impactReplayPlan({ policy: v2 }, entriesOf(records));

      assert.strictEqual(plan.name, "editors");
      assert.strictEqual(plan.hash, Option.getOrUndefined(policyHashOf(v2)));
      assert.isDefined(plan.hash);
      assert.deepStrictEqual(
        [plan.records, plan.otherRevisions, plan.maxEvaluations, plan.causesIO],
        [3, 2, 6, false],
      );
      assert.deepStrictEqual(
        plan.entries.map((entry) => entry.evaluationId).sort(),
        ["a", "b", "c"],
      );
    }));

  it.effect("counts no other revision for a policy with no name", () =>
    Effect.gen(function* () {
      const plan = impactReplayPlan(
        { policy: base },
        entriesOf([yield* recorded(base, editorReads), yield* recorded(hasRole("admin"), editorReads, { evaluationId: "x" })]),
      );
      assert.deepStrictEqual([plan.records, plan.otherRevisions], [1, 0]);
    }));
});

describe("the report's flips", () => {
  it.effect("lists at most REPLAY_FLIP_BOUND and counts the rest as omitted", () =>
    Effect.gen(function* () {
      const records = yield* Effect.forEach(Array.from({ length: 250 }, (_, index) => index), (index) =>
        recorded(base, editorReads, { evaluationId: `ev-${String(index)}`, at: index }),
      );
      const plan = impactReplayPlan({ policy: base }, entriesOf(records));

      const report = yield* impactReplay(not(base), plan);

      assert.strictEqual(report.changed, 250);
      assert.strictEqual(report.flips.length, REPLAY_FLIP_BOUND);
      assert.strictEqual(report.omittedFlips, 50);
      assert.deepStrictEqual(report.window, { first: 0, last: 249, environments: ["Server"] });
    }));

  it.effect("has no window when nothing reproduced", () =>
    Effect.gen(function* () {
      const plan = impactReplayPlan({ policy: base }, []);
      const report = yield* impactReplay(base, plan);
      assert.deepStrictEqual([report.calibrated, report.window], [0, undefined]);
    }));
});
