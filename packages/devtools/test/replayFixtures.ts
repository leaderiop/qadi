/**
 * What the replay tests share: a recorded decision made by really evaluating a policy, stamped with the
 * question's action and resource as a real record carries them, so a replay's seed has the input to run on.
 *
 * A fixtures module and not an export of a test file, because importing a test file runs its tests again.
 * `coverageFixtures.ts`'s `recordedAt` records the policy and the outcome only, which is all coverage reads.
 */
import * as Effect from "effect/Effect";
import type { Policy, StoredRecord } from "@qadi/core";
import type { SimulationInput } from "../src/model/SimulationInput.ts";
import { emptyTimeline, ingestAll } from "../src/model/Timeline.ts";
import type { TimelineDecision } from "../src/model/Timeline.ts";
import { recordedAt } from "./coverageFixtures.ts";
import { decisionRecord } from "./helpers.ts";

/** The record a server would log for this evaluation: its policy, outcome, subject, action and resource. */
export const recorded = (
  policy: Policy,
  input: SimulationInput,
  options?: {
    readonly evaluationId?: string;
    readonly at?: number;
    readonly environment?: string;
    readonly erased?: NonNullable<Parameters<typeof decisionRecord>[0]>["erased"];
  },
): Effect.Effect<StoredRecord> =>
  recordedAt(policy, input).pipe(
    Effect.map((stored) => {
      if (stored.record._tag !== "Decision") throw new Error("expected a decision record");
      return decisionRecord({
        policy,
        subjectId: input.subject.id,
        outcome: stored.record.outcome,
        ...(input.action === undefined ? {} : { action: input.action }),
        ...(input.resource === undefined ? {} : { resource: { ...input.resource } }),
        ...(options?.evaluationId === undefined ? {} : { evaluationId: options.evaluationId }),
        ...(options?.at === undefined ? {} : { at: options.at }),
        ...(options?.environment === undefined ? {} : { environment: options.environment }),
        ...(options?.erased === undefined ? {} : { erased: options.erased }),
      });
    }),
  );

/** The timeline's entries for some records, in the timeline's own order. */
export const entriesOf = (records: ReadonlyArray<StoredRecord>) => ingestAll(emptyTimeline(), records).entries;

/** The one decision entry of a record. */
export const decisionOf = (record: StoredRecord): TimelineDecision => {
  const [entry] = entriesOf([record]);
  if (entry?._tag !== "TimelineDecision") throw new Error("expected a decision entry");
  return entry;
};
