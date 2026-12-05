/**
 * The two polling intervals are bounded and refused outside the range at every entry point (DVMOD-07).
 *
 * Each site is a row of one table, so the edges (adjacency, empty, ordering) are the same cases at
 * the model's configure, the gates feed, the diagnostics feed and the poll itself.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { decisionRecord, settleTurns, thrownBy } from "../helpers.ts";
import { dockModelOf } from "../builtFeeds.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import type { Source } from "../../src/model/Source.ts";

const record = decisionRecord({ evaluationId: "r1", at: 1 });

/** Every store a built model exposes, so a test reads them all before and after a refused configure. */
const snapshotsOf = (model: DockModel): ReadonlyArray<unknown> =>
  [
    model.timeline,
    model.dock,
    model.lens,
    model.explorer,
    model.roles,
    model.simulation,
    model.diagnostics,
    model.timelineStatus,
    model.drops,
    model.questions,
    model.services,
    model.hydration,
    model.bounds,
  ].map((store) => store.getSnapshot());

/** A source that counts how many times the model starts reading it. */
const countedSource = () => {
  const tally = { reads: 0 };
  const source: Source = {
    read: Effect.sync(() => {
      tally.reads += 1;
      return { backlog: [record], live: Stream.empty };
    }),
  };
  return { source, tally };
};

describe("the interval bound at the model's configure", () => {
  // The tracer: one refused interval through the real model, with a new source riding the same configure.
  it.effect("DVMOD-07 a model configured with questionsIntervalMillis 0 throws a named refusal and nothing moves", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({});
      const { source, tally } = countedSource();
      const before = snapshotsOf(model);

      const refused = thrownBy(() => model.configure({ questionsIntervalMillis: 0, source }));
      yield* settleTurns;

      assert.isTrue(refused.threw);
      assert.instanceOf(refused.thrown, Error);
      assert.strictEqual(
        refused.thrown instanceof Error ? refused.thrown.message.split(" — ")[0] : undefined,
        "DockModel.configure: questionsIntervalMillis must be an integer number of milliseconds in [1, 600000], got 0",
      );
      assert.strictEqual(tally.reads, 0);
      const after = snapshotsOf(model);
      assert.deepStrictEqual(
        after.map((snapshot, index) => snapshot === before[index]),
        before.map(() => true),
      );
    }));
});
