/**
 * The joins outside development: none (ADR-QD-249, BEH-QD-1074, INV-QD-516, T-127-115).
 *
 * Resolved by `#joins` under every condition but `development`, so a production bundle holds no join: the Log has
 * its nine columns, the Inspector no `caused by` line and its trace id is plain text. It has the live module's
 * name and type, so a caller is one under either resolution. It reads no environment variable and no host flag:
 * the package's `imports` map is the only thing that chooses it.
 */
import type { Joins } from "./JoinsService.ts";

/** No cause join and no chip. */
export const joins: Joins = { build: "off", causeOf: undefined, chip: false };
