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

describe("copying where the clipboard cannot (BEH-QD-1073)", () => {
  it("says Unavailable beside the chip in warn ink and in the polite region, and offers `Select trace id`", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const dock = await selectedDock();
    expect(byId(dock, "qadi-trace-select")).toBeNull();

    await inAct(() => copyButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(result(dock)).toBe(dockText.joins.copy.unavailable)));

    expect(byId(dock, "qadi-trace-result")?.className).toContain("qd-ink--error");
    expect(polite(dock)).toBe(dockText.joins.copy.unavailable);
    expect(byId(dock, "qadi-trace-select")?.textContent).toBe(dockText.joins.selectTrace);
  });

  it("says Refused when the browser rejects the write, and offers `Select trace id`", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const dock = await selectedDock();

    await inAct(() => copyButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(result(dock)).toBe(dockText.joins.copy.refused)));

    expect(polite(dock)).toBe(dockText.joins.copy.refused);
    expect(byId(dock, "qadi-trace-select")?.textContent).toBe(dockText.joins.selectTrace);
  });

  it("selects the trace id's text and focuses it when `Select trace id` is pressed", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const dock = await selectedDock();
    await inAct(() => copyButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(byId(dock, "qadi-trace-select")).not.toBeNull()));

    await inAct(() => dock.within.getByRole("button", dockText.joins.selectTrace).click());

    const id = byId(dock, "qadi-inspector-trace-id");
    expect(dock.root.activeElement).toBe(id);
    expect(globalThis.getSelection()?.toString()).toBe(TRACE_ID);
  });

  it("clears the result and the fallback when another entry is selected", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const dock = await mountOpen(
      [decisionRecord({ evaluationId: "ev-a", at: 1, traceId: TRACE_ID }), decisionRecord({ evaluationId: "ev-b", at: 2, traceId: "other-trace" })],
      {},
      2,
    );
    const [first, second] = dock.model.dock.getSnapshot().rows;
    if (first === undefined || second === undefined) throw new Error("expected two rows");
    await inAct(() => dock.model.dock.select(entryKey(first.entry)));
    await inAct(() => copyButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(byId(dock, "qadi-trace-select")).not.toBeNull()));

    await inAct(() => dock.model.dock.select(entryKey(second.entry)));

    expect(byId(dock, "qadi-inspector-trace-id")?.textContent).toBe("other-trace");
    expect(result(dock)).toBeUndefined();
    expect(byId(dock, "qadi-trace-select")).toBeNull();
  });
});

describe("where the chip is absent (BEH-QD-1073)", () => {
  it("draws no chip and no action for a record with no trace id, and the ids line leaves the trace part out", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "ev-n", spanId: "sp-1" })], {}, 1);
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a timeline entry");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));

    expect(byId(dock, "qadi-inspector-trace-chip")).toBeNull();
    expect(dock.root.querySelector("button[data-testid=qadi-trace-copy]")).toBeNull();
    expect(byId(dock, "qadi-inspector-trace-id")).toBeNull();
    expect(byId(dock, "qadi-inspector-ids")?.textContent).toBe("evaluation ev-n · span sp-1");
  });
});

describe("the words on screen (BEH-QD-1073)", () => {
  it("say copy and select, and no visible or described text claims the chip opens Effect DevTools", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const dock = await selectedDock();
    await inAct(() => copyButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(byId(dock, "qadi-trace-select")).not.toBeNull()));

    const chip = byId(dock, "qadi-inspector-trace-chip");
    const texts = Array.from(chip?.children ?? []).flatMap((node) => [node.textContent ?? "", node.getAttribute("title") ?? ""]);
    expect(texts.join(" ")).not.toMatch(/\bopen/i);
    expect(copyButton(dock).textContent).toBe("Copy for Effect DevTools");
  });
});
