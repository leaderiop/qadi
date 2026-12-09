/**
 * The Diff view of the Policies tab through the mounted dock (ADR-QD-247, DVPOL-03, BEH-QD-1009).
 *
 * The layout's decisions are pinned in `test/state/DiffView.test.ts`; these tests pin what the mounted panel paints from
 * them, the commands it forwards, where focus goes and what it announces.
 */
import { describe, expect, it, vi } from "vitest";
import { dockText, policyDiffText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, holdDraft, one, policiesDock, press, widened } from "../support/diffFixtures.ts";

describe("the Diff view (ADR-QD-247, DVPOL-03)", () => {
  // The tracer: from the segment to a widening whose two explanations are open.
  it("a draft that lets a pinned subject in: Diff, Run the diff, one widening with the summary focused, and both explanations", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);

    await press(button(dock, dockText.diff.diff));
    expect(button(dock, dockText.diff.diff).getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-diff-base")?.textContent).toContain("Comparing the draft (pasted) with docsEdit#");
    expect(one(dock, "qadi-diff-plan")?.textContent).toContain("no I/O.");

    await press(button(dock, dockText.diff.run));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-diff-summary")).not.toBeNull()));

    const state = dock.model.policyDiff.getSnapshot();
    if (state._tag !== "Done") throw new Error(`expected Done, read ${state._tag}`);
    const summary = one(dock, "qadi-diff-summary");
    expect(summary?.textContent).toBe(policyDiffText.summary({ widenings: 1, narrowings: 0, failures: 0, evaluated: state.diff.evaluated }));
    expect(summary?.textContent).toMatch(/^1 widening, 0 narrowings and 0 failures among \d+ questions?\.$/);
    expect(dock.root.activeElement).toBe(summary);

    const [row] = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-diff-row]"));
    expect(row?.textContent).toContain("Newly allowed: read on no resource, through ");
    expect(row?.textContent).toContain("Reaches carol (Simulator) and any subject holding role contractor.");

    await press(button(dock, dockText.diff.explanations(false)));
    const columns = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-diff-column]"));
    expect(columns.map((column) => column.querySelector(".qd-compare-head")?.textContent)).toEqual([dockText.diff.loaded, dockText.diff.draft]);
    expect(columns.every((column) => column.querySelector("[data-testid=qadi-node]") !== null)).toBe(true);
    // The loaded side denied carol and the draft allowed her: each tree is its own policy's trace.
    expect(columns[0]?.querySelector("[data-status=Denied]")).not.toBeNull();
    expect(columns[1]?.querySelector("[data-status=Allowed]")).not.toBeNull();
  });
});
