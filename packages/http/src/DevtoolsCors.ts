/**
 * An exact-origin CORS allowlist for the devtools routes (BEH-QD-913).
 */
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as HttpMiddleware from "effect/http/HttpMiddleware";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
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
  /** The routes the layer acts on. Absent, all four. */
  readonly routes?: ReadonlyArray<DevtoolsRoute> | undefined;
}

const ALL_ROUTES: ReadonlyArray<DevtoolsRoute> = ["decisions", "backlog", "permissions", "diagnostics"];

/**
 * The layer that answers CORS for the devtools routes, for an allowlisted origin.
 *
 * It acts through a global router middleware, only on the exact devtools paths.
 */
export const devtoolsCors = (options: DevtoolsCorsOptions): Layer.Layer<never, never, HttpRouter.HttpRouter> => {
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
        if (!paths.has(request.url.split("?", 1)[0] ?? "") || origin === undefined || !allowed.has(origin)) {
          return yield* httpApp;
        }
        return yield* cors(httpApp);
      }),
    { global: true },
  );
};
