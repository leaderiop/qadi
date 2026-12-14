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

describe("the phase-128 review's styling fixes (128-UI-REVIEW, ledger L-07, L-10, L-13, L-16, L-123)", () => {
  it("a tab and a log row answer the pointer: the tab takes the text ink, the row the raised fill, under every row state (L-07)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-tab:hover").get("color")).toBe("var(--qd-text)");
    expect(declarationsOf(ISLAND_CSS, ":where(.qd-row--body):hover").get("background")).toBe("var(--qd-raised)");
    // Zero-specificity row class, declared before the state rules: a continuing, differing or selected row keeps its own fill.
    const at = (selector: string): number => ISLAND_CSS.indexOf(`${selector} {`);
    for (const state of [".qd-row--continues", ".qd-row--differs", ".qd-row--selected"]) {
      expect(at(":where(.qd-row--body):hover"), `${state} is declared after the hover`).toBeLessThan(at(state));
    }
    expect(at(".qd-row--even")).toBeLessThan(at(":where(.qd-row--body):hover"));
  });

  it("the selected rail policy carries the accent bar the selected row and the picked guard carry (L-10)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-rail-item--selected").get("box-shadow")).toBe("inset 3px 0 0 var(--qd-accent)");
  });

  it("the Heading-size count and the Log's counts line keep their digits in columns (L-13)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-count").get("font-variant-numeric")).toBe("tabular-nums");
    expect(declarationsOf(ISLAND_CSS, ".qd-log-counts").get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("a chip's remove button is at least 24 px each way, WCAG 2.5.8's target (L-16)", () => {
    const remove = declarationsOf(ISLAND_CSS, ".qd-chip-remove");
    expect(remove.get("min-height")).toBe("var(--qd-space-xl)");
    expect(remove.get("min-width")).toBe("var(--qd-space-xl)");
  });

  it("the pair column starts a step after the right-aligned ms column, so MS and PAIR never read as one word (L-123)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-col-pair").get("padding-left")).toBe("var(--qd-space-sm)");
  });
});
