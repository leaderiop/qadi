/**
 * Both tablists show that they scroll, and nothing hides the platform scrollbar (BEH-QD-1078, R5).
 *
 * Read from the stylesheet text, as `UiReviewFixes.test.ts` does: the computed gradients in a real browser are the plain
 * page's `journeys/narrow.spec.ts`.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf, rulesOf } from "./cssRule.ts";

/** The five layers, top first: the two scrolling covers, the two fixed shades, the tablist's own fill. */
const CUE = [
  "linear-gradient(to right, var(--qd-raised), var(--qd-raised)) left / var(--qd-space-xl) 100% no-repeat local",
  "linear-gradient(to right, var(--qd-raised), var(--qd-raised)) right / var(--qd-space-xl) 100% no-repeat local",
  "linear-gradient(to right, var(--qd-border-strong), transparent) left / var(--qd-space-md) 100% no-repeat scroll",
  "linear-gradient(to left, var(--qd-border-strong), transparent) right / var(--qd-space-md) 100% no-repeat scroll",
  "var(--qd-raised)",
].join(", ");

describe("the tablists' overflow cue (BEH-QD-1078)", () => {
  it.each([".qd-tablist", ".qd-subtabs"])("%s scrolls sideways under the five-layer edge shade", (selector) => {
    const rule = declarationsOf(ISLAND_CSS, selector);
    expect(rule.get("overflow-x")).toBe("auto");
    expect(rule.get("background")).toBe(CUE);
    expect(rule.has("background-color"), "no later fill paints over the layers").toBe(false);
  });

  it("a narrow dock scrolls its body to a Log grid at least a header and four rows tall, never drawn 0 px tall", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-grid-wrap").get("min-height")).toBe("calc(var(--qd-space-3xl) * 3)");
  });

  it("R4: a scroller whose edge cut a focused control's ring leaves the ring room (scroll-padding)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-dock-body").get("scroll-padding")).toBe("var(--qd-space-xs)");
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
