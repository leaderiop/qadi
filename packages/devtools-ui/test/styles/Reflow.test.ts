/**
 * Both tablists show that they scroll, and nothing hides the platform scrollbar (BEH-QD-1078, R5).
 *
 * Read from the stylesheet text, as `UiReviewFixes.test.ts` does: the computed gradients in a real browser are the plain
 * page's `journeys/narrow.spec.ts`.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf, rulesOf } from "./cssRule.ts";

/** The five layers, top first: the two scrolling covers, the two fixed shades, over the tablist's own fill. */
const CUE: ReadonlyArray<readonly [string, string]> = [
  ["background", "var(--qd-raised)"],
  [
    "background-image",
    "linear-gradient(to right, var(--qd-raised), var(--qd-raised)), linear-gradient(to right, var(--qd-raised), var(--qd-raised)), linear-gradient(to right, var(--qd-border-strong), transparent), linear-gradient(to left, var(--qd-border-strong), transparent)",
  ],
  ["background-position", "left, right, left, right"],
  ["background-size", "var(--qd-space-xl) 100%, var(--qd-space-xl) 100%, var(--qd-space-md) 100%, var(--qd-space-md) 100%"],
  ["background-repeat", "no-repeat"],
  ["background-attachment", "local, local, scroll, scroll"],
];

describe("the tablists' overflow cue (BEH-QD-1078)", () => {
  it.each([".qd-tablist", ".qd-subtabs"])("%s scrolls sideways under the five-layer edge shade", (selector) => {
    const rule = declarationsOf(ISLAND_CSS, selector);
    expect(rule.get("overflow-x")).toBe("auto");
    expect([...rule].filter(([name]) => name.startsWith("background"))).toEqual(CUE);
    // The longhands follow the shorthand, so the shorthand's reset of them never wins.
    const names = [...rule.keys()];
    expect(names.indexOf("background")).toBeLessThan(names.indexOf("background-image"));
  });

  it("a narrow dock scrolls its body to a Log grid at least a header and four rows tall, never drawn 0 px tall", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-grid-wrap").get("min-height")).toBe("calc(var(--qd-space-3xl) * 3)");
  });

  it.each([".qd-dock-body", ".qd-inspector", ".qd-pins"])(
    "R4: %s, whose edge cut a focused control's ring in J-NARROW, leaves the ring room (scroll-padding)",
    (selector) => {
      expect(declarationsOf(ISLAND_CSS, selector).get("scroll-padding")).toBe("var(--qd-space-xs)");
    },
  );

  it("a filter segment wraps its buttons inside a 280 px dock instead of passing its edge (R1)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-segment").get("flex-wrap")).toBe("wrap");
  });

  it("below a 400 px container a panel's padding steps down to sm, so the matrix shows its row header and one whole column (R2)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-panel", { container: "(width < 400px)" }).get("padding")).toBe("var(--qd-space-sm)");
    expect(declarationsOf(ISLAND_CSS, ".qd-panel").get("padding")).toBe("var(--qd-space-lg)");
  });

  it("no rule hides the platform scrollbar, which is the cue in forced colours", () => {
    const hiding = rulesOf(ISLAND_CSS).filter(
      (rule) => rule.selector.includes("::-webkit-scrollbar") || rule.declarations.get("scrollbar-width") === "none",
    );
    expect(hiding.map((rule) => rule.selector)).toEqual([]);
    expect(ISLAND_CSS).not.toContain("::-webkit-scrollbar");
    expect(ISLAND_CSS).not.toMatch(/scrollbar-width:\s*none/);
  });
});
