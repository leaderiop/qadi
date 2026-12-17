/**
 * Type-level test: only `redaction(...)` and `NO_REDACTION` make a `Redaction`, so a hand-built
 * value cannot skip the construction checks or the defensive copy (ADR-QD-235).
 */
import { expect, test } from "tstyche";
import { NO_REDACTION, ResourceRedaction, redaction } from "../src/Redaction.ts";
import type { Redaction } from "../src/Redaction.ts";

interface HandBuilt {
  readonly resource: ResourceRedaction;
  readonly subjectAttributes: "Kept" | "Dropped";
}

test("a hand-built value is no Redaction", () => {
  expect<HandBuilt>().type.not.toBeAssignableTo<Redaction>();
  // The twins: what the constructor and the constant make, and a Redaction as the plain shape.
  expect(redaction()).type.toBeAssignableTo<Redaction>();
  expect(NO_REDACTION).type.toBeAssignableTo<Redaction>();
  expect<Redaction>().type.toBeAssignableTo<HandBuilt>();
});
