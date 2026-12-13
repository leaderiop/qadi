/**
 * The real joins (ADR-QD-249, BEH-QD-1074, INV-QD-516, T-127-115).
 *
 * Resolved by `#joins` under `development` only. `build` is the sentinel `qadi-joins-live`, a value the dock reads
 * and writes into its state, so a minifier keeps it in a development build and the bundle checks can find it; no
 * production build holds this module, and gate 14, the sentinel check and the `sandbox-dev-only` rule each fail if
 * one does.
 */
import { causedBy } from "@qadi/devtools";
import type { Joins } from "./JoinsService.ts";

/** The cause join and the trace chip, marked as the live build. */
export const joins: Joins = { build: "qadi-joins-live", causeOf: causedBy, chip: true };
