/**
 * The model's hold on the host's command index (DVJOIN-02, BEH-QD-1075): the newest five hundred, a row in the
 * bounds, and nothing else of the model changes whether the input is handed over or not (INV-QD-516).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import type { StoredRecord } from "@qadi/core";
import { dockModelOf } from "../builtFeeds.ts";
import { decisionRecord, settleTurns } from "../helpers.ts";
import { COMMAND_INDEX_BOUND, causedBy, CausedBy } from "../../src/model/CommandIndex.ts";
import type { CommandIndex } from "../../src/model/CommandIndex.ts";
import { StoreBound } from "../../src/model/ModelBounds.ts";
import { DEFAULT_QUESTIONS_INTERVAL_MILLIS } from "../../src/model/GatesFeed.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import type { Source } from "../../src/model/Source.ts";

/** An index of `count` Commands, trace `t{n}` at seq `n`. */
const commands = (count: number, coversFrom = 1_000): CommandIndex => ({
  coversFrom,
  byTrace: new Map(
    Array.from({ length: count }, (_, n) => [`t${n}`, { name: `Command${n}`, path: `Page/${n}`, seq: n }] as const),
  ),
});

const row = (occupancy: number) => StoreBound.Ring({ capacity: COMMAND_INDEX_BOUND, occupancy });

const records = (count: number): ReadonlyArray<StoredRecord> =>
  Array.from({ length: count }, (_, index) => decisionRecord({ evaluationId: `r${index + 1}`, at: index + 1 }));

/** A source whose live records are the ones a test offers to `queue`. */
const queuedSource = (queue: Queue.Queue<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: [], live: Stream.fromQueue(queue) }),
});

describe("the model's command index", () => {
  it.effect("DVJOIN-02 holds the newest five hundred Commands of a larger index and states it in a commands row", () =>
    Effect.gen(function* () {
      const supplied = commands(COMMAND_INDEX_BOUND + 20);
      const model = yield* dockModelOf({ source: sourceFromRecords(records(2)), commands: () => supplied });
      yield* settleTurns;

      const held = model.commands.getSnapshot();
      assert.strictEqual(held?.byTrace.size, COMMAND_INDEX_BOUND);
      assert.isFalse(held?.byTrace.has("t19"));
      assert.isTrue(held?.byTrace.has("t20"));
      assert.isTrue(held?.byTrace.has(`t${COMMAND_INDEX_BOUND + 19}`));
      assert.deepStrictEqual(model.bounds.getSnapshot().commands, row(COMMAND_INDEX_BOUND));
    }),
  );

  it.effect("DVJOIN-02 holds a smaller index whole, and its row counts it", () =>
    Effect.gen(function* () {
      const supplied = commands(3, 77);
      const model = yield* dockModelOf({ source: sourceFromRecords(records(1)), commands: () => supplied });
      yield* settleTurns;

      assert.strictEqual(model.commands.getSnapshot()?.coversFrom, 77);
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 3);
      assert.deepStrictEqual(model.bounds.getSnapshot().commands, row(3));
    }),
  );

  it.effect("DVJOIN-02 holds nothing and reports an empty ring without the input", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ source: sourceFromRecords(records(2)) });
      yield* settleTurns;

      assert.isUndefined(model.commands.getSnapshot());
      assert.deepStrictEqual(model.bounds.getSnapshot().commands, row(0));
    }),
  );

  it.effect("DVJOIN-02 reads the index again when a record arrives", () =>
    Effect.gen(function* () {
      const queue = yield* Queue.unbounded<StoredRecord>();
      let supplied = commands(1);
      const model = yield* dockModelOf({ source: queuedSource(queue), commands: () => supplied });
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 1);

      supplied = commands(4);
      yield* Queue.offer(queue, decisionRecord({ evaluationId: "late", at: 5 }));
      yield* settleTurns;

      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 4);
      assert.deepStrictEqual(model.bounds.getSnapshot().commands, row(4));
    }),
  );

  it.effect("DVJOIN-02 reads the index again on the questions interval, and not before it", () =>
    Effect.gen(function* () {
      let supplied = commands(1);
      const model = yield* dockModelOf({ source: sourceFromRecords(records(1)), commands: () => supplied });
      yield* settleTurns;

      supplied = commands(2);
      yield* TestClock.adjust(DEFAULT_QUESTIONS_INTERVAL_MILLIS - 1);
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 1);

      yield* TestClock.adjust(1);
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 2);
      assert.deepStrictEqual(model.bounds.getSnapshot().commands, row(2));
    }),
  );

  it.effect("DVJOIN-02 notifies its readers once per index the host answers, and not on a tick that answers the same one", () =>
    Effect.gen(function* () {
      // Past the bound, so a read that cut the same answer again would build a new index each time.
      let supplied = commands(COMMAND_INDEX_BOUND + 3);
      const model = yield* dockModelOf({ source: sourceFromRecords(records(1)), commands: () => supplied });
      yield* settleTurns;
      const first = model.commands.getSnapshot();
      let notified = 0;
      model.commands.subscribe(() => notified++);

      yield* TestClock.adjust(DEFAULT_QUESTIONS_INTERVAL_MILLIS * 3);
      yield* settleTurns;
      assert.strictEqual(notified, 0);
      assert.strictEqual(model.commands.getSnapshot(), first);

      supplied = commands(2);
      yield* TestClock.adjust(DEFAULT_QUESTIONS_INTERVAL_MILLIS);
      yield* settleTurns;
      assert.strictEqual(notified, 1);
      assert.strictEqual(model.commands.getSnapshot(), supplied);
    }),
  );

  it.effect("DVJOIN-02 has read the index a record's arrival moves before the dock's rows hear of the record", () =>
    Effect.gen(function* () {
      const queue = yield* Queue.unbounded<StoredRecord>();
      let supplied = commands(1);
      const model = yield* dockModelOf({ source: queuedSource(queue), commands: () => supplied });
      yield* settleTurns;
      const seen: Array<number | undefined> = [];
      model.dock.subscribe(() => seen.push(model.commands.getSnapshot()?.byTrace.size));

      supplied = commands(4);
      yield* Queue.offer(queue, decisionRecord({ evaluationId: "late", at: 5 }));
      yield* settleTurns;

      assert.isAbove(seen.length, 0);
      assert.isTrue(seen.every((size) => size === 4));
    }),
  );

  it.effect("DVJOIN-02 keeps what it held when the host's read throws, and reads again on the next one", () =>
    Effect.gen(function* () {
      let mode: "good" | "throws" = "good";
      const model = yield* dockModelOf({
        source: sourceFromRecords(records(1)),
        commands: () => {
          if (mode === "throws") throw new Error("host code");
          return commands(2);
        },
      });
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 2);

      mode = "throws";
      yield* TestClock.adjust(DEFAULT_QUESTIONS_INTERVAL_MILLIS);
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 2);

      mode = "good";
      yield* TestClock.adjust(DEFAULT_QUESTIONS_INTERVAL_MILLIS);
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 2);
    }),
  );

  it.effect("DVJOIN-02 drops the held index when a later configure omits the input", () =>
    Effect.gen(function* () {
      const supplied = commands(3);
      const model = yield* dockModelOf({ source: sourceFromRecords(records(1)), commands: () => supplied });
      yield* settleTurns;
      assert.strictEqual(model.commands.getSnapshot()?.byTrace.size, 3);

      model.configure({ source: sourceFromRecords(records(1)) });
      yield* settleTurns;

      assert.isUndefined(model.commands.getSnapshot());
      assert.deepStrictEqual(model.bounds.getSnapshot().commands, row(0));
    }),
  );

  it.effect("DVJOIN-02 joins a held record by trace id, and says a dropped Command's decision is not covered", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({
        source: sourceFromRecords(records(1)),
        commands: () => commands(COMMAND_INDEX_BOUND + 1),
      });
      yield* settleTurns;
      const held = model.commands.getSnapshot();
      assert.isDefined(held);
      if (held === undefined) return;

      assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t1" }, held), CausedBy.Command({ name: "Command1", path: "Page/1" }));
      assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t0" }, held), CausedBy.NotRecording());
    }),
  );

  it.effect("DVJOIN-02 shows the same timeline, dock, explanation and questions with the index as without it", () =>
    Effect.gen(function* () {
      const all = records(6);
      const without = yield* dockModelOf({ source: sourceFromRecords(all) });
      const withIndex = yield* dockModelOf({ source: sourceFromRecords(all), commands: () => commands(40) });
      yield* settleTurns;

      assert.deepStrictEqual(withIndex.timeline.getSnapshot(), without.timeline.getSnapshot());
      assert.deepStrictEqual(withIndex.dock.getSnapshot(), without.dock.getSnapshot());
      assert.deepStrictEqual(withIndex.explanation.getSnapshot(), without.explanation.getSnapshot());
      assert.deepStrictEqual(withIndex.questions.getSnapshot(), without.questions.getSnapshot());
      assert.deepStrictEqual(withIndex.drops.getSnapshot(), without.drops.getSnapshot());

      const { commands: indexed, ...restWith } = withIndex.bounds.getSnapshot();
      const { commands: bare, ...restWithout } = without.bounds.getSnapshot();
      assert.deepStrictEqual(restWith, restWithout);
      assert.deepStrictEqual(indexed, row(40));
      assert.deepStrictEqual(bare, row(0));
    }),
  );
});
