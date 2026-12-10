/**
 * The verdict an outcome in hand came to (INV-QD-006): an allow, a deny or an error, and the sentence a withheld record is
 * shown as. `verdictOf` over timeline entries is pinned in `Pairing.test.ts`. A failure is never read as a denial, and a withheld record
 * is read from the one fact its redaction kept.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided, Failed, MissingResource, Withheld } from "@qadi/core";
import type { DecisionRecordOutcome, WithheldKept } from "@qadi/core";
import { verdictOfOutcome, withheldSentence } from "../../src/model/Verdict.ts";
import { allow, deny } from "../helpers.ts";

describe("verdictOfOutcome", () => {
  it("reads a decision as its verdict and a failed evaluation as an error, never a denial", () => {
    assert.strictEqual(verdictOfOutcome(new Decided({ decision: allow() })), "Allow");
    assert.strictEqual(verdictOfOutcome(new Decided({ decision: deny() })), "Deny");
    assert.strictEqual(verdictOfOutcome(new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) })), "Error");
  });

  it("reads a withheld record from what it kept: the verdict, or an error for the tag of a failure", () => {
    const kept = (value: WithheldKept): DecisionRecordOutcome => new Withheld({ kept: value });

    assert.strictEqual(verdictOfOutcome(kept("Allow")), "Allow");
    assert.strictEqual(verdictOfOutcome(kept("Deny")), "Deny");
    assert.strictEqual(verdictOfOutcome(kept("MissingResource")), "Error");
    assert.strictEqual(verdictOfOutcome(kept("AttributeResolveError")), "Error");
  });
});

describe("withheldSentence", () => {
  it("names what the redaction kept and says there is nothing more to show", () => {
    assert.strictEqual(withheldSentence("Allow"), "withheld — this record's redaction kept only Allow, so there is no trace or reason to show");
    assert.strictEqual(
      withheldSentence("MissingResource"),
      "withheld — this record's redaction kept only MissingResource, so there is no trace or reason to show",
    );
  });
});
