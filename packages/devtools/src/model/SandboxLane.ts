/**
 * The sandbox lane: the decisions the sandbox made, each with where it came from, kept apart from the host's own timeline.
 *
 * A sandbox decision is a decision the dock made under an assumed subject and assumed faults, and it must never read as one the
 * page made (ADR-QD-248, BEH-QD-1035, INV-QD-502). So its records reach this store only, through a sink the sandbox's layer
 * installs in place of the host's, and the timeline, the coverage window, the replay's recorded questions, the diff's and the
 * drop ledger never hear of them. Each entry carries the {@link SandboxOrigin} it was decided under, so the lane never needs the
 * sandbox's current value to say what an older row was.
 *
 * **Bounded, oldest first.** A lane holds {@link SANDBOX_LANE_BOUND} entries, the newest, because a dock left in a sandbox for a
 * whole session would otherwise grow with every render of every guard (DVMOD-03, `ModelBounds`).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import { NO_REDACTION } from "@qadi/core";
import type { DecisionSinkShape, SinkRecord } from "@qadi/core";
import { makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import type { FaultSet } from "./PortFaults.ts";
import type { Holds } from "./SandboxHolds.ts";
import { TimelineDecision, TimelineOrphan } from "./Timeline.ts";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * What the lane holds at most. A sandbox decides one question per guard render, so five hundred rows is a long afternoon of
 * clicking through a page, and the oldest are the ones nobody is still reading.
 */
export const SANDBOX_LANE_BOUND = 500;

/** The label every sandbox entry carries as its environment, so no row of the lane reads as the page's own. */
const SANDBOX_ENVIRONMENT = "devtools sandbox";

/**
 * What a sandbox decision was decided under: the phrase for its subject, the faults and holds armed, when the sandbox was
 * activated and who activated it.
 *
 * A value, not a reference to the sandbox: the sandbox may have changed or ended by the time a row is read (BEH-QD-1035).
 */
export class SandboxOrigin extends Data.Class<{
  /** The subject as the dock names it: `any subject holding role editor`, or `yourself (alice)`. */
  readonly subjectPhrase: string;
  readonly faults: FaultSet;
  readonly holds: Holds;
  /** The time the sandbox was activated, from `Clock`. */
  readonly activatedAt: number;
  /** Who started it, `this page` when the viewer did. */
  readonly operator: string;
}> {}

/** One decision of the sandbox: the entry the timeline would build for the record, and the origin it was decided under. */
export interface SandboxLaneEntry {
  readonly entry: TimelineEntry;
  readonly origin: SandboxOrigin;
}

/** The lane as a store, with the two writes the sandbox makes. `append` is named so it is never mistaken for a sink's `record`. */
export interface SandboxLane extends ReadableStore<ReadonlyArray<SandboxLaneEntry>> {
  /** Adds one entry at the end, evicting the oldest past the bound. */
  readonly append: (row: SandboxLaneEntry) => void;
  /** Empties the lane; an empty lane changes nothing. */
  readonly clear: () => void;
}

const NO_ROWS: ReadonlyArray<SandboxLaneEntry> = Object.freeze([]);

/** An empty lane. */
export const makeSandboxLane = (): SandboxLane => {
  const store = makeExternalStore<ReadonlyArray<SandboxLaneEntry>>(NO_ROWS);
  return {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    append: (row) => store.set([...store.getSnapshot(), row].slice(-SANDBOX_LANE_BOUND)),
    // `set` notifies only for a different reference, so clearing the lane it already holds empty changes nothing.
    clear: () => store.set(NO_ROWS),
  };
};

/** The entry a delivered record becomes: a decision for a decision record, an orphan for an obligation outcome. */
const entryOf = (record: SinkRecord): TimelineEntry =>
  record._tag === "Decision"
    ? new TimelineDecision({
        evaluationId: record.evaluationId,
        environment: SANDBOX_ENVIRONMENT,
        at: record.at,
        decision: record,
        obligations: undefined,
      })
    : new TimelineOrphan({
        evaluationId: record.evaluationId,
        environment: SANDBOX_ENVIRONMENT,
        at: record.at,
        obligations: record,
      });

/**
 * The sink the sandbox's layer installs: every record it is handed goes to the lane under `origin`, whole.
 *
 * Declared with the identity redaction, because the lane is the dock's own and its audience is the viewer who armed the sandbox.
 * Core's `deliverRecord` is the one caller of its `record`.
 */
export const sandboxLaneSink = (lane: SandboxLane, origin: SandboxOrigin): DecisionSinkShape => ({
  name: "devtools.sandboxLane",
  redaction: NO_REDACTION,
  record: (record) => Effect.sync(() => lane.append({ entry: entryOf(record), origin })),
});
