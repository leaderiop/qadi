/**
 * Mounts the devtools surface (the decision stream, its backlog and the permission registry) under
 * one guard and one prefix.
 *
 * ARCH-66: a host that serves all three wrote three calls and repeated the guard pair and the
 * prefix in each, and mismatching one was not a compile error. This is one call, so the three
 * paths cannot drift apart and none can be mounted unguarded by accident: it has no unguarded
 * form (BEH-QD-202). Serving the registry with no guard stays the separate, explicit
 * `permissionRegistryRouteUnguarded`. The per-route constructors remain for a host that guards
 * the routes differently, as `examples/http-advanced` does.
 */
import * as Layer from "effect/Layer";
import type * as Effect from "effect/Effect";
import type * as Schema from "effect/Schema";
import type { DecisionLog, Permission, Policy } from "@qadi/core";
import { decisionBacklogRoute } from "./DecisionBacklogRoute.ts";
import { decisionStreamRoute } from "./DecisionStreamRoute.ts";
import type { DecisionStreamOptions } from "./DecisionStreamRoute.ts";
import { devtoolsCors } from "./DevtoolsCors.ts";
import type { DevtoolsCorsOptions } from "./DevtoolsCors.ts";
import type { DevtoolsRoute } from "./DevtoolsRouteAddress.ts";
import { diagnosticsRoute } from "./DiagnosticsRoute.ts";
import { permissionRegistryRoute } from "./PermissionRegistryRoute.ts";

/**
 * How `devtoolsRoutes` serves: `prefix` for every route, `onRefused` for the stream and the
 * backlog, `reauth` for the stream (on by default, `"off"` to opt out, as `decisionStreamRoute`
 * states), and `diagnostics` for the host's diagnostics reading.
 */
export interface DevtoolsRoutesOptions extends DecisionStreamOptions {
  /**
   * The host's diagnostics reading, served at `devtoolsPath("diagnostics", prefix)` behind the
   * same guard. Absent, no diagnostics route is mounted (see `diagnosticsRoute`).
   */
  readonly diagnostics?: Effect.Effect<Schema.Json>;
  /**
   * The origins that may read the routes from another origin, answered ahead of the guard by
   * `devtoolsCors` (BEH-QD-913). Absent, no CORS header is sent.
   */
  readonly cors?: Pick<DevtoolsCorsOptions, "origins" | "credentials">;
}

/**
 * Mounts `decisionStreamRoute`, `decisionBacklogRoute` and `permissionRegistryRoute`, and
 * `diagnosticsRoute` when `options.diagnostics` is given, each behind `permission` and `policy`,
 * at `devtoolsPath(route, options.prefix)`.
 *
 * `log` is anything that can `read` and `snapshot`, a `DecisionLog` or a structural fake, so the
 * routes cannot write to the log they serve. The stream reauthorizes by default, and a revocation
 * is seen only through a `SubjectExtractor` that consults a live store. Throws at construction for
 * a reauth interval that is not positive, as `decisionStreamRoute` does.
 */
export const devtoolsRoutes = <P extends Permission>(
  permission: P,
  policy: Policy,
  log: Pick<DecisionLog, "read" | "readEntries" | "snapshot">,
  options?: DevtoolsRoutesOptions,
) => {
  const routes = Layer.mergeAll(
    decisionStreamRoute(permission, policy, log, options),
    decisionBacklogRoute(permission, policy, log, options),
    permissionRegistryRoute(permission, policy, options),
  );
  const served = options?.diagnostics === undefined
    ? routes
    : Layer.merge(routes, diagnosticsRoute(permission, policy, options.diagnostics, options));
  if (options?.cors === undefined) return served;
  const mounted: ReadonlyArray<DevtoolsRoute> =
    options.diagnostics === undefined
      ? ["decisions", "backlog", "permissions"]
      : ["decisions", "backlog", "permissions", "diagnostics"];
  return Layer.merge(served, devtoolsCors({ ...options.cors, prefix: options.prefix, routes: mounted }));
};
