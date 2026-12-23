/**
 * A calibration refusal whose two verdicts are the same says what differs (BEH-QD-975, BEH-QD-976): "gave Deny where
 * the record says Deny" tells a reader nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { allOf, currentSubjectLayer, Decided, evaluate, EvaluationServicesNone, hasRole, makeSubject } from "@qadi/core";
import type { DecisionRecord, EvaluationError } from "@qadi/core";
import { unseededByReplay } from "../../src/model/Replay.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { prepareSource } from "../../src/model/SimulationSource.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import { whyNotText } from "../../src/model/WhyNotText.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const source = prepareSource("Fixtures", { ports: undefined, capture: undefined });

const policy = allOf([hasRole("a"), hasRole("b")]);

const recorded = (
  roles: ReadonlyArray<string>,
  erased?: DecisionRecord["erased"],
): Effect.Effect<TimelineEntry, EvaluationError> =>
  evaluate(policy, {}).pipe(
    Effect.provide(
      Layer.mergeAll(
        currentSubjectLayer(makeSubject({ id: "alice", roles, permissions: [], attributes: {} })),
        EvaluationServicesNone,
      ),
    ),
    Effect.map((decision) =>
      entryOf(
        decisionRecord({
          policy,
          outcome: new Decided({ decision }),
          ...(erased === undefined ? {} : { erased }),
        }),
      ),
    ),
  );

const holding = (...roles: ReadonlyArray<string>): SimulationInput => ({ subject: { id: "alice", roles } });

/** The refusal and the difference of both runs over `entry`, whose why-not reading is taken from `denial`. */
const bothRuns = (entry: TimelineEntry, denial: TimelineEntry, input: SimulationInput) =>
  Effect.gen(function* () {
    const reading = whyNot(denial);
    if (reading._tag !== "Denied") return assert.fail(`expected Denied, read ${reading._tag}`);
    const all = yield* evaluateAllBranches(entry, reading, input, source);
    const remedies = yield* verifyRemedies(entry, reading, input, source);
    if (all._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${all._tag}`);
    if (remedies._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${remedies._tag}`);
    return [all, remedies];
  });

const unseeded = unseededByReplay.map((field) => field.field);

const fields = ` These fields were not seeded from the record: ${unseeded.join(", ")}.`;

describe("a calibration refusal says what differs when the verdicts are the same", () => {
  it.effect("a denial replayed as another denial names the node that turned, beside an unchanged refusal", () =>
    Effect.gen(function* () {
      // The record held role a and was denied at b; the replay holds no role and is denied at a.
      const entry = yield* recorded(["a"]);
      for (const run of yield* bothRuns(entry, entry, holding())) {
        assert.deepStrictEqual(run.refusal, { simulated: "Deny", recorded: "Deny", unseeded });
        assert.strictEqual(run.difference, "differs — HasRole at $.0 was allowed and is now denied");
        assert.strictEqual(
          whyNotText.calibrationRefusal(run.refusal, run.difference).body,
          `Replaying it with the same input also gave Deny, but not in the same way: ${run.difference}. A branch result or remedy measured against it could be wrong.${fields}`,
        );
      }
    }));

  it.effect("a record that was not compared says why", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(["a"], { resourceFields: 1 });
      for (const run of yield* bothRuns(entry, entry, holding("a"))) {
        assert.include(run.difference, "had 1 resource field erased");
      }
    }));

  it.effect("verdicts that differ carry no difference, and the body is as before", () =>
    Effect.gen(function* () {
      const denied = yield* recorded(["a"]);
      const allowed = yield* recorded(["a", "b"]);
      const cases = [
        { entry: allowed, input: holding(), simulated: "Deny", record: "Allow" },
        { entry: denied, input: holding("a", "b"), simulated: "Allow", record: "Deny" },
      ] as const;
      for (const { entry, input, simulated, record } of cases) {
        for (const run of yield* bothRuns(entry, denied, input)) {
          assert.notProperty(run, "difference");
          assert.strictEqual(
            whyNotText.calibrationRefusal(run.refusal, run.difference).body,
            `Replaying it with the same input gave ${simulated} where the record says ${record}, so a branch result or remedy measured against it could be wrong.${fields}`,
          );
        }
      }
    }));
});
