import { sourceFromStream, SourceState } from "@qadi/devtools";
import type { StoredRecord } from "@qadi/core";
import * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type * as Scope from "effect/Scope";
import { routeUrl, streamRefusalOf, UpstreamUnreachable } from "./Upstream.ts";
import type { UpstreamMalformed, UpstreamRedirected, UpstreamRefused } from "./Upstream.ts";
import type { Upstream } from "./Upstream.ts";

/**
 * The records an upstream holds, read once through the dock's own source: the decisions stream's prelude, which is the backlog.
 *
 * `qadi explain` and the MCP tools read the past through this one function, so a terminal and an agent are shown the same
 * records. A stream the server refuses is the refusal `streamRefusalOf` names for its status (`UpstreamRefused`, or a redirect
 * or a page that is no stream by what it is). A prelude that never arrived is `UpstreamUnreachable`
 * (`NoBacklog`): it says nothing of the past, which is not the same as holding nothing.
 */
export const readBacklog = (
  upstream: Upstream,
): Effect.Effect<
  ReadonlyArray<StoredRecord>,
  UpstreamMalformed | UpstreamRedirected | UpstreamRefused | UpstreamUnreachable,
  Scope.Scope
> =>
  Effect.gen(function* () {
    const read = yield* sourceFromStream({
      url: routeUrl(upstream.url, "decisions"),
      httpClient: upstream.clientLayer,
      headers: upstream.headers,
    }).read;
    const states = yield* Effect.forEach(read.connections ?? [], (connection) => connection.current);
    const refused = Arr.findFirst(states, SourceState.$is("Refused"));
    if (Option.isSome(refused)) return yield* streamRefusalOf(refused.value.status);
    if (read.backlog === undefined) return yield* new UpstreamUnreachable({ label: upstream.url.label, cause: "NoBacklog" });
    return read.backlog;
  });
