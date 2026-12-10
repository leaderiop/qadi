/**
 * What the island's stylesheet declares for the port-fault list and the strip's faults item (ADR-QD-248, UI-SPEC "The fault
 * list"): one line per port at a container of 560px or more, the port name on a line of its own below it with the segment
 * wrapping between buttons and never inside one, a 192px port column built from a spacing token, and a 24px reset button.
 *
 * Read from the shipped text, not a computed style, as `AccessStyles.test.ts` does.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";

const rule = (selector: string, container?: string) => declarationsOf(ISLAND_CSS, selector, container === undefined ? {} : { container });

describe("a fault row at a container of 560px or more", () => {
  it("is one wrapping flex line with the digits aligned, spaced by a token", () => {
    const row = rule(".qd-fault-row");
    expect([row.get("display"), row.get("flex-wrap"), row.get("align-items")]).toEqual(["flex", "wrap", "center"]);
    expect(row.get("gap")).toBe("var(--qd-space-sm)");
    expect(row.get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("gives the port name a 192px column built from the 48px token, which does not grow or shrink", () => {
    expect(rule(".qd-fault-port").get("flex")).toBe("0 0 calc(var(--qd-space-3xl) * 4)");
  });

  it("lets the description take the rest of the line and wrap from 16 characters", () => {
    const description = rule(".qd-fault-description");
    expect([description.get("flex"), description.get("min-width"), description.get("overflow-wrap")]).toEqual(["1 1 16ch", "0", "anywhere"]);
  });

  it("keeps the segment wrapping between buttons and never inside one", () => {
    const segment = rule(".qd-fault-segment");
    expect([segment.get("display"), segment.get("flex-wrap"), segment.get("gap")]).toEqual(["inline-flex", "wrap", "var(--qd-space-xs)"]);
    expect(rule(".qd-fault-segment .qd-button").get("white-space")).toBe("nowrap");
  });

  it("states the Slow-under-Live line on a line of its own under the row", () => {
    expect(rule(".qd-fault-live").get("flex")).toBe("1 1 100%");
  });
});

describe("a fault row below 560px", () => {
  it("puts the port name on its own line, and changes nothing else about the row", () => {
    expect(rule(".qd-fault-port", "(width < 560px)").get("flex-basis")).toBe("100%");
    for (const selector of [".qd-fault-row", ".qd-fault-segment", ".qd-fault-description", ".qd-fault-live"]) {
      expect(rule(selector, "(width < 560px)").size).toBe(0);
    }
  });

  it("makes the row's port column full width only below that container, so at 560px the row is one line", () => {
    expect(rule(".qd-fault-port").get("flex")).not.toContain("100%");
    expect(rule(".qd-fault-port", "(width < 560px)").get("flex-basis")).toBe("100%");
  });
});

describe("the strip's faults item", () => {
  it("keeps its digits aligned", () => {
    expect(rule(".qd-strip-item--faults").get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("holds Reset faults at the 24px strip height, with the small padding, so the strip does not grow", () => {
    const action = rule(".qd-strip-action");
    expect(action.get("min-height")).toBe("var(--qd-space-xl)");
    expect(action.get("padding")).toBe("0 var(--qd-space-sm)");
  });
});

describe("every gap and padding of the fault rules is a spacing token", () => {
  it("reads var(--qd-space-*) and no pixel literal", () => {
    for (const selector of [".qd-fault-row", ".qd-fault-segment", ".qd-fault-duration"]) {
      expect(rule(selector).get("gap")).toMatch(/^var\(--qd-space-(xs|sm|md|lg)\)$/);
    }
    expect(rule(".qd-faults p").get("margin")).toBe("0 0 var(--qd-space-sm)");
  });
});
