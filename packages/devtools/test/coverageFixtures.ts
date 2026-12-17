/**
 * What the coverage tests share: a recorded decision made by really evaluating a policy, so its trace
 * is the one the evaluator produces and each node's status is a fact, not a stand-in.
 *
 * A fixtures module and not an export of a test file, because importing a test file runs its tests again.
 */
import * as Effect from "effect/Effect";
import { Decided, DecisionRecord, StoredRecord, makeSubjectId } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { simulate } from "../src/model/Simulation.ts";
import type { SimulationInput } from "../src/model/SimulationInput.ts";
import { fixtures } from "../src/model/SimulationSource.ts";

/** Holds `editor` and asks to read. */
export const editorReads: SimulationInput = { subject: { id: "alice", roles: ["editor"] }, action: "read" };

/**
 * The record a server would log for this evaluation: the policy, the evaluator's own decision, and a stamp.
 *
 * Fails the test when the evaluation breaks, because a coverage test has no use for a failed record it did not ask for.
 */
export const recordedAt = (
  policy: Policy,
  input: SimulationInput,
  options?: { readonly at?: number; readonly evaluationId?: string; readonly environment?: string },
): Effect.Effect<StoredRecord> =>
  simulate(policy, input, { source: fixtures, clock: "deterministic" }).pipe(
    Effect.map((outcome) => {
      if (outcome._tag !== "Decided") throw new Error(`the evaluation failed with ${outcome.error._tag}`);
      return new StoredRecord({
        environment: options?.environment ?? "Server",
        record: new DecisionRecord({
          evaluationId: options?.evaluationId ?? "ev-1",
          at: options?.at ?? 1_000,
          subjectId: makeSubjectId(input.subject.id),
          policy,
          outcome: new Decided({ decision: outcome.decision }),
        }),
      });
    }),
  );
