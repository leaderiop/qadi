/**
 * The Inspector's trace-id chip through the mounted dock, over the live joins the test condition resolves `#joins` to
 * (ADR-QD-249, BEH-QD-1073, INV-QD-516, DVJOIN-01). The state half is pinned in `test/state/TraceChip.test.ts`, and the
 * off joins' plain ids line in `test/joins/JoinsOff.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { dockText, entryKey } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { decisionRecord, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

/** Installs a clipboard double on the page's `navigator`; the instance property is removed again after each test. */
const stubClipboard = (writeText: (text: string) => Promise<void>): void => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  globalThis.getSelection()?.removeAllRanges();
});

/** Mounts the dock over one record and selects its entry. */
const selectedDock = async (extra: Parameters<typeof decisionRecord>[0] = {}): Promise<MountedDock> => {
  const dock = await mountOpen([decisionRecord({ evaluationId: "ev-c", traceId: TRACE_ID, spanId: "sp-1", ...extra })], {}, 1);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  return dock;
};

const byId = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector(`[data-testid=${id}]`);
const result = (dock: MountedDock): string | undefined => byId(dock, "qadi-trace-result")?.textContent ?? undefined;
const polite = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";
const copyButton = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", dockText.joins.copyTrace);

describe("the trace-id chip (DVJOIN-01, BEH-QD-1073)", () => {
  it("copies the full trace id through the clipboard and says Copied beside the chip and in the polite region", async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);
    const dock = await selectedDock();

    await inAct(() => copyButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(result(dock)).toBe(dockText.joins.copy.copied)));

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(TRACE_ID);
    expect(polite(dock)).toBe(dockText.joins.copy.copied);
    expect(byId(dock, "qadi-trace-select")).toBeNull();
  });

  it("draws the id in code inside the ids line, whose text is unchanged, and the action beside it", async () => {
    stubClipboard(() => Promise.resolve());
    const dock = await selectedDock();

    expect(byId(dock, "qadi-inspector-trace-id")?.tagName).toBe("CODE");
    expect(byId(dock, "qadi-inspector-trace-id")?.textContent).toBe(TRACE_ID);
    expect(byId(dock, "qadi-inspector-ids")?.textContent).toBe(`evaluation ev-c · trace ${TRACE_ID} · span sp-1`);
    expect(byId(dock, "qadi-inspector-ids")?.querySelector("button")).toBeNull();
    expect(byId(dock, "qadi-inspector-trace-chip")?.contains(copyButton(dock))).toBe(true);
  });

  it("describes the action by a hidden span in the same root, mirrored in its title", async () => {
    const dock = await selectedDock();
    const button = copyButton(dock);
    const described = button.getAttribute("aria-describedby") ?? "";

    expect(described).not.toBe("");
    const span = dock.root.querySelector(`#${described}`);
    expect(span?.textContent).toBe(dockText.joins.copyTraceDescription);
    expect(span?.classList.contains("qd-visually-hidden")).toBe(true);
    expect(button.getAttribute("title")).toBe(dockText.joins.copyTraceDescription);
  });
});
