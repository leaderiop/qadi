/**
 * The treatments the phase's UI review found off-contract, pinned as the shipped stylesheet states them (UI-SPEC).
 *
 * Read from the stylesheet text, as `Stylesheet.test.ts` does: a computed value in a real browser is the e2e's.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";

describe("the stylesheet's new rules follow the UI contract", () => {
  it("the jump control sits a spacing step from the corner, not a literal 16px", () => {
    const jump = declarationsOf(ISLAND_CSS, ".qd-jump");
    expect(jump.get("right")).toBe("var(--qd-space-lg)");
    expect(jump.get("bottom")).toBe("var(--qd-space-lg)");
  });

  it("a point tag is outlined in the strong border with no fill, so it keeps its box on a selected row", () => {
    const point = declarationsOf(ISLAND_CSS, ".qd-point");
    expect(point.get("background")).toBe("transparent");
    expect(point.get("border-color")).toBe("var(--qd-border-strong)");
    expect(point.get("color")).toBe("var(--qd-text)");
  });

  it("the muted tag reads in the muted ink inside the strong outline", () => {
    const tag = declarationsOf(ISLAND_CSS, ".qd-tag--muted");
    expect(tag.get("color")).toBe("var(--qd-muted)");
    expect(tag.get("border-color")).toBe("var(--qd-border-strong)");
  });

  it("the trace arrows' glyphs are offset by a spacing step, with no literal pixel", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-trace-arrow--call::after").get("top")).toBe("calc(-1 * var(--qd-space-sm))");
    expect(declarationsOf(ISLAND_CSS, ".qd-trace-arrow--answered::before").get("top")).toBe("calc(-1 * var(--qd-space-sm))");
  });
});
