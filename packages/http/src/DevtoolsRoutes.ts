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
import * as Data from "effect/Data";
import * as Equal from "effect/Equal";
import * as Layer from "effect/Layer";
import type * as Effect from "effect/Effect";
import type * as Schema from "effect/Schema";
import { allOf, hasPermission } from "@qadi/core";
import type { DecisionLog, Permission, Policy } from "@qadi/core";
import { decisionBacklogRoute } from "./DecisionBacklogRoute.ts";
import { decisionStreamRoute } from "./DecisionStreamRoute.ts";
import type { DecisionStreamOptions } from "./DecisionStreamRoute.ts";
import { devtoolsCors } from "./DevtoolsCors.ts";
import type { DevtoolsCorsOptions } from "./DevtoolsCors.ts";
import type { DevtoolsRoute } from "./DevtoolsRouteAddress.ts";
import { diagnosticsRoute } from "./DiagnosticsRoute.ts";
import { permissionRegistryRoute } from "./PermissionRegistryRoute.ts";
import { remediesRoute } from "./RemediesRoute.ts";
import { whoCanRoute } from "./WhoCanRoute.ts";

/**
 * A grant (`whoCan` or `remedies`) is given the same permission as the read permission.
 *
 * Raised by `devtoolsRoutes` at the call, before any layer exists (the same refusal `devtoolsServer` makes, with the same
 * tag and `grant` field; `@qadi/http` cannot import it from `@qadi/devtools`, which depends on this package only as an
 * optional peer). A grant's policy defaults to the read policy and `hasPermission(permission)` together, so with one
 * permission for both every viewer who may read would hold the grant: who-can lists the subjects a policy admits, and
 * remedies show how to widen access, so neither may ride on the read permission. A host that wants the read permission to
 * carry the grant omits the option and states that elsewhere (IN-A-06).
 */
export class DevtoolsPermissionShared extends Data.TaggedError("DevtoolsPermissionShared")<{
  readonly grant: "remedies" | "whoCan";
}> {
  override get message(): string {
    return `devtoolsRoutes: ${this.grant}.permission must differ from the read permission, or every viewer who may read would hold the ${this.grant} grant`;
  }
}

/**
 * How `devtoolsRoutes` serves: `prefix` for every route, `onRefused` for the stream and the
 * backlog, `reauth` for the stream (on by default, `"off"` to opt out, as `decisionStreamRoute`
 * states), `diagnostics` for the host's diagnostics reading, and `remedies` and `whoCan` for the two
 * grants.
 */
export interface DevtoolsRoutesOptions extends DecisionStreamOptions {
  /**
   * The host's diagnostics reading, served at `devtoolsPath("diagnostics", prefix)` behind the
   * same guard. Absent, no diagnostics route is mounted (see `diagnosticsRoute`).
   */
  readonly diagnostics?: Effect.Effect<Schema.Json>;
  /**
   * The remedies grant (ADR-QD-246): its own permission and policy (absent, the read `policy` and
   * `hasPermission(permission)` together), served at `devtoolsPath("remedies", prefix)` as `remediesRoute`
   * answers. Absent, no remedies route is mounted. The default requires both, so the read permission never
   * grants remedies and the remedies permission never grants a viewer who may not read.
   */
  readonly remedies?: { readonly permission: Permission; readonly policy?: Policy | undefined };
  /**
   * The who-can grant (ADR-QD-248): its own permission and policy (absent, the read `policy` and
   * `hasPermission(permission)` together), served at `devtoolsPath("whoCan", prefix)` as `whoCanRoute`
   * answers. Absent, no who-can route is mounted. The default requires both, so the read permission never
   * grants who-can (an enumeration oracle) and the who-can permission never grants a viewer who may not read.
   */
  readonly whoCan?: { readonly permission: Permission; readonly policy?: Policy | undefined };
  /**
   * The origins that may read the routes from another origin, answered ahead of the guard by
   * `devtoolsCors` (BEH-QD-913). Absent, no CORS header is sent.
   */
  readonly cors?: Pick<DevtoolsCorsOptions, "origins" | "credentials">;
}

/**
 * Mounts `decisionStreamRoute`, `decisionBacklogRoute` and `permissionRegistryRoute`, and
 * `diagnosticsRoute` when `options.diagnostics` is given, each behind `permission` and `policy`,
 * at `devtoolsPath(route, options.prefix)`, and `remediesRoute` when `options.remedies` is given,
 * behind that option's own permission and policy, and `whoCanRoute` likewise for `options.whoCan`.
 *
 * `log` is anything that can `read` and `snapshot`, a `DecisionLog` or a structural fake, so the
 * routes cannot write to the log they serve. The stream reauthorizes by default, and a revocation
 * is seen only through a `SubjectExtractor` that consults a live store. Throws at construction for
 * a reauth interval that is not positive, as `decisionStreamRoute` does, and a
 * {@link DevtoolsPermissionShared} for a `remedies` or `whoCan` permission equal to `permission`.
 */
export const devtoolsRoutes = <P extends Permission>(
  permission: P,
  policy: Policy,
  log: Pick<DecisionLog, "read" | "readEntries" | "snapshot">,
  options?: DevtoolsRoutesOptions,
) => {
  if (options?.remedies !== undefined && Equal.equals(options.remedies.permission, permission)) {
    throw new DevtoolsPermissionShared({ grant: "remedies" });
  }
  if (options?.whoCan !== undefined && Equal.equals(options.whoCan.permission, permission)) {
    throw new DevtoolsPermissionShared({ grant: "whoCan" });
  }
  const routes = Layer.mergeAll(
    decisionStreamRoute(permission, policy, log, options),
    decisionBacklogRoute(permission, policy, log, options),
    permissionRegistryRoute(permission, policy, options),
  );
  const withDiagnostics = options?.diagnostics === undefined
    ? routes
    : Layer.merge(routes, diagnosticsRoute(permission, policy, options.diagnostics, options));
  const remedies = options?.remedies;
  const withRemedies = remedies === undefined
    ? withDiagnostics
    : Layer.merge(
        withDiagnostics,
        remediesRoute(
          remedies.permission,
          remedies.policy ?? allOf([policy, hasPermission(remedies.permission)]),
          options,
        ),
      );
  const whoCan = options?.whoCan;
  const served = whoCan === undefined
    ? withRemedies
    : Layer.merge(
        withRemedies,
        whoCanRoute(whoCan.permission, whoCan.policy ?? allOf([policy, hasPermission(whoCan.permission)]), options),
      );
  if (options?.cors === undefined) return served;
  const mounted: ReadonlyArray<DevtoolsRoute> = [
    "decisions",
    "backlog",
    "permissions",
    ...(options.diagnostics === undefined ? [] : (["diagnostics"] as const)),
    ...(remedies === undefined ? [] : (["remedies"] as const)),
    ...(whoCan === undefined ? [] : (["whoCan"] as const)),
  ];
  return Layer.merge(served, devtoolsCors({ ...options.cors, prefix: options.prefix, routes: mounted }));
};
