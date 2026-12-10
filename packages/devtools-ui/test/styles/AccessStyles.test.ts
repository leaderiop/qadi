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
});
