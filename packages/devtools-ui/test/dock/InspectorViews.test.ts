/**
 * The Inspector's sub-views through the mounted dock: the tablist, the header and the Raw JSON view
 * (ADR-QD-246, DVEXP-07). The state half is pinned in `test/state/InspectorView.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { DecisionRecord, StoredRecord, Withheld, hasPermission, makeSubjectId, permission } from "@qadi/core";
import { dockText, entryKey, pinsText, rawRecordJson } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { alertText, decisionRecord, mountOpen, obligationRecord } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { orphan } from "../support/timelines.ts";

/** Installs a clipboard double on the page's `navigator`; the instance property is removed again after each test. */
const stubClipboard = (writeText: (text: string) => Promise<void>): void => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
});

/** Mounts the dock over one record, selects its entry and answers the dock. */
const selectedDock = async (): Promise<MountedDock> => {
  const dock = await mountOpen([decisionRecord()], {}, 1);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  return dock;
};

const rawBlock = (dock: MountedDock): HTMLElement | null => dock.root.querySelector("[data-testid=qadi-raw-json-text]");

describe("the Raw JSON sub-view (DVEXP-07)", () => {
  it("shows the sink's exact text, and a stubbed clipboard receives those bytes", async () => {
    const dock = await selectedDock();
    const [row] = dock.model.dock.getSnapshot().rows;
    const raw = row === undefined ? undefined : rawRecordJson(row.entry);
    if (raw === undefined || raw._tag !== "Encoded") throw new Error("expected an encodable record");
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);

    await inAct(() => dock.within.getByRole("tab", "Raw JSON").click());
    expect(rawBlock(dock)?.textContent).toBe(raw.text);

    await inAct(() => dock.within.getByRole("button", "Copy raw JSON").click());
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-raw-json-result]")?.textContent).toBe("Raw JSON copied.")));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(raw.text);
  });
});

const resultText = (dock: MountedDock): string | undefined =>
  dock.root.querySelector("[data-testid=qadi-raw-json-result]")?.textContent ?? undefined;

const politeText = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

const openRawJson = async (dock: MountedDock): Promise<void> => {
  await inAct(() => dock.within.getByRole("tab", "Raw JSON").click());
};

describe("copying where the clipboard cannot (DVEXP-07)", () => {
  it("says Unavailable beside the button in warn ink and in the polite region at once, with no clipboard on the page", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const dock = await selectedDock();
    await openRawJson(dock);
    await inAct(() => dock.within.getByRole("button", "Copy raw JSON").click());
    const sentence = "Copying is not available on this page. Select JSON, then copy it with your keyboard or menu.";
    await inAct(() => vi.waitFor(() => expect(resultText(dock)).toBe(sentence)));
    expect(dock.root.querySelector("[data-testid=qadi-raw-json-result]")?.className).toContain("qd-ink--error");
    expect(politeText(dock)).toBe(sentence);
    expect(alertText(dock)).toBe("");
  });

  it("says Refused when the browser rejects the write", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const dock = await selectedDock();
    await openRawJson(dock);
    await inAct(() => dock.within.getByRole("button", "Copy raw JSON").click());
    const sentence = "The browser refused the copy. Select JSON, then copy it with your keyboard or menu.";
    await inAct(() => vi.waitFor(() => expect(resultText(dock)).toBe(sentence)));
    expect(politeText(dock)).toBe(sentence);
  });

  it("announces a successful copy in the polite region, and keeps one polite region", async () => {
    stubClipboard(() => Promise.resolve());
    const dock = await selectedDock();
    await openRawJson(dock);
    await inAct(() => dock.within.getByRole("button", "Copy raw JSON").click());
    await inAct(() => vi.waitFor(() => expect(politeText(dock)).toBe("Raw JSON copied.")));
    expect(dock.root.querySelectorAll("[aria-live]").length).toBe(1);
  });
});

describe("Select JSON (DVEXP-07)", () => {
  it("selects the block's contents and focuses the block", async () => {
    const dock = await selectedDock();
    await openRawJson(dock);
    await inAct(() => dock.within.getByRole("button", "Select JSON").click());
    const block = rawBlock(dock);
    expect(dock.root.activeElement).toBe(block);
    expect(globalThis.getSelection()?.toString()).toBe(block?.textContent);
  });
});

describe("the sub-view tablist (DVEXP-07)", () => {
  it("is labelled Decision views, has roving tabindex, aria-selected and one tabpanel named by the selected tab", async () => {
    const dock = await selectedDock();
    const list = dock.within.getByRole("tablist", "Decision views");
    const [explanation, trace, raw, test] = Array.from(list.querySelectorAll<HTMLElement>("[role=tab]"));
    expect([explanation?.textContent, trace?.textContent, raw?.textContent, test?.textContent]).toEqual(["Explanation", "Trace", "Raw JSON", "Test"]);
    expect([explanation, trace, raw, test].map((tab) => tab?.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    expect([explanation, trace, raw, test].map((tab) => tab?.tabIndex)).toEqual([0, -1, -1, -1]);
    const panel = dock.within.getByRole("tabpanel", "Explanation");
    expect(panel.getAttribute("id")).toBe(explanation?.getAttribute("aria-controls"));
    expect(panel.tabIndex).toBe(0);
  });

  it("moves with ArrowRight, wrapping and focusing the new tab, and Home and End go to the ends", async () => {
    const dock = await selectedDock();
    const press = (key: string) =>
      inAct(() =>
        dock.root.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })),
      );
    await inAct(() => dock.within.getByRole("tab", "Explanation").focus());
    await press("ArrowRight");
    expect(dock.within.getByRole("tab", "Trace").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tab", "Trace"));
    await press("ArrowRight");
    expect(dock.within.getByRole("tab", "Raw JSON").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tab", "Raw JSON"));
    await press("ArrowRight");
    expect(dock.within.getByRole("tab", "Test").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tab", "Test"));
    await press("ArrowRight");
    expect(dock.within.getByRole("tab", "Explanation").getAttribute("aria-selected")).toBe("true");
    await press("End");
    expect(dock.within.getByRole("tab", "Test").getAttribute("aria-selected")).toBe("true");
    await press("Home");
    expect(dock.within.getByRole("tab", "Explanation").getAttribute("aria-selected")).toBe("true");
  });

  it("resets to Explanation and clears a copy result when another entry is selected", async () => {
    stubClipboard(() => Promise.resolve());
    const dock = await mountOpen([decisionRecord({ evaluationId: "ev-a", at: 1 }), decisionRecord({ evaluationId: "ev-b", at: 2 })], {}, 2);
    const [first, second] = dock.model.dock.getSnapshot().rows;
    if (first === undefined || second === undefined) throw new Error("expected two rows");
    await inAct(() => dock.model.dock.select(entryKey(first.entry)));
    await openRawJson(dock);
    await inAct(() => dock.within.getByRole("button", "Copy raw JSON").click());
    await inAct(() => vi.waitFor(() => expect(resultText(dock)).toBe("Raw JSON copied.")));

    await inAct(() => dock.model.dock.select(entryKey(second.entry)));
    expect(dock.within.getByRole("tab", "Explanation").getAttribute("aria-selected")).toBe("true");
    expect(rawBlock(dock)).toBeNull();
    await openRawJson(dock);
    expect(resultText(dock)).toBeUndefined();
  });
});

describe("the Inspector header (DVEXP-07)", () => {
  it("shows the policy line, every id and what was erased", async () => {
    const dock = await mountOpen(
      [decisionRecord({ evaluationId: "ev-h", policyRef: "documents#abc", traceId: "tr-1", spanId: "sp-1", erased: { text: 1 } })],
      {},
      1,
    );
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a row");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));
    const text = (id: string) => dock.root.querySelector(`[data-testid=${id}]`)?.textContent;
    expect(text("qadi-inspector-policy")).toBe("policy documents#abc");
    expect(text("qadi-inspector-ids")).toBe("evaluation ev-h · trace tr-1 · span sp-1");
    expect(text("qadi-inspector-id")).toBe("ev-h");
    expect(text("qadi-inspector-erased")).toContain("1 text value");
  });

  it("shows no policy line for an orphan, and an unencodable-free orphan still has its raw JSON", async () => {
    const dock = await mountOpen([obligationRecord({ evaluationId: "ev-o" })], {}, 1);
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a row");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));
    expect(dock.root.querySelector("[data-testid=qadi-inspector-policy]")).toBeNull();
    await openRawJson(dock);
    expect(rawBlock(dock)?.textContent).toContain("ev-o");
  });
});

describe("the Inspector frame's styles go through the stylesheet (DVEXP-07, INV-QD-477)", () => {
  const rule = (selector: string): ReadonlyMap<string, string> => declarationsOf(ISLAND_CSS, selector);

  it("the sub-view tablist sits on the raised fill with a 1px border below", () => {
    expect(rule(".qd-subtabs").get("background")).toBe("var(--qd-raised)");
    expect(rule(".qd-subtabs").get("border-bottom")).toBe("1px solid var(--qd-border)");
  });

  it("the raw block is a surface with a 1px border, a 4px radius, selectable text that wraps and scrolls", () => {
    const block = rule(".qd-raw-json");
    expect(block.get("background")).toBe("var(--qd-surface)");
    expect(block.get("border")).toBe("1px solid var(--qd-border)");
    expect(block.get("border-radius")).toBe("4px");
    expect(block.get("padding")).toBe("var(--qd-space-sm)");
    expect(block.get("user-select")).toBe("text");
    expect(block.get("white-space")).toBe("pre-wrap");
    expect(block.get("overflow-wrap")).toBe("anywhere");
    expect(block.get("overflow-y")).toBe("auto");
  });

  it("the ids and erased lines wrap anywhere and stay selectable", () => {
    expect(rule(".qd-insp-ids").get("overflow-wrap")).toBe("anywhere");
    expect(rule(".qd-insp-erased").get("user-select")).toBe("text");
  });

  it("the dock writes no inline style for the frame", async () => {
    const dock = await selectedDock();
    await openRawJson(dock);
    for (const selector of [".qd-subtabs", ".qd-subpanel", ".qd-raw-json-actions", ".qd-raw-json", ".qd-insp-ids"]) {
      expect(dock.root.querySelector(selector)?.hasAttribute("style")).toBe(false);
    }
  });
});

describe("Pin question in the actions row (ADR-QD-247, DVPOL-01)", () => {
  const actions = (dock: MountedDock): ReadonlyArray<string> =>
    Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-inspector] > .qd-sim-row button")).map((node) => node.textContent ?? "");

  it("follows replay in simulator, pins the decision with its origin, announces it and keeps focus on the button", async () => {
    const dock = await selectedDock();
    expect(actions(dock)).toEqual(["replay in simulator", dockText.pins.pinQuestion]);
    const control = dock.root.querySelector<HTMLElement>("[data-testid=qadi-pin-entry]");
    if (control === null) throw new Error("no Pin question");
    await inAct(() => control.focus());

    await inAct(() => control.click());

    const [pinned] = dock.model.pins.getSnapshot().rows;
    expect(pinned?.pin.origin._tag).toBe("Decision");
    expect(politeText(dock)).toBe(pinsText.announce.pinned(pinned?.pin.label ?? "", undefined));
    expect(dock.root.activeElement).toBe(control);
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
  });

  it("pinned from a withheld record, says the record was withheld and its outcome is not the pin's expectation", async () => {
    const withheld = new StoredRecord({
      environment: "Server",
      record: new DecisionRecord({
        evaluationId: "w0",
        at: 0,
        subjectId: makeSubjectId("alice"),
        policy: hasPermission(permission("doc", "read")),
        outcome: new Withheld({ kept: "Deny" }),
      }),
    });
    const dock = await mountOpen([withheld], {}, 1);
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a timeline entry");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));

    await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-pin-entry]")?.click());

    const [pinned] = dock.model.pins.getSnapshot().rows;
    expect(politeText(dock)).toBe(pinsText.announce.pinnedFromWithheld(pinned?.pin.label ?? ""));
    expect(politeText(dock)).toContain("withheld");
  });

  it("is absent on an orphan row, which has nothing to replay or to pin", async () => {
    const dock = await mountOpen([orphan("o0", 0)], {}, 1);
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a timeline entry");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));

    expect(dock.root.querySelector("[data-testid=qadi-replay]")).toBeNull();
    expect(dock.root.querySelector("[data-testid=qadi-pin-entry]")).toBeNull();
  });
});
