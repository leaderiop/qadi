/**
 * The time-travel layer outside `development`: nothing (ADR-QD-246, BEH-QD-991, T-124-12).
 *
 * Resolved by `#timeTravel` under every condition but `development`, so a production bundle holds no
 * recorder and no registry, and the dock, reading `DevtoolsTimeTravel` with `Effect.serviceOption`, finds
 * none and offers no pause. It has the real layer's type, `Layer.Layer<never>`, so a host's code is one
 * under either resolution.
 */
import * as Layer from "effect/Layer";
import type { TimeTravelOptions } from "./TimeTravelService.ts";

/** An empty layer, whatever the options. */
export const devtoolsTimeTravel = (_options?: TimeTravelOptions): Layer.Layer<never> => Layer.empty;
