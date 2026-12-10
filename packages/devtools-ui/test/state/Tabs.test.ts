import type { TabId } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { TAB_LABELS, TAB_ORDER, logTabCount, tabCount, tabKey } from "../../src/state/Tabs.ts";

describe("TAB_ORDER and TAB_LABELS (DVISL-04, ADR-QD-242)", () => {
  it("lists the eleven tabs, Changes third, Pins after the Simulator, Access after Pins and Sandbox after Access", () => {
    expect(TAB_ORDER).toEqual(["log", "inspector", "changes", "policies", "roles", "services", "simulator", "pins", "access", "sandbox", "questions"]);
  });

  it("labels the guards tab Guards and keeps today's other labels", () => {
    expect(TAB_LABELS).toEqual({
      log: "Log",
      inspector: "Inspector",
      changes: "Changes",
      policies: "Policies",
      roles: "Roles",
      services: "Services",
      simulator: "Simulator",
      pins: "Pins",
      access: "Access",
      sandbox: "Sandbox",
      questions: "Guards",
    });
  });
});

describe("tabKey (DVISL-04)", () => {
  it("moves to the next tab on ArrowRight and the previous on ArrowLeft", () => {
    expect(tabKey("ArrowRight", "log")).toBe("inspector");
    expect(tabKey("ArrowRight", "inspector")).toBe("changes");
    expect(tabKey("ArrowRight", "changes")).toBe("policies");
    expect(tabKey("ArrowRight", "simulator")).toBe("pins");
    expect(tabKey("ArrowRight", "pins")).toBe("access");
    expect(tabKey("ArrowRight", "access")).toBe("sandbox");
    expect(tabKey("ArrowRight", "sandbox")).toBe("questions");
    expect(tabKey("ArrowLeft", "inspector")).toBe("log");
    expect(tabKey("ArrowLeft", "questions")).toBe("sandbox");
    expect(tabKey("ArrowLeft", "sandbox")).toBe("access");
    expect(tabKey("ArrowLeft", "access")).toBe("pins");
    expect(tabKey("ArrowLeft", "pins")).toBe("simulator");
  });

  it("wraps at both ends", () => {
    expect(tabKey("ArrowRight", "questions")).toBe("log");
    expect(tabKey("ArrowLeft", "log")).toBe("questions");
  });

  it("goes to the first tab on Home and the last on End from anywhere", () => {
    for (const current of TAB_ORDER) {
      expect(tabKey("Home", current)).toBe("log");
      expect(tabKey("End", current)).toBe("questions");
    }
  });

  it("answers undefined for any other key, the vertical arrows and Tab included", () => {
    for (const key of ["Enter", "Tab", " ", "ArrowUp", "ArrowDown", "KeyA", "", "PageDown"]) {
      expect(tabKey(key, "policies")).toBeUndefined();
    }
  });

  it("answers a tab of the closed set for every key and every tab", () => {
    const answers = TAB_ORDER.flatMap((current) =>
      ["ArrowRight", "ArrowLeft", "Home", "End"].map((key): TabId | undefined => tabKey(key, current)),
    );

    expect(answers.every((answer) => answer !== undefined && TAB_ORDER.includes(answer))).toBe(true);
  });
});

describe("logTabCount (DVISL-04)", () => {
  it.each([
    [0, "0"],
    [1, "1"],
    [999, "999"],
    [5000, "5,000"],
    [1234567, "1,234,567"],
  ])("writes %d as %s", (count, text) => {
    expect(logTabCount(count)).toBe(text);
  });
});

describe("tabCount (DVISL-04)", () => {
  it("is the Log tab's formatted row count, the Changes tab's changed-question count when a diff is shown, and nothing for any other tab", () => {
    expect(tabCount("log", { logRows: 5000, changed: undefined, pins: 0, sandboxOn: false })).toBe("5,000");
    expect(tabCount("log", { logRows: 0, changed: 4, pins: 0, sandboxOn: false })).toBe("0");
    expect(tabCount("changes", { logRows: 5000, changed: 4, pins: 0, sandboxOn: false })).toBe("4");
    expect(tabCount("changes", { logRows: 5000, changed: 0, pins: 0, sandboxOn: false })).toBe("0");
    expect(tabCount("changes", { logRows: 5000, changed: 1234, pins: 0, sandboxOn: false })).toBe("1,234");
    expect(tabCount("changes", { logRows: 5000, changed: undefined, pins: 0, sandboxOn: false })).toBeUndefined();
    for (const tab of TAB_ORDER.filter((candidate) => !["log", "changes", "pins"].includes(candidate))) {
      expect(tabCount(tab, { logRows: 5000, changed: 4, pins: 3, sandboxOn: false })).toBeUndefined();
    }
  });

  it("is the pin count on the Pins tab once there is a pin, and nothing with none", () => {
    expect(tabCount("pins", { logRows: 5000, changed: 4, pins: 0, sandboxOn: false })).toBeUndefined();
    expect(tabCount("pins", { logRows: 5000, changed: 4, pins: 1, sandboxOn: false })).toBe("1");
    expect(tabCount("pins", { logRows: 5000, changed: 4, pins: 3, sandboxOn: false })).toBe("3");
    expect(tabCount("pins", { logRows: 5000, changed: 4, pins: 1200, sandboxOn: false })).toBe("1,200");
  });

  it("is `on` on the Sandbox tab while a sandbox is active, and nothing while it is off or on any other tab", () => {
    expect(tabCount("sandbox", { logRows: 5000, changed: 4, pins: 3, sandboxOn: true })).toBe("on");
    expect(tabCount("sandbox", { logRows: 5000, changed: 4, pins: 3, sandboxOn: false })).toBeUndefined();
    for (const tab of TAB_ORDER.filter((candidate) => candidate !== "sandbox")) {
      expect(tabCount(tab, { logRows: 5000, changed: undefined, pins: 0, sandboxOn: true })).not.toBe("on");
    }
  });
});
