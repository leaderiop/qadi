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

/**
 * The layer that records a page's log and offers its pause under `development`, and nothing elsewhere.
 *
 * Build it once and share the value: each call is its own recorder, so the app's root and the root the dock
 * mounts in must be given the same one, or every row reads "not recorded". The dock mounts in a root of its own,
 * apart from the roots this layer registers, because a pause hides every registered root and a dock inside one
 * is hidden with its Resume control (`devtoolsMount` refuses such a pause).
 */
export const devtoolsTimeTravel: (options?: TimeTravelOptions) => Layer.Layer<never> = timeTravel;
