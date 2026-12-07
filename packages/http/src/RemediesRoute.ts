/**
 * `/__remedies` — whether a viewer may see remedies, as one guarded status.
 *
 * A remedy is a recipe for gaining access, so it is computed only for a viewer the server says may
 * see it (ADR-QD-246). The grant is the status: a 204 means the viewer holds the remedies
 * permission, a 403 means it does not, and an anonymous request is a 403 as everywhere else. There
 * is no body and nothing to parse, so the untrusted-input budget is untouched.
 *
 * **Guarded, with no unguarded variant**, for the reason `/__decisions` is (BEH-QD-202). It takes
 * the devtools guard through `addGuardedRoute`, so it also lists itself in `PermissionRegistry`
 * and a refused probe leaves the guard's one logged denial line.
 */
import * as Effect from "effect/Effect";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import type { Permission, Policy } from "@qadi/core";
import { devtoolsPath } from "./DevtoolsRouteAddress.ts";
import type { DevtoolsRouteOptions } from "./DevtoolsRouteAddress.ts";
import { addGuardedRoute } from "./GuardRoute.ts";

/** How `remediesRoute` serves: where it is mounted. */
export interface RemediesRouteOptions extends DevtoolsRouteOptions {}

/**
 * Mounts the remedies grant probe at `devtoolsPath("remedies", options.prefix)`, `/__remedies` by
 * default, `GET` only, to callers the policy permits.
 *
 * A permitted subject gets exactly `204` with no body, `cache-control: private, no-store` and
 * `vary: Cookie`: the answer is one viewer's grant, which a shared cache must not keep or hand to
 * another (as `diagnosticsRoute` answers). A denied or anonymous request never reaches the handler.
 */
export const remediesRoute = <P extends Permission>(
  permission: P,
  policy: Policy,
  options?: RemediesRouteOptions,
) =>
  addGuardedRoute("GET", devtoolsPath("remedies", options?.prefix), permission, policy)(() =>
    Effect.succeed(
      HttpServerResponse.empty({
        status: 204,
        headers: { "cache-control": "private, no-store", vary: "Cookie" },
      }),
    ),
  );
