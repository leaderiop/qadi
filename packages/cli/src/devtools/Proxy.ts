import { devtoolsPath } from "@qadi/http";
import type { DevtoolsRoute } from "@qadi/http";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { SESSION_HEADER } from "../IslandContract.ts";
import { routeUrl } from "../Upstream.ts";
import type { Upstream } from "../Upstream.ts";
import type { SecretCheck } from "./Secret.ts";

/** One proxied route: the devtools route it forwards and the path it answers below `/u/<index>`. */
export interface ProxyRoute<R extends DevtoolsRoute = DevtoolsRoute> {
  readonly route: R;
  readonly path: `/${string}`;
}

/**
 * The proxy's whole route set, one row per devtools route (DVCLI-03, T-127-79).
 *
 * Indexed by {@link DevtoolsRoute} and each path read from `devtoolsPath`, so a route the server preset gains is a compile
 * error here until it has a row, and no segment is spelled twice. Nothing a request carries adds a row or a path suffix.
 */
export const PROXY_ROUTES: { readonly [R in DevtoolsRoute]: ProxyRoute<R> } = {
  decisions: { route: "decisions", path: devtoolsPath("decisions") },
  backlog: { route: "backlog", path: devtoolsPath("backlog") },
  permissions: { route: "permissions", path: devtoolsPath("permissions") },
  diagnostics: { route: "diagnostics", path: devtoolsPath("diagnostics") },
  remedies: { route: "remedies", path: devtoolsPath("remedies") },
  whoCan: { route: "whoCan", path: devtoolsPath("whoCan") },
  whyNot: { route: "whyNot", path: devtoolsPath("whyNot") },
};

/** The request headers the proxy forwards from the page: what a stream and its resume need, and nothing the page holds. */
export const FORWARDED_REQUEST_HEADERS: ReadonlyArray<string> = ["accept", "last-event-id"];

/** The response headers the proxy forwards to the page: the body's type and what a cache must key it on. */
export const FORWARDED_RESPONSE_HEADERS: ReadonlyArray<string> = ["content-type", "vary"];

type HeaderRecord = Readonly<Record<string, string | undefined>>;

const pick = (names: ReadonlyArray<string>, headers: HeaderRecord): Record<string, string> =>
  Object.fromEntries(
    names.flatMap((name) => {
      const value = headers[name];
      return value === undefined ? [] : [[name, value]];
    }),
  );

/** The headers of a page request that reach the upstream: {@link FORWARDED_REQUEST_HEADERS} and no other. */
export const forwardedRequestHeaders = (headers: HeaderRecord): Record<string, string> =>
  pick(FORWARDED_REQUEST_HEADERS, headers);

/** The headers of an upstream answer that reach the page: {@link FORWARDED_RESPONSE_HEADERS} and no other. */
export const forwardedResponseHeaders = (headers: HeaderRecord): Record<string, string> =>
  pick(FORWARDED_RESPONSE_HEADERS, headers);

const CANONICAL_INDEX = /^(?:0|[1-9][0-9]*)$/;

/**
 * The upstream an `<index>` names, or `undefined`: a canonical decimal (no sign, no leading zero, only digits) below the count.
 *
 * One spelling per upstream, so no second spelling can slip past a check made on the first (T-127-79).
 */
export const upstreamIndexOf = (text: string | undefined, count: number): number | undefined => {
  if (text === undefined || !CANONICAL_INDEX.test(text)) return undefined;
  const index = Number(text);
  return index < count ? index : undefined;
};

/** The path of a request target, as it was written: no query and no fragment, and no decoding. */
export const rawPathOf = (target: string): string => {
  const end = target.search(/[?#]/);
  return end === -1 ? target : target.slice(0, end);
};

/** An upstream answer with no body at all (a 404, a 200 of length 0): `stream` reports it as a failure, and it is an empty body. */
const isEmptyBody = (error: HttpClientError.HttpClientError): boolean => error.reason._tag === "EmptyBodyError";

/** What a refused page request answers: a status and no body, so it says nothing a hostile page could read. */
const refused = (status: number): HttpServerResponse.HttpServerResponse => HttpServerResponse.empty({ status });

/** The one request to the upstream: the page's allowlisted headers, then the configured list, with the body streamed back. */
const ask = (row: ProxyRoute, upstream: Upstream, headers: HeaderRecord) =>
  Effect.gen(function* () {
    const outgoing = HttpClientRequest.get(routeUrl(upstream.url, row.route)).pipe(
      HttpClientRequest.setHeaders(forwardedRequestHeaders(headers)),
      HttpClientRequest.setHeaders(yield* upstream.headers),
    );
    const client = yield* HttpClient.HttpClient;
    // A page that disconnects interrupts the request's fiber and cancels the body below, and the client aborts the upstream request.
    const answer = yield* client.execute(outgoing);
    // The body is streamed as the upstream writes it and never read here: an event stream is live, and a record is evidence.
    return HttpServerResponse.stream(Stream.catchIf(answer.stream, isEmptyBody, () => Stream.empty), {
      status: answer.status,
      headers: { ...forwardedResponseHeaders(answer.headers), "cache-control": "private, no-store" },
    });
  }).pipe(
    Effect.provide(upstream.clientLayer),
    // No trace headers: the request carries the page's two and the configured list, and nothing the proxy's own span would add.
    Effect.provideService(HttpClient.TracerPropagationEnabled, false),
    // An upstream that cannot be reached is a bad gateway with no body: the cause is never the page's to read.
    Effect.catchTag("HttpClientError", () => Effect.succeed(refused(502))),
  );

/** The answer to a proxied request: the secret, the index and the path are judged, then the upstream is asked once. */
const forward = (row: ProxyRoute, upstreams: ReadonlyArray<Upstream>, holdsSecret: SecretCheck) =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest;
    if (!(yield* holdsSecret(request.headers[SESSION_HEADER]))) return refused(403);
    const text = (yield* HttpRouter.params)["index"];
    const index = upstreamIndexOf(text, upstreams.length);
    const upstream = index === undefined ? undefined : upstreams[index];
    // The router may decode or merge what it matches; the path as written must be the canonical one, whole.
    if (upstream === undefined || rawPathOf(request.url) !== `/u/${text}${row.path}`) return refused(404);
    return yield* ask(row, upstream, request.headers);
  });

/**
 * `GET /u/<index>/<route>` for every devtools route, forwarded to upstream `index` with the CLI's credentials (DVCLI-03).
 *
 * The page never holds a credential: each request carries only the run's secret, and the headers the upstream sees are
 * {@link FORWARDED_REQUEST_HEADERS} from the page plus the configured list. An answer carries only
 * {@link FORWARDED_RESPONSE_HEADERS} and the proxy's own `Cache-Control: private, no-store`, so a cookie, a redirect target or
 * a CORS grant from the upstream never reaches the page, and nothing is followed.
 */
export const proxyRoutes = (upstreams: ReadonlyArray<Upstream>, holdsSecret: SecretCheck) =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      const router = yield* HttpRouter.HttpRouter;
      for (const row of Object.values(PROXY_ROUTES)) {
        yield* router.add("GET", `/u/:index${row.path}`, forward(row, upstreams, holdsSecret));
      }
    }),
  );
