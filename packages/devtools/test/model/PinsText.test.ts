/**
 * The pins' sentences, each against the exact string UI-SPEC's Pins tab, Status strip and Polite
 * announcements tables give (ADR-QD-247, BEH-QD-996, BEH-QD-999).
 */
import { assert, describe, it } from "@effect/vitest";
import {
  PinBadge,
  PinOrigin,
  PinPolicy,
  PinStorageRefusal,
  PinUnresolvedReason,
  PIN_BOUND,
  PIN_TEXT_BOUND,
} from "../../src/model/Pins.ts";
import type { PinTally } from "../../src/model/Pins.ts";
import type { PinRow } from "../../src/model/PinSession.ts";
import { pinsText } from "../../src/model/PinsText.ts";
import { canRead, partsOf, pinOf } from "../pinSessionFixtures.ts";

const tally = (counts: Partial<PinTally>): PinTally => ({
  passed: 0,
  failed: 0,
  pending: 0,
  unresolved: 0,
  unasserted: 0,
  ...counts,
});

const pin = pinOf(1, partsOf(canRead, undefined));
const allowed = PinBadge.Allowed({ fields: undefined, obligations: [] });

describe("the tally heading", () => {
  it("states ok and fail, then each other count that is not zero", () => {
    assert.strictEqual(pinsText.tally(tally({ passed: 12, failed: 1, pending: 2 })), "12 ok · 1 fail · 2 pending");
    assert.strictEqual(pinsText.tally(tally({ passed: 1 })), "1 ok · 0 fail");
    assert.strictEqual(
      pinsText.tally(tally({ passed: 1, failed: 2, pending: 3, unresolved: 4, unasserted: 5 })),
      "1 ok · 2 fail · 3 pending · 4 unresolved · 5 not asserted",
    );
  });

  it("with no pin asserted says how many pins there are, in the singular for one", () => {
    assert.strictEqual(pinsText.tally(tally({ unasserted: 1 })), "1 pin, none asserted.");
    assert.strictEqual(pinsText.tally(tally({ unasserted: 2, pending: 1 })), "3 pins, none asserted.");
  });

  it("counts read through en-US, so a host's locale never moves a separator", () => {
    assert.strictEqual(pinsText.tally(tally({ passed: 1200, failed: 3 })), "1,200 ok · 3 fail");
  });

  it("the draft tally is the same sentence on its own line", () => {
    assert.strictEqual(pinsText.draftTally(tally({ passed: 2, failed: 1, pending: 1 })), "draft: 2 ok · 1 fail · 1 pending");
  });
});

describe("the status strip item", () => {
  it("states ok and fail and pending only when it is not zero", () => {
    assert.strictEqual(pinsText.strip(tally({ passed: 2, failed: 1 }), undefined), "pins 2 ok · 1 fail");
    assert.strictEqual(pinsText.strip(tally({ passed: 2, failed: 1, pending: 3, unresolved: 4 }), undefined), "pins 2 ok · 1 fail · 3 pending");
  });

  it("adds the draft's ok and fail while a draft badge exists", () => {
    assert.strictEqual(
      pinsText.strip(tally({ passed: 2, failed: 1 }), tally({ passed: 3, failed: 0 })),
      "pins 2 ok · 1 fail · draft 3 ok · 0 fail",
    );
  });
});

describe("a pin's badge line", () => {
  it("is the state tag for each state", () => {
    assert.strictEqual(pinsText.stateTag(allowed), "ALLOW");
    assert.strictEqual(pinsText.stateTag(PinBadge.Denied()), "DENY");
    assert.strictEqual(pinsText.stateTag(PinBadge.Failed({ error: "AttributeResolveError" })), "ERROR");
    assert.strictEqual(pinsText.stateTag(PinBadge.Pending()), "PENDING");
    assert.strictEqual(
      pinsText.stateTag(PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "x" }) })),
      "UNRESOLVED",
    );
  });

  it("adds ok or fail when the pin is asserted, never for a pin that is not", () => {
    const row = (part: Partial<PinRow>): PinRow => ({ pin, badge: allowed, ...part });
    assert.strictEqual(pinsText.badgeLine(row({})), "ALLOW");
    assert.strictEqual(pinsText.badgeLine(row({ assertion: "Pass" })), "ALLOW ✓ ok");
    assert.strictEqual(pinsText.badgeLine(row({ badge: PinBadge.Denied(), assertion: "Fail" })), "DENY ! fail");
  });

  it("adds the draft tag, the draft's state tag and its ok or fail", () => {
    assert.strictEqual(
      pinsText.badgeLine({
        pin,
        badge: allowed,
        assertion: "Pass",
        draft: { badge: PinBadge.Denied(), assertion: "Fail" },
      }),
      "ALLOW ✓ ok draft DENY ! fail",
    );
    assert.strictEqual(pinsText.badgeLine({ pin, badge: allowed, draft: { badge: PinBadge.Pending() } }), "ALLOW draft PENDING");
  });

  it("an allow says the fields it exposes and the obligations it carries, in that order", () => {
    assert.strictEqual(pinsText.allowedDetail(allowed), undefined);
    assert.strictEqual(pinsText.allowedDetail(PinBadge.Allowed({ fields: ["name", "email"], obligations: [] })), "exposing only name, email");
    assert.strictEqual(
      pinsText.allowedDetail(PinBadge.Allowed({ fields: undefined, obligations: ["audit", "notify"] })),
      "with obligations audit, notify",
    );
    assert.strictEqual(
      pinsText.allowedDetail(PinBadge.Allowed({ fields: ["name"], obligations: ["audit"] })),
      "exposing only name · with obligations audit",
    );
    assert.strictEqual(pinsText.allowedDetail(PinBadge.Allowed({ fields: [], obligations: [] })), "exposing no fields");
    assert.strictEqual(pinsText.allowedDetail(PinBadge.Denied()), undefined);
  });

  it("a failure says it is not a denial", () => {
    assert.strictEqual(pinsText.failed("AttributeResolveError"), "! failed: AttributeResolveError. A failure is not a denial.");
  });

  it("an unresolved pin says why it was not run, one sentence per reason", () => {
    assert.strictEqual(
      pinsText.unresolved(PinUnresolvedReason.UnknownName({ name: "documents" })),
      "The host's catalogue declares no policy named documents, so this pin cannot run.",
    );
    assert.strictEqual(
      pinsText.unresolved(PinUnresolvedReason.Undecodable({ detail: "a tag is missing" })),
      "This pin's policy no longer decodes: a tag is missing.",
    );
    assert.strictEqual(
      pinsText.unresolved(PinUnresolvedReason.CannotRun({ detail: "it has no action" })),
      "This pin cannot run: it has no action.",
    );
  });
});

describe("where a pin came from", () => {
  it("names the policy and the hash it was pinned at, or says it is inline", () => {
    assert.strictEqual(
      pinsText.policyLine(PinPolicy.Named({ name: "documents", pinnedAt: "abc123" })),
      "policy documents, pinned at abc123",
    );
    assert.strictEqual(pinsText.policyLine(PinPolicy.Inline({ policy: canRead })), "inline policy");
  });

  it("names the origin, one line for each", () => {
    assert.strictEqual(pinsText.originLine(PinOrigin.Simulator()), "from the Simulator");
    assert.strictEqual(pinsText.originLine(PinOrigin.Decision({ evaluationId: "e1" })), "from evaluation e1");
    assert.strictEqual(pinsText.originLine(PinOrigin.Lens({ decisionId: "d1" })), "from a guard, decision d1");
  });

  it("a live or snapshot pin says its fixtures are pinned and not the answers", () => {
    assert.strictEqual(
      pinsText.capturedNote("Live"),
      "Pinned from a live run: the form's fixtures are pinned, not the answers that run captured.",
    );
    assert.strictEqual(
      pinsText.capturedNote("Snapshot"),
      "Pinned from a snapshot run: the form's fixtures are pinned, not the answers that run captured.",
    );
  });

  it("a pin from a replay names the fields the record did not seed", () => {
    assert.strictEqual(
      pinsText.unseededNote(["relationships", "history"]),
      "Not seeded from the record: relationships, history. Supply them in the Simulator.",
    );
    // The parts a renderer draws each name from make up the same sentence.
    const { lead, fields, separator, tail } = pinsText.unseededParts(["relationships", "history"]);
    assert.deepStrictEqual(fields, ["relationships", "history"]);
    assert.strictEqual(`${lead} ${fields.join(separator)}. ${tail}`, pinsText.unseededNote(["relationships", "history"]));
  });
});

describe("where pins are kept", () => {
  it("says so for each mode", () => {
    assert.strictEqual(pinsText.storageNote("Browser"), "Pins are kept in this browser for this site.");
    assert.strictEqual(pinsText.storageNote("Tab"), "Pins are kept for this tab only and end when it closes.");
  });

  it("a store that is not available says why and that the pins last until the dock closes", () => {
    assert.strictEqual(
      pinsText.blocked("the quota was exceeded"),
      "Pins will not be kept: this page's storage is not available (the quota was exceeded). They last until the dock closes.",
    );
  });

  it("a refused store is one card, with one reason phrase for each refusal", () => {
    assert.deepStrictEqual(pinsText.refusal(PinStorageRefusal.OtherVersion()), {
      title: "Stored pins could not be read.",
      body: "The pins this browser holds for this site were refused: they were written by another version of the dock. Nothing is written over them, so a newer version of the dock can still read them. Pins you add now last until the dock closes.",
      fix: "Fix: clear them to start a new list here, or open this page with the version of the dock that wrote them.",
    });
    const reason = (refusal: PinStorageRefusal): string => pinsText.refusalReason(refusal);
    assert.strictEqual(reason(PinStorageRefusal.OtherVersion()), "they were written by another version of the dock");
    assert.strictEqual(reason(PinStorageRefusal.NotJson()), "they are not valid JSON");
    assert.strictEqual(reason(PinStorageRefusal.TooDeep()), "they are nested too deeply");
    assert.strictEqual(reason(PinStorageRefusal.TooMany({ bound: PIN_BOUND })), "they hold more than 200 pins");
    assert.strictEqual(
      reason(PinStorageRefusal.TooLong({ bound: PIN_TEXT_BOUND })),
      "they are longer than 1,000,000 characters",
    );
    assert.strictEqual(reason(PinStorageRefusal.Malformed()), "they do not match the pin format");
  });

  it("the card's body names the reason it was given", () => {
    assert.strictEqual(
      pinsText.refusal(PinStorageRefusal.TooMany({ bound: PIN_BOUND })).body.startsWith(
        "The pins this browser holds for this site were refused: they hold more than 200 pins. Nothing",
      ),
      true,
    );
  });
});

describe("the list's own words", () => {
  it("with no pin says what a pin is and how to make one", () => {
    assert.deepStrictEqual(pinsText.empty, {
      title: "No pins yet.",
      body: "A pin keeps a question and runs it again, against fixtures, whenever its policy changes. Give it an expectation and it becomes an assertion you can export as a test.",
      fix: "Fix: press Pin question in the Simulator, on a decision in the Inspector, or in a guard's lens popover.",
    });
  });

  it("an export that left pins out says how many, in the singular for one", () => {
    assert.strictEqual(pinsText.leftOut(1), "1 pin has no expectation and was left out.");
    assert.strictEqual(pinsText.leftOut(3), "3 pins have no expectation and were left out.");
    assert.strictEqual(pinsText.leftOut(1200), "1,200 pins have no expectation and were left out.");
  });
});

describe("the polite announcements", () => {
  it("a pin says its label, and a live or snapshot pin says its fixtures are what is pinned", () => {
    assert.strictEqual(pinsText.announce.pinned("alice · read · doc-1", undefined), "Pinned: alice · read · doc-1.");
    assert.strictEqual(
      pinsText.announce.pinned("alice · read · doc-1", "Live"),
      "Pinned: alice · read · doc-1. Its fixtures are pinned, not the captured answers.",
    );
    assert.strictEqual(
      pinsText.announce.pinned("alice · read · doc-1", "Snapshot"),
      "Pinned: alice · read · doc-1. Its fixtures are pinned, not the captured answers.",
    );
  });

  it("a refusal says why nothing was pinned", () => {
    assert.strictEqual(
      pinsText.announce.full(PIN_BOUND),
      "Not pinned: the pin list is full at 200 pins. Remove one first.",
    );
    assert.strictEqual(
      pinsText.announce.notJson(),
      "Not pinned: this question holds a value JSON cannot carry.",
    );
    assert.strictEqual(
      pinsText.announce.tooLong(PIN_TEXT_BOUND),
      "Not pinned: the pins would be longer than 1,000,000 characters. Remove one first.",
    );
  });

  it("an update, a removal, a rename and a clear each say what happened", () => {
    assert.strictEqual(
      pinsText.announce.pinnedFromWithheld("a"),
      "Pinned: a. The record was withheld from this viewer, so its outcome is not the pin's expectation.",
    );
    assert.strictEqual(pinsText.announce.updated("a"), "Pin updated: a.");
    assert.strictEqual(pinsText.announce.removed("a"), "Pin removed: a.");
    assert.strictEqual(pinsText.announce.renamed("a"), "Pin renamed: a.");
    assert.strictEqual(pinsText.announce.cleared(), "Stored pins cleared.");
  });
});

describe("the assertion and draft words", () => {
  it("states ok or fail in words, and the draft's tag, once, for the badge line and the island", () => {
    assert.strictEqual(pinsText.assertion("Pass"), "✓ ok");
    assert.strictEqual(pinsText.assertion("Fail"), "! fail");
    assert.strictEqual(pinsText.draftTag, "draft");
    assert.strictEqual(pinsText.badgeLine({ pin, badge: allowed, assertion: "Pass", draft: { badge: allowed } }), `ALLOW ${pinsText.assertion("Pass")} ${pinsText.draftTag} ALLOW`);
  });
});
