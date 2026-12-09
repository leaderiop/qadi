/**
 * What a result was measured under: its question, its source, the grants it ran under and the catalogue.
 *
 * Every matrix, who-can and sandbox result carries one, so the dock can say what the answer was about ("Measured under: the
 * snapshot of 10:02, no faults.") and which part of it changed since (ADR-QD-248, BEH-QD-1025, INV-QD-504). A change of grants
 * is not a stale reason: the session drops the result before the model hears the new input, so a held result is never
 * compared across grants.
 */
import * as Data from "effect/Data";
import type { Grants } from "./Grants.ts";

/** The answer source a result was measured on: the choice, and for a snapshot the time it was captured. */
export type MeasuredSource = Data.TaggedEnum<{
  Fixtures: {};
  Snapshot: { readonly capturedAt: number };
  Live: {};
}>;

export const MeasuredSource = Data.taggedEnum<MeasuredSource>();

/** What one result was measured under. */
export interface MeasuredUnder<Q = unknown> {
  readonly question: Q;
  readonly source: MeasuredSource;
  readonly grants: Grants;
  readonly catalogueHash: number;
  /** Whether the directory's subjects were among the candidates. */
  readonly withDirectory: boolean;
  /** The time the run started, read from `Clock`. */
  readonly ranAt: number;
}

/** What changed since a result was measured, and the closed list a stale line names. */
export type StaleReason = "question" | "source" | "catalogue";
