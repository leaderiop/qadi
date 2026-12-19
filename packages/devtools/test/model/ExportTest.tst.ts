/**
 * Pins that no question is an export source: `exportTest` takes an `ExportSource` (a timeline entry, a
 * pin or pins, each already projected) and refuses a core `Question` and a `SimulationQuestion`, which can
 * hold a `Snapshot`'s captured answers no sink projected (INV-QD-493, ADR-QD-247).
 *
 * `exportTest` returns an Effect, so the pins check its parameters alone, through a function that returns
 * nothing (`Diagnostics.tst.ts`): the refusal is stated through the parameter type, so it holds whichever
 * way `floatingEffect` is set.
 */
import { expect, test } from "tstyche";
import type { Question } from "@qadi/core";
import { exportTest } from "../../src/model/ExportTest.ts";
import type { ExportSource } from "../../src/model/ExportTest.ts";
import type { SimulationQuestion } from "../../src/model/SimulationSession.ts";

type Params<F> = F extends (...args: infer A) => unknown ? (...args: A) => void : never;

declare const decision: Extract<ExportSource, { readonly _tag: "Decision" }>;
declare const pin: Extract<ExportSource, { readonly _tag: "Pin" }>;
declare const question: Question;
declare const simulated: SimulationQuestion;

test("a decision source and a pin source pass the parameter check, so the refusals below can fail", () => {
  expect<Params<typeof exportTest>>().type.toBeCallableWith(decision);
  expect<Params<typeof exportTest>>().type.toBeCallableWith(pin);
});

test("a core Question is not a source", () => {
  expect<Params<typeof exportTest>>().type.not.toBeCallableWith(question);
});

test("a SimulationQuestion is not a source", () => {
  expect<Params<typeof exportTest>>().type.not.toBeCallableWith(simulated);
});
