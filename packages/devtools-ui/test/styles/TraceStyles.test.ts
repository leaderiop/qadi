/**
 * What the island's stylesheet declares for the trace table's two numeric cells: `starts` and `takes` stay on one line,
 * so a duration never breaks between its number and its unit (ADR-QD-248).
 *
 * Read from the shipped text, not a computed style, as `AccessStyles.test.ts` does.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";

describe("the trace table's time cells", () => {
  it("keep a duration on one line", () => {
    // `starts` and `takes`, the second and third columns.
    for (const column of [2, 3]) {
      expect(declarationsOf(ISLAND_CSS, `.qd-trace-table :is(th, td):nth-child(${String(column)})`).get("white-space")).toBe("nowrap");
    }
  });
});
