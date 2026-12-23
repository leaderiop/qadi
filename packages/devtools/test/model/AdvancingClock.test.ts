/**
 * The deterministic clock finishes (ADR-QD-248, BEH-QD-505, BEH-QD-1031).
 *
 * A sealed run under the deterministic clock sleeps on a `TestClock` that no test advances here: the sleep itself has to
 * move it. Every case runs under `it.live` and bounds its wait with a real deadline, so a run that does not end fails
 * instead of hanging.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import { gte, hasAttribute } from "@qadi/core";
import type { EvaluationOutcome, PortName } from "@qadi/core";
import { PortFault } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";

const SLOW = PortFault.Slow({ by: Duration.minutes(10) });
const TEN_MINUTES = Duration.toMillis(Duration.minutes(10));

const armed = (...entries: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet =>
  entries.reduce((set, [port, fault]) => HashMap.set(set, port, fault), HashMap.empty<PortName, PortFault>());

const cleared: SimulationInput = { subject: { id: "alice" }, attributes: { clearance: 3 } };
const needsClearance = hasAttribute("clearance", gte(1));

/** A real-time bound on a wait, so a run that never ends is a failure and not a hung suite. */
const ends = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.timeout("2 seconds"));

const decisionOf = (outcome: EvaluationOutcome) =>
  outcome._tag === "Decided" ? outcome.decision : assert.fail(`expected a decision, got ${outcome._tag}`);

describe("an injected delay moves the deterministic clock", () => {
  it.live("Slow on the attribute port decides at once, with the fault's exact virtual duration", () =>
    Effect.gen(function* () {
      const slowed = decisionOf(
        yield* ends(
          simulate(needsClearance, cleared, { clock: "deterministic", faults: armed(["AttributeResolver", SLOW]) }),
        ),
      );
      assert.strictEqual(slowed._tag, "Allow");
      assert.strictEqual(slowed.durationMillis, TEN_MINUTES);
    }),
  );

  it.live("with no fault armed the same run reads virtual time zero", () =>
    Effect.gen(function* () {
      const plain = decisionOf(yield* ends(simulate(needsClearance, cleared, { clock: "deterministic" })));
      assert.strictEqual(plain._tag, "Allow");
      assert.strictEqual(plain.durationMillis, 0);
    }),
  );
});
