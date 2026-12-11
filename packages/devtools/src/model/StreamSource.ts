/**
 * The HTTP source: the decision stream fetched through the host's `HttpClient`.
 *
 * `sourceFromStream` is the second implementation of the `Source` seam over HTTP and the one that
 * sends headers: it fetches the stream URL through an `HttpClient` the host provides
 * (`FetchHttpClient.layer` in a browser), reads the body as Server-Sent Events with
 * `effect/encoding/Sse`, and hands each frame's event, id and data to `@qadi/core`'s
 * `decodeDecisionStream`, which owns the stream's order and reads each record through
 * `decodeStoredRecordString`. The model names no transport global, so it runs under any runtime
 * that supplies a client, a CLI included.
 *
 * **A token never goes in the URL.** `headers` is an effect run once per connection attempt, so a
 * token refreshed between attempts is the next request's, and the request URL is exactly
 * `options.url`.
 *
 * **Every failure degrades a row or a connection, never the panel.** A frame that does not decode
 * is reported through `onMalformed` and skipped, exactly as the `EventSource` source did.
 */
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Random from "effect/Random";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import * as Sse from "effect/encoding/Sse";
import * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type { DecodeRefusal, ReceivedFrame } from "@qadi/core";
import { decodeDecisionStream, DecisionStreamEvent } from "@qadi/core";
import { withRequestInit } from "./RequestInitOverlay.ts";
import { checkedReadBounds, DisconnectCause, recordDecoder, SourceState } from "./Source.ts";
import type { Source } from "./Source.ts";

/** What {@link sourceFromStream} is told. */
export interface StreamSourceOptions {
  /** The stream's URL, requested exactly as given: nothing from `headers` is ever placed in it. */
  readonly url: string;
  /**
   * The host's `HttpClient` (`FetchHttpClient.layer` in a browser), provided inside each read so
   * `Source.read` keeps its `Scope`-only requirement.
   */
  readonly httpClient: Layer.Layer<HttpClient.HttpClient>;
  /**
   * Whether the request carries cookies: `"include"` for a stream on another origin that authenticates by
   * session cookie (the server's `cors` then needs `credentials: true`). Absent leaves the reader's
   * `FetchHttpClient.RequestInit`, and with none the fetch default, which sends cookies to the same origin only.
   */
  readonly credentials?: RequestCredentials | undefined;
  /**
   * Request headers, run once per connection attempt so a refreshed token is used on the next
   * attempt. Absent sends none beyond `accept`. An effect that fails or dies is an attempt that could not be made
   * (`Disconnected` with a `Transport` cause): the source backs off and asks again, and is never left waiting.
   */
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  /** How long to wait for the prelude. Defaults to two seconds. */
  readonly syncTimeout?: Duration.Input | undefined;
  /**
   * Live records a reader may fall behind by before the oldest is dropped; never bounds the
   * backlog. Defaults to `DEFAULT_LOG_CAPACITY`.
   */
  readonly capacity?: number | undefined;
  /**
   * A frame arrived that is not a record, with `@qadi/core`'s refusal as decoded
   * (`describeDecodeRefusal` words it). Replaces the default log.
   */
  readonly onMalformed?: ((frame: string, refusal: DecodeRefusal) => void) | undefined;
  /**
   * A connection ended and the source will ask again: how long it will wait (its own capped, jittered backoff, the
   * wait it is about to sleep and not an estimate) and the id of the last record frame it received, which the next
   * request sends as `Last-Event-ID` (`undefined` before any). Called once per retry, before the wait starts, and
   * never for a refusal, which ends the source. It must not throw: it runs inside the connection loop.
   */
  readonly onRetry?:
    | ((retry: { readonly delay: Duration.Duration; readonly lastEventId: string | undefined }) => void)
    | undefined;
}

/** The one media type a stream is requested as. */
const EVENT_STREAM = "text/event-stream";

/**
 * The first step of the retry wait's ceiling, in milliseconds: the ceiling doubles with each failed
 * attempt in a row (ADR-QD-237).
 */
export const BACKOFF_BASE_MILLIS = 500;

/**
 * The most a retry ever waits, in milliseconds, however many attempts have failed in a row
 * (ADR-QD-237): a stream a deploy has taken down is asked again at least this often, and never in
 * a storm.
 */
export const BACKOFF_CAP_MILLIS = 30_000;

/**
 * The wait before the retry that follows `failures` attempts in a row that delivered no
 * frame: full jitter, uniform in `[0, min(cap, base * 2^failures))`, drawn from effect's
 * `Random` so a test pins it. Full jitter rather than a fixed step so a fleet of readers whose
 * server restarted does not come back together.
 */
const backoffMillis = Effect.fn("qadi.devtools.sourceFromStream.backoff")(function* (failures: number) {
  return yield* Random.nextBetween(0, Math.min(BACKOFF_CAP_MILLIS, BACKOFF_BASE_MILLIS * 2 ** failures));
});

/** Where the connection loop stands between attempts; changed only by the loop and its attempt. */
interface Position {
  /** The next attempt's label: frames of one attempt are one connection (BEH-QD-911). */
  connection: number;
  /** Attempts in a row that delivered no frame. */
  failures: number;
  /** The id of the last record frame received on any connection: what a resume sends back. */
  lastEventId: string | undefined;
}

/** How a response status is met: served, worth another attempt, or an answer that will not change. */
type StatusClass = "Served" | "Retried" | "Refused";

/**
 * 2xx is served (when it is an event stream, which `connect` checks); 408, 429 and 5xx are the server
 * or the path being busy and are retried; any other status is a refusal that asking again will not
 * change, and ends the source.
 */
const statusClass: (status: number) => StatusClass = Match.type<number>().pipe(
  Match.when((status) => status >= 200 && status < 300, (): StatusClass => "Served"),
  Match.whenOr(408, 429, (): StatusClass => "Retried"),
  Match.when((status) => status >= 500 && status < 600, (): StatusClass => "Retried"),
  Match.orElse((): StatusClass => "Refused"),
);

/** The event this stream speaks, or `undefined` for a name it does not (such a frame is ignored). */
const decisionEventOf = (name: string): DecisionStreamEvent | undefined =>
  DecisionStreamEvent.literals.find((literal) => literal === name);

/**
 * One connection attempt: the request, its answer, and, for a served one, its body as frames.
 *
 * Answers the state the attempt ended in (never `Connecting` or `Connected`). `onConnected` runs
 * the moment a served response arrives. Every frame goes to `frames` labelled with `connection`,
 * so core can tell a gap inside one connection (the server's queue) from a gap across two (the
 * disconnect). Tracing is off for the request: a devtools request is not a decision to trace, and
 * a `traceparent` header would be one more thing for a cross-origin stream to be refused for.
 */
const connect = Effect.fn("qadi.devtools.sourceFromStream.connect")(
  function* (
    options: StreamSourceOptions,
    frames: Queue.Enqueue<ReceivedFrame, Cause.Done>,
    position: Position,
    onConnected: Effect.Effect<void>,
  ) {
    const connection = position.connection;
    position.connection += 1;
    // Run again for every attempt, so a token refreshed since the last one is this request's. A host effect that fails
    // or dies (a throwing token read) is an attempt that could not be made, which is the transport's, so the loop backs
    // off and asks again; an interruption is not an answer and passes through.
    const ran = yield* Effect.exit(options.headers ?? Effect.succeed({}));
    if (Exit.isFailure(ran)) {
      return Cause.hasInterrupts(ran.cause)
        ? yield* Effect.failCause(ran.cause)
        : SourceState.Disconnected({ cause: DisconnectCause.Transport() });
    }
    const headers = ran.value;
    const request = HttpClientRequest.get(options.url).pipe(
      HttpClientRequest.setHeader("accept", EVENT_STREAM),
      HttpClientRequest.setHeaders(headers),
      // The resume position is this source's to state, so it comes after the host's headers.
      position.lastEventId === undefined
        ? (self) => self
        : HttpClientRequest.setHeader("last-event-id", position.lastEventId),
    );
    // Each attempt owns its own scope, so ending it aborts the request and releases the body.
    const client = HttpClient.withScope(yield* HttpClient.HttpClient);
    const answered = yield* Effect.result(
      Effect.provideService(client.execute(request), HttpClient.TracerPropagationEnabled, false).pipe(
        options.credentials === undefined ? (self) => self : withRequestInit({ credentials: options.credentials }),
      ),
    );
    if (answered._tag === "Failure") return SourceState.Disconnected({ cause: DisconnectCause.Transport() });
    const response = answered.success;
    const served = statusClass(response.status);
    if (served === "Refused") return SourceState.Refused({ status: response.status });
    if (served === "Retried") {
      return SourceState.Disconnected({ cause: DisconnectCause.Status({ status: response.status }) });
    }
    // A served answer that is not an event stream (a login page a redirect led to, say) is an answer
    // asking again will not change, so it is a refusal and ends the source (BEH-QD-916, INV-QD-471).
    const mediaType = Option.getOrElse(Headers.get(response.headers, "content-type"), () => "");
    if (!mediaType.trim().toLowerCase().startsWith(EVENT_STREAM)) {
      return SourceState.Refused({ status: response.status });
    }
    yield* onConnected;
    const body = yield* Effect.result(
      response.stream.pipe(
        Stream.decodeText(),
        Stream.pipeThroughChannel(Sse.decode()),
        Stream.runForEach((event) =>
          Effect.sync(() => {
            const name = decisionEventOf(event.event);
            if (name === undefined) return;
            // A frame arrived, so the connection did serve: the wait after it starts from the first step again.
            position.failures = 0;
            // An empty id is no id, as the browser's `EventSource` reads it.
            const id = event.id === undefined || event.id === "" ? undefined : event.id;
            // `synced` has no position of its own: the last id is always a record's.
            if (name !== "synced" && id !== undefined) position.lastEventId = id;
            Queue.offerUnsafe(frames, { event: name, data: event.data, id, connection });
          })),
      ),
    );
    // A body that ends is `Ended`; one that fails is the transport's, whatever it said.
    return SourceState.Disconnected({
      cause: body._tag === "Success" ? DisconnectCause.Ended() : DisconnectCause.Transport(),
    });
  },
  Effect.scoped,
);

/**
 * The decision stream, fetched through the host's `HttpClient`, as a {@link Source}.
 *
 * A plain value, so a React host passes it to the dock with no runner: each `read` builds the
 * host's client layer in the read's own scope, connects, and hands the frames to
 * `@qadi/core`'s `decodeDecisionStream`. The connection lives exactly as long as that scope.
 *
 * `capacity` and `syncTimeout` are checked here, at construction, as they were for the
 * `EventSource` source.
 */
export const sourceFromStream = (options: StreamSourceOptions): Source => {
  const { capacity, syncTimeout } = checkedReadBounds("sourceFromStream", options);
  const decodeRecord = recordDecoder(options.onMalformed);
  return {
    read: Effect.gen(function* () {
      const context = yield* Layer.build(options.httpClient);
      // Unbounded, and kept small by core's reader, whose one collector fiber drains it while
      // waiting for the prelude and after; a count bound here would truncate the prelude (ADR-QD-220).
      const frames = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connecting());
      const set = (next: SourceState) => SubscriptionRef.set(state, next);
      const position: Position = { connection: 0, failures: 0, lastEventId: undefined };
      // Served. The wait is reset by a frame (in `connect`), not by this: a server that accepts and closes
      // at once must back off, not be asked again at the first step each time.
      const connected = set(SourceState.Connected());
      // The loop ends only on a refusal; the read's scope interrupts it, mid-request or mid-sleep.
      // Every connection's frames go to the one queue, so a connection cut mid-prelude resumes into
      // the same prelude, as the `EventSource` source's did.
      const loop = Effect.gen(function* () {
        while (true) {
          const ended = yield* connect(options, frames, position, connected);
          yield* set(ended);
          if (ended._tag === "Refused") return;
          const wait = yield* backoffMillis(position.failures);
          yield* Effect.sync(() =>
            options.onRetry?.({ delay: Duration.millis(wait), lastEventId: position.lastEventId }),
          );
          yield* Effect.sleep(wait);
          position.failures += 1;
          yield* set(SourceState.Connecting());
        }
      });
      yield* Effect.forkScoped(
        loop.pipe(Effect.ensuring(Queue.end(frames)), Effect.provideContext(context)),
        { startImmediately: true },
      );
      const read = yield* decodeDecisionStream(Stream.fromQueue(frames), { syncTimeout, capacity, decodeRecord });
      return {
        ...read,
        connections: [{ current: SubscriptionRef.get(state), changes: SubscriptionRef.changes(state) }],
      };
    }),
  };
};
