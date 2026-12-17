/**
 * SSE text for the stream-source tests: frames as a server writes them, and the frames a real
 * `DecisionLog` encodes.
 *
 * The text is rendered with `effect/encoding/Sse`'s own encoder, the one `@qadi/http`'s route writes
 * with, so what a scripted client serves is what a server sends.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import * as Sse from "effect/encoding/Sse";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { encodeDecisionStream, encodeStoredRecordString, makeDecisionLog } from "@qadi/core";
import type { DecisionStreamFrame, StoredRecord } from "@qadi/core";

/**
 * A frame as a test writes it by hand: a `DecisionStreamFrame` is one, and so is a record frame with
 * no id (which a server never sends and a reader must still tolerate).
 */
export interface WireFrame {
  readonly event: string;
  readonly id?: string | undefined;
  readonly data: string;
}

/** One frame as SSE text: `event:`, `id:` (record frames) and `data:` lines, then a blank line. */
export const sseText = (frame: WireFrame): string =>
  Sse.encoder.write({ _tag: "Event", event: frame.event, id: frame.id, data: frame.data });

/** Frames as one SSE body. */
export const sseBody = (frames: ReadonlyArray<WireFrame>): string => frames.map(sseText).join("");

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

/**
 * A client that serves `frames` as one open SSE body per request, and counts what happened to it:
 * the urls requested and the bodies the reader cancelled (a reader that closes its scope cancels the
 * body it was reading).
 */
export const countingClient = (frames: ReadonlyArray<WireFrame>) => {
  const urls: Array<string> = [];
  const counts = { urls, closed: 0 };
  const client = HttpClient.make((request) =>
    Effect.sync(() => {
      counts.urls.push(request.url);
      const body = new ReadableStream<Uint8Array>({
        start: (controller) => controller.enqueue(new TextEncoder().encode(sseBody(frames))),
        cancel: () => {
          counts.closed += 1;
        },
      });
      return HttpClientResponse.fromWeb(request, new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } }));
    })
  );
  return { counts, layer: Layer.succeed(HttpClient.HttpClient, client) };
};
