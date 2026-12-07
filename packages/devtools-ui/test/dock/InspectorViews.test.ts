/**
 * The Inspector's sub-views through the mounted dock: the tablist, the header and the Raw JSON view
 * (ADR-QD-246, DVEXP-07). The state half is pinned in `test/state/InspectorView.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { entryKey, rawRecordJson } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { decisionRecord, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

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
