/**
 * The joins entry of the island (ADR-QD-249, BEH-QD-1074, INV-QD-516).
 *
 * `joins` is resolved by this package's `imports` map, per condition, as `sandboxController` and
 * `devtoolsTimeTravel` are (ADR-QD-246, ADR-QD-248): the real joins (`JoinsLive.ts`) under `development` and
 * none (`JoinsOff.ts`) under every other, so a production bundle carries no join. This is the one file that names
 * the specifier, and the binding is annotated with the shared type so no emitted declaration does. The shape stays
 * out of the package's barrel.
 */
import { joins as resolved } from "#joins";
import type { Joins } from "./JoinsService.ts";

export type { Joins, JoinsBuild } from "./JoinsService.ts";

/** What the dock may join: the cause join and the chip under `development`, neither elsewhere. */
export const joins: Joins = resolved;
