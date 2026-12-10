import { describe, expect, it } from "vitest";
import { DockExplanation, StoppedFeed, explanationText } from "@qadi/devtools";
import type { TabId } from "@qadi/devtools";
import { stopCardOf, timelineStopCardAbove } from "../../src/state/StopCard.ts";

const timeline = DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: "Error: boom" });
const sampled = DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: true }), reason: "" });

describe("stopCardOf (DVISL-06, ADR-QD-242)", () => {
  it("is the model's words, the feed's way out and the name of its reason block, and carries the reason for a collapsed block", () => {
    expect(stopCardOf(timeline)).toEqual({
      feed: StoppedFeed.Timeline(),
      ...explanationText(timeline),
      restart: "Restart timeline",
      reasonLabel: "Why the timeline stopped",
      reason: "Error: boom",
    });
    expect(stopCardOf(sampled)).toMatchObject({
      title: "Diagnostics stopped.",
      restart: "Restart diagnostics",
      reasonLabel: "Why diagnostics stopped",
      reason: "",
    });
  });

  it("writes no word of the reason into the card's text", () => {
    const card = stopCardOf(timeline);
    expect(`${card?.title} ${card?.body}`).not.toContain("boom");
  });

  it("is undefined for every explanation that is not a stop", () => {
    for (const explanation of [
      DockExplanation.NoSource(),
      DockExplanation.Refused({ status: 403 }),
      DockExplanation.Connecting(),
      DockExplanation.Showing(),
    ]) {
      expect(stopCardOf(explanation)).toBeUndefined();
    }
  });
});

describe("timelineStopCardAbove (DVISL-06, ADR-QD-242)", () => {
  const SCREENS: ReadonlyArray<TabId> = ["inspector", "policies", "simulator"];
  const OTHERS: ReadonlyArray<TabId> = ["log", "roles", "services", "pins", "access", "sandbox", "questions"];

  it("is the timeline's card above the Inspector, Policies and Simulator, the old dock's timeline screens", () => {
    for (const tab of SCREENS) expect(timelineStopCardAbove(tab, timeline), tab).toEqual(stopCardOf(timeline));
  });

  it("is nothing on the Log, which draws its own card, and nothing on the other tabs", () => {
    for (const tab of OTHERS) expect(timelineStopCardAbove(tab, timeline), tab).toBeUndefined();
  });

  it("is nothing for a diagnostics stop or an explanation that is not a stop, on any tab", () => {
    for (const tab of [...SCREENS, ...OTHERS]) {
      expect(timelineStopCardAbove(tab, sampled), tab).toBeUndefined();
      expect(timelineStopCardAbove(tab, DockExplanation.Showing()), tab).toBeUndefined();
    }
  });
});
