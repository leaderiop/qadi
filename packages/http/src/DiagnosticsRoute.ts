/**
 * `/__diagnostics` — a host's own diagnostics reading, as one guarded JSON answer.
 *
 * The reading is the host's: `read` is an `Effect` of a JSON value, and this package learns no
 * devtools type, so what the value means is the client's to decode (ADR-QD-236, BEH-QD-914).
 * Phase 123's capability probe reads this route: a 200 means the reader may see diagnostics, a
 * 403 means it may not, and an anonymous request is a 403 as everywhere else.
 *
 * **Guarded, with no unguarded variant**, for the reason `/__decisions` is (BEH-QD-202): a
 * diagnostics reading names the host's own wiring, which is disclosure in its own right. It takes
 * the devtools guard through `addGuardedRoute`, so it also lists itself in `PermissionRegistry`.
 */
import * as Effect from "effect/Effect";
import type * as Schema from "effect/Schema";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import type { Permission, Policy } from "@qadi/core";
import { devtoolsPath } from "./DevtoolsRouteAddress.ts";
import type { DevtoolsRouteOptions } from "./DevtoolsRouteAddress.ts";
import { addGuardedRoute } from "./GuardRoute.ts";

/** How `diagnosticsRoute` serves: where it is mounted. */
export interface DiagnosticsRouteOptions extends DevtoolsRouteOptions {}

/**
 * Mounts the diagnostics reading at `devtoolsPath("diagnostics", options.prefix)`,
 * `/__diagnostics` by default, `GET` only, to callers the policy permits.
 *
 * The body is `JSON.stringify` of what `read` answers, `content-type: application/json`, with
 * `cache-control: private, no-store` and `vary: Cookie`, as `decisionsRoute` answers: a reading
 * of one reader's view that a shared cache must not keep or hand to another. `read` runs only for
 * a permitted subject, so a denied or anonymous request never starts it.
 *
 * `read` has no error channel. A host read that can fail maps its failure to a JSON value, or it
 * dies, and a defect is a 500 with an empty body and one fixed logged line: a defect's message can
 * carry a store address or a subject id, so none of its text reaches either. The 500 is contained
 * with `catchCause`, never `orDie`, so a failing read never becomes a defect of the server.
 */
export const diagnosticsRoute = <P extends Permission>(
  permission: P,
  policy: Policy,
  read: Effect.Effect<Schema.Json>,
  options?: DiagnosticsRouteOptions,
) =>
  addGuardedRoute("GET", devtoolsPath("diagnostics", options?.prefix), permission, policy)(() =>
    read.pipe(
      Effect.map((json) =>
        HttpServerResponse.text(JSON.stringify(json), {
          contentType: "application/json",
          headers: { "cache-control": "private, no-store", vary: "Cookie" },
        }),
      ),
      Effect.catchCause(() =>
        Effect.logError("qadi: the devtools diagnostics read failed").pipe(
          Effect.as(HttpServerResponse.empty({ status: 500 })),
        ),
      ),
    ),
  );
