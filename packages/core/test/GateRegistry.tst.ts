/**
 * Pins the compile-time half of the gate registry contract (ADR-QD-239).
 *
 * Positive only: each pin states a type the contract fixes, so a binding that writes a
 * different one fails to compile.
 */
import { expect, test } from "tstyche";
import type {
  GateBinding,
  GateInstance,
  GatePolicy,
  GateState,
  GateWriter,
  gateWriterFor,
} from "../src/index.ts";

test("GateBinding is the two bindings", () => {
  expect<GateBinding>().type.toBe<"react" | "effect-ui">();
});

test("a gate instance names its policy as a GatePolicy", () => {
  expect<GateInstance["policy"]>().type.toBe<GatePolicy>();
});

test("a gate instance's element is an object, because core has no DOM", () => {
  expect<GateInstance["element"]>().type.toBe<object | undefined>();
});

test("a gate instance's state is core's GateState", () => {
  expect<GateInstance["state"]>().type.toBe<GateState>();
});

test("a gate instance's decision id is a string or undefined (ADR-QD-243)", () => {
  expect<GateInstance["decisionId"]>().type.toBe<string | undefined>();
});

test("gateWriterFor answers a writer or undefined", () => {
  expect<ReturnType<typeof gateWriterFor>>().type.toBe<GateWriter | undefined>();
});
