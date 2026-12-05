/**
 * SSE text for the stream-source tests: frames as a server writes them, and the frames a real
 * `DecisionLog` encodes.
 *
 * The text is rendered with `effect/encoding/Sse`'s own encoder, the one `@qadi/http`'s route writes
 * with, so what a scripted client serves is what a server sends.
 */
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import * as Sse from "effect/encoding/Sse";
import { encodeDecisionStream, encodeStoredRecordString, makeDecisionLog } from "@qadi/core";
import type { DecisionStreamFrame, StoredRecord } from "@qadi/core";

/** One frame as SSE text: `event:`, `id:` (record frames) and `data:` lines, then a blank line. */
export const sseText = (frame: DecisionStreamFrame): string =>
  Sse.encoder.write({ _tag: "Event", event: frame.event, id: frame.id, data: frame.data });

/** Frames as one SSE body. */
export const sseBody = (frames: ReadonlyArray<DecisionStreamFrame>): string => frames.map(sseText).join("");

/**
 * What core's `encodeDecisionStream` writes for a log holding exactly `records`: one `backlog`
 * frame each in cursor order, then `synced`. Cursors are `<epoch>.<seq>` from 1, as a server's.
 */
export const backlogFramesOf = (
  records: ReadonlyArray<StoredRecord>,
): Effect.Effect<ReadonlyArray<DecisionStreamFrame>> =>
  Effect.scoped(
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      for (const stored of records) yield* log.ingest(stored.record, stored.environment);
      const frames = encodeDecisionStream(log, {
        encodeRecord: (record) =>
          Effect.succeed(
            Result.match(encodeStoredRecordString(record), {
              onSuccess: Option.some,
              onFailure: () => Option.none<string>(),
            }),
          ),
      });
      return Array.from(yield* Stream.runCollect(Stream.take(frames, records.length + 1)));
    }),
  );

/** The same frame carried as a live `message`, as a server sends a record made after the prelude. */
export const liveFrame = (frame: DecisionStreamFrame): DecisionStreamFrame =>
  frame.event === "synced" ? frame : { event: "message", id: frame.id, data: frame.data };
