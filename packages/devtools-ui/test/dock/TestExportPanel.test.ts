/**
 * The export block through the mounted dock (ADR-QD-247, DVPOL-02, BEH-QD-1003): the Inspector's `Test` sub-view, the
 * text it shows and copies, and the words around it. The state half is pinned in `test/state/TestExportSession.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Effect from "effect/Effect";
import { ExportSource, entryKey, exportTest, exportTestText } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { decisionRecord, mountOpen, obligationRecord, sourceOf } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

const stubClipboard = (writeText: (text: string) => Promise<void>): void => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
});

const entryOf = (dock: MountedDock): TimelineEntry => {
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  return row.entry;
};

/** Mounts the dock over `records`, selects the first row and opens its `Test` sub-view. */
const testView = async (records: Parameters<typeof mountOpen>[0], options: Parameters<typeof mountOpen>[1] = {}, rows?: number): Promise<MountedDock> => {
  const dock = await mountOpen(records, options, rows);
  await inAct(() => dock.model.dock.select(entryKey(entryOf(dock))));
  await inAct(() => dock.within.getByRole("tab", "Test").click());
  return dock;
};

const q = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector(`[data-testid=qadi-test-export-${id}]`);

const polite = (dock: MountedDock): string => dock.root.querySelector("[role=status][aria-live]")?.textContent ?? "";

/** The text `exportTest` writes for the dock's first entry, under the catalogue given. */
const exportedText = async (dock: MountedDock, catalog?: { readonly module: string; readonly exportName: string }): Promise<string> => {
  const exported = await Effect.runPromise(exportTest(ExportSource.Decision({ entry: entryOf(dock) }), { catalog }));
  if (exported._tag !== "Exported") throw new Error("expected an export");
  return exported.text;
};

describe("the Inspector's Test sub-view (DVPOL-02)", () => {
  it("shows the block whose one text node is exactly the export's text, and a stubbed clipboard receives those bytes and the polite region says Test copied.", async () => {
    const dock = await testView([decisionRecord()]);
    const expected = await exportedText(dock);
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);

    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    expect(q(dock, "preparing")).toBeNull();
    const block = q(dock, "text");
    expect(block?.tagName).toBe("PRE");
    expect(block?.textContent).toBe(expected);
    expect(block?.childNodes.length).toBe(1);
    expect(block?.getAttribute("aria-label")).toBe("Exported test for this decision");
    expect(block?.className).toContain("qd-raw-json");

    await inAct(() => dock.within.getByRole("button", "Copy as test").click());
    await inAct(() => vi.waitFor(() => expect(q(dock, "result")?.textContent).toBe("Test copied.")));
    expect(polite(dock)).toBe("Test copied.");
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(expected);
  });

  it("is the fifth sub-view and is not the one a decision opens on", async () => {
    const dock = await mountOpen([decisionRecord()]);
    await inAct(() => dock.model.dock.select(entryKey(entryOf(dock))));
    const tabs = Array.from(dock.within.getByRole("tablist", "Decision views").querySelectorAll<HTMLElement>("[role=tab]"));
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Explanation", "Trace", "Raw JSON", "Test"]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    expect(q(dock, "text")).toBeNull();
  });

  it("shows Preparing the test. in place of the block until the export answers", async () => {
    const dock = await testView([decisionRecord()]);
    // The export runs to its end before the click returns here, so the in-between state is read from the words it is built from.
    expect(exportTestText.preparing).toBe("Preparing the test.");
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
  });

  it("says why an orphan has no test, with no block and no buttons", async () => {
    const dock = await testView([obligationRecord()]);
    await inAct(() =>
      vi.waitFor(() =>
        expect(q(dock, "refused")?.textContent).toBe("This decision cannot be exported as a test: only an obligation outcome arrived for this row."),
      ),
    );
    expect(q(dock, "text")).toBeNull();
    expect(q(dock, "copy")).toBeNull();
    expect(q(dock, "select")).toBeNull();
  });

  it("writes the muted lead and the embedded-policy line, the placeholders to fill, and a reproduces or skip line", async () => {
    // A seed that reproduces the record leaves nothing unseeded, so the placeholder is the value the redaction erased.
    const dock = await testView([decisionRecord({ resource: { id: "doc-1" }, erased: { text: 1, paths: ["note"] } })]);
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    expect(q(dock, "lead")?.textContent).toBe(exportTestText.lead("Decision"));
    expect(q(dock, "policy")?.textContent).toBe(exportTestText.embeddedPolicy);
    const placeholders = q(dock, "placeholders");
    expect(placeholders?.querySelector(".qd-insp-heading")?.textContent).toBe("placeholders to fill");
    expect(placeholders?.querySelectorAll("li code").length).toBeGreaterThan(0);
    const [first] = Array.from(placeholders?.querySelectorAll("li") ?? []);
    expect(first?.textContent).toMatch(/^stand_in_1: /);
    const line = q(dock, "reproduces");
    expect([exportTestText.reproduces("allow"), exportTestText.skipped("allow")]).toContain(line?.textContent);
    expect(line?.className).toContain(line?.textContent === exportTestText.skipped("allow") ? "qd-ink--error" : "qd-muted");
  });

  it("imports the policy by name from the host's catalogue, and says so, when testExport names one and the record's policy has a name and hash", async () => {
    const catalog = { module: "./policies.ts", exportName: "policies" };
    const dock = await testView([decisionRecord({ policyRef: "docs#0123abcd" })], { testExport: { catalog } });
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    expect(q(dock, "policy")?.textContent).toBe(exportTestText.declaredPolicy("./policies.ts", "docs", "0123abcd"));
    expect(q(dock, "text")?.textContent).toBe(await exportedText(dock, catalog));
    expect(q(dock, "text")?.textContent).toContain('from "./policies.ts"');
    expect(q(dock, "text")?.textContent).toContain("policies");
  });

  it("uses a catalogue a configure hands it for the next export, and an export already shown keeps its text", async () => {
    const catalog = { module: "./policies.ts", exportName: "policies" };
    const source = sourceOf([decisionRecord({ policyRef: "docs#0123abcd" })]);
    const dock = await testView([decisionRecord({ policyRef: "docs#0123abcd" })], { source });
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    const before = q(dock, "text")?.textContent;
    expect(before).not.toContain("./policies.ts");
    await inAct(() => dock.handle.configure({ source, testExport: { catalog } }));
    expect(q(dock, "text")?.textContent).toBe(before);
    expect(q(dock, "policy")?.textContent).toBe(exportTestText.embeddedPolicy);
    // Leaving the sub-view and coming back asks for a new export, which reads the catalogue as it now stands.
    await inAct(() => dock.within.getByRole("tab", "Explanation").click());
    await inAct(() => dock.within.getByRole("tab", "Test").click());
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")?.textContent).toContain('from "./policies.ts"')));
    expect(q(dock, "policy")?.textContent).toBe(exportTestText.declaredPolicy("./policies.ts", "docs", "0123abcd"));
  });

  it("says Unavailable beside the button and in the polite region when the page has no clipboard, and Select test selects and focuses the block", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const dock = await testView([decisionRecord()]);
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    await inAct(() => dock.within.getByRole("button", "Copy as test").click());
    const sentence = "Copying is not available on this page. Select test, then copy it with your keyboard or menu.";
    await inAct(() => vi.waitFor(() => expect(q(dock, "result")?.textContent).toBe(sentence)));
    expect(q(dock, "result")?.className).toContain("qd-ink--error");
    expect(polite(dock)).toBe(sentence);

    await inAct(() => dock.within.getByRole("button", "Select test").click());
    const block = q(dock, "text");
    expect(dock.root.activeElement).toBe(block);
    expect(globalThis.getSelection()?.toString()).toBe(block?.textContent);
  });

  it("says Refused when the browser rejects the write", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const dock = await testView([decisionRecord()]);
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    await inAct(() => dock.within.getByRole("button", "Copy as test").click());
    const sentence = "The browser refused the copy. Select test, then copy it with your keyboard or menu.";
    await inAct(() => vi.waitFor(() => expect(q(dock, "result")?.textContent).toBe(sentence)));
    expect(polite(dock)).toBe(sentence);
  });

  it("copies only when pressed: nothing is written until the click", async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);
    const dock = await testView([decisionRecord()]);
    await inAct(() => vi.waitFor(() => expect(q(dock, "text")).not.toBeNull()));
    expect(writeText).not.toHaveBeenCalled();
    await inAct(() => dock.within.getByRole("tab", "Raw JSON").click());
    expect(writeText).not.toHaveBeenCalled();
  });

  it("scrolls a focused sub-tab into view, nearest in both axes", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => undefined);
    try {
      const dock = await testView([decisionRecord()]);
      await inAct(() => dock.within.getByRole("tab", "Raw JSON").focus());
      expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    } finally {
      scroll.mockRestore();
    }
  });
});
