/**
 * Port faults (ADR-QD-248, BEH-QD-1031, INV-QD-500, T-126-73).
 *
 * A fault is a `scriptedPort` double that replaces one port inside the dock's own sealed run. Each case here asks one
 * question twice, once with the fault and once without, and requires the answers to differ, so a test cannot pass
 * because the fault never applied.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import { gte, hasAttribute } from "@qadi/core";
import type { EvaluationOutcome, PortName } from "@qadi/core";
import { InjectedFault, PortFault } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";

/** A set of faults from its entries: the one place a test builds a `FaultSet`. */
const armed = (...entries: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet =>
  HashMap.fromIterable(entries);

const cleared: SimulationInput = { subject: { id: "alice" }, attributes: { clearance: 3 } };
const needsClearance = hasAttribute("clearance", gte(1));

/** The cause a failed outcome carries, which is an `InjectedFault` when a fault raised it. */
const causeOf = (outcome: EvaluationOutcome): unknown => {
  if (outcome._tag !== "Failed") return assert.fail(`expected a failure, got ${outcome._tag}`);
  return "cause" in outcome.error ? outcome.error.cause : undefined;
};

describe("a fault armed on one port, end to end", () => {
  it.effect("without the fault the attribute check allows", () =>
    Effect.gen(function* () {
      const outcome = yield* simulate(needsClearance, cleared);
      assert.strictEqual(outcome._tag === "Decided" && outcome.decision._tag, "Allow");
    }),
  );

  it.effect("Fail on the attribute port makes the same check a Failed outcome that names devtools", () =>
    Effect.gen(function* () {
      const outcome = yield* simulate(needsClearance, cleared, { faults: armed(["AttributeResolver", PortFault.Fail()]) });
      assert.strictEqual(outcome._tag, "Failed");
      const cause = causeOf(outcome);
      assert.isTrue(cause instanceof InjectedFault);
      assert.isTrue(cause instanceof InjectedFault && cause.message.startsWith("injected by devtools"));
      assert.isTrue(cause instanceof InjectedFault && cause.port === "AttributeResolver");
    }),
  );
});
