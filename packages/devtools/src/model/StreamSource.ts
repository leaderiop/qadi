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
import type * as Cause from "effect/Cause";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import * as Sse from "effect/encoding/Sse";
import type * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type { DecodeRefusal, ReceivedFrame } from "@qadi/core";
import { decodeDecisionStream, DecisionStreamEvent } from "@qadi/core";
import { checkedReadBounds, DisconnectCause, recordDecoder, SourceState } from "./Source.ts";
import type { Source } from "./Source.ts";

/** What {@link sourceFromStream} is told. */
export interface StreamSourceOptions {
  /** The stream's URL, requested exactly as given: nothing from `headers` is ever placed in it. */
  readonly url: string;
  /**
   * The host's `HttpClient` (`FetchHttpClient.layer` in a browser), provided inside each read so
   * `Source.read` keeps its `Scope`-only requirement. Cookie credentials are the host's
   * `FetchHttpClient.RequestInit`, not an option here.
   */
  readonly httpClient: Layer.Layer<HttpClient.HttpClient>;
  /**
   * Request headers, run once per connection attempt so a refreshed token is used on the next
   * attempt. Absent sends none beyond `accept`.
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
}

/** The one media type a stream is requested as. */
const EVENT_STREAM = "text/event-stream";

/** How a response status is met: served, worth another attempt, or an answer that will not change. */
type StatusClass = "Served" | "Retried" | "Refused";

/**
 * 2xx is served; 408, 429 and 5xx are the server or the path being busy and are retried; any other
 * status is a refusal that asking again will not change, and ends the source.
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
const connect = (
  options: StreamSourceOptions,
  frames: Queue.Enqueue<ReceivedFrame, Cause.Done>,
  connection: number,
  onConnected: Effect.Effect<void>,
): Effect.Effect<SourceState, never, HttpClient.HttpClient> =>
  Effect.scoped(
    Effect.gen(function* () {
      const headers = yield* options.headers ?? Effect.succeed({});
      const request = HttpClientRequest.get(options.url).pipe(
        HttpClientRequest.setHeader("accept", EVENT_STREAM),
        HttpClientRequest.setHeaders(headers),
      );
      // Each attempt owns its own scope, so ending it aborts the request and releases the body.
      const client = HttpClient.withScope(yield* HttpClient.HttpClient);
      const answered = yield* Effect.result(
        Effect.provideService(client.execute(request), HttpClient.TracerPropagationEnabled, false),
      );
      if (answered._tag === "Failure") return SourceState.Disconnected({ cause: DisconnectCause.Transport() });
      const response = answered.success;
      const served = statusClass(response.status);
      if (served === "Refused") return SourceState.Refused({ status: response.status });
      if (served === "Retried") {
        return SourceState.Disconnected({ cause: DisconnectCause.Status({ status: response.status }) });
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
              Queue.offerUnsafe(frames, { event: name, data: event.data, id: event.id, connection });
            })),
        ),
      );
      // A body that ends is `Ended`; one that fails is the transport's, whatever it said.
      return SourceState.Disconnected({
        cause: body._tag === "Success" ? DisconnectCause.Ended() : DisconnectCause.Transport(),
      });
    }),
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
      yield* Effect.forkScoped(
        connect(options, frames, 0, set(SourceState.Connected())).pipe(
          Effect.flatMap(set),
          Effect.ensuring(Queue.end(frames)),
          Effect.provideContext(context),
        ),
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
