/**
 * The host's `FetchHttpClient.RequestInit`, kept and overlaid, never replaced (ADR-QD-245, DVPRE-02).
 *
 * `FetchHttpClient` reads one `RequestInit` per request from the fiber's context, and providing it
 * replaces the whole service, so a request that states only `cache` and `redirect` would drop a host's
 * `credentials` or default headers. `withRequestInit` reads the one in scope (none when the host gave none)
 * and provides it again with `patch` over it. Package-private.
 */
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as FetchHttpClient from "effect/http/FetchHttpClient";

/** `effect` run with the `RequestInit` in scope overlaid by `patch`, field by field. */
export const withRequestInit =
  (patch: globalThis.RequestInit) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
    Effect.flatMap(Effect.serviceOption(FetchHttpClient.RequestInit), (host) =>
      Effect.provideService(effect, FetchHttpClient.RequestInit, { ...Option.getOrUndefined(host), ...patch }),
    );
