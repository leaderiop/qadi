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
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Random from "effect/Random";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import {
  addDropped,
  DecodeRefusal,
  encodeSinkRecordString,
  encodeStoredRecordString,
  GapCount,
  MAX_DECODE_DEPTH,
  NO_DROPS,
  WIRE_VERSIONS,
} from "@qadi/core";
import type { DecisionStreamFrame, DroppedRecords, StoredRecord } from "@qadi/core";
import { collectingLogger } from "@qadi/testing";
import { sourceFromStream } from "../../src/model/StreamSource.ts";
import type { StreamSourceOptions } from "../../src/model/StreamSource.ts";
import { mergeSources, sourceFromRecords } from "../../src/model/Source.ts";
import type { Source, SourceConnection, SourceState } from "../../src/model/Source.ts";
import { decisionRecord } from "../helpers.ts";
import { backlogFramesOf, countingClient, liveFrame, sseBody } from "./sseText.ts";
import type { WireFrame } from "./sseText.ts";

const URL_ = "http://devtools.test/__decisions";

/** What a stream server sends: a 2xx that is not this media type is no stream (BEH-QD-916). */
const EVENT_STREAM_HEADERS = { "content-type": "text/event-stream" };

/**
 * One scripted answer: a response (`status`, SSE `frames`, whether the body stays `open`, and a
 * `hold` the answer waits for), or a transport failure.
 */
type Reply =
  | {
    readonly status: number;
    readonly frames?: ReadonlyArray<WireFrame> | undefined;
    readonly open?: boolean | undefined;
    readonly hold?: Latch.Latch | undefined;
    /** The response headers; absent is a stream server's (`EVENT_STREAM_HEADERS`). */
    readonly headers?: Record<string, string> | undefined;
  }
  | "transport";

/** A body of `text`, ended unless `open`: a connection a server keeps writing to never ends. */
const webBody = (
  text: string,
  open: boolean,
  onController: (controller: ReadableStreamDefaultController<Uint8Array>) => void,
): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start: (controller) => {
      controller.enqueue(new TextEncoder().encode(text));
      onController(controller);
      if (!open) controller.close();
    },
  });

/**
 * A client that answers each request with the next scripted reply and records it; a request past the
 * script never answers, so a test sees exactly what was asked. `endBody(n)` ends the nth open body,
 * and `interrupted()` counts requests cut short before they answered.
 */
const scriptedClient = (replies: ReadonlyArray<Reply>) => {
  const requests: Array<HttpClientRequest.HttpClientRequest> = [];
  const bodies: Array<ReadableStreamDefaultController<Uint8Array>> = [];
  let interrupted = 0;
  const client = HttpClient.make((request) => {
    requests.push(request);
    const index = requests.length - 1;
    const reply = replies[index];
    const answer: Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> =
      reply === undefined
        ? Effect.never
        : reply === "transport"
        ? Effect.fail(new HttpClientError.HttpClientError({ reason: new HttpClientError.TransportError({ request }) }))
        : Effect.sync(() =>
          HttpClientResponse.fromWeb(
            request,
            new Response(
              webBody(sseBody(reply.frames ?? []), reply.open ?? false, (controller) => {
                bodies[index] = controller;
              }),
              { status: reply.status, headers: reply.headers ?? EVENT_STREAM_HEADERS },
            ),
          )
        );
    const held = reply === undefined || reply === "transport" || reply.hold === undefined
      ? answer
      : Effect.andThen(reply.hold.await, answer);
    return Effect.onInterrupt(held, () => Effect.sync(() => void (interrupted += 1)));
  });
  return {
    layer: Layer.succeed(HttpClient.HttpClient, client),
    requests,
    endBody: (index: number) => bodies[index]?.close(),
    interrupted: () => interrupted,
  };
};

/** A few real turns, so bodies and fibers that wait on promises make the progress they can. */
const settle = Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, 5)));

/** `Random` pinned to a value in [0, 1). */
const randomAt = (value: number) =>
  Effect.provideService(Random.Random, { nextIntUnsafe: () => 0, nextDoubleUnsafe: () => value });
/** Just under 1: a full-jitter delay drawn at its ceiling. */
const AT_MAX = 1 - 1e-9;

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
          HttpClientResponse.fromWeb(request, new Response(webBody(text, true, () => undefined), { status: 200, headers: EVENT_STREAM_HEADERS })),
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

/** The state's tag with what it carries, for comparing a history. */
const describeState = (state: SourceState): string =>
  state._tag === "Refused"
    ? `Refused ${state.status}`
    : state._tag === "Disconnected"
    ? `Disconnected ${state.cause._tag}${state.cause._tag === "Status" ? ` ${state.cause.status}` : ""}`
    : state._tag;

/** Records every state `connection` reports from now on, current one first. */
const watch = (connection: SourceConnection) =>
  Effect.gen(function* () {
    const seen: Array<string> = [];
    yield* Effect.forkScoped(
      Stream.runForEach(connection.changes, (state) => Effect.sync(() => void seen.push(describeState(state)))),
      { startImmediately: true },
    );
    yield* Effect.yieldNow;
    return seen;
  });

/** The one connection of a read, or a failed test. */
const connectionOf = (read: { readonly connections?: ReadonlyArray<SourceConnection> | undefined }) => {
  const connection = read.connections?.[0];
  return connection === undefined ? Effect.die("a stream source's read has a connection") : Effect.succeed(connection);
};

/** A source over `replies` that does not wait for a prelude, so a read returns at once. */
const unsynced = (
  replies: ReadonlyArray<Reply>,
  extra?: { readonly headers?: Effect.Effect<Record<string, string>> },
) => {
  const script = scriptedClient(replies);
  return { script, source: sourceFromStream({ url: URL_, httpClient: script.layer, syncTimeout: 0, ...extra }) };
};

describe("sourceFromStream — states, retry and resume (beh-source, inv-refused-terminal)", () => {
  it.effect("a served connection that ends passes through Connecting, Connected, Disconnected Ended, Connecting", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const hold = Latch.makeUnsafe(false);
        const { script, source } = unsynced([
          { status: 200, open: true, hold },
          { status: 200, open: true },
        ]);
        const read = yield* source.read;
        const seen = yield* watch(yield* connectionOf(read));
        yield* hold.open;
        yield* settle;
        script.endBody(0);
        yield* settle;
        yield* TestClock.adjust("500 millis");
        yield* settle;
        assert.deepStrictEqual(seen, ["Connecting", "Connected", "Disconnected Ended", "Connecting", "Connected"]);
      }).pipe(randomAt(AT_MAX)),
    ));

  describe("a refusal is terminal (inv-refused-terminal)", () => {
    for (const status of [401, 403, 404, 410]) {
      it.effect(`${status}: Refused, the live half ends, and there is no request after Refused however far the clock runs`, () =>
        Effect.scoped(
          Effect.gen(function* () {
            const { script, source } = unsynced([{ status }, { status: 200, open: true }]);
            const read = yield* source.read;
            const live = yield* Stream.runCollect(read.live);
            yield* TestClock.adjust("24 hours");
            yield* settle;
            const state = yield* (yield* connectionOf(read)).current;
            assert.strictEqual(describeState(state), `Refused ${status}`);
            assert.strictEqual(live.length, 0);
            assert.strictEqual(script.requests.length, 1);
          }),
        ));
    }
  });

  describe("a served answer that is not an event stream is a terminal refusal (BEH-QD-916, inv-refused-terminal)", () => {
    const cases: ReadonlyArray<readonly [string, Record<string, string>]> = [
      ["200 text/html, a login page behind a redirect", { "content-type": "text/html; charset=utf-8" }],
      ["200 with no content-type", {}],
    ];
    for (const [title, headers] of cases) {
      it.effect(`${title}: Refused 200, the live half ends and no request follows however far the clock runs`, () =>
        Effect.scoped(
          Effect.gen(function* () {
            const { script, source } = unsynced([{ status: 200, headers }, { status: 200, open: true }]);
            const read = yield* source.read;
            const seen = yield* watch(yield* connectionOf(read));
            const live = yield* Stream.runCollect(read.live);
            yield* TestClock.adjust("24 hours");
            yield* settle;
            assert.strictEqual(describeState(yield* (yield* connectionOf(read)).current), "Refused 200");
            assert.strictEqual(live.length, 0);
            assert.strictEqual(script.requests.length, 1);
            assert.isFalse(seen.includes("Connected"));
          }),
        ));
    }

    it.effect("a media type with parameters and any case is a stream", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { source } = unsynced([{ status: 200, open: true, headers: { "content-type": "Text/Event-Stream; charset=utf-8" } }]);
          const read = yield* source.read;
          assert.strictEqual(describeState(yield* (yield* connectionOf(read)).current), "Connected");
        }),
      ));
  });

  describe("a failure that may pass is retried", () => {
    const cases: ReadonlyArray<readonly [string, Reply, string]> = [
      ["408", { status: 408 }, "Disconnected Status 408"],
      ["429", { status: 429 }, "Disconnected Status 429"],
      ["500", { status: 500 }, "Disconnected Status 500"],
      ["503", { status: 503 }, "Disconnected Status 503"],
      ["a transport failure", "transport", "Disconnected Transport"],
    ];
    for (const [title, reply, expected] of cases) {
      it.effect(`${title}: ${expected}, then a second request`, () =>
        Effect.scoped(
          Effect.gen(function* () {
            const { script, source } = unsynced([reply, { status: 200, open: true }]);
            const read = yield* source.read;
            const connection = yield* connectionOf(read);
            assert.strictEqual(describeState(yield* connection.current), expected);
            assert.strictEqual(script.requests.length, 1);
            yield* TestClock.adjust("500 millis");
            yield* settle;
            assert.strictEqual(script.requests.length, 2);
            assert.strictEqual(describeState(yield* connection.current), "Connected");
          }).pipe(randomAt(AT_MAX)),
        ));
    }
  });

  describe("the wait before a retry is full jitter, capped (inv-refused-terminal's counterpart)", () => {
    it.effect("with Random at its ceiling the waits just under 500, 1000, … 16000 ms, then 30000 ms", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { script, source } = unsynced(Array.from({ length: 10 }, () => ({ status: 503 })));
          yield* source.read;
          for (const [index, cap] of [500, 1_000, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000].entries()) {
            yield* TestClock.adjust(cap - 1);
            yield* settle;
            assert.strictEqual(script.requests.length, index + 1, `no request before ${cap} ms`);
            yield* TestClock.adjust(1);
            yield* settle;
            assert.strictEqual(script.requests.length, index + 2, `a request by ${cap} ms`);
          }
        }).pipe(randomAt(AT_MAX)),
      ));

    it.effect("with Random at zero the retry is immediate", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { script, source } = unsynced([{ status: 503 }, { status: 200, open: true }]);
          yield* source.read;
          yield* TestClock.adjust(0);
          yield* settle;
          assert.strictEqual(script.requests.length, 2);
        }).pipe(randomAt(0)),
      ));

    it.effect("a connection that delivers a frame resets the wait to the first step", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { script, source } = unsynced([
            { status: 503 },
            { status: 503 },
            { status: 200, open: true, frames: [{ event: "synced", data: '{"backlog":0}' }] },
            { status: 503 },
          ]);
          yield* source.read;
          yield* TestClock.adjust(500);
          yield* settle;
          yield* TestClock.adjust(1_000);
          yield* settle;
          assert.strictEqual(script.requests.length, 3);
          script.endBody(2);
          yield* settle;
          yield* TestClock.adjust(499);
          yield* settle;
          assert.strictEqual(script.requests.length, 3, "the next wait is the first step, not the fourth");
          yield* TestClock.adjust(1);
          yield* settle;
          assert.strictEqual(script.requests.length, 4);
        }).pipe(randomAt(AT_MAX)),
      ));

    it.effect("a 2xx stream that closes before any frame keeps backing off", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { script, source } = unsynced([
            { status: 503 },
            { status: 503 },
            { status: 200, open: true },
            { status: 503 },
          ]);
          yield* source.read;
          yield* TestClock.adjust(500);
          yield* settle;
          yield* TestClock.adjust(1_000);
          yield* settle;
          assert.strictEqual(script.requests.length, 3);
          script.endBody(2);
          yield* settle;
          yield* TestClock.adjust(1_999);
          yield* settle;
          assert.strictEqual(script.requests.length, 3, "the next wait is the third step, not the first");
          yield* TestClock.adjust(1);
          yield* settle;
          assert.strictEqual(script.requests.length, 4);
        }).pipe(randomAt(AT_MAX)),
      ));
  });

  describe("a reconnect resumes where the last connection stopped", () => {
    const [a, b, c] = ["a", "b", "c"].map((id) => decisionRecord({ evaluationId: id }));

    it.effect("sends Last-Event-ID, the last record frame's id, and none on the first attempt", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const frames = yield* backlogFramesOf([a, b].flatMap((r) => (r === undefined ? [] : [r])));
          const second = yield* backlogFramesOf([c].flatMap((r) => (r === undefined ? [] : [r])));
          const { script, source } = unsynced([
            { status: 200, frames },
            { status: 200, frames: second, open: true },
          ]);
          yield* source.read;
          yield* settle;
          yield* TestClock.adjust(500);
          yield* settle;
          assert.strictEqual(script.requests.length, 2);
          assert.strictEqual(script.requests[0]?.headers["last-event-id"], undefined);
          assert.strictEqual(script.requests[1]?.headers["last-event-id"], frames[1]?.id);
          assert.isString(frames[1]?.id);
        }).pipe(randomAt(AT_MAX)),
      ));

    it.effect("onRetry hears the wait and the resume id before the wait starts, once per retry, and never for a refusal", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const frames = yield* backlogFramesOf([a, b].flatMap((r) => (r === undefined ? [] : [r])));
          const retries: Array<{ readonly delay: Duration.Duration; readonly lastEventId: string | undefined }> = [];
          const script = scriptedClient([
            { status: 503 },
            { status: 200, frames },
            { status: 403 },
          ]);
          const source = sourceFromStream({
            url: URL_,
            httpClient: script.layer,
            syncTimeout: 0,
            onRetry: (retry) => {
              retries.push(retry);
            },
          });
          yield* source.read;
          yield* settle;
          assert.deepStrictEqual(retries.map((retry) => [Duration.toMillis(retry.delay), retry.lastEventId]), [[500, undefined]]);
          yield* TestClock.adjust(500);
          yield* settle;
          yield* TestClock.adjust(500);
          yield* settle;
          assert.strictEqual(script.requests.length, 3);
          assert.deepStrictEqual(
            retries.map((retry) => [Duration.toMillis(retry.delay), retry.lastEventId]),
            [[500, undefined], [500, frames[1]?.id]],
          );
          assert.isString(frames[1]?.id);
          yield* TestClock.adjust(30_000);
          yield* settle;
          assert.strictEqual(retries.length, 2, "a 403 is a refusal and ends the source, so nothing retries");
        }).pipe(randomAt(AT_MAX)),
      ));

    it.effect("a connection cut mid-prelude resumes into the same prelude", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const frames = yield* backlogFramesOf([a, b].flatMap((r) => (r === undefined ? [] : [r])));
          const [first, second, synced] = frames;
          const script = scriptedClient([
            { status: 200, frames: first === undefined ? [] : [first] },
            { status: 200, frames: [second, synced].flatMap((f) => (f === undefined ? [] : [f])), open: true },
          ]);
          const source = sourceFromStream({ url: URL_, httpClient: script.layer });
          const reading = yield* Effect.forkScoped(source.read, { startImmediately: true });
          yield* settle;
          yield* TestClock.adjust(500);
          yield* settle;
          const read = yield* Fiber.await(reading);
          assert.isTrue(Exit.isSuccess(read));
          if (Exit.isSuccess(read)) assert.deepStrictEqual(idsOf(read.value.backlog), ["a", "b"]);
        }).pipe(randomAt(AT_MAX)),
      ));
  });

  it.effect("headers run once per attempt, and each request carries that attempt's value", () =>
    Effect.scoped(
      Effect.gen(function* () {
        let issued = 0;
        const { script, source } = unsynced(
          [{ status: 503 }, { status: 503 }, { status: 200, open: true }],
          { headers: Effect.sync(() => ({ authorization: `Bearer ${(issued += 1)}` })) },
        );
        yield* source.read;
        yield* TestClock.adjust(500);
        yield* settle;
        yield* TestClock.adjust(1_000);
        yield* settle;
        assert.deepStrictEqual(
          script.requests.map((request) => request.headers["authorization"]),
          ["Bearer 1", "Bearer 2", "Bearer 3"],
        );
        assert.isTrue(script.requests.every((request) => request.url === URL_));
      }).pipe(randomAt(AT_MAX)),
    ));

  it.effect("a headers effect that dies is a failed attempt: Disconnected Transport, no request, and the next attempt still runs", () =>
    Effect.scoped(
      Effect.gen(function* () {
        let attempts = 0;
        const { script, source } = unsynced([{ status: 200, open: true }], {
          headers: Effect.suspend(() => ((attempts += 1) === 1 ? Effect.die("token store down") : Effect.succeed({ authorization: "Bearer two" }))),
        });
        const read = yield* source.read;
        const connection = yield* connectionOf(read);
        yield* settle;
        assert.strictEqual(describeState(yield* connection.current), "Disconnected Transport");
        assert.strictEqual(script.requests.length, 0);
        yield* TestClock.adjust("500 millis");
        yield* settle;
        assert.strictEqual(attempts, 2);
        assert.strictEqual(script.requests.length, 1);
        assert.strictEqual(script.requests[0]?.headers["authorization"], "Bearer two");
        assert.strictEqual(describeState(yield* connection.current), "Connected");
      }).pipe(randomAt(AT_MAX)),
    ));

  describe("closing the read's scope ends everything it started", () => {
    it.effect("during a backoff sleep: no request follows", () =>
      Effect.gen(function* () {
        const scope = yield* Scope.make();
        const { script, source } = unsynced([{ status: 503 }, { status: 200, open: true }]);
        yield* Scope.provide(source.read, scope);
        yield* Scope.close(scope, Exit.void);
        yield* TestClock.adjust("1 hour");
        yield* settle;
        assert.strictEqual(script.requests.length, 1);
      }).pipe(randomAt(AT_MAX)));

    it.effect("during an open request: it is interrupted and no request follows", () =>
      Effect.gen(function* () {
        const scope = yield* Scope.make();
        const never = Latch.makeUnsafe(false);
        const { script, source } = unsynced([{ status: 200, hold: never }, { status: 200, open: true }]);
        yield* Scope.provide(source.read, scope);
        yield* settle;
        assert.strictEqual(script.requests.length, 1);
        assert.strictEqual(script.interrupted(), 0);
        yield* Scope.close(scope, Exit.void);
        yield* settle;
        assert.strictEqual(script.interrupted(), 1);
        yield* TestClock.adjust("1 hour");
        yield* settle;
        assert.strictEqual(script.requests.length, 1);
      }).pipe(randomAt(AT_MAX)));
  });
});

describe("sourceFromStream — dropped records across connections (beh-dropped, beh-source)", () => {
  /** A record frame on a hand-chosen cursor, as a server that lost the records between would write it. */
  const at = (id: string, evaluationId: string, event: "backlog" | "message" = "message"): DecisionStreamFrame => ({
    event,
    id,
    data: Result.match(encodeStoredRecordString(decisionRecord({ evaluationId })), {
      onSuccess: (text) => text,
      onFailure: () => assert.fail("a test record encodes"),
    }),
  });
  const synced: DecisionStreamFrame = { event: "synced", data: '{"backlog":0}' };

  /** Reads the first connection's prelude, lets one reconnect happen, and answers what was dropped. */
  const droppedAfterReconnect = (first: ReadonlyArray<DecisionStreamFrame>, second: ReadonlyArray<DecisionStreamFrame>) =>
    Effect.scoped(
      Effect.gen(function* () {
        const script = scriptedClient([
          { status: 200, frames: first },
          { status: 200, frames: second, open: true },
        ]);
        const read = yield* sourceFromStream({ url: URL_, httpClient: script.layer }).read;
        yield* settle;
        yield* TestClock.adjust(500);
        yield* settle;
        return yield* read.dropped ?? Effect.die("a stream source sets dropped");
      }).pipe(randomAt(AT_MAX)),
    );

  it.effect("a gap inside a connection is the server's queue and a gap across a reconnect is the disconnect gap", () =>
    Effect.gen(function* () {
      const dropped = yield* droppedAfterReconnect(
        [synced, at("7.1", "a"), at("7.2", "b"), at("7.4", "c")],
        [at("7.7", "d")],
      );
      assert.deepStrictEqual(dropped, { serverQueue: 1, disconnectGap: GapCount.Exact({ count: 2 }) });
    }));

  it.effect("a reconnect whose first record names another epoch is an unknown gap, never 0", () =>
    Effect.gen(function* () {
      const dropped = yield* droppedAfterReconnect([synced, at("7.1", "a")], [at("8.1", "b")]);
      assert.deepStrictEqual(dropped.disconnectGap, GapCount.Unknown());
    }));

  it.effect("a reconnect that resumes with nothing missing counts nothing", () =>
    Effect.gen(function* () {
      const dropped = yield* droppedAfterReconnect([synced, at("7.1", "a"), at("7.2", "b")], [at("7.3", "c")]);
      assert.deepStrictEqual(dropped, NO_DROPS);
    }));

  describe("through mergeSources", () => {
    const stream = (frames: ReadonlyArray<DecisionStreamFrame>) =>
      sourceFromStream({
        url: URL_,
        httpClient: scriptedClient([{ status: 200, frames: [synced, ...frames], open: true }]).layer,
      });

    it.effect("a merge holds its parts' connections, and a stream part's dropped is combined with addDropped", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const merged = mergeSources([sourceFromRecords([decisionRecord()]), stream([at("7.1", "a"), at("7.3", "b")])]);
          const read = yield* merged.read;
          yield* settle;
          assert.strictEqual(read.connections?.length, 1);
          const alone: DroppedRecords = { serverQueue: 1, disconnectGap: GapCount.Exact({ count: 0 }) };
          assert.deepStrictEqual(yield* read.dropped ?? Effect.die("merge sets dropped"), addDropped(NO_DROPS, alone));
        }),
      ));

    it.effect("two stream sources keep both connections, in order", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const read = yield* mergeSources([stream([]), stream([])]).read;
          assert.strictEqual(read.connections?.length, 2);
        }),
      ));

    it.effect("a merge of in-process sources has no connections at all", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const read = yield* mergeSources([sourceFromRecords([]), sourceFromRecords([])]).read;
          assert.isFalse("connections" in read);
        }),
      ));
  });
});

/**
 * Every behaviour the `EventSource` source's tests pinned, on `sourceFromStream`.
 *
 * Ported with the inputs and expected values they had: the transport double is a scripted
 * `HttpClient` serving the same frames as SSE text, and the only changed expectation is the
 * construction error's name prefix. `EventSource`'s own surface (its listener registration,
 * `withCredentials`, the global and the injected `open`) has no counterpart: the host's client layer
 * owns credentials, and the source names no global.
 */
describe("ported from the EventSource source", () => {
  type Extra = Omit<StreamSourceOptions, "url" | "httpClient">;
  const synced0: WireFrame = { event: "synced", data: '{"backlog":0}' };
  const message = (data: string): WireFrame => ({ event: "message", data });
  const backlogFrame = (data: string): WireFrame => ({ event: "backlog", data });
  const ids = (records: ReadonlyArray<StoredRecord> | undefined) => (records ?? []).map((r) => r.record.evaluationId);

  /** A source over one open connection that serves `frames`. */
  const serving = (frames: ReadonlyArray<WireFrame>, extra?: Extra): Source =>
    sourceFromStream({
      url: URL_,
      httpClient: scriptedClient([{ status: 200, frames, open: true }]).layer,
      ...extra,
    });

  /** One scoped read of `source`: its backlog (absent stays absent) and `count` live records. */
  const readOnce = (source: Source, count: number) =>
    Effect.scoped(
      Effect.gen(function* () {
        const read = yield* source.read;
        const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, count)));
        return { hasBacklog: "backlog" in read, backlog: read.backlog, live };
      }),
    );

  /** Serves an empty prelude and `frames` as live messages, and collects exactly `count` of them. */
  const collect = (frames: ReadonlyArray<string>, count: number, extra?: Extra) =>
    Effect.map(readOnce(serving([synced0, ...frames.map(message)], extra), count), (got) => got.live);

  /** A record as the frame data a current server emits: the stored-record envelope's text. */
  const frameOf = (record: StoredRecord): string =>
    Result.match(encodeStoredRecordString(record), {
      onSuccess: (text) => text,
      onFailure: (error) => assert.fail(`refused: ${error.refusal._tag}`),
    });

  /** Record JSON text inside an envelope, kept byte-for-byte: what a current server sends around it. */
  const enveloped = (recordText: string, environment = "Server"): string =>
    `{"environment":${JSON.stringify(environment)},"record":${recordText}}`;

  /** Reads one log annotation without an `as`. */
  const annotationOf = (annotations: unknown, key: string): unknown =>
    typeof annotations === "object" && annotations !== null && key in annotations
      ? Object.entries(annotations).find(([k]) => k === key)?.[1]
      : undefined;

  describe("the prelude (ADR-QD-097)", () => {
    it.effect("requests at once and hands syncTimeout to the decoder: a silent server's backlog is absent", () =>
      Effect.gen(function* () {
        const script = scriptedClient([{ status: 200, open: true }]);
        const source = sourceFromStream({ url: URL_, httpClient: script.layer, syncTimeout: "500 millis" });

        const reading = yield* Effect.forkChild(
          Effect.scoped(Effect.map(source.read, (read) => "backlog" in read)),
          { startImmediately: true },
        );
        yield* settle;
        assert.strictEqual(script.requests.length, 1);
        yield* TestClock.adjust("499 millis");
        assert.isUndefined(reading.pollUnsafe());
        yield* TestClock.adjust("1 millis");
        assert.isFalse(yield* Fiber.join(reading));
      }));

    it.effect("a backlog frame that does not decode is reported and left out of the backlog", () =>
      Effect.gen(function* () {
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const source = serving(
          [
            backlogFrame("}{ not json"),
            backlogFrame(frameOf(decisionRecord({ evaluationId: "kept" }))),
            { event: "synced", data: '{"backlog":2}' },
            message(frameOf(decisionRecord({ evaluationId: "live" }))),
          ],
          { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
        );

        const got = yield* readOnce(source, 1);
        assert.deepStrictEqual(ids(got.backlog), ["kept"]);
        assert.deepStrictEqual(reported, [["}{ not json", DecodeRefusal.NotJson()]]);
      }));
  });

  describe("a reader's live lag is bounded by capacity, its prelude never", () => {
    const LAG = "the reader kept more than capacity live frames";
    const UNREFUSED = "a bad capacity was not refused at construction";
    const record = (id: string, at: number) => frameOf(decisionRecord({ evaluationId: id, at }));

    it.effect("a reader that has not pulled live reads only the newest capacity records", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const read = yield* serving(
            [synced0, ...[1, 2, 3, 4, 5].map((n) => message(record(`m${n}`, n)))],
            { capacity: 3 },
          ).read;
          yield* settle;
          const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, 3)));
          assert.deepStrictEqual(ids(live), ["m3", "m4", "m5"], LAG);
        }),
      ));

    it.effect("records arriving after the read, one at a time, to a reader that has not pulled live: it reads only the newest capacity", () =>
      Effect.scoped(
        Effect.gen(function* () {
          let body: ReadableStreamDefaultController<Uint8Array> | undefined;
          const stream = new ReadableStream<Uint8Array>({
            start: (controller) => {
              body = controller;
              controller.enqueue(new TextEncoder().encode(sseBody([synced0])));
            },
          });
          const client = HttpClient.make((request) =>
            Effect.succeed(HttpClientResponse.fromWeb(request, new Response(stream, { status: 200, headers: EVENT_STREAM_HEADERS })))
          );
          const read = yield* sourceFromStream({
            url: URL_,
            httpClient: Layer.succeed(HttpClient.HttpClient, client),
            capacity: 3,
          }).read;
          for (let i = 0; i < 50; i += 1) {
            body?.enqueue(new TextEncoder().encode(sseBody([message(record(`m${i}`, i + 1))])));
          }
          yield* settle;
          const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, 3)));
          assert.deepStrictEqual(ids(live), ["m47", "m48", "m49"], LAG);
        }),
      ));

    for (const capacity of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      it(`capacity ${capacity} is refused at construction, before anything is requested`, () => {
        const script = scriptedClient([]);
        const options = { url: URL_, httpClient: script.layer, capacity };
        assert.throws(
          () => sourceFromStream(options),
          `sourceFromStream: capacity must be a positive integer, got ${capacity}`,
          undefined,
          UNREFUSED,
        );
        assert.strictEqual(script.requests.length, 0);
      });
    }

    for (const syncTimeout of [
      Number.POSITIVE_INFINITY,
      Number.NaN,
      -1,
      "Infinity",
      "-1 millis",
      Duration.infinity,
    ] satisfies ReadonlyArray<Duration.Input>) {
      it(`syncTimeout ${String(syncTimeout)} is refused at construction, before anything is requested`, () => {
        const script = scriptedClient([]);
        const options = { url: URL_, httpClient: script.layer, syncTimeout };
        assert.throws(
          () => sourceFromStream(options),
          `sourceFromStream: syncTimeout must be a finite, non-negative duration, got ${String(syncTimeout)}`,
          undefined,
          "a bad syncTimeout was not refused at construction",
        );
        assert.strictEqual(script.requests.length, 0);
      });
    }

    it("a zero syncTimeout is accepted at construction", () => {
      assert.doesNotThrow(() => sourceFromStream({ url: URL_, httpClient: scriptedClient([]).layer, syncTimeout: 0 }));
    });

    it("a refused capacity says why zero is refused", () => {
      assert.throws(
        () => sourceFromStream({ url: URL_, httpClient: scriptedClient([]).layer, capacity: 0 }),
        /zero is refused because a sliding queue of zero keeps nothing, and a reader of zero would silently stream nothing/,
      );
    });

    it.effect("a prelude larger than capacity arrives whole, and the live records after it are intact", () =>
      Effect.gen(function* () {
        const frames = [
          ...[1, 2, 3, 4, 5].map((n) => backlogFrame(record(`b${n}`, n))),
          { event: "synced", data: '{"backlog":5}' },
          message(record("m1", 6)),
          message(record("m2", 7)),
        ];
        const got = yield* readOnce(serving(frames, { capacity: 3 }), 2);
        assert.deepStrictEqual(ids(got.backlog), ["b1", "b2", "b3", "b4", "b5"], "the backlog was truncated");
        assert.deepStrictEqual(ids(got.live), ["m1", "m2"]);
      }));

    it("capacity 1 and an absent capacity are accepted at construction", () => {
      assert.doesNotThrow(() => sourceFromStream({ url: URL_, httpClient: scriptedClient([]).layer, capacity: 1 }));
      assert.doesNotThrow(() => sourceFromStream({ url: URL_, httpClient: scriptedClient([]).layer }));
    });
  });

  describe("the environment comes off the wire", () => {
    it.effect("the environment is the frame's, not the reader's", () =>
      Effect.gen(function* () {
        const source = serving([
          backlogFrame(frameOf(decisionRecord({ evaluationId: "edge-1", environment: "Edge" }))),
          { event: "synced", data: '{"backlog":1}' },
          message(frameOf(decisionRecord({ evaluationId: "srv-1", environment: "Server" }))),
        ]);
        const got = yield* readOnce(source, 1);
        assert.deepStrictEqual(got.backlog?.map((r) => r.environment), ["Edge"]);
        assert.deepStrictEqual(got.live.map((r) => r.environment), ["Server"]);
      }));

    it.effect("a bare frame — what a server older than 0.10 sends — is Malformed, never given a label", () =>
      Effect.gen(function* () {
        const bare = Result.getOrThrow(encodeSinkRecordString(decisionRecord({ evaluationId: "old" }).record));
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const source = serving(
          [synced0, message(bare), message(frameOf(decisionRecord({ evaluationId: "after" })))],
          { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
        );
        const got = yield* readOnce(source, 1);
        assert.strictEqual(reported.length, 1);
        assert.strictEqual(reported[0]?.[0], bare);
        assert.strictEqual(reported[0]?.[1]._tag, "Malformed");
        assert.deepStrictEqual(ids(got.live), ["after"]);
      }));
  });

  it.effect("a well-formed frame becomes a stored record", () =>
    Effect.gen(function* () {
      const got = yield* collect([frameOf(decisionRecord({ evaluationId: "a" }))], 1);

      assert.strictEqual(got.length, 1);
      assert.strictEqual(got[0]?.record.evaluationId, "a");
      assert.strictEqual(got[0]?.environment, "Server");
      // Built by the decode as one `StoredRecord` (a `Data.Class`), so `.pipe`
      // is there on the envelope and not lost to a spread.
      assert.strictEqual(typeof got[0]?.pipe, "function");
    }));

  it.effect("a frame that is not JSON drops that row, and says the transport broke", () =>
    Effect.gen(function* () {
      const reported: Array<[string, DecodeRefusal]> = [];

      const got = yield* collect(
        ["}{ not json", frameOf(decisionRecord({ evaluationId: "after" }))],
        1,
        { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
      );

      assert.deepStrictEqual(reported, [["}{ not json", DecodeRefusal.NotJson()]]);
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  it.effect("JSON that fails to decode drops that row, and says the protocol disagreed", () =>
    Effect.gen(function* () {
      const reported: Array<[string, DecodeRefusal]> = [];

      const got = yield* collect(
        [
          enveloped(JSON.stringify({ _tag: "Decision", version: 1, evaluationId: 42 })),
          frameOf(decisionRecord({ evaluationId: "after" })),
        ],
        1,
        { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
      );

      assert.strictEqual(reported.length, 1);
      assert.strictEqual(reported[0]?.[1]._tag, "Malformed");
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  it.effect("a policy nested past MAX_DECODE_DEPTH is dropped, not a stream-killing defect", () =>
    Effect.gen(function* () {
      const reported: Array<[string, DecodeRefusal]> = [];

      let policy: unknown = { _tag: "HasRole", role: "x" };
      for (let i = 0; i < MAX_DECODE_DEPTH + 10; i++) {
        policy = { _tag: "Not", policy };
      }
      const deepFrame = enveloped(JSON.stringify({
        _tag: "Decision",
        evaluationId: "too-deep",
        at: 0,
        subjectId: "attacker",
        policy,
      }));

      const got = yield* collect(
        [deepFrame, frameOf(decisionRecord({ evaluationId: "after" }))],
        1,
        { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
      );

      assert.strictEqual(reported.length, 1);
      assert.deepStrictEqual(reported[0]?.[1], DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH }));
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  it.effect("a Decision frame with no outcome is dropped as Malformed, never rebuilt", () =>
    Effect.gen(function* () {
      const reported: Array<readonly [string, DecodeRefusal]> = [];
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        version: 1,
        evaluationId: "broken",
        at: 1,
        subjectId: "alice",
        policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
      }));

      const got = yield* collect([frame, frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: (bad, refusal) => reported.push([bad, refusal]),
      });

      assert.strictEqual(reported.length, 1);
      assert.strictEqual(reported[0]?.[0], frame);
      assert.strictEqual(reported[0]?.[1]._tag, "Malformed");
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  /** A Decision whose own decision says allow beside a trace that says deny. */
  const contradiction = enveloped(JSON.stringify({
    _tag: "Decision",
    version: 1,
    evaluationId: "contradiction",
    at: 1,
    subjectId: "alice",
    policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
    outcome: {
      _tag: "Decided",
      decision: {
        _tag: "Allow",
        evaluationId: "contradiction",
        subjectId: "alice",
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: false, reason: "no", children: [], obligations: [] },
        obligations: [],
      },
    },
  }));

  it.effect("a decision that contradicts its own trace is dropped as Inconsistent", () =>
    Effect.gen(function* () {
      const reported: Array<readonly [string, DecodeRefusal]> = [];

      const got = yield* collect([contradiction, frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: (bad, refusal) => reported.push([bad, refusal]),
      });

      assert.deepStrictEqual(reported, [[contradiction, DecodeRefusal.Inconsistent({ disagreement: "Verdict" })]]);
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  describe("wire versions", () => {
    const record = decisionRecord({ evaluationId: "versioned" });
    /** The record's own wire text, as a server on this release frames it. */
    const recordText = JSON.stringify(JSON.parse(frameOf(record)).record);
    const framed = enveloped(recordText);
    /** A frame whose record carries one more field, or one fewer. */
    const withField = (key: string, value: unknown): string =>
      enveloped(JSON.stringify({ ...JSON.parse(recordText), [key]: value }));
    /** The record as a release before 0.10 wrote it: no `version`, the decision under `decided`. */
    const pre010 = (() => {
      const { version: _version, outcome, ...rest } = JSON.parse(recordText);
      return enveloped(JSON.stringify({ ...rest, decided: outcome.decision }));
    })();

    it.effect("a v1 frame, as this release writes it, decodes to the record", () =>
      Effect.gen(function* () {
        assert.strictEqual(JSON.parse(recordText).version, 1);
        const got = yield* collect([framed], 1);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));

    it.effect("a frame with an unknown envelope key decodes (a newer server's additive metadata)", () =>
      Effect.gen(function* () {
        const got = yield* collect([withField("traceparent", "00-abc")], 1);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));

    it.effect("a pre-0.10 record (no version key) is dropped as UnsupportedVersion, never upgraded", () =>
      Effect.gen(function* () {
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const got = yield* collect([pre010, framed], 1, {
          onMalformed: (frame, refusal) => reported.push([frame, refusal]),
        });
        assert.strictEqual(reported.length, 1);
        assert.strictEqual(reported[0]?.[0], pre010);
        assert.strictEqual(reported[0]?.[1]._tag, "UnsupportedVersion");
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));

    it.effect("a version-5 frame is dropped as UnsupportedVersion, not as Malformed", () =>
      Effect.gen(function* () {
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const newer = withField("version", 5);
        const got = yield* collect([newer, framed], 1, {
          onMalformed: (frame, refusal) => reported.push([frame, refusal]),
        });
        assert.deepStrictEqual(reported, [[newer, DecodeRefusal.UnsupportedVersion({ version: 5, supported: WIRE_VERSIONS })]]);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));
  });

  it.effect("without onMalformed the drop is logged, with the frame attached", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();

      const got = yield* collect(["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1).pipe(
        Effect.provide(logger),
      );

      assert.strictEqual(got[0]?.record.evaluationId, "after");
      assert.strictEqual(logs.length, 1);
      assert.include(String(logs[0]?.message), "not a decision record");
      assert.include(String(annotationOf(logs[0]?.annotations, "qadi.frame")), "not json");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.refusal"), "NotJson");
      assert.isUndefined(annotationOf(logs[0]?.annotations, "qadi.reason"));
    }));

  it.effect("the default warning says which refusal, never the decoder's message", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        version: 1,
        evaluationId: "broken",
        at: 1,
        subjectId: "alice",
        policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
      }));

      yield* collect([frame, frameOf(decisionRecord({ evaluationId: "after" }))], 1).pipe(
        Effect.provide(logger),
      );

      assert.strictEqual(logs.length, 1);
      assert.strictEqual(String(logs[0]?.message), "qadi/devtools: a frame was not a decision record");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.refusal"), "Malformed");
      assert.isUndefined(annotationOf(logs[0]?.annotations, "qadi.reason"));
      const others = Object.entries(Object(logs[0]?.annotations)).filter(([key]) => key !== "qadi.frame");
      assert.isFalse(JSON.stringify(others).includes("Missing key"));
    }));

  it.effect("a throwing onMalformed is logged by name and the stream keeps running", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();

      const got = yield* collect(["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: () => {
          throw new RangeError("secret sender text");
        },
      }).pipe(Effect.provide(logger));

      assert.strictEqual(got[0]?.record.evaluationId, "after");
      assert.strictEqual(logs.length, 1);
      assert.strictEqual(String(logs[0]?.message), "qadi/devtools: onMalformed threw");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.thrown"), "RangeError");
      assert.isFalse(JSON.stringify(logs[0]).includes("secret sender text"));
    }));

  it.effect("an onMalformed that throws a non-Error is logged by its type", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();

      const got = yield* collect(["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: () => {
          // oxlint-disable-next-line no-throw-literal
          throw "secret sender text";
        },
      }).pipe(Effect.provide(logger));

      assert.strictEqual(got[0]?.record.evaluationId, "after");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.thrown"), "string");
      assert.isFalse(JSON.stringify(logs[0]).includes("secret sender text"));
    }));

  // `thrownName` runs on a foreign value, so it must be total: a defect there would end the stream.
  const hostileThrows: ReadonlyArray<readonly [string, () => never, string]> = [
    [
      "a revoked proxy",
      () => {
        const { proxy, revoke } = Proxy.revocable({}, {});
        revoke();
        throw proxy;
      },
      "unknown",
    ],
    [
      "an Error whose name getter throws",
      () => {
        const error = new Error("secret sender text");
        Object.defineProperty(error, "name", {
          get: () => {
            throw new Error("secret sender text");
          },
        });
        throw error;
      },
      "unknown",
    ],
    [
      "an Error whose name is not a string",
      () => {
        const error = new Error("secret sender text");
        Object.defineProperty(error, "name", { value: { sender: "secret sender text" } });
        throw error;
      },
      "object",
    ],
  ];
  for (const [title, thrower, expected] of hostileThrows) {
    it.effect(`an onMalformed that throws ${title} is logged as ${expected} and the stream keeps running`, () =>
      Effect.gen(function* () {
        const { lines: logs, layer: logger } = collectingLogger();

        const got = yield* collect(["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
          onMalformed: thrower,
        }).pipe(Effect.provide(logger));

        assert.strictEqual(got[0]?.record.evaluationId, "after");
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.thrown"), expected);
        assert.isFalse(JSON.stringify(logs[0]).includes("secret sender text"));
      }));
  }

  describe("the connection", () => {
    const a = frameOf(decisionRecord({ evaluationId: "a" }));

    // The error that preceded `EventSource`'s own reconnect is a state here: `Disconnected`, seen once.
    it.effect("a connection error is reported and the stream keeps running", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { script, source } = unsynced(["transport", { status: 200, frames: [synced0, message(a)], open: true }]);
          const read = yield* source.read;
          const seen = yield* watch(yield* connectionOf(read));
          yield* TestClock.adjust("500 millis");
          yield* settle;
          const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, 1)));
          assert.deepStrictEqual(seen.filter((state) => state.startsWith("Disconnected")), ["Disconnected Transport"]);
          assert.strictEqual(script.requests.length, 2);
          assert.strictEqual(live[0]?.record.evaluationId, "a");
        }).pipe(randomAt(AT_MAX)),
      ));

    it.effect("a connection error that nothing watches is not a crash", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const { source } = unsynced(["transport", { status: 200, frames: [synced0, message(a)], open: true }]);
          const read = yield* source.read;
          yield* TestClock.adjust("500 millis");
          yield* settle;
          const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, 1)));
          assert.strictEqual(live[0]?.record.evaluationId, "a");
        }).pipe(randomAt(AT_MAX)),
      ));

    it.effect("the connection is closed when the stream's scope ends", () =>
      Effect.gen(function* () {
        const counting = countingClient([synced0, message(a)]);
        const source = sourceFromStream({ url: URL_, httpClient: counting.layer });
        yield* readOnce(source, 1);
        yield* settle;
        assert.strictEqual(counting.counts.closed, 1);
      }));

    it.effect("requests the url, forwards frames labelled by the wire, and closes with the scope", () =>
      Effect.gen(function* () {
        const counting = countingClient([
          synced0,
          message(frameOf(decisionRecord({ evaluationId: "viaStream", environment: "Edge" }))),
        ]);
        const got = yield* readOnce(sourceFromStream({ url: URL_, httpClient: counting.layer }), 1);
        yield* settle;
        assert.deepStrictEqual(counting.counts.urls, [URL_]);
        assert.strictEqual(got.live[0]?.record.evaluationId, "viaStream");
        // The frame's label, not one this reader stated.
        assert.strictEqual(got.live[0]?.environment, "Edge");
        assert.strictEqual(counting.counts.closed, 1);
      }));
  });

  describe("dropped records (BEH-QD-911, INV-QD-470)", () => {
    const record = (id: string) => frameOf(decisionRecord({ evaluationId: id }));
    const at = (id: string | undefined, evaluationId: string): WireFrame => ({
      event: "message",
      id,
      data: record(evaluationId),
    });

    /** Reads `count` live records from `source`, then what the read says was dropped. */
    const droppedAfter = (source: Source, count: number) =>
      Effect.scoped(
        Effect.gen(function* () {
          const read = yield* source.read;
          yield* Stream.runDrain(Stream.take(read.live, count));
          return yield* read.dropped ?? Effect.die("a source built here sets dropped");
        }),
      );

    it.effect("a gap between ids on one connection is the server's queue", () =>
      Effect.gen(function* () {
        const dropped = yield* droppedAfter(serving([synced0, at("7.1", "a"), at("7.4", "b")]), 2);
        assert.deepStrictEqual(dropped, { serverQueue: 2, disconnectGap: GapCount.Exact({ count: 0 }) });
      }));

    it.live("a gap across a connection error is the disconnect gap", () =>
      Effect.gen(function* () {
        const script = scriptedClient([
          { status: 200, frames: [synced0, at("7.1", "a")] },
          { status: 200, frames: [at("7.4", "b")], open: true },
        ]);
        const dropped = yield* droppedAfter(sourceFromStream({ url: URL_, httpClient: script.layer }), 2);
        assert.deepStrictEqual(dropped, { serverQueue: 0, disconnectGap: GapCount.Exact({ count: 2 }) });
      }).pipe(randomAt(0)));

    it.effect("an event without a last event id counts nothing", () =>
      Effect.gen(function* () {
        const dropped = yield* droppedAfter(serving([synced0, at("", "a"), at(undefined, "b")]), 2);
        assert.deepStrictEqual(dropped, NO_DROPS);
      }));
  });

  describe("what onMalformed receives, one frame per drop", () => {
    /** The record's own wire text, as a server on this release frames it. */
    const recordText = JSON.stringify(JSON.parse(frameOf(decisionRecord({ evaluationId: "versioned" }))).record);

    /** Delivers `frame`, then one good record, and returns what `onMalformed` was told. */
    const droppedFrame = (frame: string) =>
      Effect.gen(function* () {
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const got = yield* collect([frame, frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
          onMalformed: (bad, refusal) => reported.push([bad, refusal]),
        });
        return { reported, delivered: got[0]?.record.evaluationId };
      });

    it.effect("a frame that is not JSON: NotJson", () =>
      Effect.gen(function* () {
        const frame = "}{ not json";
        const { reported, delivered } = yield* droppedFrame(frame);
        assert.deepStrictEqual(reported, [[frame, DecodeRefusal.NotJson()]]);
        assert.strictEqual(delivered, "after");
      }));

    it.effect("a frame nested past the decode bound: TooDeep", () =>
      Effect.gen(function* () {
        let policy: unknown = { _tag: "HasRole", role: "x" };
        for (let i = 0; i < MAX_DECODE_DEPTH + 10; i++) {
          policy = { _tag: "Not", policy };
        }
        const frame = enveloped(JSON.stringify({
          _tag: "Decision",
          evaluationId: "too-deep",
          at: 0,
          subjectId: "attacker",
          policy,
        }));
        const { reported, delivered } = yield* droppedFrame(frame);
        assert.deepStrictEqual(reported, [[frame, DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH })]]);
        assert.strictEqual(delivered, "after");
      }));

    it.effect("a bare record, not an envelope: Malformed", () =>
      Effect.gen(function* () {
        const frame = Result.getOrThrow(encodeSinkRecordString(decisionRecord({ evaluationId: "old" }).record));
        const { reported, delivered } = yield* droppedFrame(frame);
        assert.deepStrictEqual(reported, [
          [frame, DecodeRefusal.Malformed({ message: 'Missing key\n  at ["environment"]' })],
        ]);
        assert.strictEqual(delivered, "after");
      }));

    it.effect("a version-4 record: UnsupportedVersion", () =>
      Effect.gen(function* () {
        const frame = enveloped(JSON.stringify({ ...JSON.parse(recordText), version: 4 }));
        const { reported, delivered } = yield* droppedFrame(frame);
        assert.deepStrictEqual(reported, [[frame, DecodeRefusal.UnsupportedVersion({ version: 4, supported: WIRE_VERSIONS })]]);
        assert.strictEqual(delivered, "after");
      }));

    it.effect("a record that contradicts its own trace: Inconsistent", () =>
      Effect.gen(function* () {
        const { reported, delivered } = yield* droppedFrame(contradiction);
        assert.deepStrictEqual(reported, [[contradiction, DecodeRefusal.Inconsistent({ disagreement: "Verdict" })]]);
        assert.strictEqual(delivered, "after");
      }));
  });
});

describe("sourceFromStream credentials (ADR-QD-245, DVPRE-02)", () => {
  /** What each request's `FetchHttpClient.RequestInit` held when the client was asked, from a client that serves an empty prelude. */
  const initsOf = (options: Partial<StreamSourceOptions>, host?: globalThis.RequestInit) => {
    const inits: Array<globalThis.RequestInit | undefined> = [];
    const client = HttpClient.make((request) =>
      Effect.gen(function* () {
        inits.push(Option.getOrUndefined(yield* Effect.serviceOption(FetchHttpClient.RequestInit)));
        return HttpClientResponse.fromWeb(
          request,
          new Response(sseBody([{ event: "synced", data: '{"backlog":0}' }]), { status: 200, headers: EVENT_STREAM_HEADERS }),
        );
      }),
    );
    return Effect.scoped(
      Effect.gen(function* () {
        yield* sourceFromStream({ url: URL_, httpClient: Layer.succeed(HttpClient.HttpClient, client), ...options }).read;
        return inits;
      }),
    ).pipe(host === undefined ? (self) => self : Effect.provideService(FetchHttpClient.RequestInit, host));
  };

  it.effect("credentials: include is the request's, over a host RequestInit that is kept", () =>
    Effect.gen(function* () {
      const inits = yield* initsOf({ credentials: "include" }, { credentials: "omit", mode: "cors" });
      assert.deepStrictEqual(inits[0], { credentials: "include", mode: "cors" });
    }));

  it.effect("without the option the host's RequestInit is untouched, and with none there is none", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual((yield* initsOf({}, { credentials: "include" }))[0], { credentials: "include" });
      assert.strictEqual((yield* initsOf({}))[0], undefined);
    }));
});
