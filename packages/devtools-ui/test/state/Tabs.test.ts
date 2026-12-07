import type { TabId } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { TAB_LABELS, TAB_ORDER, logTabCount, tabCount, tabKey } from "../../src/state/Tabs.ts";

describe("TAB_ORDER and TAB_LABELS (DVISL-04, ADR-QD-242)", () => {
  it("lists the eight tabs, Changes third", () => {
    expect(TAB_ORDER).toEqual(["log", "inspector", "changes", "policies", "roles", "services", "simulator", "questions"]);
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
      questions: "Guards",
    });
  });
});

describe("tabKey (DVISL-04)", () => {
  it("moves to the next tab on ArrowRight and the previous on ArrowLeft", () => {
    expect(tabKey("ArrowRight", "log")).toBe("inspector");
    expect(tabKey("ArrowRight", "inspector")).toBe("changes");
    expect(tabKey("ArrowRight", "changes")).toBe("policies");
    expect(tabKey("ArrowRight", "simulator")).toBe("questions");
    expect(tabKey("ArrowLeft", "inspector")).toBe("log");
    expect(tabKey("ArrowLeft", "questions")).toBe("simulator");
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
    expect(tabCount("log", { logRows: 5000, changed: undefined })).toBe("5,000");
    expect(tabCount("log", { logRows: 0, changed: 4 })).toBe("0");
    expect(tabCount("changes", { logRows: 5000, changed: 4 })).toBe("4");
    expect(tabCount("changes", { logRows: 5000, changed: 0 })).toBe("0");
    expect(tabCount("changes", { logRows: 5000, changed: 1234 })).toBe("1,234");
    expect(tabCount("changes", { logRows: 5000, changed: undefined })).toBeUndefined();
    for (const tab of TAB_ORDER.filter((candidate) => candidate !== "log" && candidate !== "changes")) {
      expect(tabCount(tab, { logRows: 5000, changed: 4 })).toBeUndefined();
    }
  });
});
