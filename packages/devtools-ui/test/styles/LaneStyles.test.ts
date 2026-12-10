/**
 * The sandbox lane's rules as `ISLAND_CSS` ships them (ADR-QD-248, BEH-QD-1035, INV-QD-477): the `SANDBOX` tag in the muted treatment, and the
 * popover note, the lane caption and the inspector's origin line spaced from the island's existing scale.
 */
import { assert, describe, it } from "@effect/vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";

const rule = (selector: string) => declarationsOf(ISLAND_CSS, selector);

describe("the lane's rules", () => {
  it("draws the SANDBOX tag with the muted treatment the other state tags take, and keeps no ink of its own for it", () => {
    assert.strictEqual(rule(".qd-tag--muted").get("color"), "var(--qd-muted)");
    assert.strictEqual(declarationsOf(ISLAND_CSS, ".qd-tag--sandbox").size, 0);
  });

  it("spaces the popover note, the lane caption and the origin line from the island's own space scale, with no colour or size of their own", () => {
    for (const selector of [".qd-popover-note", ".qd-lane-caption", ".qd-insp-origin"]) {
      const declared = rule(selector);
      assert.match(declared.get("margin") ?? declared.get("margin-bottom") ?? "", /var\(--qd-space-xs\)/, selector);
      for (const property of ["color", "font-size", "font-weight"]) assert.strictEqual(declared.get(property), undefined, `${selector} ${property}`);
    }
  });

  it("lets the origin line break and be selected, so a long fault list wraps and the line can be copied", () => {
    const origin = rule(".qd-insp-origin");
    assert.strictEqual(origin.get("overflow-wrap"), "anywhere");
    assert.strictEqual(origin.get("user-select"), "text");
  });
});
