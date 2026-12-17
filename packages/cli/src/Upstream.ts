import { devtoolsPath } from "@qadi/http";
import type { DevtoolsRoute } from "@qadi/http";
import type { UntrustedRefusal } from "@qadi/core";
import { cliText, fetchDiagnostics, fetchGrant, Grant } from "@qadi/devtools";
import type { Deployment, DevtoolsCapability, DiagnosticsReading, RemoteDiagnostics } from "@qadi/devtools";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Ref from "effect/Ref";
import * as CliError from "effect/cli/CliError";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as Headers from "effect/http/Headers";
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
  /** A 401, a 403 or any other 4xx that is no absent route, and any other status no other member names. */
  Refused: { readonly status: number };
  /** A 5xx, a 408 or a 429: the server could not answer now, the statuses the dock's stream source retries. */
  Unavailable: { readonly status: number };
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

/**
 * Whether a status says the server could not answer now: a 5xx, a 408 or a 429.
 *
 * The same statuses `@qadi/devtools`' stream source classes as transient and retries, so `qadi tail` and the dock agree that
 * a deploy's 503 is a server that is down for a moment, not a refusal of the viewer.
 */
export const isUnavailableStatus = (status: number): boolean =>
  (status >= 500 && status < 600) || status === 408 || status === 429;

/** What a status that is no grant means: an absent route, a redirect never followed, an undecodable 200, a failing server, or a refusal. */
const refusedRead = (status: number): UpstreamRead =>
  status === 404
    ? UpstreamRead.NoDiagnostics()
    : status === 0 || (status >= 300 && status < 400)
      ? UpstreamRead.Redirected({ status })
      : status === 200
        ? UpstreamRead.Malformed({ stage: "Malformed" })
        : isUnavailableStatus(status)
          ? UpstreamRead.Unavailable({ status })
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

/**
 * Asks whether the upstream grants this viewer a capability, on every call and never from a kept answer (T-127-61): a
 * revocation takes effect at the next ask.
 *
 * Nothing here keeps an answer, and `fetchGrant` makes the one request each time and holds the one rule for a grant (an exact
 * 204), so a server that revokes a grant is believed at the next call and a CLI-side table of grants cannot exist. A refusal
 * and a redirect are `NotGranted`. A server that could not answer is not a missing permission: the status the client saw is
 * read beside the grant, and a 5xx, a 408 or a 429 fails as `UpstreamUnavailableStatus` and a request that was never answered
 * as `UpstreamUnreachable`, the refusals the read probe gives the same answers.
 */
export const grantOf = (
  upstream: Upstream,
  capability: DevtoolsCapability,
): Effect.Effect<Grant, UpstreamUnavailableStatus | UpstreamUnreachable> =>
  Effect.gen(function* () {
    const seen = yield* Ref.make(Option.none<number>());
    const observed = Layer.effect(
      HttpClient.HttpClient,
      Effect.map(HttpClient.HttpClient, HttpClient.tap((response) => Ref.set(seen, Option.some(response.status)))),
    ).pipe(Layer.provide(upstream.clientLayer));
    const grant = yield* fetchGrant(capability, {
      url: routeUrl(upstream.url, capability),
      httpClient: observed,
      headers: upstream.headers,
    });
    if (Grant.$is("Granted")(grant)) return grant;
    const status = yield* Ref.get(seen);
    if (Option.isNone(status)) return yield* new UpstreamUnreachable({ label: upstream.url.label, cause: TRANSPORT_FAILED });
    if (isUnavailableStatus(status.value)) return yield* new UpstreamUnavailableStatus({ status: status.value });
    return grant;
  });

/** The hosts `http:` may name: the loopback addresses, as `URL.hostname` spells them. */
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(["127.0.0.1", "[::1]", "localhost"]);

const isPrefix = (path: string): path is `/${string}` => path.startsWith("/");

/**
 * The URL had userinfo. `scheme` and `host` are the URL's, and nothing of the userinfo is kept.
 *
 * The sentence is `cliText.startup.credentialInUrl`.
 */
export class CredentialInUrl extends Data.TaggedError("CredentialInUrl")<{
  readonly scheme: string;
  readonly host: string;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.credentialInUrl(this.scheme, this.host);
  }
}

/**
 * The URL is `http:` to a host that is not loopback while a credential is configured; `label` is the URL's scheme, host
 * and prefix.
 *
 * There is no flag that overrides it. The sentence is `cliText.startup.insecureUpstream`.
 */
export class InsecureUpstream extends Data.TaggedError("InsecureUpstream")<{
  readonly label: string;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.insecureUpstream(this.label);
  }
}

/**
 * The upstream text is no URL, or its scheme is neither `https:` nor `http:`.
 *
 * `reason` is closed and the text is never kept: it may be `user:secret@host`, which parses as a URL of scheme `user`.
 */
export class UsageRefused extends Data.TaggedError("UsageRefused")<{
  readonly reason: "NotAUrl" | "Scheme";
}> {
  override get [CliError.userMessage](): string {
    return this.reason === "NotAUrl" ? cliText.startup.upstreamNotUrl : cliText.startup.upstreamScheme;
  }
}

/**
 * The upstream's diagnostics route answered a status that is no grant, a redirect or an absent route; `status` is the status.
 *
 * Exit `Refused`. A 401 and a 403 read as a token that cannot read; any other status as a refusal of the stream.
 */
export class UpstreamRefused extends Data.TaggedError("UpstreamRefused")<{
  readonly status: number;
}> {
  override get [CliError.userMessage](): string {
    return this.status === 401 || this.status === 403
      ? cliText.refusals.unreadable(this.status)
      : cliText.refusals.refusedStream(this.status);
  }
}

/**
 * The upstream answered a 5xx, a 408 or a 429: it failed, timed out or is limiting requests, and may answer later.
 *
 * Exit `Unreachable`, the class a script retries, never `Refused`, which tells it the token lacks a permission. The sentence is
 * `cliText.refusals.unavailable`.
 */
export class UpstreamUnavailableStatus extends Data.TaggedError("UpstreamUnavailableStatus")<{
  readonly status: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.unavailable(this.status);
  }
}

/** The upstream redirected, and the CLI does not follow redirects with credentials. Exit `Refused`. */
export class UpstreamRedirected extends Data.TaggedError("UpstreamRedirected")<{
  readonly status: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.redirected(this.status);
  }
}

/** The upstream mounts no diagnostics route. Exit `Refused`. */
export class NoDiagnosticsRoute extends Data.TaggedError("NoDiagnosticsRoute")<{}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.noDiagnostics;
  }
}

/** The upstream could not be reached; `label` is the upstream's, `cause` a tag. Exit `Unreachable`. */
export class UpstreamUnreachable extends Data.TaggedError("UpstreamUnreachable")<{
  readonly label: string;
  readonly cause: string;
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.unreachable(this.label, this.cause);
  }
}

/** The upstream answered a body that does not decode; `stage` is the stage that refused it, never the body. Exit `Malformed`. */
export class UpstreamMalformed extends Data.TaggedError("UpstreamMalformed")<{
  readonly stage: UntrustedRefusal["_tag"];
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.malformed(this.stage);
  }
}

/** The refusals an upstream's answer to the read probe comes to, one per answer that is no grant. */
export type UpstreamRefusal =
  | NoDiagnosticsRoute
  | UpstreamMalformed
  | UpstreamRedirected
  | UpstreamRefused
  | UpstreamUnavailableStatus
  | UpstreamUnreachable;

/** An {@link UpstreamRead} that is no grant. */
export type UpstreamNotGranted = Exclude<UpstreamRead, { readonly _tag: "Granted" }>;

/**
 * The refusal an answer that is no grant comes to.
 *
 * `label` is the upstream's, which only an unreachable upstream's sentence names. Every refusal carries the sentence and
 * the exit code of its own answer, so a command that fails with it needs no mapping of its own.
 */
export const refusalOfNotGranted = (read: UpstreamNotGranted, label: string): UpstreamRefusal =>
  Match.value(read).pipe(
    Match.tagsExhaustive({
      Refused: ({ status }) => new UpstreamRefused({ status }),
      Unavailable: ({ status }) => new UpstreamUnavailableStatus({ status }),
      Redirected: ({ status }) => new UpstreamRedirected({ status }),
      NoDiagnostics: () => new NoDiagnosticsRoute(),
      Unreachable: ({ cause }) => new UpstreamUnreachable({ label, cause }),
      Malformed: ({ stage }) => new UpstreamMalformed({ stage }),
    }),
  );

/** The refusal an {@link UpstreamRead} comes to, or `undefined` for a grant (see {@link refusalOfNotGranted}). */
export const refusalOf = (read: UpstreamRead, label: string): UpstreamRefusal | undefined =>
  read._tag === "Granted" ? undefined : refusalOfNotGranted(read, label);

/**
 * Parses the upstream URL a command was given, under the one rule every command shares (DVCLI-01, T-127-60).
 *
 * Only `https:`, or `http:`, is admitted; `http:` to a host that is not loopback is refused when `headers` holds a
 * `secret` one (`QADI_TOKEN` or any `QADI_HEADERS` line, whatever its name), because a credential never travels in clear to
 * another host, and there is no flag to allow it. Userinfo
 * is refused before the scheme is read. Every refusal names the scheme, host and prefix at most: the text, the query
 * and the fragment are never echoed. A query or fragment is dropped, since no request carries it.
 */
export const parseUpstream = (
  text: string,
  headers: HeaderList,
): Effect.Effect<UpstreamUrl, CredentialInUrl | InsecureUpstream | UsageRefused> =>
  Effect.gen(function* () {
    const url = yield* Effect.try({
      try: () => new URL(text),
      catch: () => new UsageRefused({ reason: "NotAUrl" }),
    });
    if (url.username !== "" || url.password !== "") {
      return yield* new CredentialInUrl({ scheme: url.protocol.slice(0, -1), host: url.host });
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return yield* new UsageRefused({ reason: "Scheme" });
    const path = url.pathname.replace(/\/+$/, "");
    const prefix = isPrefix(path) ? path : undefined;
    const label = url.origin + (prefix ?? "");
    if (url.protocol === "http:" && !LOOPBACK_HOSTS.has(url.hostname) && headers.some((one) => one.secret)) {
      return yield* new InsecureUpstream({ label });
    }
    return { origin: url.origin, prefix, label };
  });

/**
 * The refusal a decisions stream comes to when its source stopped with `Refused { status }`, mid-run or before its backlog.
 *
 * The source retries a 5xx, a 408 and a 429 itself, so its terminal refusal is a 4xx, a redirect (which it never follows) or a
 * 2xx that is no event stream (a login page): each is named by what it is, so a redirect reads as one and a page that is no
 * stream as a body that does not decode, never as a refusal of the token.
 */
export const streamRefusalOf = (status: number): UpstreamRedirected | UpstreamMalformed | UpstreamRefused =>
  status === 0 || (status >= 300 && status < 400)
    ? new UpstreamRedirected({ status })
    : status >= 200 && status < 300
      ? new UpstreamMalformed({ stage: "Malformed" })
      : new UpstreamRefused({ status });
