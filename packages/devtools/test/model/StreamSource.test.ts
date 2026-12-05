/**
 * `sourceFromStream`: the decision stream fetched through a host `HttpClient`.
 *
 * Every test serves frames a real `DecisionLog` encoded (`backlogFramesOf`) from a scripted client,
 * rendered to SSE text with the encoder the server writes with, so the whole path from request to
 * record is the one a deployment runs. Time is `TestClock`'s and `Random` is a value the test
 * names; nothing waits on a wall clock.
 *
 * Cites `beh-source` (the source's behaviour) and `inv-refused-terminal` (a refusal is never
 * retried) by their roles in the phase ledger.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import type { DecodeRefusal, DecisionStreamFrame, StoredRecord } from "@qadi/core";
import { sourceFromStream } from "../../src/model/StreamSource.ts";
import type { Source } from "../../src/model/Source.ts";
import { decisionRecord } from "../helpers.ts";
import { backlogFramesOf, liveFrame, sseBody } from "./sseText.ts";

const URL_ = "http://devtools.test/__decisions";

/** One scripted answer: a response (`status`, SSE `frames`, and whether the body stays `open`), or a transport failure. */
type Reply =
  | {
    readonly status: number;
    readonly frames?: ReadonlyArray<DecisionStreamFrame> | undefined;
    readonly open?: boolean | undefined;
  }
  | "transport";

/** A body of `text`, ended unless `open`: a connection a server keeps writing to never ends. */
const webBody = (text: string, open: boolean): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start: (controller) => {
      controller.enqueue(new TextEncoder().encode(text));
      if (!open) controller.close();
    },
  });

/**
 * A client that answers each request with the next scripted reply and records it; a request past the
 * script never answers, so a test sees exactly what was asked.
 */
const scriptedClient = (replies: ReadonlyArray<Reply>) => {
  const requests: Array<HttpClientRequest.HttpClientRequest> = [];
  const client = HttpClient.make((request) => {
    requests.push(request);
    const reply = replies[requests.length - 1];
    if (reply === undefined) return Effect.never;
    if (reply === "transport") {
      return Effect.fail(
        new HttpClientError.HttpClientError({ reason: new HttpClientError.TransportError({ request }) }),
      );
    }
    return Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        new Response(webBody(sseBody(reply.frames ?? []), reply.open ?? false), { status: reply.status }),
      ),
    );
  });
  return { layer: Layer.succeed(HttpClient.HttpClient, client), requests };
};

const idsOf = (records: ReadonlyArray<StoredRecord> | undefined) =>
  (records ?? []).map((stored) => stored.record.evaluationId);

describe("sourceFromStream — one connection (beh-source)", () => {
  const a = decisionRecord({ evaluationId: "a" });
  const b = decisionRecord({ evaluationId: "b" });
  const c = decisionRecord({ evaluationId: "c" });

  /** A served prelude of `a` and `b`, then `c` as a live record, on a body that stays open. */
  const served = Effect.gen(function* () {
    const frames = yield* backlogFramesOf([a, b, c]);
    // `a`, `b`, `synced`, then `c` as a message: [a, b, c, synced] reordered.
    return [...frames.slice(0, 2), ...frames.slice(3), ...frames.slice(2, 3).map(liveFrame)];
  });

  it.effect("a prelude is the backlog and a record after synced is live", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, frames: yield* served, open: true }]);
      const source = sourceFromStream({ url: URL_, httpClient: script.layer });
      const { backlog, live } = yield* Effect.scoped(
        Effect.gen(function* () {
          const read = yield* source.read;
          return { backlog: read.backlog, live: Array.from(yield* Stream.runCollect(Stream.take(read.live, 1))) };
        }),
      );
      assert.deepStrictEqual(idsOf(backlog), ["a", "b"]);
      assert.deepStrictEqual(idsOf(live), ["c"]);
    }));

  it.effect("the connection is Connected once a response is served", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, frames: yield* served, open: true }]);
      const state = yield* Effect.scoped(
        Effect.gen(function* () {
          const read = yield* sourceFromStream({ url: URL_, httpClient: script.layer }).read;
          const connection = read.connections?.[0];
          return connection === undefined ? undefined : yield* connection.current;
        }),
      );
      assert.strictEqual(state?._tag, "Connected");
    }));

  it.effect("requests exactly options.url with accept and the resolved headers, and no trace context", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, frames: yield* served, open: true }]);
      const source = sourceFromStream({
        url: URL_,
        httpClient: script.layer,
        headers: Effect.succeed({ authorization: "Bearer one" }),
      });
      // Under a span, so a request left on the default would carry `traceparent`.
      yield* Effect.withSpan("devtools-read")(Effect.scoped(source.read));
      const [request] = script.requests;
      assert.strictEqual(script.requests.length, 1);
      assert.strictEqual(request?.method, "GET");
      assert.strictEqual(request?.url, URL_);
      assert.strictEqual(request?.headers["accept"], "text/event-stream");
      assert.strictEqual(request?.headers["authorization"], "Bearer one");
      assert.strictEqual(request?.headers["traceparent"], undefined);
      assert.strictEqual(request?.headers["b3"], undefined);
      assert.isFalse(request?.url.includes("one"));
    }));

  it.effect("control: the same client, left on the default, does send a traceparent", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, open: true }]);
      yield* Effect.withSpan("control")(
        Effect.scoped(
          Effect.flatMap(HttpClient.HttpClient, (client) => client.execute(HttpClientRequest.get(URL_))),
        ).pipe(Effect.provide(script.layer)),
      );
      assert.isString(script.requests[0]?.headers["traceparent"]);
    }));

  it.effect("a frame that does not decode is reported with core's refusal and skipped", () =>
    Effect.gen(function* () {
      const [fa, synced] = yield* backlogFramesOf([a]);
      const garbage: DecisionStreamFrame = { event: "message", id: "0.9", data: "not json" };
      const script = scriptedClient([
        {
          status: 200,
          frames: [synced ?? garbage, garbage, ...(fa === undefined ? [] : [liveFrame(fa)])],
          open: true,
        },
      ]);
      const refused: Array<{ readonly frame: string; readonly refusal: DecodeRefusal }> = [];
      const source = sourceFromStream({
        url: URL_,
        httpClient: script.layer,
        onMalformed: (frame, refusal) => refused.push({ frame, refusal }),
      });
      const live = yield* Effect.scoped(
        Effect.flatMap(source.read, (read) => Stream.runCollect(Stream.take(read.live, 1))),
      );
      assert.deepStrictEqual(idsOf(Array.from(live)), ["a"]);
      assert.strictEqual(refused.length, 1);
      assert.strictEqual(refused[0]?.frame, "not json");
      assert.strictEqual(refused[0]?.refusal._tag, "NotJson");
    }));

  it.effect("an event this stream does not speak is ignored", () =>
    Effect.gen(function* () {
      const [fa, synced] = yield* backlogFramesOf([a]);
      const frames = [synced, fa === undefined ? undefined : liveFrame(fa)].flatMap((f) => (f === undefined ? [] : [f]));
      const text = `event: ping\ndata: x\n\n${sseBody(frames)}`;
      const client = HttpClient.make((request) =>
        Effect.succeed(
          HttpClientResponse.fromWeb(request, new Response(webBody(text, true), { status: 200 })),
        )
      );
      const source = sourceFromStream({ url: URL_, httpClient: Layer.succeed(HttpClient.HttpClient, client) });
      const live = yield* Effect.scoped(
        Effect.flatMap(source.read, (read) => Stream.runCollect(Stream.take(read.live, 1))),
      );
      assert.deepStrictEqual(idsOf(Array.from(live)), ["a"]);
    }));

  describe("construction", () => {
    const make = (extra: { readonly capacity?: number; readonly syncTimeout?: number }): Source =>
      sourceFromStream({ url: URL_, httpClient: scriptedClient([]).layer, ...extra });

    it("a capacity of zero throws", () => {
      assert.throws(() => make({ capacity: 0 }), /sourceFromStream: capacity must be a positive integer/);
    });
    it("a negative or non-finite syncTimeout throws; zero is valid", () => {
      assert.throws(() => make({ syncTimeout: -1 }), /sourceFromStream: syncTimeout must be a finite/);
      assert.throws(() => make({ syncTimeout: Number.NaN }), /syncTimeout must be a finite/);
      make({ syncTimeout: 0 });
    });
  });
});
