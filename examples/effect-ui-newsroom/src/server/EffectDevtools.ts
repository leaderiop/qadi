/**
 * Effect DevTools for the development server, and nothing for a production one (DVJOIN-01, BEH-QD-1073, T-127-117).
 *
 * Effect DevTools receives spans from a host that provides `DevTools.layer()`, which sends them to a devtools process on
 * `ws://localhost:34437`. The dock's trace chip copies a decision's trace id, and the trace Effect DevTools shows for it is
 * the same one, because the record's `traceId` is the `qadi.evaluate` span's. This layer is what makes the spans reach it.
 *
 * The choice is made by the deployment the devtools routes use (`deploymentOf`, which reads `NODE_ENV` through `Config`),
 * so a production server provides no DevTools tracer and sends no span, whatever the build or the host.
 */
import * as DevTools from "effect/devtools/DevTools";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { deploymentOf } from "./app.ts";

/**
 * `devtools` under a development deployment, and an empty layer under a production one.
 *
 * Taking the layer as a parameter lets a test connect it to a devtools server of its own; the server uses `effectDevtools`.
 */
export const effectDevtoolsWith = <E, R>(devtools: Layer.Layer<never, E, R>) =>
  Layer.unwrap(
    Effect.map(deploymentOf, ({ deployment }): Layer.Layer<never, E, R> => (deployment === "production" ? Layer.empty : devtools)),
  );

/** Effect's DevTools tracer over the default WebSocket, in development only. */
export const effectDevtools = effectDevtoolsWith(DevTools.layer());
