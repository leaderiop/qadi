/**
 * Type pins for the readers (BEH-QD-893): `gate` cannot be written without its `allowed` arm, and
 * every reader takes the subject state as its last parameter.
 *
 * `gate` returns a plain value, so the negative pin is bare (AGENTS.md section 6) and is paired
 * with the same call given the arm.
 */
import type { DecisionResult, DecisionUnavailable } from "@qadi/core";
import { expect, test } from "tstyche";
import { gate, isAllowed, isVisible, visibleOf } from "../src/index.ts";
import type { SubjectState } from "../src/index.ts";

declare const result: DecisionResult<DecisionUnavailable>;
declare const state: SubjectState;

test("gate requires the allowed arm", () => {
  expect(gate).type.not.toBeCallableWith(result, { denied: () => 1 }, state);
  // The twin: the same call given `allowed`.
  expect(gate).type.toBeCallableWith(result, { allowed: () => 1, denied: () => 1 }, state);
});

test("gate renders what its arms return, or nothing", () => {
  expect(gate(result, { allowed: () => 1 }, state)).type.toBe<number | undefined>();
});

test("every reader takes the subject state as its last parameter", () => {
  expect<Parameters<typeof gate>[2]>().type.toBe<SubjectState>();
  expect<Parameters<typeof isAllowed>[1]>().type.toBe<SubjectState>();
  expect<Parameters<typeof visibleOf>[1]>().type.toBe<SubjectState>();
  expect<Parameters<typeof isVisible>[2]>().type.toBe<SubjectState>();
});
