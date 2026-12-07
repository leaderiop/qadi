/**
 * Verified remedies (BEH-QD-973, DVEXP-02, ADR-QD-246): every remedy a reviewer is shown was run on
 * the whole policy, after the replay of that policy reproduced the recorded decision.
 *
 * Every recorded decision comes out of `evaluate`, so calibration compares the simulator with the
 * evaluator and not with a trace its author wrote.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  anyOf,
  currentSubjectLayer,
  Decided,
  evaluate,
  EvaluationServicesNone,
  hasRole,
  makeSubject,
} from "@qadi/core";
import type { AuthSubject, EvaluationError, Policy } from "@qadi/core";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { prepareSource } from "../../src/model/SimulationSource.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { verifyRemedies } from "../../src/model/WhyNotRun.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const fixturesSource = prepareSource("Fixtures", { ports: undefined, capture: undefined });

const holding = (...roles: ReadonlyArray<string>): AuthSubject =>
  makeSubject({ id: "alice", roles, permissions: [], attributes: {} });

/** The recorded entry of one real evaluation of `policy` for `who`. */
const recorded = (policy: Policy, who: AuthSubject): Effect.Effect<TimelineEntry, EvaluationError> =>
  evaluate(policy, {}).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(who), EvaluationServicesNone)),
    Effect.map((decision) =>
      entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) })),
    ),
  );

const deniedOf = (entry: TimelineEntry): Extract<WhyNot, { readonly _tag: "Denied" }> => {
  const reading = whyNot(entry);
  if (reading._tag !== "Denied") throw new Error(`expected Denied, read ${reading._tag}`);
  return reading;
};

const roleless: SimulationInput = { subject: { id: "alice" } };

describe("verifyRemedies runs a branch's combined fix on the whole policy", () => {
  const policy = anyOf([hasRole("admin"), hasRole("editor")]);

  it.effect("the first remedy is branch 1's fix and it reads VerifiedAllow", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, holding());

      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      if (report._tag !== "Verified") return assert.fail(`expected Verified, got ${report._tag}`);
      const [first] = report.remedies;
      assert.strictEqual(first?.kind, "combined");
      assert.strictEqual(first?.branchRank, 1);
      assert.strictEqual(first?.label, "grant role admin");
      assert.strictEqual(first?.result._tag, "VerifiedAllow");
    }));
});
