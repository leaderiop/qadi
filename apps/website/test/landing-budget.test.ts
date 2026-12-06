import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANDING_BUDGET, ceilingOf } from "../src/data/landing-budget.js";
import { pageSections } from "../src/data/landing-content.js";

describe("the page-length ceiling (LAND-03)", () => {
  it("is 80 percent of the figure rounded down to 500 px", () => {
    expect(ceilingOf(8146)).toBe(6500);
    expect(ceilingOf(14139)).toBe(11000);
  });

  it("steps at the rounding boundary, 8,125 px", () => {
    expect(ceilingOf(8125)).toBe(6500);
    expect(ceilingOf(8124)).toBe(6000);
  });

  it("is derived from the recorded figures and never typed", () => {
    expect(LANDING_BUDGET.ceilings.desktop).toBe(ceilingOf(LANDING_BUDGET.measured.desktop.scrollHeight));
    expect(LANDING_BUDGET.ceilings.mobile).toBe(ceilingOf(LANDING_BUDGET.measured.mobile.scrollHeight));
  });

  it("records the date and the condition it was measured in", () => {
    expect(LANDING_BUDGET.measured.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(LANDING_BUDGET.measured.condition).toContain("stubbed");
  });
});

describe("the structure budget (LAND-03)", () => {
  it("reads its section ids from pageSections, in order", () => {
    expect(LANDING_BUDGET.sectionIds).toEqual(pageSections.map(({ id }) => id));
  });

  it("allows nine sections and two named animated regions", () => {
    expect(LANDING_BUDGET.maxSections).toBe(9);
    expect(LANDING_BUDGET.maxRegions).toBe(2);
    expect(LANDING_BUDGET.regions).toEqual(["hero-walkthrough", "arch-scenarios"]);
  });

  it("is imported by nothing the landing loads", () => {
    for (const path of ["../src/scripts/landing.js", "../src/data/landing-content.js", "../src/pages/index.astro"]) {
      expect(readFileSync(new URL(path, import.meta.url), "utf8")).not.toContain("landing-budget");
    }
  });
});
