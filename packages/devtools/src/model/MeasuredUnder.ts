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
  /** The catalogue the run read (`{}` when the host gave none), kept so a later catalogue is compared with `Equal`, not by a hash (IN-A-02). */
  readonly catalogue: Catalogue;
  /** Whether the directory's subjects were among the candidates. */
  readonly withDirectory: boolean;
  /** The time the run started, read from `Clock`. */
  readonly ranAt: number;
  /**
   * The name of the in-memory draft the run was measured under, absent for a run over the host's own policies.
   *
   * A host with no dock (the CLI's MCP server under `--dev-writes`) measures a question against a policy an agent drafted, and
   * its answer says so through this field, so a result over a draft is never read as one over the loaded policy (DVMCP-03).
   * It is not a stale reason: a draft is not a dock input, and `staleReasonsOf` never compares it.
   */
  readonly draft?: string | undefined;
}

/** What changed since a result was measured, and the closed list a stale line names. */
export type StaleReason = "question" | "source" | "faults" | "catalogue";

/**
 * Whether two catalogues declare the same policies and roles: each policy's name and body, in catalogue order, then each
 * role, compared with `Equal`.
 *
 * Equal for two catalogues built separately with equal policies and roles, and not for a renamed policy, a changed policy
 * or a role whose permissions changed. Package-private. It decides on equality and never on a hash, so two catalogues that
 * differ are never read as unchanged by a collision.
 */
export const sameCatalogue = (a: Catalogue, b: Catalogue): boolean => {
  const policiesA = Object.entries(a.policies ?? {});
  const policiesB = Object.entries(b.policies ?? {});
  const rolesA = a.roles ?? [];
  const rolesB = b.roles ?? [];
  return (
    policiesA.length === policiesB.length &&
    policiesA.every(([name, policy], index) => {
      const other = policiesB[index];
      return other !== undefined && name === other[0] && Equal.equals(policy, other[1]);
    }) &&
    rolesA.length === rolesB.length &&
    rolesA.every((role, index) => Equal.equals(role, rolesB[index]))
  );
};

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
  if (!sameCatalogue(measured.catalogue, current.catalogue)) reasons.push("catalogue");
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
  readonly draft?: string | undefined;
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
    catalogue: parts.catalogue,
    withDirectory: parts.withDirectory,
    ranAt,
    // Spread only when named, so a measurement over the host's own policies keeps exactly the fields it always had.
    ...(parts.draft === undefined ? {} : { draft: parts.draft }),
  };
});
