/**
 * The Pins tab through the mounted dock (ADR-QD-247, DVPOL-01, BEH-QD-999).
 *
 * The view's decisions are pinned in `test/state/PinsView.test.ts`; these tests pin what the mounted panel paints from
 * them, the commands it forwards and what it announces.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Effect from "effect/Effect";
import { ExportSource, PinPolicy, dockText, encodeStoredPins, exportTest, exportTestText, pinsText } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";
import { PINS_KEY } from "../../src/PinStorage.ts";
import { inAct } from "./act.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { aPin, pinOne } from "../support/pinFixtures.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
});

/** A dock opened on its Pins tab, with `made` questions pinned from the Simulator. */
const pinsDock = async (made = 1): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock());
  await openDock(dock);
  for (let at = 0; at < made; at += 1) expect(pinOne(dock.model)?._tag).toBe("Pinned");
  await goTo(dock, /^Pins/);
  await settledPins(dock);
  return dock;
};

/** Waits for every pin's run to leave Pending. */
const settledPins = (dock: MountedDock): Promise<void> =>
  inAct(() => vi.waitFor(() => expect(dock.model.pins.getSnapshot().rows.every(({ badge }) => badge._tag !== "Pending")).toBe(true)));

const cards = (dock: MountedDock): ReadonlyArray<HTMLElement> => Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-pin]"));

const card = (dock: MountedDock): HTMLElement => {
  const [only] = cards(dock);
  if (only === undefined) throw new Error("expected a pin card");
  return only;
};

const button = (scope: ParentNode, name: string): HTMLButtonElement => {
  const found = Array.from(scope.querySelectorAll<HTMLButtonElement>("button")).filter((one) => one.textContent?.trim() === name);
  const [only] = found;
  if (found.length !== 1 || only === undefined) throw new Error(`expected one button ${name}, found ${String(found.length)}`);
  return only;
};

const press = (node: HTMLElement): Promise<void> => inAct(() => node.click());

const polite = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

const text = (scope: ParentNode, selector: string): string | undefined => scope.querySelector(selector)?.textContent ?? undefined;

const labelInput = (dock: MountedDock): HTMLInputElement => {
  const input = dock.root.querySelector<HTMLInputElement>(`input[aria-label="${dockText.pins.pinLabel}"]`);
  if (input === null) throw new Error("expected the Pin label input");
  return input;
};

/** Types into a controlled input the way a browser does: through the native setter, then an `input` event. */
const type = (input: HTMLInputElement, value: string): Promise<boolean> =>
  inAct(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    return input.dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("the Pins tab", () => {
  it("lists a pinned question under the Pins tab with its label and its state tag, reached by clicking the tab", async () => {
    const dock = await pinsDock();

    expect(dock.within.getByRole("tab", /^Pins/).getAttribute("aria-selected")).toBe("true");
    expect(dock.within.getByRole("tabpanel", "Pins")).toBeTruthy();
    expect(text(card(dock), ".qd-tag")).toBe("ALLOW");
    const [pin] = dock.model.pins.getSnapshot().rows;
    expect(text(card(dock), ".qd-strong")).toBe(pin?.pin.label);
    expect(dock.within.getByRole("tab", /^Pins/).querySelector(".qd-tab-count")?.textContent).toBe("1");
  });

  it("shows the empty card, its words and the storage note, and no header, with no pin", async () => {
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Pins/);

    expect(text(dock.root, ".qd-card--empty .qd-card-title")).toBe(pinsText.empty.title);
    expect(text(dock.root, ".qd-card--empty .qd-card-body")).toBe(pinsText.empty.body);
    expect(text(dock.root, ".qd-card--empty .qd-card-fix")).toBe(pinsText.empty.fix);
    expect(dock.root.querySelector(".qd-pins-header")).toBeNull();
    expect(text(dock.root, ".qd-pins-note")).toBe(pinsText.storageNote("Tab"));
    expect(dock.within.getByRole("tab", /^Pins/).querySelector(".qd-tab-count")).toBeNull();
  });

  it("heads the list with the tally, which labels it, and the policy and origin lines", async () => {
    const dock = await pinsDock(2);

    const list = dock.root.querySelector<HTMLElement>(".qd-pins-list");
    expect(dock.root.getElementById(list?.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(pinsText.tally(dock.model.pins.getSnapshot().tally));
    expect(cards(dock).length).toBe(2);
    const [pin] = dock.model.pins.getSnapshot().rows;
    expect(card(dock).textContent).toContain(pin === undefined ? "" : pinsText.policyLine(pin.pin.policy));
    expect(card(dock).textContent).toContain(pin === undefined ? "" : pinsText.originLine(pin.pin.origin));
  });

  it("sets an expectation from the segment, shows ok and the tally, and says nothing in the polite region", async () => {
    const dock = await pinsDock();
    const group = dock.within.getByRole("group", dockText.pins.expectation);
    expect(Array.from(group.querySelectorAll("button")).map((one) => one.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);

    await press(button(group, dockText.pins.allow));
    await settledPins(dock);

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.expectation).toBe("Allow");
    expect(Array.from(group.querySelectorAll("button")).map((one) => one.getAttribute("aria-pressed"))).toEqual(["false", "true", "false"]);
    expect(card(dock).textContent).toContain(pinsText.assertion("Pass"));
    expect(text(dock.root, ".qd-pins-header .qd-pins-tally")).toBe(pinsText.tally(dock.model.pins.getSnapshot().tally));
    expect(polite(dock)).toBe("");
  });

  it("draws the tally as the panel's heading in the card-title role, not the upper-cased label, and puts Export pins beside it", async () => {
    const dock = await pinsDock();
    const tally = dock.root.querySelector<HTMLElement>(".qd-pins-header .qd-pins-tally");
    if (tally === null) throw new Error("expected the tally");

    expect(tally.classList.contains("qd-card-title")).toBe(true);
    expect(tally.classList.contains("qd-insp-heading")).toBe(false);
    // The very next item of the header is the export button, so the two share a line.
    expect(tally.nextElementSibling).toBe(button(dock.root, dockText.pins.exportPins));
  });

  it("shows a held-back expectation as a fail in words, a warn edge and a warn strip item, and clears them with None", async () => {
    const dock = await pinsDock();

    await press(button(card(dock), dockText.pins.deny));
    await settledPins(dock);

    expect(card(dock).textContent).toContain(pinsText.assertion("Fail"));
    expect(card(dock).classList.contains("qd-pin--fail")).toBe(true);
    expect(text(dock.root, ".qd-pins-header .qd-pins-tally")).toBe("0 ok · 1 fail");
    const strip = Array.from(dock.root.querySelectorAll(".qd-strip-item")).find((one) => one.textContent?.startsWith("pins"));
    expect(strip?.textContent).toBe(pinsText.strip(dock.model.pins.getSnapshot().tally, undefined));
    expect(strip?.querySelector(".qd-strip-dot--warn")).not.toBeNull();

    await press(button(card(dock), dockText.pins.none));

    expect(card(dock).classList.contains("qd-pin--fail")).toBe(false);
    expect(Array.from(dock.root.querySelectorAll(".qd-strip-item")).some((one) => one.textContent?.startsWith("pins"))).toBe(false);
  });

  it("shows a healthy strip item for a pin that holds its expectation", async () => {
    const dock = await pinsDock();

    await press(button(card(dock), dockText.pins.allow));
    await settledPins(dock);

    const strip = Array.from(dock.root.querySelectorAll(".qd-strip-item")).find((one) => one.textContent?.startsWith("pins"));
    expect(strip?.querySelector(".qd-strip-dot--healthy")).not.toBeNull();
  });

  it("disables Export pins with its reason until a pin has an expectation", async () => {
    const dock = await pinsDock();
    const header = dock.root.querySelector<HTMLElement>(".qd-pins-header");
    if (header === null) throw new Error("expected the header");
    const exportButton = button(header, dockText.pins.exportPins);

    expect(exportButton.getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.getElementById(exportButton.getAttribute("aria-describedby") ?? "")?.textContent).toBe(dockText.pins.reasons.exportDisabled);

    await press(button(card(dock), dockText.pins.allow));

    expect(button(header, dockText.pins.exportPins).getAttribute("aria-disabled")).toBeNull();
    expect(button(header, dockText.pins.exportPins).hasAttribute("aria-describedby")).toBe(false);
  });
});

describe("a pin's commands", () => {
  it("removes a pin at once and says so, and shows the empty card for the last one", async () => {
    const dock = await pinsDock();
    const label = dock.model.pins.getSnapshot().rows[0]?.pin.label ?? "";

    await press(button(card(dock), dockText.pins.removePin));

    expect(cards(dock).length).toBe(0);
    expect(dock.model.pins.getSnapshot().rows.length).toBe(0);
    expect(polite(dock)).toBe(pinsText.announce.removed(label));
    expect(text(dock.root, ".qd-card--empty .qd-card-title")).toBe(pinsText.empty.title);
  });

  it("renames through the Pin label input, saves it, announces it and restores the card", async () => {
    const dock = await pinsDock();
    await press(button(card(dock), dockText.pins.renamePin));

    const input = labelInput(dock);
    expect(input.value).toBe(dock.model.pins.getSnapshot().rows[0]?.pin.label);
    await type(input, "docs reader");
    await press(button(card(dock), dockText.pins.saveLabel));

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.label).toBe("docs reader");
    expect(polite(dock)).toBe(pinsText.announce.renamed("docs reader"));
    expect(dock.root.querySelector(`input[aria-label="${dockText.pins.pinLabel}"]`)).toBeNull();
    expect(text(card(dock), ".qd-strong")).toBe("docs reader");
  });

  it("keeps the old label, and says nothing, when the rename is dropped", async () => {
    const dock = await pinsDock();
    const label = dock.model.pins.getSnapshot().rows[0]?.pin.label;
    await press(button(card(dock), dockText.pins.renamePin));
    await type(labelInput(dock), "something else");

    await press(button(card(dock), dockText.pins.keepOldLabel));

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.label).toBe(label);
    expect(dock.root.querySelector(`input[aria-label="${dockText.pins.pinLabel}"]`)).toBeNull();
    expect(polite(dock)).toBe("");
  });

  it("disables Save label for a blank label, described by why, and saves nothing", async () => {
    const dock = await pinsDock();
    const label = dock.model.pins.getSnapshot().rows[0]?.pin.label;
    await press(button(card(dock), dockText.pins.renamePin));
    await type(labelInput(dock), "   ");

    const save = button(card(dock), dockText.pins.saveLabel);
    expect(save.getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.getElementById(save.getAttribute("aria-describedby") ?? "")?.textContent).toBe(dockText.pins.reasons.blankLabel);
    await press(save);

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.label).toBe(label);
    expect(dock.root.querySelector(`input[aria-label="${dockText.pins.pinLabel}"]`)).not.toBeNull();
    expect(polite(dock)).toBe("");
  });

  it("moves focus to the card that took a removed card's place, then to the tabpanel when none is left", async () => {
    const dock = await pinsDock(2);
    const [first, second] = cards(dock);

    await press(button(first ?? card(dock), dockText.pins.removePin));

    expect(dock.root.activeElement).toBe(second);
    await press(button(card(dock), dockText.pins.removePin));

    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });

  it("moves focus to the label input with its text selected when a rename starts, and back to Rename pin when it is saved or dropped", async () => {
    const dock = await pinsDock();
    const [pin] = dock.model.pins.getSnapshot().rows;
    await press(button(card(dock), dockText.pins.renamePin));

    expect(dock.root.activeElement).toBe(labelInput(dock));
    expect(labelInput(dock).selectionStart).toBe(0);
    expect(labelInput(dock).selectionEnd).toBe(pin?.pin.label.length);

    await type(labelInput(dock), "docs reader");
    await press(button(card(dock), dockText.pins.saveLabel));

    expect(dock.root.activeElement).toBe(button(card(dock), dockText.pins.renamePin));

    await press(button(card(dock), dockText.pins.renamePin));
    await press(button(card(dock), dockText.pins.keepOldLabel));

    expect(dock.root.activeElement).toBe(button(card(dock), dockText.pins.renamePin));
  });

  it("saves the label on Enter and keeps the old one on Escape, each returning focus to Rename pin, and Enter on a blank label saves nothing", async () => {
    const dock = await pinsDock();
    const key = (name: string): Promise<boolean> => inAct(() => labelInput(dock).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));
    const label = dock.model.pins.getSnapshot().rows[0]?.pin.label;

    await press(button(card(dock), dockText.pins.renamePin));
    await type(labelInput(dock), "docs reader");
    await key("Escape");

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.label).toBe(label);
    expect(dock.root.querySelector(`input[aria-label="${dockText.pins.pinLabel}"]`)).toBeNull();
    expect(dock.root.activeElement).toBe(button(card(dock), dockText.pins.renamePin));

    await press(button(card(dock), dockText.pins.renamePin));
    await type(labelInput(dock), "   ");
    await key("Enter");

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.label).toBe(label);
    expect(dock.root.querySelector(`input[aria-label="${dockText.pins.pinLabel}"]`)).not.toBeNull();

    await type(labelInput(dock), "docs reader");
    await key("Enter");

    expect(dock.model.pins.getSnapshot().rows[0]?.pin.label).toBe("docs reader");
    expect(polite(dock)).toBe(pinsText.announce.renamed("docs reader"));
    expect(dock.root.activeElement).toBe(button(card(dock), dockText.pins.renamePin));
  });

  it("opens the pin in the Simulator, selects that tab and marks the pin as the one edited", async () => {
    const dock = await pinsDock();

    await press(button(card(dock), dockText.pins.openInSimulator));

    expect(dock.model.dock.getSnapshot().tab).toBe("simulator");
    expect(dock.within.getByRole("tab", /^Simulator/).getAttribute("aria-selected")).toBe("true");
    expect(dock.model.pins.getSnapshot().editing?.id).toBe(dock.model.pins.getSnapshot().rows[0]?.pin.id);
  });
});

describe("storage states", () => {
  it("shows the refusal card above the empty card for a store the dock could not read, and asks once before it clears", async () => {
    sessionStorage.setItem(PINS_KEY, "not json at all");
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Pins/);

    const refusal = dock.root.querySelector<HTMLElement>(".qd-stop");
    if (refusal === null) throw new Error("expected the refusal card");
    expect(refusal.querySelector(".qd-card-title")?.textContent).toBe(pinsText.refusal({ _tag: "NotJson" }).title);
    // The title is the card-title role, coloured by the stop card's own rule; the lead class would make it a second role.
    expect(refusal.querySelector(".qd-stop-lead")).toBeNull();
    expect(refusal.nextElementSibling?.classList.contains("qd-card--empty") ?? false).toBe(true);
    expect(refusal.textContent).toContain(pinsText.refusal({ _tag: "NotJson" }).body);
    expect(refusal.textContent).toContain(pinsText.refusal({ _tag: "NotJson" }).fix);

    await press(button(refusal, dockText.pins.clearStored));

    expect(refusal.textContent).toContain(dockText.pins.clearConfirm);
    expect(button(refusal, dockText.pins.clearStored).classList.contains("qd-button--destructive")).toBe(true);
    expect(sessionStorage.getItem(PINS_KEY)).toBe("not json at all");

    await press(button(refusal, dockText.pins.keepStored));

    expect(refusal.textContent).not.toContain(dockText.pins.clearConfirm);
    expect(button(refusal, dockText.pins.clearStored).classList.contains("qd-button--destructive")).toBe(false);
    expect(sessionStorage.getItem(PINS_KEY)).toBe("not json at all");
    expect(polite(dock)).toBe("");

    await press(button(refusal, dockText.pins.clearStored));
    await press(button(refusal, dockText.pins.clearStored));

    expect(sessionStorage.getItem(PINS_KEY)).toBeNull();
    expect(polite(dock)).toBe(pinsText.announce.cleared());
    expect(dock.root.querySelector(".qd-stop")).toBeNull();
  });

  it("puts focus on Keep stored pins when a clear is asked, on Clear stored pins when it is kept, and on the tabpanel when it is confirmed", async () => {
    sessionStorage.setItem(PINS_KEY, "not json at all");
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Pins/);
    const refusal = (): HTMLElement => {
      const found = dock.root.querySelector<HTMLElement>(".qd-stop");
      if (found === null) throw new Error("expected the refusal card");
      return found;
    };

    await press(button(refusal(), dockText.pins.clearStored));
    expect(dock.root.activeElement).toBe(button(refusal(), dockText.pins.keepStored));

    await press(button(refusal(), dockText.pins.keepStored));
    expect(dock.root.activeElement).toBe(button(refusal(), dockText.pins.clearStored));

    await press(button(refusal(), dockText.pins.clearStored));
    await press(button(refusal(), dockText.pins.clearStored));
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });

  it("shows the blocked notice, with the store's own reason, when the page's storage rejects a write", async () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => undefined,
    });
    const dock = await pinsDock();

    expect(text(dock.root, ".qd-notice")).toBe(pinsText.blocked("QuotaExceededError"));
    expect(cards(dock).length).toBe(1);
  });

  it("disables Copy as test and Open in Simulator, each described by why, for a pin whose policy is not resolved, and a press changes nothing", async () => {
    sessionStorage.setItem(PINS_KEY, encodeStoredPins([{ ...aPin(), policy: PinPolicy.Named({ name: "ghost", pinnedAt: "0123" }) }]));
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Pins/);
    await settledPins(dock);

    expect(text(card(dock), ".qd-tag")).toBe("UNRESOLVED");
    const copy = button(card(dock), dockText.pins.copyAsTest);
    expect(copy.getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.getElementById(copy.getAttribute("aria-describedby") ?? "")?.textContent).toBe(dockText.pins.reasons.notExportable);
    expect(card(dock).textContent).toContain(pinsText.unresolved({ _tag: "UnknownName", name: "ghost" }));
    const open = button(card(dock), dockText.pins.openInSimulator);
    expect(open.getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.getElementById(open.getAttribute("aria-describedby") ?? "")?.textContent).toBe(dockText.pins.reasons.notOpenable);
    await press(open);
    expect(dock.model.dock.getSnapshot().tab).toBe("pins");
    expect(dock.model.pins.getSnapshot().editing).toBeUndefined();
  });
});

describe("a pin made from a record", () => {
  it("names the fields its replay did not seed in code elements, in the words of the text function", async () => {
    sessionStorage.setItem(PINS_KEY, encodeStoredPins([{ ...aPin(), unseeded: ["roles", "relationships"] }]));
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Pins/);
    await settledPins(dock);

    const line = Array.from(card(dock).querySelectorAll<HTMLElement>(".qd-muted")).find((one) => one.textContent?.startsWith("Not seeded"));
    expect(line?.textContent).toBe(pinsText.unseededNote(["roles", "relationships"]));
    expect(Array.from(line?.querySelectorAll("code") ?? []).map((one) => one.textContent)).toEqual(["roles", "relationships"]);
  });
});

/** The export blocks the Pins tab has open, with the `data-testid` suffix of the part asked for. */
const blocks = (dock: MountedDock, part = "text"): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid=qadi-test-export-${part}]`));

const copyOf = (scope: ParentNode): HTMLButtonElement => {
  const found = scope.querySelector<HTMLButtonElement>("[data-testid=qadi-pin-copy]");
  if (found === null) throw new Error("expected a card's Copy as test");
  return found;
};

const textOf = async (source: ReturnType<typeof ExportSource.Pin> | ReturnType<typeof ExportSource.Pins>): Promise<string> => {
  const exported = await Effect.runPromise(exportTest(source));
  if (exported._tag !== "Exported") throw new Error("expected an export");
  return exported.text;
};

const pinById = (dock: MountedDock, id: number): Pin => {
  const found = dock.model.pins.getSnapshot().rows.find(({ pin }) => pin.id === id);
  if (found === undefined) throw new Error("expected the pin");
  return found.pin;
};

describe("Copy as test and Export pins (DVPOL-02)", () => {
  it("opens the pin's export block under its card, with its words and exactly the export's text, and a stubbed clipboard receives those bytes", async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const dock = await pinsDock();
    const pin = pinById(dock, dock.model.pins.getSnapshot().rows[0]?.pin.id ?? -1);
    expect(blocks(dock)).toEqual([]);

    await press(copyOf(card(dock)));
    await inAct(() => vi.waitFor(() => expect(blocks(dock).length).toBe(1)));

    const [block] = blocks(dock);
    expect(card(dock).contains(block ?? null)).toBe(true);
    expect(block?.getAttribute("aria-label")).toBe("Exported test for this pin");
    expect(block?.textContent).toBe(await textOf(ExportSource.Pin({ pin })));
    expect(text(card(dock), "[data-testid=qadi-test-export-lead]")).toBe(exportTestText.lead("Pin"));
    expect(writeText).not.toHaveBeenCalled();

    const blockCopy = card(dock).querySelector<HTMLElement>("[data-testid=qadi-test-export-copy]");
    if (blockCopy === null) throw new Error("expected the block's Copy as test");
    await press(blockCopy);
    await inAct(() => vi.waitFor(() => expect(text(card(dock), "[data-testid=qadi-test-export-result]")).toBe("Test copied.")));
    expect(writeText).toHaveBeenCalledWith(block?.textContent);
    expect(polite(dock)).toBe("Test copied.");
  });

  it("keeps one block open at a time: opening another card's closes the first", async () => {
    const dock = await pinsDock(2);
    const [first, second] = cards(dock);
    if (first === undefined || second === undefined) throw new Error("expected two cards");

    await press(copyOf(first));
    await inAct(() => vi.waitFor(() => expect(first.querySelector("[data-testid=qadi-test-export-text]")).not.toBeNull()));
    await press(copyOf(second));
    await inAct(() => vi.waitFor(() => expect(second.querySelector("[data-testid=qadi-test-export-text]")).not.toBeNull()));

    expect(first.querySelector("[data-testid=qadi-test-export]")).toBeNull();
    expect(blocks(dock).length).toBe(1);
  });

  it("bounds the block's height in the Pins tab only, and Hide test closes it and returns focus to the button that opened it", async () => {
    const dock = await pinsDock();
    await press(copyOf(card(dock)));
    await inAct(() => vi.waitFor(() => expect(blocks(dock).length).toBe(1)));
    expect(blocks(dock)[0]?.className).toContain("qd-export-text--bounded");

    await press(button(card(dock), dockText.exportTest.hide));

    expect(blocks(dock)).toEqual([]);
    expect(dock.root.activeElement).toBe(copyOf(card(dock)));
  });

  it("opens the suite under the header with its words and the left-out line, for two asserted pins and one not", async () => {
    const dock = await pinsDock(3);
    const [one, two] = dock.model.pins.getSnapshot().rows;
    if (one === undefined || two === undefined) throw new Error("expected pins");
    await inAct(() => dock.model.pins.expect(one.pin.id, "Allow"));
    await inAct(() => dock.model.pins.expect(two.pin.id, "Deny"));
    await settledPins(dock);
    const header = dock.root.querySelector<HTMLElement>(".qd-pins-header");
    if (header === null) throw new Error("expected the header");
    expect(dock.root.querySelector("[data-testid=qadi-pins-left-out]")).toBeNull();

    await press(button(header, dockText.pins.exportPins));
    await inAct(() => vi.waitFor(() => expect(blocks(dock).length).toBe(1)));

    const [block] = blocks(dock);
    expect(block?.getAttribute("aria-label")).toBe("Exported tests for the asserted pins");
    expect(block?.closest(".qd-pins-list")).toBeNull();
    expect(block?.textContent).toBe(await textOf(ExportSource.Pins({ pins: dock.model.pins.getSnapshot().rows.map(({ pin }) => pin) })));
    expect(text(dock.root, "[data-testid=qadi-test-export-lead]")).toBe(exportTestText.lead("Pins"));
    expect(text(header, "[data-testid=qadi-pins-left-out]")).toBe("1 pin has no expectation and was left out.");
    expect(dock.root.querySelector("[data-testid=qadi-test-export-reproduces]")).toBeNull();
    expect(pinById(dock, one.pin.id).expectation).toBe("Allow");

    await press(button(dock.root, dockText.exportTest.hide));
    expect(blocks(dock)).toEqual([]);
    expect(dock.root.querySelector("[data-testid=qadi-pins-left-out]")).toBeNull();
    expect(dock.root.activeElement).toBe(button(header, dockText.pins.exportPins));
  });

  it("does nothing when the disabled Copy as test of an unresolved pin, or the disabled Export pins, is pressed", async () => {
    sessionStorage.setItem(PINS_KEY, encodeStoredPins([{ ...aPin(), policy: PinPolicy.Named({ name: "ghost", pinnedAt: "0123" }) }]));
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Pins/);
    await settledPins(dock);

    await press(copyOf(card(dock)));
    await press(button(dock.root, dockText.pins.exportPins));

    expect(blocks(dock)).toEqual([]);
    expect(dock.root.querySelector("[data-testid=qadi-test-export]")).toBeNull();
  });

  it("closes a pin's block when the pin is removed, and the block does not come back for another pin", async () => {
    const dock = await pinsDock(2);
    const [first] = cards(dock);
    if (first === undefined) throw new Error("expected a card");
    await press(copyOf(first));
    await inAct(() => vi.waitFor(() => expect(blocks(dock).length).toBe(1)));

    await press(button(first, dockText.pins.removePin));

    expect(blocks(dock)).toEqual([]);
    expect(cards(dock).length).toBe(1);
  });
});
