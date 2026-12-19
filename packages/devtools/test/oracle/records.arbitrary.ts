/**
 * Generated record sequences for the differential oracle property (ADR-QD-241, DVMOD-01).
 *
 * Small pools are the point: few evaluation ids, three environments and a handful of
 * instants make a slot repeat, an evaluation span two environments, an outcome arrive before
 * its decision (or never meet one) and two records share an instant, which uniformly random
 * values would almost never do. Records are built through the test builders, never as wire
 * objects, so the store sees what a sink would hand it.
 */
import * as FastCheck from "fast-check";
import type { StoredRecord } from "@qadi/core";
import { Decided } from "@qadi/core";
import { allow, decisionRecord, deny, failedRecord, obligationRecord } from "../helpers.ts";

type RecordKind = "allow" | "deny" | "failed" | "obligation";

/** One record to build: where it came from, which evaluation it tells, when, and of what kind. */
export interface RecordSpec {
  readonly kind: RecordKind;
  readonly evaluationId: string;
  readonly environment: string;
  readonly at: number;
}

/** A generated run: the arrivals, a replayed prefix and an optional capacity change part way. */
export interface Scenario {
  readonly capacity: number;
  readonly specs: ReadonlyArray<RecordSpec>;
  /** How many of the first records arrive a second time at the end, as a backlog re-read does. */
  readonly replay: number;
  readonly resize: { readonly after: number; readonly capacity: number } | undefined;
}

export type Operation =
  | { readonly kind: "record"; readonly record: StoredRecord }
  | { readonly kind: "resize"; readonly capacity: number };

// `o1` and `o2` never have a decision, so an outcome for them stays an orphan.
const decidedIds = ["e1", "e2", "e3", "e4"];
const evaluationIds = [...decidedIds, "o1", "o2"];
const environments = ["Server", "Client", "Edge"];

const recordSpec: FastCheck.Arbitrary<RecordSpec> = FastCheck.record({
  kind: FastCheck.constantFrom<RecordKind>("allow", "allow", "deny", "failed", "obligation", "obligation"),
  evaluationId: FastCheck.constantFrom(...evaluationIds),
  environment: FastCheck.constantFrom(...environments),
  at: FastCheck.integer({ min: 0, max: 6 }).map((tick) => tick * 100),
});

export const scenarioArbitrary: FastCheck.Arbitrary<Scenario> = FastCheck.record({
  capacity: FastCheck.integer({ min: 1, max: 12 }),
  specs: FastCheck.array(recordSpec, { maxLength: 40 }),
  replay: FastCheck.nat(40),
  resize: FastCheck.option(
    FastCheck.record({ after: FastCheck.nat(40), capacity: FastCheck.integer({ min: 1, max: 12 }) }),
    { nil: undefined },
  ),
});

const build = (spec: RecordSpec): StoredRecord => {
  const { evaluationId, environment, at } = spec;
  if (spec.kind === "obligation") return obligationRecord({ evaluationId, environment, at });
  if (spec.kind === "failed") return failedRecord({ evaluationId, environment, at });
  return decisionRecord({
    evaluationId,
    environment,
    at,
    outcome: new Decided({
      decision: spec.kind === "deny" ? deny({ evaluationId }) : allow({ evaluationId }),
    }),
  });
};

/** The scenario as the operations a store and the oracle are both driven through, in order. */
export const operationsOf = (scenario: Scenario): ReadonlyArray<Operation> => {
  const arrivals = [...scenario.specs, ...scenario.specs.slice(0, scenario.replay)];
  const operations: Array<Operation> = arrivals.map((spec) => ({ kind: "record", record: build(spec) }));
  if (scenario.resize !== undefined) {
    operations.splice(Math.min(scenario.resize.after, operations.length), 0, {
      kind: "resize",
      capacity: scenario.resize.capacity,
    });
  }
  return operations;
};
