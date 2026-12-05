/**
 * What every store of the dock model keeps, and how full it is (DVMOD-03).
 *
 * Each row is read through a built model, so a count is the one a host would see: a timeline
 * filled through a source, a catalogue handed to `configure`, a frame that never fires.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { dockModelOf } from "../builtFeeds.ts";
import { decisionRecord } from "../helpers.ts";
import { StoreBound } from "../../src/model/ModelBounds.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";

describe("the model's bounds", () => {
  // The tracer: a timeline of three records at capacity ten reads Ring 3 of 10 through the real model.
  it.effect("DVMOD-03 a model holding three records at capacity ten reports its timeline as a ring of ten with three in it", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({
        capacity: 10,
        source: sourceFromRecords([
          decisionRecord({ evaluationId: "r1", at: 1 }),
          decisionRecord({ evaluationId: "r2", at: 2 }),
          decisionRecord({ evaluationId: "r3", at: 3 }),
        ]),
      });
      yield* Effect.yieldNow;

      assert.deepStrictEqual(
        model.bounds.getSnapshot().timeline,
        StoreBound.Ring({ capacity: 10, occupancy: 3 }),
      );
    }),
  );
});
