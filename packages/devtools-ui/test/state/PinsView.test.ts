import { describe, expect, it } from "vitest";
import { PinBadge, PinOrigin, PinPolicy, PinStorageRead, PinStorageRefusal, PinUnresolvedReason, dockText, pinsText } from "@qadi/devtools";
import type { Pin, PinRow, PinSession, PinStorageMode, PinTally, PinsSnapshot } from "@qadi/devtools";
import { noPinsView, pinAnnouncement, pinsView, refusalAnnouncement, renameAnnouncement, simulatorPinControls, updateAnnouncement } from "../../src/state/PinsView.ts";
import type { PinsViewState } from "../../src/state/PinsView.ts";
import { aPin } from "../support/pinFixtures.ts";

/**
 * The Pins tab's layout as values (ADR-QD-247, DVPOL-01, INV-QD-478): every state the UI-SPEC's Pins rows name,
 * from a snapshot written out by hand over real pins.
 */
const tally = (counts: Partial<PinTally> = {}): PinTally => ({ passed: 0, failed: 0, pending: 0, unresolved: 0, unasserted: 0, ...counts });

const allowed = PinBadge.Allowed({ fields: undefined, obligations: [] });

const pinOf = (id: number, over: Partial<Pin> = {}): Pin => ({ ...aPin(), id, label: `pin ${String(id)}`, ...over });

const row = (id: number, over: Partial<PinRow> = {}, pin: Partial<Pin> = {}): PinRow => ({ pin: pinOf(id, pin), badge: allowed, ...over });

const snapshot = (rows: ReadonlyArray<PinRow>, over: Partial<PinsSnapshot> = {}): PinsSnapshot => ({
  rows,
  tally: tally({ unasserted: rows.length }),
  storage: PinStorageRead.Empty(),
  mode: "Tab",
  ...over,
});

const layoutOf = (rows: ReadonlyArray<PinRow>, view: PinsViewState = noPinsView, over: Partial<PinsSnapshot> = {}, mode: PinStorageMode = "Tab") =>
  pinsView(snapshot(rows, { ...over, mode }), mode, view);

const onlyCard = (rows: ReadonlyArray<PinRow>, view: PinsViewState = noPinsView) => {
  const [card] = layoutOf(rows, view).cards;
  if (card === undefined) throw new Error("expected a card");
  return card;
};

describe("the panel's blocks", () => {
  it("shows only the empty card, and the storage note, with no pin", () => {
    const layout = layoutOf([]);

    expect(layout.empty).toEqual(pinsText.empty);
    expect(layout.header).toBeUndefined();
    expect(layout.cards).toEqual([]);
    expect(layout.refusal).toBeUndefined();
    expect(layout.blocked).toBeUndefined();
    expect(layout.note).toBe(pinsText.storageNote("Tab"));
  });

  it("shows the header and the cards, and no empty card, with a pin", () => {
    const layout = layoutOf([row(1), row(2)]);

    expect(layout.empty).toBeUndefined();
    expect(layout.cards.map(({ id }) => id)).toEqual([1, 2]);
    expect(layout.header?.tally).toBe(pinsText.tally(tally({ unasserted: 2 })));
  });

  it("words the storage note by where the pins are kept", () => {
    expect(layoutOf([], noPinsView, {}, "Browser").note).toBe(pinsText.storageNote("Browser"));
    expect(layoutOf([], noPinsView, {}, "Tab").note).toBe(pinsText.storageNote("Tab"));
  });

  it("puts the refusal card first for a store that could not be read, with the clear button, above the empty card", () => {
    const reason = PinStorageRefusal.TooMany({ bound: 200 });
    const layout = layoutOf([], noPinsView, { storage: PinStorageRead.Unreadable({ reason }) });

    expect(layout.refusal).toMatchObject({ ...pinsText.refusal(reason), clear: { confirming: false, button: dockText.pins.clearStored } });
    expect(layout.empty).toEqual(pinsText.empty);
  });

  it("replaces the clear button with the confirm sentence, the destructive button and the keep button while confirming", () => {
    const reason = PinStorageRefusal.NotJson();
    const layout = layoutOf([], { ...noPinsView, clearing: true }, { storage: PinStorageRead.Unreadable({ reason }) });

    expect(layout.refusal?.clear).toEqual({
      confirming: true,
      sentence: dockText.pins.clearConfirm,
      confirm: dockText.pins.clearStored,
      keep: dockText.pins.keepStored,
    });
  });

  it("shows the blocked notice, with the store's own reason, for a page whose storage cannot be used", () => {
    const layout = layoutOf([row(1)], noPinsView, { storage: PinStorageRead.Unavailable({ detail: "QuotaExceededError" }) });

    expect(layout.blocked).toBe(pinsText.blocked("QuotaExceededError"));
    expect(layout.refusal).toBeUndefined();
    expect(layoutOf([row(1)]).blocked).toBeUndefined();
  });
});

describe("the header", () => {
  it("says the tally, and the draft tally on its own line only while a draft badge exists", () => {
    const counts = tally({ passed: 2, failed: 1 });
    const draft = tally({ passed: 3 });

    expect(layoutOf([row(1)], noPinsView, { tally: counts }).header?.draftTally).toBeUndefined();
    expect(layoutOf([row(1)], noPinsView, { tally: counts, draftTally: draft }).header).toMatchObject({
      tally: pinsText.tally(counts),
      draftTally: pinsText.draftTally(draft),
    });
  });

  it("disables Export pins, with its reason, while no pin has an expectation", () => {
    const none = layoutOf([row(1), row(2)]).header?.export;
    const some = layoutOf([row(1), row(2, {}, { expectation: "Allow" })]).header?.export;

    expect(none).toEqual({ text: dockText.pins.exportPins, reason: dockText.pins.reasons.exportDisabled });
    expect(some).toEqual({ text: dockText.pins.exportPins, reason: undefined });
  });
});

describe("a pin card", () => {
  it("is the pin's label, its policy line and its origin line, in the model's words", () => {
    const named = pinOf(1, { policy: PinPolicy.Named({ name: "docs.edit", pinnedAt: "ab12" }), origin: PinOrigin.Decision({ evaluationId: "e-1" }) });
    const card = onlyCard([{ pin: named, badge: allowed }]);

    expect(card.label).toBe("pin 1");
    expect(card.policy).toBe(pinsText.policyLine(named.policy));
    expect(card.origin).toBe(pinsText.originLine(named.origin));
    expect(onlyCard([row(1, {}, { origin: PinOrigin.Lens({ decisionId: "d-1" }) })]).origin).toBe(pinsText.originLine(PinOrigin.Lens({ decisionId: "d-1" })));
  });

  it("holds the expectation segment, None, Allow and Deny, with the pin's own pressed", () => {
    const texts = [dockText.pins.none, dockText.pins.allow, dockText.pins.deny];
    const pressedOf = (expectation: Pin["expectation"]) =>
      onlyCard([row(1, {}, expectation === undefined ? {} : { expectation })]).expectation.options.map(({ pressed }) => pressed);

    const card = onlyCard([row(1)]);
    expect(card.expectation.group).toBe(dockText.pins.expectation);
    expect(card.expectation.options.map(({ text }) => text)).toEqual(texts);
    expect(card.expectation.options.map(({ value }) => value)).toEqual([undefined, "Allow", "Deny"]);
    expect(pressedOf(undefined)).toEqual([true, false, false]);
    expect(pressedOf("Allow")).toEqual([false, true, false]);
    expect(pressedOf("Deny")).toEqual([false, false, true]);
  });

  it.each([
    [PinBadge.Allowed({ fields: undefined, obligations: [] }), "ALLOW", "allow"],
    [PinBadge.Denied(), "DENY", "deny"],
    [PinBadge.Failed({ error: "AttributeResolveError" }), "ERROR", "error"],
    [PinBadge.Pending(), "PENDING", "none"],
    [PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "x" }) }), "UNRESOLVED", "muted"],
  ])("draws %j as the tag %s in the %s tone", (badge, text, tone) => {
    expect(onlyCard([row(1, { badge })]).part.tag).toEqual({ text, tone });
  });

  it("states ok or fail only for an asserted pin, in words, never as a tone alone", () => {
    expect(onlyCard([row(1)]).part.mark).toBeUndefined();
    expect(onlyCard([row(1, { assertion: "Pass" })]).part.mark).toEqual({ text: pinsText.assertion("Pass"), fail: false });
    expect(onlyCard([row(1, { assertion: "Fail" })]).part.mark).toEqual({ text: pinsText.assertion("Fail"), fail: true });
    expect(pinsText.assertion("Pass")).toBe("✓ ok");
    expect(pinsText.assertion("Fail")).toBe("! fail");
  });

  it("adds the draft part only while a draft badge exists, with the draft tag and its own tag and assertion", () => {
    expect(onlyCard([row(1)]).draft).toBeUndefined();

    const card = onlyCard([row(1, { assertion: "Pass", draft: { badge: PinBadge.Denied(), assertion: "Fail" } })]);

    expect(card.draft).toEqual({
      tag: pinsText.draftTag,
      part: { tag: { text: "DENY", tone: "deny" }, mark: { text: "! fail", fail: true } },
    });
    expect(pinsText.draftTag).toBe("draft");
  });

  it("carries the fail edge for a current fail or a draft fail, and for nothing else", () => {
    const edge = (over: Partial<PinRow>) => onlyCard([row(1, over)]).failEdge;

    expect(edge({})).toBe(false);
    expect(edge({ assertion: "Pass" })).toBe(false);
    expect(edge({ assertion: "Pass", draft: { badge: allowed, assertion: "Pass" } })).toBe(false);
    expect(edge({ assertion: "Fail" })).toBe(true);
    expect(edge({ assertion: "Pass", draft: { badge: allowed, assertion: "Fail" } })).toBe(true);
    expect(edge({ draft: { badge: allowed } })).toBe(false);
  });
});

describe("a pin card's detail lines", () => {
  const linesOf = (over: Partial<PinRow>, pin: Partial<Pin> = {}) => onlyCard([row(1, over, pin)]).lines;

  it("has none for a plain allow", () => {
    expect(linesOf({})).toEqual([]);
  });

  it("states a failure in warn ink and never as a denial", () => {
    expect(linesOf({ badge: PinBadge.Failed({ error: "AttributeResolveError" }), assertion: "Fail" })).toEqual([
      { text: pinsText.failed("AttributeResolveError"), tone: "warn" },
    ]);
    expect(pinsText.failed("AttributeResolveError")).toContain("A failure is not a denial.");
  });

  it("says why an unresolved pin was not run, in muted ink", () => {
    const reason = PinUnresolvedReason.CannotRun({ detail: "it has no action" });

    expect(linesOf({ badge: PinBadge.Unresolved({ reason }) })).toEqual([{ text: pinsText.unresolved(reason), tone: "muted" }]);
  });

  it("states the fields and the obligations of an allow", () => {
    const badge = PinBadge.Allowed({ fields: ["name"], obligations: ["audit"] });

    expect(linesOf({ badge })).toEqual([{ text: pinsText.allowedDetail(badge), tone: "muted" }]);
  });

  it("notes a pin made from a live or snapshot run, and the fields a replay did not seed", () => {
    expect(linesOf({}, { capturedFrom: "Live" })).toEqual([{ text: pinsText.capturedNote("Live"), tone: "muted" }]);
    expect(linesOf({}, { capturedFrom: "Snapshot" })).toEqual([{ text: pinsText.capturedNote("Snapshot"), tone: "muted" }]);
    expect(linesOf({}, { unseeded: ["roles", "history"] })).toEqual([
      {
        text: pinsText.unseededNote(["roles", "history"]),
        tone: "muted",
        code: { lead: "Not seeded from the record:", names: ["roles", "history"], separator: ", ", tail: "Supply them in the Simulator." },
      },
    ]);
    expect(linesOf({}, { unseeded: [] })).toEqual([]);
  });

  it("orders them failure or reason, then the allow's detail, then the notes", () => {
    const badge = PinBadge.Allowed({ fields: ["name"], obligations: [] });

    expect(linesOf({ badge }, { capturedFrom: "Live", unseeded: ["roles"] }).map(({ text }) => text)).toEqual([
      pinsText.allowedDetail(badge),
      pinsText.capturedNote("Live"),
      pinsText.unseededNote(["roles"]),
    ]);
  });
});

describe("a pin card's actions", () => {
  it("always offers Open in Simulator, Rename pin and Remove pin, and says why Open cannot act when the policy is not resolved", () => {
    const unresolved = PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "x" }) });
    const { actions } = onlyCard([row(1, { badge: unresolved })]);

    expect(actions.open).toEqual({ text: dockText.pins.openInSimulator, reason: dockText.pins.reasons.notOpenable });
    expect(actions.rename).toBe(dockText.pins.renamePin);
    expect(actions.remove).toBe(dockText.pins.removePin);
    expect(onlyCard([row(1)]).actions.open).toEqual({ text: dockText.pins.openInSimulator, reason: undefined });
  });

  it("opens a pin that only lacks an action, because its policy is there to put in the Simulator", () => {
    const noAction = PinBadge.Unresolved({ reason: PinUnresolvedReason.CannotRun({ detail: "the question has no action" }) });
    const undecodable = PinBadge.Unresolved({ reason: PinUnresolvedReason.Undecodable({ detail: "x" }) });

    expect(onlyCard([row(1, { badge: noAction })]).actions.open.reason).toBeUndefined();
    expect(onlyCard([row(1, { badge: undecodable })]).actions.open.reason).toBe(dockText.pins.reasons.notOpenable);
  });

  it("disables Copy as test, with its reason, for an unresolved pin only", () => {
    const unresolved = PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "x" }) });

    expect(onlyCard([row(1, { badge: unresolved })]).actions.copy).toEqual({
      text: dockText.pins.copyAsTest,
      reason: dockText.pins.reasons.notExportable,
    });
    for (const badge of [allowed, PinBadge.Denied(), PinBadge.Pending(), PinBadge.Failed({ error: "x" })]) {
      expect(onlyCard([row(1, { badge })]).actions.copy).toEqual({ text: dockText.pins.copyAsTest, reason: undefined });
    }
  });
});

describe("renaming a pin", () => {
  const renaming = (draft: string, id = 1): PinsViewState => ({ ...noPinsView, renaming: { id, draft } });

  it("swaps the label for the Pin label input, with Save label and Keep old label, on the renamed card only", () => {
    const layout = layoutOf([row(1), row(2)], renaming("new label"));
    const [first, second] = layout.cards;

    expect(first?.renaming).toEqual({
      label: dockText.pins.pinLabel,
      draft: "new label",
      save: { text: dockText.pins.saveLabel, reason: undefined },
      keep: dockText.pins.keepOldLabel,
    });
    expect(second?.renaming).toBeUndefined();
  });

  it("disables Save label, with its reason, for a blank label, whitespace included", () => {
    const reasonOf = (draft: string) => onlyCard([row(1)], renaming(draft)).renaming?.save.reason;

    expect(reasonOf("")).toBe(dockText.pins.reasons.blankLabel);
    expect(reasonOf("  \t ")).toBe(dockText.pins.reasons.blankLabel);
    expect(reasonOf("x")).toBeUndefined();
    expect(reasonOf(" x ")).toBeUndefined();
  });

  it("draws no rename for a pin the list no longer holds", () => {
    expect(layoutOf([row(1)], renaming("x", 9)).cards.map(({ renaming: one }) => one)).toEqual([undefined]);
  });
});

describe("what a refused pin command says", () => {
  type Result = ReturnType<PinSession["pin"]>;
  const full: Result = { _tag: "Full", bound: 200 };
  const notJson: Result = { _tag: "NotJson" };
  const tooLong = (bound: number): Result => ({ _tag: "TooLong", bound });
  const pinned = (label: string): Result => ({ _tag: "Pinned", pin: pinOf(1, { label }) });

  it("words each refusal as the model does, and nothing for a pin the list took or a command that changed nothing", () => {
    expect(refusalAnnouncement(full)).toBe(pinsText.announce.full(200));
    expect(refusalAnnouncement(notJson)).toBe(pinsText.announce.notJson());
    expect(refusalAnnouncement(tooLong(1_000_000))).toBe(pinsText.announce.tooLong(1_000_000));
    expect(refusalAnnouncement(pinned("x"))).toBeUndefined();
    expect(refusalAnnouncement(undefined)).toBeUndefined();
  });

  it("says a rename by the label the pin now has, the refusal when there is one, and nothing when nothing changed", () => {
    expect(renameAnnouncement(pinned("docs reader"))).toBe(pinsText.announce.renamed("docs reader"));
    expect(renameAnnouncement(tooLong(5))).toBe(pinsText.announce.tooLong(5));
    expect(renameAnnouncement(undefined)).toBeUndefined();
  });
});

describe("the Simulator's pin controls", () => {
  const editing = { id: 1, label: "pin 1" };

  it("shows only Pin question, with no editing line, while the form was not opened from a pin", () => {
    expect(simulatorPinControls(snapshot([]), false)).toEqual({
      editing: undefined,
      buttons: [{ kind: "pin", text: dockText.pins.pinQuestion, disabled: false }],
    });
  });

  it("shows the Editing pin line and Update pin before Pin question while the form was opened from a pin", () => {
    expect(simulatorPinControls(snapshot([row(1)], { editing }), false)).toEqual({
      editing: dockText.pins.editing("pin 1"),
      buttons: [
        { kind: "update", text: dockText.pins.updatePin, disabled: false },
        { kind: "pin", text: dockText.pins.pinQuestion, disabled: false },
      ],
    });
  });

  it("disables both buttons while a run is in flight, as run is", () => {
    const { buttons } = simulatorPinControls(snapshot([row(1)], { editing }), true);

    expect(buttons.map(({ disabled }) => disabled)).toEqual([true, true]);
  });
});

describe("what a pin command announces", () => {
  const pinned = (over: Partial<Pin> = {}) => ({ _tag: "Pinned" as const, pin: pinOf(1, over) });

  it("says Pinned: {label}, and adds that fixtures are pinned for a live or snapshot capture", () => {
    expect(pinAnnouncement(pinned())).toBe(pinsText.announce.pinned("pin 1", undefined));
    expect(pinAnnouncement(pinned({ capturedFrom: "Snapshot" }))).toBe("Pinned: pin 1. Its fixtures are pinned, not the captured answers.");
  });

  it("says the refusal for a full list, and nothing for a command that changed nothing", () => {
    expect(pinAnnouncement({ _tag: "Full", bound: 200 })).toBe("Not pinned: the pin list is full at 200 pins. Remove one first.");
    expect(pinAnnouncement(undefined)).toBeUndefined();
  });

  it("says Pin updated: {label} for an update", () => {
    expect(updateAnnouncement(pinned())).toBe("Pin updated: pin 1.");
    expect(updateAnnouncement({ _tag: "Full", bound: 200 })).toBe(pinsText.announce.full(200));
  });
});

describe("the open export block (DVPOL-02)", () => {
  it("opens on no card and not on the suite by default", () => {
    const layout = layoutOf([row(1), row(2, {}, { expectation: "Allow" })]);

    expect(noPinsView.open).toBeUndefined();
    expect(layout.cards.map(({ exporting }) => exporting)).toEqual([false, false]);
    expect(layout.header?.exporting).toBe(false);
  });

  it("marks only the pin whose block is open, and not the suite", () => {
    const layout = layoutOf([row(1), row(2)], { ...noPinsView, open: { _tag: "Pin", id: 2 } });

    expect(layout.cards.map(({ exporting }) => exporting)).toEqual([false, true]);
    expect(layout.header?.exporting).toBe(false);
  });

  it("marks the suite, and no card, while the suite's block is open", () => {
    const layout = layoutOf([row(1, {}, { expectation: "Allow" }), row(2)], { ...noPinsView, open: { _tag: "Suite" } });

    expect(layout.header?.exporting).toBe(true);
    expect(layout.cards.map(({ exporting }) => exporting)).toEqual([false, false]);
  });

  it("closes the suite's block with the last expectation, so a block of no asserted pin is never drawn", () => {
    const layout = layoutOf([row(1), row(2)], { ...noPinsView, open: { _tag: "Suite" } });

    expect(layout.header?.export.reason).toBe(dockText.pins.reasons.exportDisabled);
    expect(layout.header?.exporting).toBe(false);
  });

  it("marks no card for a pin that is gone", () => {
    expect(layoutOf([row(1)], { ...noPinsView, open: { _tag: "Pin", id: 9 } }).cards.map(({ exporting }) => exporting)).toEqual([false]);
  });
});
