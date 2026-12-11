import { devtoolsPath } from "@qadi/http";
import type { DevtoolsRoute } from "@qadi/http";
import type { UntrustedRefusal } from "@qadi/core";
import { fetchDiagnostics } from "@qadi/devtools";
import type { Deployment, DiagnosticsReading, RemoteDiagnostics } from "@qadi/devtools";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import type * as Headers from "effect/http/Headers";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import type { HeaderList } from "./Credentials.ts";

/**
 * The upstream a command talks to: an origin, an optional path prefix and the label every sentence names it by.
 *
 * `label` is the scheme, host and prefix and nothing else, never a query, a fragment or a credential, so it is
 * the one form of the URL a refusal or a state line may print (DVCLI-01, T-127-04).
 */
export interface UpstreamUrl {
  readonly origin: string;
  readonly prefix: `/${string}` | undefined;
  readonly label: string;
}

/** What one probe of the upstream's diagnostics route came to (DVCLI-01), a closed set a command maps to one exit code. */
export type UpstreamRead = Data.TaggedEnum<{
  /** An exact 200 that decodes: the reading, and the deployment the server declared. */
  Granted: { readonly reading: DiagnosticsReading; readonly deployment: Deployment };
  /** A 401, a 403 or any other status that is no grant, no redirect and no absent route. */
  Refused: { readonly status: number };
  /** A 3xx, or the status 0 a browser gives an opaque redirect: never followed (DVCLI-01). */
  Redirected: { readonly status: number };
  /** A 404: the server mounts no diagnostics route. */
  NoDiagnostics: {};
  /** The request could not be made; `cause` is a tag and never a message. */
  Unreachable: { readonly cause: string };
  /** An exact 200 whose body is no diagnostics wire; the body is never kept. */
  Malformed: { readonly stage: UntrustedRefusal["_tag"] };
}>;

export const UpstreamRead = Data.taggedEnum<UpstreamRead>();

/** One upstream: its URL, the client layer every request goes through and the headers each request carries. */
export interface Upstream {
  readonly url: UpstreamUrl;
  /** An `HttpClient` that leaves every redirect manual, so a credential is never replayed to a redirect target. */
  readonly clientLayer: Layer.Layer<HttpClient.HttpClient>;
  /** The header list as one request carries it, each value read from its `Redacted` at send time. */
  readonly headers: Effect.Effect<Headers.Input>;
}

/**
 * The client over `fetch`, with every redirect left manual over whatever `RequestInit` a request already runs under.
 *
 * `FetchHttpClient` reads one `RequestInit` per request from the fiber's context, so a layer cannot carry it; the
 * transform overlays it on each request instead, keeping the `cache` and `credentials` a devtools probe states.
 */
const manualRedirectClient: Layer.Layer<HttpClient.HttpClient> = Layer.effect(
  HttpClient.HttpClient,
  Effect.map(
    HttpClient.HttpClient,
    HttpClient.transform((response) =>
      Effect.flatMap(Effect.serviceOption(FetchHttpClient.RequestInit), (host) =>
        Effect.provideService(response, FetchHttpClient.RequestInit, { ...Option.getOrUndefined(host), redirect: "manual" }),
      ),
    ),
  ),
).pipe(Layer.provide(FetchHttpClient.layer));

/**
 * The one client a command builds for an upstream (DVCLI-01).
 *
 * Headers are a list of pairs, so a name given twice reaches the server as one comma-joined value (HTTP's own rule for
 * a repeated field) and never as one silently replacing the other. A credential name repeated is refused when the
 * credentials are read, so only a header that is not a secret can be given twice.
 */
export const makeUpstream = (url: UpstreamUrl, headers: HeaderList): Upstream => ({
  url,
  clientLayer: manualRedirectClient,
  headers: Effect.sync(() => headers.map((header) => [header.name, Redacted.value(header.value)] as const)),
});

/** The one tag the probe can name for a request that could not be made: `fetchDiagnostics` collapses every cause to it. */
const TRANSPORT_FAILED = "TransportError";

/** What a status that is no grant means: an absent route, a redirect never followed, an undecodable 200, or a refusal. */
const refusedRead = (status: number): UpstreamRead =>
  status === 404
    ? UpstreamRead.NoDiagnostics()
    : status === 0 || (status >= 300 && status < 400)
      ? UpstreamRead.Redirected({ status })
      : status === 200
        ? UpstreamRead.Malformed({ stage: "Malformed" })
        : UpstreamRead.Refused({ status });

const upstreamReadOf: (answer: RemoteDiagnostics) => UpstreamRead = Match.type<RemoteDiagnostics>().pipe(
  Match.tagsExhaustive({
    Read: ({ reading, deployment }) => UpstreamRead.Granted({ reading, deployment }),
    Refused: ({ status }) => refusedRead(status),
    Unreachable: () => UpstreamRead.Unreachable({ cause: TRANSPORT_FAILED }),
  }),
);

/** `<origin><prefix>/<segment>` for one devtools route, resolved only through `devtoolsPath` (DVCLI-01). */
export const routeUrl = (url: UpstreamUrl, route: DevtoolsRoute): string =>
  url.origin + devtoolsPath(route, url.prefix);

/**
 * Asks the upstream's diagnostics route once and answers what it said (DVCLI-01).
 *
 * It never fails: every answer, a refusal and a transport failure included, is an {@link UpstreamRead}. Only
 * `fetchDiagnostics` reads the body, through its strict decoder, so nothing here decodes an upstream byte.
 */
export const probeRead = (upstream: Upstream): Effect.Effect<UpstreamRead> =>
  fetchDiagnostics({
    url: routeUrl(upstream.url, "diagnostics"),
    httpClient: upstream.clientLayer,
    headers: upstream.headers,
  }).pipe(Effect.map(upstreamReadOf));
