/**
 * The dock's own words (DVEXP-05, DVEXP-06, DVEXP-07, ADR-QD-246).
 *
 * The island's tests pin what the panels paint; these pin the sentences that are built from a value, so a plural,
 * a first line or a disclosure's two states cannot drift where only a CLI or an MCP server would read them.
 */
import { describe, expect, it } from "vitest";
import { dockText } from "../../src/model/DockText.ts";

describe("the dock's own words are built from the values they are given", () => {
  it("a pause says how many components fell back, in the singular for one and with a thousands separator above it", () => {
    expect(dockText.page.paused("12:00:00.000", 0)).toBe("Page paused at 12:00:00.000.");
    expect(dockText.page.paused("12:00:00.000", 1)).toBe(
      "Page paused at 12:00:00.000; 1 component could not be shown as it was.",
    );
    expect(dockText.page.fallback(1200)).toBe("1,200 components could not be shown as they were");
  });

  it("a failed pause keeps only the first line of its reason", () => {
    expect(dockText.page.failed("the page moved\n  at somewhere")).toBe("The page could not be paused: the page moved.");
  });

  it("a changed question's disclosure names what its button will do", () => {
    expect(dockText.changes.disclosure(false)).toBe("Show both explanations");
    expect(dockText.changes.disclosure(true)).toBe("Hide both explanations");
    expect(dockText.changes.openInInspector("B")).toBe("Open B in inspector");
    expect(dockText.changes.at("A")).toBe("At A");
  });

  it("the marked card names its row and evaluation, and the mark button names what it does to point A", () => {
    expect(dockText.changes.marked("alice · read · doc", "e1").body).toBe("Point A is alice · read · doc, evaluation e1.");
    expect(dockText.points.markLabel(true)).toBe("Clear point A");
    expect(dockText.points.markLabel(false)).toBe("Mark as point A");
  });

  it("a record with no encoding says why, and the trace columns keep traceText's row order", () => {
    expect(dockText.rawJson.notEncodable("a cycle")).toBe("This record cannot be encoded: a cycle.");
    expect(dockText.trace.columns).toEqual(["step", "starts", "takes", "outcome"]);
  });
});
