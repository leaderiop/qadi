/**
 * The service id a layer, a tracer and a decoded record name the acted port by: a spelling nothing else in
 * the suite reads, so a change to it stays green everywhere but here.
 */
import { assert, describe, it } from "@effect/vitest";
import { DecisionHistory } from "../src/DecisionHistory.ts";

describe("DecisionHistory service id", () => {
  it("is qadi/DecisionHistory", () => {
    assert.strictEqual(DecisionHistory.key, "qadi/DecisionHistory");
  });
});
