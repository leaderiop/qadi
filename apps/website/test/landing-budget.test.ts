import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANDING_BUDGET, ceilingOf } from "../src/data/landing-budget.js";
import { pageSections } from "../src/data/landing-content.js";

describe("the page-length ceiling (LAND-03)", () => {
  it("is the figure plus 3 percent, rounded up to 50 px", () => {
    expect(ceilingOf(7420)).toBe(7650);
    expect(ceilingOf(12791)).toBe(13200);
  });

  it("steps at the rounding boundary: 7,282 px plus 3 percent is 7,500.46, which rounds up to 7,550", () => {
    expect(ceilingOf(7281)).toBe(7500);
    expect(ceilingOf(7282)).toBe(7550);
  });

  it("never gives a ceiling under the figure it came from", () => {
    for (const height of [1, 49, 50, 7420, 12791, 14139]) expect(ceilingOf(height)).toBeGreaterThan(height);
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

describe("the self-hosted record (SUX-03)", () => {
  const { selfHosted } = LANDING_BUDGET;

  it("records its date and says the faces are self-hosted", () => {
    expect(selfHosted.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(selfHosted.condition).toContain("self-hosted");
  });

  it("names the three engines, each with a desktop and a mobile figure at the ceilings' viewports", () => {
    expect(Object.keys(selfHosted.engines)).toEqual(["chromium", "firefox", "webkit"]);
    for (const engine of Object.values(selfHosted.engines)) {
      expect([engine.desktop.width, engine.desktop.height]).toEqual([1440, 900]);
      expect([engine.mobile.width, engine.mobile.height]).toEqual([390, 844]);
    }
  });

  it("keeps every figure at least 100 px under its ceiling, so a re-measure that eats the margin is a visible change", () => {
    for (const [name, engine] of Object.entries(selfHosted.engines)) {
      expect(engine.desktop.scrollHeight, `${name} desktop`).toBeLessThanOrEqual(LANDING_BUDGET.ceilings.desktop - 100);
      expect(engine.mobile.scrollHeight, `${name} mobile`).toBeLessThanOrEqual(LANDING_BUDGET.ceilings.mobile - 100);
    }
  });

  it("leaves the ceilings to the stubbed record, and the stubbed record to say so", () => {
    expect(LANDING_BUDGET.measured.condition).toContain("stubbed");
    expect(LANDING_BUDGET.measured.condition).toContain("self-hosted record");
  });
});

describe("the rebased ceilings are never raised (D-02b)", () => {
  it("stay under the pre-restructure heights, so the landing is never longer than it was", () => {
    expect(LANDING_BUDGET.ceilings.desktop).toBeLessThan(8146);
    expect(LANDING_BUDGET.ceilings.mobile).toBeLessThan(14139);
  });

  it("stay at or under the rebased figures the owner approved", () => {
    expect(LANDING_BUDGET.ceilings.desktop).toBeLessThanOrEqual(7650);
    expect(LANDING_BUDGET.ceilings.mobile).toBeLessThanOrEqual(13200);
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
