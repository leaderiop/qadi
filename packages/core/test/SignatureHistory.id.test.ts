/**
 * The service id a layer, a tracer and a decoded record name the signature port by: a spelling nothing else
 * in the suite reads, so a change to it stays green everywhere but here.
 */
import { assert, describe, it } from "@effect/vitest";
import { SignatureHistory } from "../src/SignatureHistory.ts";

describe("SignatureHistory service id", () => {
  it("is qadi/SignatureHistory", () => {
    assert.strictEqual(SignatureHistory.key, "qadi/SignatureHistory");
  });
});
