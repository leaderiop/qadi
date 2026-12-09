/**
 * Impact replay end to end (ADR-QD-247, BEH-QD-1010 to BEH-QD-1013): a recorded decision is seeded,
 * calibrated and run against a draft, a draft that asks what the record never answered is refused rather
 * than guessed, and the report holds the flips.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasRole, isAllowed, not } from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import { impactReplay, impactReplayPlan, ReplayResult, replayAgainst } from "../../src/model/ImpactReplay.ts";
import { replaySeed, UnreplayableReason } from "../../src/model/ReplaySeed.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import { editorReads, recordedAt } from "../coverageFixtures.ts";

const base: Policy = hasRole("editor");

const entriesOf = (records: ReadonlyArray<StoredRecord>) => ingestAll(emptyTimeline(), records).entries;

describe("impactReplay, one record end to end", () => {
  it.effect("answers a draft that asks only what the record answered, and refuses one that asks more", () =>
    Effect.gen(function* () {
      const record = yield* recordedAt(base, editorReads, { evaluationId: "ev-1" });
      const plan = impactReplayPlan({ policy: base }, entriesOf([record]));
      assert.strictEqual(plan.records, 1);
      assert.strictEqual(plan.maxEvaluations, 2);

      // The record's trace never held `admin`, so what the draft says of it would be a guess.
      const guessed = yield* impactReplay(hasRole("admin"), plan);
      assert.strictEqual(guessed.calibrated, 1);
      assert.strictEqual(guessed.changed, 0);
      assert.strictEqual(guessed.same, 0);
      assert.deepStrictEqual(guessed.unreplayable, [{ reason: "UnrecordedLeaf", evaluationIds: ["ev-1"] }]);
      const [entry] = plan.entries;
      const seed = entry === undefined ? undefined : yield* replaySeed(entry);
      if (seed?._tag !== "Calibrated") throw new Error("expected the record to calibrate");
      assert.deepStrictEqual(yield* replayAgainst(seed, hasRole("admin")), ReplayResult.Unreplayable({
        evaluationId: "ev-1",
        reason: UnreplayableReason.UnrecordedLeaf({ count: 1 }),
      }));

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
