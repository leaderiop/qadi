/**
 * The time-travel service and its options, apart from the layers that provide it (ADR-QD-246, BEH-QD-991).
 *
 * Kept in a module of its own so the real layer, the empty one and the public entry all name one service:
 * `#timeTravel` resolves to one of two layers and neither may own the type.
 */
import * as Context from "effect/Context";
import type { PagePause } from "../PagePause.ts";

/** What a host passes to `devtoolsTimeTravel`: the bound on the recorded log. */
export interface TimeTravelOptions {
  readonly size?: number | undefined;
}

/** The recorded log's default bound, the entries `MessageLog.makeMemory` keeps (ADR-QD-246). */
export const TIME_TRAVEL_LOG_SIZE = 1000;

/** What `DevtoolsTimeTravel` provides: the page's pause. */
export interface DevtoolsTimeTravelShape {
  readonly page: PagePause;
}

/**
 * The page's time travel, provided by `devtoolsTimeTravel` under `development` and absent otherwise, so the
 * dock reads it with `Effect.serviceOption` and offers a pause only when it is there.
 */
export class DevtoolsTimeTravel extends Context.Service<DevtoolsTimeTravel, DevtoolsTimeTravelShape>()(
  "qadi/DevtoolsTimeTravel",
) {}
