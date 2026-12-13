/**
 * The why-not grant: a guarded `GET` that answers an exact 204 to a viewer the why-not policy allows.
 *
 * Why-not explains how a denied question could be allowed, which shows what a policy requires, so
 * the MCP asks for it behind its own permission (ADR-QD-249, DVMCP-02). The explanation is computed by
 * the caller over what it already holds; this route is the grant and nothing else. It takes no
 * subject, policy or resource and answers no explanation: a 204 means the viewer holds the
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

/** How `whyNotRoute` serves: where it is mounted. */
export interface WhyNotRouteOptions extends DevtoolsRouteOptions {}

/**
 * Mounts the why-not grant probe at `devtoolsPath("whyNot", options.prefix)`, `/__why-not` by
 * default, `GET` only, to callers the policy permits.
 *
 * A permitted subject gets exactly `204` with no body, `cache-control: private, no-store` and
 * `vary: Cookie`: the answer is one viewer's grant, which a shared cache must not keep or hand to
 * another (as `whoCanRoute` answers). A denied or anonymous request never reaches the handler.
 */
export const whyNotRoute = <P extends Permission>(
  permission: P,
  policy: Policy,
  options?: WhyNotRouteOptions,
) =>
  addGuardedRoute("GET", devtoolsPath("whyNot", options?.prefix), permission, policy)(() =>
    Effect.succeed(
      HttpServerResponse.empty({
        status: 204,
        headers: { "cache-control": "private, no-store", vary: "Cookie" },
      }),
    ),
  );
