/**
 * The replay section of the Diff view through the mounted dock (ADR-QD-247, DVPOL-04, BEH-QD-1013).
 *
 * The layout's decisions are pinned in `test/state/ReplayView.test.ts`; these tests pin what the mounted section paints
 * from them, the commands it forwards, where focus goes and what it announces.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { dockText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, one, press } from "../support/diffFixtures.ts";
import { replayDock, threeAllows, withoutOwner } from "../support/replayFixtures.ts";

afterEach(() => vi.unstubAllGlobals());

const text = (node: Element | null | undefined): string => node?.textContent ?? "";

describe("the replay section of the Diff view (ADR-QD-247, DVPOL-04)", () => {
  // The tracer: from the segment to a flip whose two explanations are open, with the scope block present.
  it("Replay decisions over three recorded allows and a draft that lets the owner out: the calibration, the focused summary, the scope and the one flip", async () => {
    const dock = await replayDock(await threeAllows(), withoutOwner);

    expect(text(one(dock, "qadi-replay")?.querySelector(".qd-insp-heading"))).toBe("replay against recorded decisions");
    expect(text(one(dock, "qadi-replay-plan"))).toContain("Replay runs 3 recorded decisions of");
    expect(one(dock, "qadi-replay-scope")).toBeNull();

    await press(button(dock, dockText.replay.run));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-replay-summary")).not.toBeNull()));

    expect(text(one(dock, "qadi-replay-calibration"))).toBe("3 of 3 reproduce.");
    const summary = one(dock, "qadi-replay-summary");
    expect(text(summary)).toBe("1 changed of 3 compared (33.3%).");
    expect(dock.root.activeElement).toBe(summary);
    expect(text(dock.root.querySelector("[role=status]"))).toBe("1 changed of 3 compared (33.3%).");
    // The plan is said before the run and never after it.
    expect(one(dock, "qadi-replay-plan")).toBeNull();

    const scope = one(dock, "qadi-replay-scope");
    expect(text(scope?.querySelector(".qd-insp-heading"))).toBe(dockText.replay.covers);
    expect(text(scope)).toContain("Replayed 3 of 3 recorded decisions of");
    expect(text(scope)).toMatch(/between \d\d:\d\d:\d\d and \d\d:\d\d:\d\d on the Server's clock\./);
    expect(text(scope)).toContain("no records lost");

    const flips = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-replay-flip]"));
    expect(flips).toHaveLength(1);
    const [flip] = flips;
    expect(text(flip)).toContain("carol · read · no resource");
    expect(flip?.querySelector("[data-verdict=Allow]")).not.toBeNull();
    expect(flip?.querySelector("[data-verdict=Deny]")).not.toBeNull();

    const disclosure = flip?.querySelector("button");
    expect(text(disclosure)).toBe(dockText.replay.explanations(false));
    await inAct(() => disclosure?.click());
    const columns = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-replay-column]"));
    expect(columns.map((column) => text(column.querySelector(".qd-compare-head")))).toEqual(["Recorded", "Draft"]);
    expect(columns[0]?.querySelector("[data-status=Allowed]")).not.toBeNull();
    expect(columns[1]?.querySelector("[data-status=Denied]")).not.toBeNull();
    expect(text(disclosure)).toBe(dockText.replay.explanations(true));
  });
});
