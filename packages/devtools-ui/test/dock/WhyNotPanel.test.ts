/**
 * The Why not sub-view through the mounted dock (BEH-QD-972, BEH-QD-973, DVEXP-01, DVEXP-02, ADR-QD-246).
 *
 * The denials are recorded from a real `evaluate`, so the session's calibration compares the simulator with the
 * evaluator. The panel's layout is pinned in `test/state/WhyNotView.test.ts`; these tests pin what the mounted
 * panel paints from it, where focus goes and what is announced.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { entryKey, whyNotText } from "@qadi/devtools";
import type { StoredRecord } from "@qadi/core";
import { inAct } from "./act.ts";
import { mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { deniedRecord } from "../support/denials.ts";

beforeEach(() => localStorage.clear());

/** Mounts the dock over `records` and selects the first row, which opens the Inspector. */
const selectedDock = async (records: ReadonlyArray<StoredRecord>): Promise<MountedDock> => {
  const dock = await mountOpen(records, {}, records.length);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  return dock;
};

const byId = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);

const textOf = (dock: MountedDock, id: string): string | undefined => byId(dock, id)?.textContent ?? undefined;

/** Waits for the session's run to end. */
const settled = (dock: MountedDock): Promise<void> =>
  inAct(() =>
    vi.waitFor(() => {
      const state = dock.model.whyNot.getSnapshot();
      expect(state._tag === "Ready" && (state.evaluated !== undefined || state.report !== undefined || state.stopped !== undefined)).toBe(true);
    }),
  );

const branchLines = (dock: MountedDock, list: string): ReadonlyArray<string> =>
  Array.from(byId(dock, list)?.querySelectorAll("[data-testid=qadi-whynot-branch] .qd-whynot-branch-line") ?? []).map(
    (line) => line.querySelector(".qd-strong")?.textContent ?? "",
  );

describe("a selected denial opens on Why not (ADR-QD-246, DVEXP-01)", () => {
  it("selects the Why not tab, paints the summary and two ranked branches, and Evaluate all branches re-ranks them", async () => {
    const dock = await selectedDock([await deniedRecord("ev-denied")]);
    const tabs = dock.within.getByRole("tablist", "Decision views");
    const [first] = Array.from(tabs.querySelectorAll<HTMLElement>("[role=tab]"));
    expect(first?.textContent).toBe("Why not");
    expect(first?.getAttribute("aria-selected")).toBe("true");
    expect(dock.within.getByRole("tabpanel", "Why not")).toBeTruthy();

    const state = dock.model.whyNot.getSnapshot();
    if (state._tag !== "Ready" || state.whyNot._tag !== "Denied") throw new Error("expected a ready denial");
    expect(textOf(dock, "qadi-whynot-summary")).toBe(whyNotText.summary(state.whyNot));
    const [closest] = state.whyNot.branches;
    expect(branchLines(dock, "qadi-whynot-measured")).toEqual([closest === undefined ? "" : whyNotText.branchLine(closest)]);
    expect(branchLines(dock, "qadi-whynot-unmeasured").length).toBe(1);
    expect(byId(dock, "qadi-whynot-evaluated-tag")).toBeNull();

    await inAct(() => dock.within.getByRole("button", "Evaluate all branches").click());
    await settled(dock);

    expect(byId(dock, "qadi-whynot-unmeasured")).toBeNull();
    expect(branchLines(dock, "qadi-whynot-measured").length).toBe(2);
    expect(byId(dock, "qadi-whynot-evaluated-tag")?.textContent).toBe(whyNotText.evaluatedOnRequest());
    expect(dock.root.activeElement?.id).toBe(byId(dock, "qadi-whynot-measured")?.querySelector(".qd-insp-heading")?.id);
  });
});
