/**
 * The diagnostics route read from a client: one GET, one closed answer (ADR-QD-245, DVPRE-02).
 *
 * `fetchDiagnostics` requests a host's guarded diagnostics route (`diagnosticsRoute`) through the
 * host's `HttpClient` and answers {@link RemoteDiagnostics}: `Read` only for an exact 200 whose body
 * `decodeDiagnostics` accepts, `Refused` for any other status (an undecodable 200 is `Refused` with
 * 200), `Unreachable` for a transport failure. It never fails, so a caller that only wants to know
 * whether the route answers (the client preset's poll, the on-demand probe, the CLI) holds one rule
 * and never a second reading of a status.
 *
 * **A token never goes in the URL.** `headers` is an effect run once per call and the request URL is
 * exactly `options.url`. The request is `cache: "no-store"` and `redirect: "manual"`, so a stored
 * answer or a login page a redirect led to is not read as the server's reading: a browser reports the
 * opaque redirect as status 0 and Node's `fetch` the 3xx itself, and both are `Refused`. The host's own
 * `FetchHttpClient.RequestInit` is kept under those two fields, and `credentials` is the option that states
 * whether cookies travel (ADR-QD-245).
 *
 * **The wire's `Failed` wiring carries no text**, so a reading's `WiringRead.Failed` says only that
 * the server's wiring read failed; nothing from the body reaches a reason.
 */
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import type * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import { PORTS } from "@qadi/core";
import type { PortName, PortSpanAttributes, SpanFields } from "@qadi/core";
import { WiringRead } from "./Diagnostics.ts";
import type { DiagnosticsReading } from "./Diagnostics.ts";
import { decodeDiagnostics } from "./DiagnosticsWire.ts";
import type { DiagnosticsWire } from "./DiagnosticsWire.ts";
import { PortCallOutcome } from "./PortCalls.ts";
import type { PortCallLog, PortCallOf } from "./PortCalls.ts";
import { withRequestInit } from "./RequestInitOverlay.ts";

/** What {@link fetchDiagnostics} is told. */
export interface FetchDiagnosticsOptions {
  /** The diagnostics route's URL, requested exactly as given: nothing from `headers` is ever placed in it. */
  readonly url: string;
  /**
   * The host's `HttpClient` (`FetchHttpClient.layer` in a browser), provided around the one request.
   * A `FetchHttpClient.RequestInit` in the caller's context is kept and this call sets only `cache`,
   * `redirect` and, when given, `credentials` over it.
   */
  readonly httpClient: Layer.Layer<HttpClient.HttpClient>;
  /** Request headers, run once per call so a refreshed token is the next call's. Absent sends none. */
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  /**
   * Whether the request carries cookies: `"include"` for a route on another origin that authenticates by
   * session cookie (the server's `cors` then needs `credentials: true`). Absent leaves the caller's
   * `FetchHttpClient.RequestInit`, and with none the fetch default, which sends cookies to the same origin only.
   */
  readonly credentials?: RequestCredentials | undefined;
}

/**
 * Whether the server that answered says it is a development or a production deployment.
 *
 * `Undeclared` is a reading no server preset built: it states nothing, and a consumer takes it as not development.
 * Development is read from the body's own `deployment` key and from nothing else, never from the address the
 * request went to, since a production server reached over a loopback tunnel is still a production server (ADR-QD-249).
 */
export type Deployment = Data.TaggedEnum<{
  Development: {};
  Production: {};
  Undeclared: {};
}>;

export const Deployment = Data.taggedEnum<Deployment>();

/**
 * What one read of the diagnostics route came to.
 *
 * `Read` is the only case that carries a reading, and only an exact 200 whose body decodes strictly
 * makes it. It carries the server's {@link Deployment} beside the reading, because the deployment is a fact about
 * the server and the dock's merged reading has no place for it. `Refused` carries the status that was answered (0 for an opaque redirect, 200 for a body
 * that is no diagnostics wire).
 */
export type RemoteDiagnostics = Data.TaggedEnum<{
  Read: { readonly reading: DiagnosticsReading; readonly deployment: Deployment };
  Refused: { readonly status: number };
  Unreachable: {};
}>;

export const RemoteDiagnostics = Data.taggedEnum<RemoteDiagnostics>();

/** Words a wiring read the server reported as failed, whatever its body said. */
const SERVER_WIRING_FAILED = "the server's wiring read failed";

type WireCall = NonNullable<DiagnosticsWire["portCalls"]>["calls"][number];

/** An outcome the wire carries (a call's or an evaluation's), as the model's closed value. */
const outcomeOfWire: (wire: NonNullable<WireCall["outcome"]>) => PortCallOutcome = Match.type<
  NonNullable<WireCall["outcome"]>
>().pipe(
  Match.tagsExhaustive({
    Answered: () => PortCallOutcome.Answered(),
    Failed: ({ kind }) => PortCallOutcome.Failed({ kind }),
  }),
);

/**
 * One port's row from the wire's row: every declared field is read back through its own description,
 * so a value of the wrong type reads as absent and the rest are kept, as a collected row does.
 *
 * The wire names a row's fields by their row names, where `decode` reads span attributes by key, so
 * each field is laid under the description's key first. Monomorphic per call site (ARCH-94).
 */
const wireRowOf =
  <N extends PortName, Q extends SpanFields, Ans extends SpanFields, O>(d: {
    readonly port: N;
    readonly attributes: PortSpanAttributes<Q, Ans, O>;
  }) =>
  (call: WireCall) => {
    const attributesOf = (keys: Readonly<Record<string, string>>): ReadonlyMap<string, unknown> =>
      new Map(
        Object.entries(keys).flatMap(([prop, key]): ReadonlyArray<readonly [string, unknown]> => {
          const value = call.fields[prop];
          return value === undefined ? [] : [[key, value]];
        }),
      );
    const attempts = call.fields["attempts"];
    return {
      span: call.span,
      traceId: call.traceId,
      spanId: call.spanId,
      ...(call.parentSpanId === undefined ? {} : { parentSpanId: call.parentSpanId }),
      at: call.at,
      durationMillis: call.durationMillis,
      ...(call.outcome === undefined ? {} : { outcome: outcomeOfWire(call.outcome) }),
      _tag: d.port,
      ...(typeof attempts === "number" ? { attempts } : {}),
      ...d.attributes.question.decode(attributesOf(d.attributes.question.keys)),
      ...d.attributes.answer.decode(attributesOf(d.attributes.answer.keys)),
    };
  };

const ROWS_OF_WIRE: {
  readonly [K in PortName]: (call: WireCall) => PortCallOf<K>;
} = {
  AttributeResolver: wireRowOf(PORTS.AttributeResolver),
  DecisionHistory: wireRowOf(PORTS.DecisionHistory),
  RelationshipResolver: wireRowOf(PORTS.RelationshipResolver),
  CustomPredicate: wireRowOf(PORTS.CustomPredicate),
  SignatureHistory: wireRowOf(PORTS.SignatureHistory),
};

const callsOf = (calls: NonNullable<DiagnosticsWire["portCalls"]>): PortCallLog => ({
  calls: calls.calls.map((call) => ROWS_OF_WIRE[call._tag](call)),
  dropped: calls.dropped,
  capacity: calls.capacity,
  ...(calls.evictedThrough === undefined ? {} : { evictedThrough: calls.evictedThrough }),
  ...(calls.evaluations === undefined
    ? {}
    : {
        evaluations: calls.evaluations.map((row) => ({
          spanId: row.spanId,
          at: row.at,
          ...(row.durationMillis === undefined ? {} : { durationMillis: row.durationMillis }),
          ...(row.outcome === undefined ? {} : { outcome: outcomeOfWire(row.outcome) }),
        })),
      }),
});

const wiringOf: (wire: DiagnosticsWire["wiring"]) => WiringRead = Match.type<DiagnosticsWire["wiring"]>().pipe(
  Match.tagsExhaustive({
    NotHanded: () => WiringRead.NotHanded(),
    Failed: () => WiringRead.Failed({ reason: SERVER_WIRING_FAILED }),
    Read: ({ report }) =>
      WiringRead.Read({
        report: {
          ports: report.ports.map((row) => ({
            port: row.port,
            name: row.name,
            required: row.required,
            present: row.present,
            defaulted: row.defaulted,
            consequence: row.consequence,
          })),
          cache: { present: report.cache.present, size: report.cache.size },
        },
      }),
  }),
);

/**
 * A decoded wire as the reading the dock model takes.
 *
 * `log` is set only when the wire held both identity keys: the schema keeps each optional so a body
 * with one of them still decodes, and a half identity names no log (ADR-QD-245). Package-private.
 */
export const readingOfWire = (wire: DiagnosticsWire): DiagnosticsReading => ({
  wiring: wiringOf(wire.wiring),
  activity: wire.activity.map((row) => ({
    port: row.port,
    calls: row.calls,
    retries: row.retries,
    timeouts: row.timeouts,
    translationCalls: row.translationCalls,
  })),
  ...(wire.portCalls === undefined ? {} : { portCalls: callsOf(wire.portCalls) }),
  ...(wire.environment === undefined || wire.epoch === undefined
    ? {}
    : { log: { environment: wire.environment, epoch: wire.epoch } }),
});

/**
 * A decoded wire's deployment as the closed {@link Deployment}: an absent key is `Undeclared`.
 *
 * Package-private.
 */
export const deploymentOfWire: (wire: DiagnosticsWire) => Deployment = (wire) =>
  Match.value(wire.deployment).pipe(
    Match.when("development", () => Deployment.Development()),
    Match.when("production", () => Deployment.Production()),
    Match.when(undefined, () => Deployment.Undeclared()),
    Match.exhaustive,
  );

/**
 * One GET of `options.url` under the rules every devtools probe shares, read by `read`: the headers effect run
 * once, no `traceparent`, `cache: "no-store"`, `redirect: "manual"` over the host's own `RequestInit`.
 *
 * Answers the request's own failure as a `Failure` and reads no status itself, so `fetchDiagnostics` and
 * `fetchGrant` each hold one rule for a status and share the one request. A headers effect that dies
 * or fails is not caught here. Package-private.
 */
export const getOnce = <A, E>(
  options: FetchDiagnosticsOptions,
  read: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E>,
) =>
  Effect.gen(function* () {
    const headers = yield* options.headers ?? Effect.succeed({});
    const request = HttpClientRequest.get(options.url).pipe(HttpClientRequest.setHeaders(headers));
    const attempt = Effect.gen(function* () {
      const client = HttpClient.withScope(yield* HttpClient.HttpClient);
      return yield* read(yield* client.execute(request));
    }).pipe(
      Effect.scoped,
      Effect.provide(options.httpClient),
      // Read per request by the fetch client, from the fiber's context; the host's own stays under these.
      withRequestInit({
        ...(options.credentials === undefined ? {} : { credentials: options.credentials }),
        cache: "no-store",
        redirect: "manual",
      }),
      // A devtools request is not a decision to trace, and a `traceparent` is one more header to be refused for.
      Effect.provideService(HttpClient.TracerPropagationEnabled, false),
    );
    return yield* Effect.result(attempt);
  });

/**
 * `effect` with every failure and defect answered as `fallback`, so a caller is never left waiting on a fiber
 * that ended; an interruption is not an answer and passes through. Package-private.
 */
export const neverFailing = <A>(effect: Effect.Effect<A>, fallback: A): Effect.Effect<A> =>
  effect.pipe(
    Effect.catchCause((cause) => (Cause.hasInterrupts(cause) ? Effect.failCause(cause) : Effect.succeed(fallback))),
  );

const readDiagnostics = Effect.fn("qadi.devtools.fetchDiagnostics")(function* (
  options: FetchDiagnosticsOptions,
): Effect.fn.Return<RemoteDiagnostics> {
  const answer = yield* getOnce(options, (response) =>
    response.status !== 200
      ? Effect.succeed(RemoteDiagnostics.Refused({ status: response.status }))
      : Effect.map(response.text, (text) =>
          Result.match(decodeDiagnostics(text), {
            onFailure: () => RemoteDiagnostics.Refused({ status: 200 }),
            onSuccess: (wire) => RemoteDiagnostics.Read({ reading: readingOfWire(wire), deployment: deploymentOfWire(wire) }),
          }),
        ),
  );
  return Result.match(answer, {
    onFailure: () => RemoteDiagnostics.Unreachable(),
    onSuccess: (read) => read,
  });
});

/**
 * Reads a host's diagnostics route once.
 *
 * Never fails: every outcome is a {@link RemoteDiagnostics}, and a host's `headers` effect that dies or fails (a
 * throwing token read) answers `Unreachable` like any request that could not be made, so a caller is never left
 * waiting on a fiber that ended. An interruption is not an answer and passes through. The headers effect runs on
 * each call.
 */
export const fetchDiagnostics = (options: FetchDiagnosticsOptions): Effect.Effect<RemoteDiagnostics> =>
  neverFailing<RemoteDiagnostics>(readDiagnostics(options), RemoteDiagnostics.Unreachable());

