/**
 * What a result was measured under: its question, its source, the grants it ran under and the catalogue.
 *
 * Every matrix, who-can and sandbox result carries one, so the dock can say what the answer was about ("Measured under: the
 * snapshot of 10:02, no faults.") and which part of it changed since (ADR-QD-248, BEH-QD-1025, INV-QD-504). A change of grants
 * is not a stale reason: the session drops the result before the model hears the new input, so a held result is never
 * compared across grants.
 */
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Hash from "effect/Hash";
import type { Catalogue } from "./Catalogue.ts";
import type { Grants } from "./Grants.ts";
import type { FaultSet } from "./PortFaults.ts";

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
  /** The port faults the run was under, so a faulted answer is never read as a real one (INV-QD-504). */
  readonly faults: FaultSet;
  readonly grants: Grants;
  readonly catalogueHash: number;
  /** Whether the directory's subjects were among the candidates. */
  readonly withDirectory: boolean;
  /** The time the run started, read from `Clock`. */
  readonly ranAt: number;
}

/** What changed since a result was measured, and the closed list a stale line names. */
export type StaleReason = "question" | "source" | "faults" | "catalogue";

/**
 * A hash of what a catalogue declares, equal for two catalogues built separately with equal policies and roles.
 *
 * Each policy's name and its policy, in catalogue order, then each role by value, so a renamed policy, a changed
 * policy and a role whose permissions changed each move it. Package-private. A hash is not an identity: two catalogues
 * that differ and hash alike would read as unchanged, a 32-bit collision the stale line accepts.
 */
export const catalogueHashOf = (catalogue: Catalogue): number =>
  Hash.array([
    Hash.array(Object.entries(catalogue.policies ?? {}).flatMap(([name, policy]) => [Hash.string(name), Hash.hash(policy)])),
    Hash.array((catalogue.roles ?? []).map((role) => Hash.hash(role))),
  ]);

/**
 * What changed between a held result and the dock now, in the order question, source, faults, catalogue.
 *
 * Questions are compared with `sameQuestion`, which a caller whose question holds a value `Equal.equals` cannot compare
 * (a set, a function) states for itself. Grants are not compared: a change of grants drops the result instead (INV-QD-504).
 */
export const staleReasonsOf = <Q>(
  measured: MeasuredUnder<Q>,
  current: MeasuredUnder<Q>,
  sameQuestion: (a: Q, b: Q) => boolean = Equal.equals,
): ReadonlyArray<StaleReason> => {
  const reasons: Array<StaleReason> = [];
  if (!sameQuestion(measured.question, current.question)) reasons.push("question");
  if (!Equal.equals(measured.source, current.source)) reasons.push("source");
  if (!Equal.equals(measured.faults, current.faults)) reasons.push("faults");
  if (measured.catalogueHash !== current.catalogueHash) reasons.push("catalogue");
  return reasons;
};

/** What a run is about to be measured under, before the clock is read. */
export interface MeasuredParts<Q> {
  readonly question: Q;
  readonly source: MeasuredSource;
  readonly faults: FaultSet;
  readonly grants: Grants;
  readonly catalogue: Catalogue;
  readonly withDirectory: boolean;
}

/** The measurement for a run that starts now: `ranAt` is read from `Clock`, so a deterministic clock pins it. */
export const measuredUnder = Effect.fn("qadi.devtools.measuredUnder")(function* <Q>(
  parts: MeasuredParts<Q>,
): Effect.fn.Return<MeasuredUnder<Q>> {
  const ranAt = yield* Clock.currentTimeMillis;
  return {
    question: parts.question,
    source: parts.source,
    faults: parts.faults,
    grants: parts.grants,
    catalogueHash: catalogueHashOf(parts.catalogue),
    withDirectory: parts.withDirectory,
    ranAt,
  };
});
