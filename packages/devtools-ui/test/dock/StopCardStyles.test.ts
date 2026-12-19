import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";

const rule = (selector: string): ReadonlyMap<string, string> => declarationsOf(ISLAND_CSS, selector);

describe("the stop card's rules (DVISL-05, ADR-QD-242)", () => {
  it("draws the one 2 px accent ring, offset 2 px, on :focus-visible and on the programmatic-focus attribute", () => {
    for (const selector of [":focus-visible", "[data-programmatic-focus]"]) {
      expect(rule(selector).get("outline"), selector).toBe("2px solid var(--qd-accent)");
      expect(rule(selector).get("outline-offset"), selector).toBe("2px");
    }
  });

  it("wraps the reason anywhere and keeps its line breaks", () => {
    expect(rule(".qd-stop-reason").get("overflow-wrap")).toBe("anywhere");
    expect(rule(".qd-stop-reason").get("white-space")).toBe("pre-wrap");
  });

  it("scrolls a long reason inside its block rather than growing the card", () => {
    expect(rule(".qd-stop-reason").get("max-height")).toBe("96px");
    expect(rule(".qd-stop-reason").get("overflow")).toBe("auto");
  });
});
