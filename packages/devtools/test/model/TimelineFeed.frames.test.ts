/**
 * How live records reach a timeline feed's store: a chunk at a time with no frame injected,
 * and a frame at a time with one (DVMOD-02).
 *
 * The cases here hold for a feed built the way a host builds one, bare and then configured.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import type { StoredRecord } from "@qadi/core";
import type { Source, SourceRead } from "../../src/model/Source.ts";
import type { TimelineFeed } from "../../src/index.ts";
import { timelineFeedOf } from "../builtFeeds.ts";
import { decisionRecord } from "../helpers.ts";

const flush = Effect.andThen(Effect.yieldNow, TestClock.adjust("10 millis"));

const record = (evaluationId: string, at: number): StoredRecord => decisionRecord({ evaluationId, at });

const idsOf = (feed: TimelineFeed): ReadonlyArray<string> =>
  feed.timeline.getSnapshot().entries.map((entry) => entry.evaluationId);

/** A source that answers after one turn, so a listener subscribed on the build's turn hears every record. */
const answering = (read: SourceRead): Source => ({ read: Effect.as(Effect.yieldNow, read) });

describe("a timeline feed's live delivery", () => {
  it.effect("DVMOD-02 a two-record live chunk with no frame is one acceptMany and one publish", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        source: answering({ backlog: [], live: Stream.make(record("r1", 100), record("r2", 200)) }),
      });
      const seen: Array<ReadonlyArray<string>> = [];
      feed.timeline.subscribe(() => seen.push(idsOf(feed)));

      yield* flush;

      assert.deepStrictEqual(seen, [["r1", "r2"]]);
    }),
  );
});
