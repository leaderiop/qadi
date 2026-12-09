/**
 * The pins' sentences, each against the exact string UI-SPEC's Pins tab table gives (ADR-QD-247,
 * BEH-QD-996, BEH-QD-999).
 */
import { assert, describe, it } from "@effect/vitest";
import type { PinTally } from "../../src/model/Pins.ts";
import { pinsText } from "../../src/model/PinsText.ts";

const tally = (counts: Partial<PinTally>): PinTally => ({
  passed: 0,
  failed: 0,
  pending: 0,
  unresolved: 0,
  unasserted: 0,
  ...counts,
});

describe("the tally heading", () => {
  it("states ok and fail, then each other count that is not zero", () => {
    assert.strictEqual(pinsText.tally(tally({ passed: 12, failed: 1, pending: 2 })), "12 ok · 1 fail · 2 pending");
    assert.strictEqual(pinsText.tally(tally({ passed: 1 })), "1 ok · 0 fail");
  });

  it("with no pin asserted says how many pins there are, in the singular for one", () => {
    assert.strictEqual(pinsText.tally(tally({ unasserted: 1 })), "1 pin, none asserted.");
    assert.strictEqual(pinsText.tally(tally({ unasserted: 2, pending: 1 })), "3 pins, none asserted.");
  });
});
