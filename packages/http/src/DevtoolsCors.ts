/**
 * An exact-origin CORS allowlist for the devtools routes, answered ahead of the guard.
 *
 * A dock or a viewer on another origin cannot read the stream, the backlog or the diagnostics
 * reading unless the server answers CORS, and a mistake here hands any site the viewer's cookie
 * (BEH-QD-913, INV-QD-472, ADR-QD-236).
 *
 * An origin is an exact serialized `http` or `https` origin, `scheme://host[:port]`, equal to
 * `new URL(origin).origin`. Construction throws for an empty list, `*`, `null`, a path, query or
 * fragment, another scheme and a duplicate, so a list that would match more than it says never
 * builds.
 *
 * Why a predicate. effect's `HttpMiddleware.cors` answers `*` for an empty array, sends a
 * one-origin array's origin to every requester, and sends the credentials header to every
 * requester. So the layer calls `cors` with a predicate, and only for an allowlisted origin; any
 * other origin, or none, is answered by this layer with `Vary: Origin` and no `access-control-*`
 * header, and its preflight is answered `204` the same way. `HttpRouter.cors` is not used: it is
 * global to the host's application and takes only the array form.
 *
 * Scope. The layer is a global router middleware (it must run before the router answers an
 * `OPTIONS` for a path that has no `OPTIONS` route), and it acts only on the exact
 * `devtoolsPath(route, prefix)` of each mounted route. A host route that shares the prefix gets
 * nothing from it. A preflight is answered here, before the guard, with no subject extraction, and
 * no `OPTIONS` route is registered, so the permission registry lists none; the request that
 * follows is guarded as usual, and its refusal carries the CORS headers so the browser can read it.
 *
 * Composition with a host's own global CORS middleware. Global middleware added first is
 * outermost, so it answers an `OPTIONS` for a devtools path before the other layer sees it: add the
 * host's CORS after the devtools layer, or better, have the host's CORS skip the paths
 * `devtoolsPath(...)` names, because two CORS layers on one path answer the preflight of only one
 * of them. `DevtoolsCors.test.ts` pins both orders.
 */
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as HttpEffect from "effect/http/HttpEffect";
import * as HttpMiddleware from "effect/http/HttpMiddleware";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { devtoolsPath } from "./DevtoolsRouteAddress.ts";
import type { DevtoolsRoute } from "./DevtoolsRouteAddress.ts";

/** What `devtoolsCors` allows, and for which routes. */
export interface DevtoolsCorsOptions {
  /** The exact origins that may read the routes, each `scheme://host[:port]`. */
  readonly origins: ReadonlyArray<string>;
  /** Send `access-control-allow-credentials: true` to an allowlisted origin. Absent, none is sent. */
  readonly credentials?: boolean | undefined;
  /** The prefix the routes are mounted under, as `devtoolsPath` takes it. */
  readonly prefix?: `/${string}` | undefined;
  /** The routes the layer acts on. Absent, every devtools route. */
  readonly routes?: ReadonlyArray<DevtoolsRoute> | undefined;
}

/** The refusal for a value that is not an exact `http` or `https` origin. */
const refuse = (value: string): never => {
  throw new Error(
    `devtoolsCors: origins must be exact serialized http or https origins (scheme://host[:port], ` +
      `no path, query or fragment), got ${JSON.stringify(value)}.`,
  );
};

/** Throws for an empty list, a value that is not its own serialized origin, and a duplicate. */
const validateOrigins = (origins: ReadonlyArray<string>): void => {
  if (origins.length === 0) throw new Error("devtoolsCors: origins must not be empty.");
  const seen = new Set<string>();
  for (const value of origins) {
    if (value === "*" || value === "null") refuse(value);
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return refuse(value);
    }
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.origin !== value) refuse(value);
    if (seen.has(value)) throw new Error(`devtoolsCors: duplicate origin ${JSON.stringify(value)}.`);
    seen.add(value);
  }
};

/** `Vary` with `Origin` added to whatever the response already varies on. */
const varyOrigin = (response: HttpServerResponse.HttpServerResponse) => {
  const existing = response.headers["vary"];
  return existing === undefined || existing === ""
    ? HttpServerResponse.setHeader(response, "vary", "Origin")
    : /(^|,)\s*origin\s*(,|$)/i.test(existing)
      ? response
      : HttpServerResponse.setHeader(response, "vary", `${existing}, Origin`);
};

const ALL_ROUTES: ReadonlyArray<DevtoolsRoute> = ["decisions", "backlog", "permissions", "diagnostics", "remedies", "whoCan", "whyNot"];

/**
 * The layer that answers CORS for the devtools routes, for an allowlisted origin.
 *
 * It acts through a global router middleware, only on the exact devtools paths.
 */
export const devtoolsCors = (options: DevtoolsCorsOptions): Layer.Layer<never, never, HttpRouter.HttpRouter> => {
  validateOrigins(options.origins);
  const allowed = new Set(options.origins);
  const paths = new Set<string>(
    (options.routes ?? ALL_ROUTES).map((route) => devtoolsPath(route, options.prefix)),
  );
  const cors = HttpMiddleware.cors({
    allowedOrigins: (origin) => allowed.has(origin),
    allowedMethods: ["GET"],
    allowedHeaders: ["authorization", "last-event-id"],
    credentials: options.credentials === true,
  });
  return HttpRouter.middleware(
    (httpApp) =>
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        const origin = request.headers["origin"];
        if (!paths.has(request.url.split("?", 1)[0] ?? "")) return yield* httpApp;
        if (origin !== undefined && allowed.has(origin)) return yield* cors(httpApp);
        // Any other origin, or none: no access-control header, and the answer varies by Origin.
        // A preflight is answered here, so it never reaches the guard and no OPTIONS route exists.
        if (request.method === "OPTIONS") return varyOrigin(HttpServerResponse.empty({ status: 204 }));
        yield* HttpEffect.appendPreResponseHandler((_request, response) => Effect.succeed(varyOrigin(response)));
        return yield* httpApp;
      }),
    { global: true },
  );
};
