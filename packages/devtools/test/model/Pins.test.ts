/**
 * The pin as a value (ADR-QD-247, BEH-QD-994): what a pin holds, how `makePin` builds one from a
 * question, and that it reads back from its own stored text unchanged.
 *
 * The storage codec's hostile text is `Pins.storage.test.ts`'s.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Option from "effect/Option";
import { policyHashOf } from "@qadi/core";
import { PinCommandResult, PinOrigin, decodeStoredPins, encodeStoredPins, makePin } from "../../src/model/Pins.ts";
import type { Pin, PinParts } from "../../src/model/Pins.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { readPolicy } from "../helpers.ts";

const question: SimulationInput = {
  subject: { id: "alice", roles: ["editor"], permissions: ["doc:read"], attributes: { team: "news" } },
  action: "read",
  resource: { id: "doc-1", owner: "bob" },
  attributes: { clearance: 3 },
};

export const simulatorParts = (overrides?: Partial<PinParts>): PinParts => ({
  policy: readPolicy,
  input: question,
  source: "Fixtures",
  name: "canRead",
  origin: PinOrigin.Simulator(),
  unseeded: undefined,
  ...overrides,
});

export const pinned = (result: PinCommandResult): Pin => {
  if (result._tag !== "Pinned") throw new Error(`expected Pinned, got ${result._tag}`);
  return result.pin;
};

describe("a pin from a Simulator question", () => {
  it("names a declared policy by its name and hash, with no body", () => {
    const pin = pinned(makePin(1, simulatorParts(), 0));
    const hash = policyHashOf(readPolicy);

    assert.strictEqual(pin.policy._tag, "Named");
    assert.deepStrictEqual(pin.policy, { _tag: "Named", name: "canRead", pinnedAt: Option.getOrThrow(hash) });
    assert.isFalse("policy" in pin.policy);
    assert.deepStrictEqual(pin.origin, { _tag: "Simulator" });
    assert.isUndefined(pin.expectation);
    assert.isFalse(encodeStoredPins([pin]).includes("HasPermission"));
  });

  it("reads back from its own stored text equal", () => {
    const pin = pinned(makePin(1, simulatorParts(), 0));
    const read = decodeStoredPins(encodeStoredPins([pin]));

    if (read._tag !== "Stored") throw new Error(`expected Stored, got ${read._tag}`);
    assert.deepStrictEqual(read.pins, [pin]);
  });
});
