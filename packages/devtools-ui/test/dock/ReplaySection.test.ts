/**
 * The replay section of the Diff view through the mounted dock (ADR-QD-247, DVPOL-04, BEH-QD-1013).
 *
 * The layout's decisions are pinned in `test/state/ReplayView.test.ts`; these tests pin what the mounted section paints
 * from them, the commands it forwards, where focus goes and what it announces.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { Failed, MissingResource } from "@qadi/core";
import { DropTotal, ImpactReplayState, dockText, impactReplayText } from "@qadi/devtools";
import type { ImpactReplayReport } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, holdDraft, one, policiesDock, press, widened } from "../support/diffFixtures.ts";
import { goTo } from "../support/fixtures.ts";
import { decisionRecord } from "../support/records.ts";
import { holdFrames, replayBase, replayDock, replayingAs, threeAllows, withoutOwner } from "../support/replayFixtures.ts";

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
    // The polite sentence is the UI contract's: the summary without its share.
    expect(text(dock.root.querySelector("[role=status]"))).toBe(impactReplayText.finishedAnnouncement({ changed: 1, same: 2, calibrated: 3 }));
    expect(text(dock.root.querySelector("[role=status]"))).toBe("1 changed of 3 compared.");
    // The plan is said before the run and never after it.
    expect(one(dock, "qadi-replay-plan")).toBeNull();

    const scope = one(dock, "qadi-replay-scope");
    expect(text(scope?.querySelector(".qd-insp-heading"))).toBe(dockText.replay.covers);
    expect(text(scope)).toContain("Replayed 3 of 3 recorded decisions of");
    expect(text(scope)).toMatch(/between \d\d:\d\d:\d\d and \d\d:\d\d:\d\d on the server's clock\./);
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

  it("with no recorded decision of the base the section says there is nothing to replay, states its scope and offers no run", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await press(button(dock, dockText.diff.diff));

    expect(text(one(dock, "qadi-replay-nothing"))).toMatch(/^The timeline holds no decision of .+ to replay\.$/);
    expect(one(dock, "qadi-replay-run")).toBeNull();
    expect(text(one(dock, "qadi-replay-scope")?.querySelector(".qd-insp-heading"))).toBe("what this covers");
    expect(text(one(dock, "qadi-replay-scope"))).toContain("Replayed 0 of 0 recorded decisions");
    expect(text(one(dock, "qadi-replay-scope"))).toContain("no records lost");
  });

  it("Running says how far it got with the run disabled; Stop replay returns focus to Replay decisions, announces the cancel and keeps the scope", async () => {
    const records = await threeAllows();
    const dock = await replayDock(records, withoutOwner);
    const frames = holdFrames();
    const run = button(dock, dockText.replay.run);

    await press(run);
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-replay-status")?.textContent).toBe("Calibrating 3 of 3.")));
    expect(run.getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-replay-plan")).toBeNull();
    expect(one(dock, "qadi-replay-scope")).toBeNull();
    // A press on a disabled run starts nothing.
    await press(run);
    expect(dock.model.impactReplay.getSnapshot()._tag).toBe("Calibrating");

    await press(button(dock, dockText.replay.stop));
    expect(dock.model.impactReplay.getSnapshot()._tag).toBe("Cancelled");
    expect(text(one(dock, "qadi-replay-status"))).toBe("Cancelled after 3 of 3 in the calibration pass. The counts below are partial.");
    expect(dock.root.activeElement).toBe(button(dock, dockText.replay.run));
    expect(text(dock.root.querySelector("[role=status]"))).toBe(impactReplayText.cancelledAnnouncement);
    // A cancelled calibration runs no draft: no summary, no flip, and the scope states that nothing was replayed.
    expect(one(dock, "qadi-replay-summary")).toBeNull();
    expect(one(dock, "qadi-replay-flip")).toBeNull();
    expect(text(one(dock, "qadi-replay-scope"))).toContain("Replayed 0 of 3 recorded decisions");
    await frames.release();
  });

  it("a replay that ends after focus left its panel leaves focus where it went, and is still announced (ledger L-105)", async () => {
    const dock = await replayDock(await threeAllows(), withoutOwner);
    const frames = holdFrames();
    button(dock, dockText.replay.run).focus();
    await press(button(dock, dockText.replay.run));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-replay-status")?.textContent).toBe("Calibrating 3 of 3.")));
    const section = dock.within.getByRole("tab", /^Policies/);
    section.focus();

    await inAct(() =>
      vi.waitFor(async () => {
        await frames.release();
        expect(dock.model.impactReplay.getSnapshot()._tag).toBe("Done");
      }),
    );

    expect(one(dock, "qadi-replay-summary")).not.toBeNull();
    expect(dock.root.activeElement).toBe(section);
    expect(text(dock.root.querySelector("[role=status]"))).toBe("1 changed of 3 compared.");
  });

  it("a replay that ends after its panel unmounted is still announced, once, though nothing of the section is on screen", async () => {
    const dock = await replayDock(await threeAllows(), withoutOwner);
    const frames = holdFrames();
    await press(button(dock, dockText.replay.run));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-replay-status")?.textContent).toBe("Calibrating 3 of 3.")));

    await goTo(dock, /^Pins/);
    expect(one(dock, "qadi-replay")).toBeNull();
    expect(text(dock.root.querySelector("[role=status]"))).toBe("");

    await inAct(() =>
      vi.waitFor(async () => {
        await frames.release();
        expect(dock.model.impactReplay.getSnapshot()._tag).toBe("Done");
      }),
    );

    expect(text(dock.root.querySelector("[role=status]"))).toBe("1 changed of 3 compared.");
  });

  it("a run nobody pressed owes no announcement", async () => {
    const dock = await replayDock(await threeAllows(), withoutOwner);
    await inAct(() => dock.model.impactReplay.run());
    await inAct(() => vi.waitFor(() => expect(dock.model.impactReplay.getSnapshot()._tag).toBe("Done")));

    expect(text(dock.root.querySelector("[role=status]"))).toBe("");
  });

  it("a record that does not reproduce reads as a disclosure with its count, which opens to its evaluation id", async () => {
    const failed = decisionRecord({
      evaluationId: "ev-failed",
      subjectId: "dave",
      policy: replayBase,
      outcome: new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) }),
    });
    const dock = await replayDock([...(await threeAllows()), failed], withoutOwner);

    await press(button(dock, dockText.replay.run));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-replay-summary")).not.toBeNull()));

    expect(text(one(dock, "qadi-replay-calibration"))).toBe("3 of 4 reproduce.");
    expect(text(one(dock, "qadi-replay-scope"))).toContain("1 could not be replayed:");
    const reason = one(dock, "qadi-replay-reason");
    const toggle = reason?.querySelector("button");
    expect(text(toggle)).toBe("the recorded decision failed (1)");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(reason?.querySelector("ul")).toBeNull();

    await inAct(() => toggle?.click());
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(Array.from(reason?.querySelectorAll("li") ?? []).map((item) => item.textContent)).toEqual(["ev-failed"]);
  });

  it("the failed line is warn-toned with its own disclosure of the evaluation ids", async () => {
    const report: ImpactReplayReport = {
      plan: { name: "docs.edit", hash: undefined, records: 2, otherRevisions: 0, maxEvaluations: 4, causesIO: false, entries: [] },
      calibrated: 2,
      same: 1,
      changed: 0,
      unreplayable: [],
      failed: ["ev-1"],
      flips: [],
      omittedFlips: 0,
      window: undefined,
      byEnvironment: [],
    };
    const state = ImpactReplayState.Done({ report, scope: { drops: DropTotal.AtLeast({ count: 2 }), retained: 500 } });
    const dock = await replayDock(await threeAllows(), withoutOwner, (model) => ({ ...model, impactReplay: replayingAs(state) }));

    const failedLine = one(dock, "qadi-replay-failed");
    const toggle = failedLine?.querySelector("button");
    expect(text(toggle)).toBe("1 failed under the draft. A failure is not a denial.");
    expect(toggle?.classList.contains("qd-ink--error")).toBe(true);
    await inAct(() => toggle?.click());
    expect(Array.from(failedLine?.querySelectorAll("li") ?? []).map((item) => item.textContent)).toEqual(["ev-1"]);
    // An unknown drop count is never worded as a zero.
    expect(text(one(dock, "qadi-replay-scope"))).toContain("at least 2 records lost");
  });
});
