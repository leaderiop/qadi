/**
 * The time-travel entry of the Effect UI wrapper (ADR-QD-246, BEH-QD-991).
 *
 * `devtoolsTimeTravel` is resolved by this package's `imports` map, per condition, as `mountDevtools` is
 * (ADR-QD-245): the real layer (`TimeTravelLive.ts`) under `development` and an empty one
 * (`TimeTravelOff.ts`) under every other, so a production bundle carries no recorder. The binding is
 * annotated with the public signature so no emitted declaration names the import's specifier. The shape
 * and the bound stay out of the package's barrel.
 */
import { devtoolsTimeTravel as timeTravel } from "#timeTravel";
import type * as Layer from "effect/Layer";
import type { TimeTravelOptions } from "./TimeTravelService.ts";

export { DevtoolsTimeTravel, TIME_TRAVEL_LOG_SIZE } from "./TimeTravelService.ts";
export type { DevtoolsTimeTravelShape, TimeTravelOptions } from "./TimeTravelService.ts";

/** The layer that records a page's log and offers its pause under `development`, and nothing elsewhere. */
export const devtoolsTimeTravel: (options?: TimeTravelOptions) => Layer.Layer<never> = timeTravel;
