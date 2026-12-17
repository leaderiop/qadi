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

  it.each([".qd-dock-body", ".qd-inspector", ".qd-pins", ".qd-panel", ".qd-changes", ".qd-explorer-main", ".qd-sim", ".qd-subpanel"])(
    "R4: %s, whose edge cut a focused control's ring in a journey, leaves the ring room (scroll-padding)",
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

  it("only the panel scrolls: the toolbar and the strip stay above it, and it keeps a floor so a short dock scrolls its body (L-120)", () => {
    const panel = declarationsOf(ISLAND_CSS, ".qd-panel");
    expect([panel.get("overflow-x"), panel.get("overflow-y")]).toEqual(["hidden", "auto"]);
    expect(panel.get("min-height")).toBe("calc(var(--qd-space-3xl) * 3)");
  });

  it("the Changes and Pins scrollers leave a ring's room at their edges, Changes' top-right Clear points before any scroll included (L-101)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-changes").get("padding")).toBe("var(--qd-space-xs)");
    // The Pins scroller's cards start at its left edge, so it takes the ring's room at the sides and the end.
    expect(declarationsOf(ISLAND_CSS, ".qd-pins").get("padding")).toBe("0 var(--qd-space-xs) var(--qd-space-xs)");
  });

  it("the Inspector's sub-view panel scrolls in a box of its own, and the focusable blocks inside it are bounded (L-100)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-inspector").get("display")).toBe("flex");
    const sub = declarationsOf(ISLAND_CSS, ".qd-subpanel");
    expect([sub.get("flex"), sub.get("overflow-x"), sub.get("overflow-y")]).toEqual(["1 1 0", "hidden", "auto"]);
    expect(sub.get("min-height")).toBe("calc(var(--qd-space-3xl) * 2 + var(--qd-space-xl))");
    // A scroll container's automatic minimum is 0, so the sub-tablist would shrink away in the column without this.
    expect(declarationsOf(ISLAND_CSS, ".qd-inspector > .qd-subtabs").get("flex-shrink")).toBe("0");
    for (const block of [".qd-trace-sequence", ".qd-raw-json"]) {
      expect(declarationsOf(ISLAND_CSS, block).get("max-height"), block).toBe("calc(var(--qd-space-3xl) * 2)");
    }
    expect(declarationsOf(ISLAND_CSS, ".qd-trace-sequence").get("overflow-y")).toBe("auto");
  });
});
