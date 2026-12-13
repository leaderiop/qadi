/**
 * The page `qadi devtools` serves: the production dock over the proxy's routes (DVCLI-03, ADR-QD-249).
 *
 * It reads the session from the link's fragment, asks the proxy for its configuration, and mounts the dock from the
 * `@qadi/devtools-ui` root. This asset is built under the default (production) condition, so that root's `#mount` is the
 * on-demand mount, which draws nothing until the proxied diagnostics route answers 200, and `#sandbox` and `#timeTravel`
 * are their off modules: the page holds no sandbox, no fault control and no recorder (ADR-QD-249). Every word the page shows is
 * `@qadi/devtools`' (`cliText`); this file decides nothing about who may see what, the proxy and the upstreams do.
 *
 * The secret lives in this file's closure alone and goes out as `x-qadi-session` on every request through the mount's
 * `headers` (T-127-73). Upstream 0 is the mount's own `url`, which the dock reads its diagnostics and grants from; the
 * mount merges that stream with `source`, so `source` holds the others and upstream 0 is not streamed twice.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { cliText, mergeSources, sourceFromStream } from "@qadi/devtools";
import { mountDevtools } from "@qadi/devtools-ui";
import { CONFIG_PATH, decodeIslandConfig } from "../src/IslandContract.ts";
import { readSession, sessionHeaders } from "./Session.ts";

/** The proxy's base for upstream `index`: the mount streams and polls `<base>/__…` routes from it. */
const upstreamBase = (index: number): string => `/u/${index}`;

/** Writes one sentence in place of the dock, as a text node. */
const paint = (sentence: string): void => {
  const line = document.createElement("p");
  line.textContent = sentence;
  document.body.append(line);
};

const fetchConfig = (headers: Readonly<Record<string, string>>) =>
  HttpClient.get(CONFIG_PATH, { headers }).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap((response) => response.text),
    Effect.provide(FetchHttpClient.layer),
    Effect.result,
  );

const program = Effect.gen(function* () {
  const secret = readSession(globalThis.location, globalThis.history);
  if (typeof secret !== "string") return paint(cliText.page.noSession);
  const headers = sessionHeaders(secret);
  const answered = yield* fetchConfig(headers);
  if (Result.isFailure(answered)) return paint(cliText.page.configUnavailable);
  const config = decodeIslandConfig(answered.success);
  if (Result.isFailure(config)) return paint(cliText.refusals.malformed(config.failure._tag));
  const { upstreams, catalogue } = config.success;
  document.title = cliText.pageTitle(upstreams.length);
  // One effect for the page's life: the mount holds it stable, so a stream is not reopened on a `configure`.
  const requestHeaders = Effect.succeed(headers);
  const others = upstreams.slice(1).map((_, i) =>
    sourceFromStream({
      url: `${upstreamBase(i + 1)}/__decisions`,
      httpClient: FetchHttpClient.layer,
      headers: requestHeaders,
    }),
  );
  const handle = mountDevtools(document.body, {
    url: upstreamBase(0),
    headers: requestHeaders,
    ...(others.length === 0 ? {} : { source: mergeSources(others) }),
    ...(catalogue === undefined ? {} : { catalogue: { policies: catalogue.policies, roles: catalogue.roles } }),
    upstreams: upstreams.map(({ label }) => label),
    onLoad: (outcome) => {
      if (outcome._tag === "Loaded") handle.open();
    },
  });
  // The on-demand mount is dormant until the chord or `open()`; a served page has no chord to wait for, so it asks once now.
  handle.open();
});

Effect.runFork(program);
