/**
 * What the island's stylesheet declares for the Access tab's Matrix view (ADR-QD-248, UI-SPEC "Access" layout).
 *
 * Read from the shipped text, not a computed style: the toolbar's groups never break inside, the question line is the one
 * flexible item and shortens with an ellipsis, narrow docks let it wrap, the run row and the head keep digits aligned, and
 * every gap is a spacing token.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";

const rule = (selector: string, container?: string) => declarationsOf(ISLAND_CSS, selector, container === undefined ? {} : { container });

describe("the Access tab's stylesheet rows", () => {
  it("lays the regions out in a column and the toolbar in a wrapping row", () => {
    expect(rule(".qd-access").get("display")).toBe("flex");
    expect(rule(".qd-access").get("flex-direction")).toBe("column");
    expect(rule(".qd-access-toolbar").get("flex-wrap")).toBe("wrap");
  });

  it("keeps each toolbar group inline-flex and unbroken, so the toolbar wraps by group and never inside one", () => {
    const group = rule(".qd-access-group");
    expect([group.get("display"), group.get("white-space")]).toEqual(["inline-flex", "nowrap"]);
  });

  it("makes the question line the one flexible item, shortened with an ellipsis and wrapping below 560px", () => {
    expect(rule(".qd-access-question").get("flex")).toBe("1 1 0");
    expect(rule(".qd-access-question").get("min-width")).toBe("8ch");
    const line = rule(".qd-access-line");
    expect([line.get("overflow"), line.get("text-overflow"), line.get("white-space")]).toEqual(["hidden", "ellipsis", "nowrap"]);
    expect(rule(".qd-access-line", "(width < 560px)").get("white-space")).toBe("normal");
    for (const other of [".qd-access-group", ".qd-access-run", ".qd-matrix-head", ".qd-access-toolbar"]) {
      expect(rule(other).get("flex")).toBeUndefined();
    }
  });

  it("lets a field and its select shrink to the row, so a long option never widens the dock body", () => {
    const field = rule(".qd-access-field");
    expect([field.get("min-width"), field.get("max-width")]).toEqual(["0", "100%"]);
    expect(rule(".qd-access-field > .qd-input").get("min-width")).toBe("0");
  });

  it("aligns the run row's and the head's digits and lets the plan sentence take the row's width", () => {
    expect(rule(".qd-access-run").get("font-variant-numeric")).toBe("tabular-nums");
    expect(rule(".qd-matrix-head").get("font-variant-numeric")).toBe("tabular-nums");
    expect(rule(".qd-access-plan").get("flex")).toBe("1 1 32ch");
  });

  it("spaces every Access region by a spacing token, and by nothing else", () => {
    for (const selector of [".qd-access", ".qd-access-toolbar", ".qd-access-group", ".qd-access-question", ".qd-access-run", ".qd-matrix-head", ".qd-matrix-result"]) {
      expect(rule(selector).get("gap")).toMatch(/^var\(--qd-space-(xs|sm|md|lg)\)$/);
    }
  });

  it("makes the grid box the one scroller, with the header row and the row-header column sticky and the scroll paddings that keep a focused cell clear of both", () => {
    expect(rule(".qd-matrix-scroll").get("overflow")).toBe("auto");
    expect(rule(".qd-matrix-grid thead th").get("position")).toBe("sticky");
    expect(rule(".qd-matrix-grid thead th").get("top")).toBe("0");
    expect(rule(".qd-matrix-rowhead").get("position")).toBe("sticky");
    expect(rule(".qd-matrix-rowhead").get("left")).toBe("0");
    // The corner's selector is as specific as the header row's, so its `left` and `z-index` win the cascade (UI review item 2).
    const corner = ".qd-matrix-grid thead th.qd-matrix-corner";
    expect(rule(corner).get("left")).toBe("0");
    // The corner sits above the header row and the row headers, which sit above the cells.
    expect(Number(rule(corner).get("z-index"))).toBeGreaterThan(Number(rule(".qd-matrix-rowhead").get("z-index")));
    expect(rule(".qd-matrix-scroll").get("scroll-padding-top")).toBe("28px");
    expect(rule(".qd-matrix-grid thead th").get("height")).toBe("28px");
    expect(rule(".qd-matrix-scroll").get("scroll-padding-left")).toBe("calc(var(--qd-space-3xl) * 5)");
    expect(rule(".qd-matrix-rowhead").get("max-width")).toBe("calc(var(--qd-space-3xl) * 5)");
  });

  it("keeps the row header at least 144px wide and breaks only at a word's end before it breaks inside one (UI review item 1)", () => {
    expect(rule(".qd-matrix-rowhead").get("min-width")).toBe("calc(var(--qd-space-3xl) * 3)");
    expect(rule(".qd-matrix-rowhead").get("overflow-wrap")).toBe("break-word");
  });

  it("selects an open who-can row with the matrix cell's bar, and a selected matrix cell with a system-colour bar in forced colours (UI review items 5 and 8)", () => {
    expect(rule(".qd-whocan-row--selected").get("background")).toBe("var(--qd-select)");
    expect(rule(".qd-whocan-row--selected").get("box-shadow")).toBe("inset 3px 0 0 var(--qd-accent)");
    expect(declarationsOf(ISLAND_CSS, ".qd-matrix-cell--selected", { media: "(forced-colors: active)" }).get("border-left")).toBe("3px solid Highlight");
  });

  it("sets the counts the banner, the sandbox detail, the directory sentence and the lane count carry in tabular figures (UI review item 4)", () => {
    for (const selector of [".qd-banner", ".qd-sandbox-detail", ".qd-access-directory-sentence", ".qd-lane-count"]) {
      expect(rule(selector).get("font-variant-numeric")).toBe("tabular-nums");
    }
  });

  it("narrows the row-header column and its scroll padding together below a 400px container", () => {
    expect(rule(".qd-matrix-scroll", "(width < 400px)").get("scroll-padding-left")).toBe("calc(var(--qd-space-3xl) * 3)");
    expect(rule(".qd-matrix-rowhead", "(width < 400px)").get("max-width")).toBe("calc(var(--qd-space-3xl) * 3)");
    expect(rule(".qd-matrix-rowhead", "(width < 400px)").get("min-width")).toBe("calc(var(--qd-space-3xl) * 3)");
  });

  it("puts the detail pane beside the grid at 720px and wider and under it below, and lets the pane scroll alone", () => {
    expect(rule(".qd-matrix-body").get("display")).toBe("flex");
    expect(rule(".qd-matrix-body").get("flex-direction")).toBe("column");
    expect(rule(".qd-matrix-body", "(width >= 720px)").get("display")).toBe("grid");
    expect(rule(".qd-matrix-body", "(width >= 720px)").get("grid-template-columns")).toBe("minmax(0, 1fr) calc(var(--qd-space-3xl) * 8)");
    expect(rule(".qd-matrix-pane").get("overflow")).toBe("auto");
  });

  it("keeps a cell's verdict out of its fill: the selected cell is the only one filled, with the select colour and the accent bar", () => {
    expect(rule(".qd-matrix-cell").get("background")).toBeUndefined();
    expect(rule(".qd-matrix-cell--selected").get("background")).toBe("var(--qd-select)");
    expect(rule(".qd-matrix-cell--selected").get("box-shadow")).toBe("inset 3px 0 0 var(--qd-accent)");
    expect(rule(".qd-matrix-mark").get("white-space")).toBe("nowrap");
  });

  it("spaces the grid and its pane by spacing tokens", () => {
    for (const selector of [".qd-matrix-axes", ".qd-matrix-body", ".qd-matrix-pane"]) {
      expect(rule(selector).get("gap")).toMatch(/^var\(--qd-space-(xs|sm|md|lg)\)$/);
    }
    expect(rule(".qd-matrix-cell").get("padding")).toBe("var(--qd-space-xs) var(--qd-space-sm)");
  });

  it("lays the Who can view out as a column, with the limits panel raised and each row a wrapping card", () => {
    expect(rule(".qd-whocan").get("display")).toBe("flex");
    expect(rule(".qd-whocan").get("flex-direction")).toBe("column");
    expect(rule(".qd-whocan").get("gap")).toBe("var(--qd-space-lg)");
    expect(rule(".qd-whocan-limits").get("background")).toBe("var(--qd-raised)");
    const line = rule(".qd-whocan-line");
    expect([line.get("display"), line.get("flex-wrap")]).toEqual(["flex", "wrap"]);
    expect(rule(".qd-whocan-sentence").get("overflow-wrap")).toBe("anywhere");
    expect(rule(".qd-whocan-sentence").get("min-width")).toBe("0");
    for (const selector of [".qd-whocan-line", ".qd-whocan-list", ".qd-whocan-body"]) {
      expect(rule(selector).get("gap") ?? "var(--qd-space-sm)").toMatch(/^var\(--qd-space-(xs|sm|md|lg)\)$/);
    }
  });
});
