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
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Random from "effect/Random";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { addDropped, encodeStoredRecordString, GapCount, NO_DROPS } from "@qadi/core";
import type { DecodeRefusal, DecisionStreamFrame, DroppedRecords, StoredRecord } from "@qadi/core";
import { sourceFromStream } from "../../src/model/StreamSource.ts";
import { mergeSources, sourceFromRecords } from "../../src/model/Source.ts";
import type { Source, SourceConnection, SourceState } from "../../src/model/Source.ts";
import { decisionRecord } from "../helpers.ts";
import { backlogFramesOf, liveFrame, sseBody } from "./sseText.ts";

const URL_ = "http://devtools.test/__decisions";

/**
 * One scripted answer: a response (`status`, SSE `frames`, whether the body stays `open`, and a
 * `hold` the answer waits for), or a transport failure.
 */
type Reply =
  | {
    readonly status: number;
    readonly frames?: ReadonlyArray<DecisionStreamFrame> | undefined;
    readonly open?: boolean | undefined;
    readonly hold?: Latch.Latch | undefined;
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
              { status: reply.status },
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
          HttpClientResponse.fromWeb(request, new Response(webBody(text, true, () => undefined), { status: 200 })),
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

    it.effect("a connection that reaches Connected resets the wait to the first step", () =>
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
          yield* TestClock.adjust(499);
          yield* settle;
          assert.strictEqual(script.requests.length, 3, "the next wait is the first step, not the fourth");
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
