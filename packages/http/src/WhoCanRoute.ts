/**
 * The who-can grant: a guarded `GET` that answers an exact 204 to a viewer the who-can policy allows.
 *
 * Who-can lists the subjects a policy admits, which is an enumeration oracle, so the feature exists
 * for a viewer only behind its own permission (ADR-QD-248). The answer is computed in the dock over
 * candidates it holds; this route is the grant and nothing else. It takes no subject, policy or
 * resource and answers no subjects: a 204 means the viewer holds the permission, a 403 means it
 * does not, and an anonymous request is a 403 as everywhere else. There is no body and nothing to
 * parse, so the untrusted-input budget is untouched.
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

/** How `whoCanRoute` serves: where it is mounted. */
export interface WhoCanRouteOptions extends DevtoolsRouteOptions {}

/**
 * Mounts the who-can grant probe at `devtoolsPath("whoCan", options.prefix)`, `/__who-can` by
 * default, `GET` only, to callers the policy permits.
 *
 * A permitted subject gets exactly `204` with no body, `cache-control: private, no-store` and
 * `vary: Cookie`: the answer is one viewer's grant, which a shared cache must not keep or hand to
 * another (as `remediesRoute` answers). A denied or anonymous request never reaches the handler.
 */
export const whoCanRoute = <P extends Permission>(
  permission: P,
  policy: Policy,
  options?: WhoCanRouteOptions,
) =>
  addGuardedRoute("GET", devtoolsPath("whoCan", options?.prefix), permission, policy)(() =>
    Effect.succeed(
      HttpServerResponse.empty({
        status: 204,
        headers: { "cache-control": "private, no-store", vary: "Cookie" },
      }),
    ),
  );
