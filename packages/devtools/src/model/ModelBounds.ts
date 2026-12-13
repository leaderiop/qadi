/**
 * What every store of the dock model keeps, and how full it is (DVMOD-03).
 *
 * A dock runs for a whole development session, so a viewer must be able to read that nothing
 * it holds grows without limit. `ModelBounds` has one row per store, and each row is a closed
 * `StoreBound`: a `Ring` is a buffer the model owns, with the capacity that bounds it and how
 * many rows it holds now; a `Mirror` holds one host input and nothing beyond it, so the host's
 * input is its bound and only the occupancy is stated; a `Fixed` store has no collection.
 *
 * **A store added to the model without a row does not compile.** `ModelStoreName` is the closed
 * union of the model's store members plus the accumulators inside them that are not members, and
 * `ModelBounds` is a mapped type over it: `boundsOf`, the one writer, must give every name a row,
 * and there is no default row. The union is written out here and not derived from `DockModel`,
 * because this module is imported by `DockModel.ts` and a type import back would be a cycle; the
 * model checks it instead, by giving `bounds` a compute whose return type is a row for every
 * member of `DockModel` that is a store (`StoreMembers`), and the module's test pins it in both
 * directions. `questions` and `roles` are not capped (they mirror a list the host already bounds,
 * and capping them would break "instances is the registry's own array"), so their row is a
 * `Mirror`.
 *
 * The values are computed from a `BoundsKey` of plain counts, so a publish of a parent that
 * moves no count builds nothing and the model's `bounds` store publishes nothing. The row
 * order is the order `boundsOf` writes them in.
 */
import * as Data from "effect/Data";
import { COMMAND_INDEX_BOUND } from "./CommandIndex.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { PIN_BOUND, PIN_TEXT_BOUND } from "./Pins.ts";
import { COVERAGE_NODE_BOUND, COVERAGE_REVISION_BOUND } from "./Coverage.ts";
import { REPLAY_FLIP_BOUND } from "./ImpactReplay.ts";
import { CANDIDATE_BOUND } from "./Candidates.ts";
import { MATRIX_CELL_BOUND } from "./Matrix.ts";
import { DIFF_QUESTION_BOUND } from "./PolicyDiff.ts";
import { SANDBOX_LANE_BOUND } from "./SandboxLane.ts";
import { WHY_NOT_BRANCH_BOUND } from "./WhyNot.ts";

/**
 * How one store of the model is bounded.
 *
 * `Ring` is a model-owned accumulator: `occupancy` rows of at most `capacity`. `Mirror` holds
 * one host input and adds no growth of its own. `Fixed` has no collection.
 */
export type StoreBound = Data.TaggedEnum<{
  Ring: { readonly capacity: number; readonly occupancy: number };
  Mirror: { readonly occupancy: number };
  Fixed: {};
}>;

export const StoreBound = Data.taggedEnum<StoreBound>();

type StoreShape = Pick<ReadableStore<unknown>, "subscribe" | "getSnapshot">;

/**
 * The keys of `M` whose value is a store.
 *
 * `DockModel`'s are the names the model must report, and the model's compute is typed against
 * them (see the file header).
 */
export type StoreMembers<M> = { [K in keyof M]: M[K] extends StoreShape ? K : never }[keyof M];

/** The eight accumulators inside the model that report a bound and are not members of it. */
export type ModelAccumulatorName =
  | "pendingBatch"
  | "pairIndex"
  | "sightings"
  | "portCalls"
  | "storedPins"
  | "coverageNodes"
  | "candidates"
  | "commands";

/**
 * The name of every store the model reports: each of its members that is a store, and its eight
 * accumulators.
 */
export type ModelStoreName =
  | "timeline"
  | "dock"
  | "lens"
  | "explorer"
  | "roles"
  | "simulation"
  | "diagnostics"
  | "timelineStatus"
  | "drops"
  | "connection"
  | "explanation"
  | "questions"
  | "services"
  | "hydration"
  | "grants"
  | "whyNot"
  | "pins"
  | "policyDiff"
  | "impactReplay"
  | "matrix"
  | "whoCan"
  | "faults"
  | "sandboxLane"
  | "coverage"
  | "bounds"
  | ModelAccumulatorName;

/** One row per store, in the order `boundsOf` writes them. */
export type ModelBounds = { readonly [K in ModelStoreName]: StoreBound };

/**
 * The counts `bounds` is computed from.
 *
 * Plain numbers, so a parent that publishes without moving a count recomputes nothing. A count
 * that does not exist is `undefined`: no frame batch (the model was built with no frame), or no
 * port-call log in the shown reading.
 */
export interface BoundsKey {
  /** Entries of the shown timeline, and the capacity that bounds them. */
  readonly entries: number;
  readonly capacity: number;
  /** Entries the pair index holds. */
  readonly pairs: number;
  /** Records waiting for a frame, and the batch's own bound. */
  readonly pending: number | undefined;
  readonly pendingBound: number | undefined;
  /** Rows of the sightings rail, and the policies the catalogue declares beside what was seen. */
  readonly sightings: number;
  readonly declared: number;
  /** Calls in the shown reading's port-call log, and its capacity. */
  readonly portCalls: number | undefined;
  readonly portCallCapacity: number | undefined;
  /** The registry's guards and the asked list. */
  readonly questions: number;
  /** The catalogue's roles. */
  readonly roles: number;
  /** The branches the why-not session lists for the selected denial. */
  readonly whyNotBranches: number;
  /** The pins the list holds, and the length of the text they would be stored as. */
  readonly pins: number;
  readonly storedText: number;
  /** The questions the policy diff holds: the plan's candidates while planned or running, the ones a reading covers after. */
  readonly diffCandidates: number;
  /** The changed decisions the replay's report lists, which `REPLAY_FLIP_BOUND` bounds; the counts beside them are exact. */
  readonly replayFlips: number;
  /** The cells the matrix holds, which `MATRIX_CELL_BOUND` bounds, and the candidates its question names, which `CANDIDATE_BOUND` bounds. */
  readonly matrixCells: number;
  readonly matrixCandidates: number;
  /** The rows the who-can answer holds, or the run in flight has finished, which `CANDIDATE_BOUND` bounds: one row per candidate. */
  readonly whoCanRows: number;
  /** The entries the sandbox lane holds, which `SANDBOX_LANE_BOUND` bounds. */
  readonly sandboxLaneEntries: number;
  /** The policy revisions the recorded coverage window holds, and the nodes of the largest. */
  readonly coverageRevisions: number;
  readonly coverageNodes: number;
  /** The Commands the model holds from the host's index, which `COMMAND_INDEX_BOUND` bounds; none without the input. */
  readonly commands: number;
}

const FIXED = StoreBound.Fixed();

/** The rows of every store for these counts: the one place the model states what bounds it. */
export const boundsOf = (key: BoundsKey): ModelBounds => ({
  timeline: StoreBound.Ring({ capacity: key.capacity, occupancy: key.entries }),
  dock: FIXED,
  lens: FIXED,
  explorer: FIXED,
  roles: StoreBound.Mirror({ occupancy: key.roles }),
  simulation: FIXED,
  diagnostics: FIXED,
  timelineStatus: FIXED,
  drops: FIXED,
  connection: FIXED,
  explanation: FIXED,
  questions: StoreBound.Mirror({ occupancy: key.questions }),
  services: FIXED,
  hydration: FIXED,
  grants: FIXED,
  whyNot: StoreBound.Ring({ capacity: WHY_NOT_BRANCH_BOUND, occupancy: key.whyNotBranches }),
  pins: StoreBound.Ring({ capacity: PIN_BOUND, occupancy: key.pins }),
  policyDiff: StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: key.diffCandidates }),
  impactReplay: StoreBound.Ring({ capacity: REPLAY_FLIP_BOUND, occupancy: key.replayFlips }),
  matrix: StoreBound.Ring({ capacity: MATRIX_CELL_BOUND, occupancy: key.matrixCells }),
  whoCan: StoreBound.Ring({ capacity: CANDIDATE_BOUND, occupancy: key.whoCanRows }),
  // At most one fault per port, a closed set of five.
  faults: FIXED,
  sandboxLane: StoreBound.Ring({ capacity: SANDBOX_LANE_BOUND, occupancy: key.sandboxLaneEntries }),
  coverage: StoreBound.Ring({ capacity: COVERAGE_REVISION_BOUND, occupancy: key.coverageRevisions }),
  bounds: FIXED,
  pendingBatch:
    key.pending === undefined || key.pendingBound === undefined
      ? FIXED
      : StoreBound.Ring({ capacity: key.pendingBound, occupancy: key.pending }),
  pairIndex: StoreBound.Ring({ capacity: key.capacity, occupancy: key.pairs }),
  sightings: StoreBound.Ring({
    capacity: key.capacity + key.declared,
    occupancy: key.sightings,
  }),
  portCalls:
    key.portCalls === undefined || key.portCallCapacity === undefined
      ? FIXED
      : StoreBound.Ring({ capacity: key.portCallCapacity, occupancy: key.portCalls }),
  // The stored text against the bound `decodeStoredPins` refuses past, so a list near it reads as full.
  storedPins: StoreBound.Ring({ capacity: PIN_TEXT_BOUND, occupancy: key.storedText }),
  // The largest revision's tracked nodes against the per-revision bound; the revisions are the `coverage` row.
  coverageNodes: StoreBound.Ring({ capacity: COVERAGE_NODE_BOUND, occupancy: key.coverageNodes }),
  // The candidates the matrix's question names, a directory page and typed subjects included, against the bound `candidatesOf` cuts at.
  candidates: StoreBound.Ring({ capacity: CANDIDATE_BOUND, occupancy: key.matrixCandidates }),
  // The Commands held from the host's index against the bound the model cuts it at: the join's whole memory.
  commands: StoreBound.Ring({ capacity: COMMAND_INDEX_BOUND, occupancy: key.commands }),
});
