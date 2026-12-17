/**
 * Pins core's `GateState` to the outcome's tags, at the type level.
 *
 * The outcome's tags are `@qadi/core`'s `DecisionOutcome`, and what a gate
 * reports to the registry is core's `GateState`; the two must name the same
 * five states in both directions, or a state could be rendered and never
 * reported (ADR-QD-017, ADR-QD-053). The pins on what an outcome can carry
 * live in core's `DecisionOutcome.tst.ts`, beside the type (ADR-QD-228).
 */
import type { DecisionOutcome, GateState } from "@qadi/core";
import { expect, test } from "tstyche";

test("core's GateState is the outcome's tags, both ways", () => {
  expect<GateState>().type.toBe<DecisionOutcome["_tag"]>();
  expect<Exclude<GateState, DecisionOutcome["_tag"]>>().type.toBe<never>();
  expect<Exclude<DecisionOutcome["_tag"], GateState>>().type.toBe<never>();
});
