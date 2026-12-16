/**
 * The words the dock's panels used to spell in place (INV-QD-478, ADR-QD-246 f, ADR-QD-248 section i.).
 *
 * The island's tests pin what each panel paints; these pin the sentences built from a value, so a plural, a joined
 * clause or an absent part cannot drift where only a CLI or an MCP server would read them.
 */
import { describe, expect, it } from "vitest";
import { dockText } from "../../src/model/DockText.ts";

const { panels } = dockText;

describe("the panels' words are built from the values they are given", () => {
  it("the pill's name names its counts, adds the drop short form only when there is one, and ends with the toggle hint", () => {
    const parts = { allowed: "1", denied: "2", failed: "3", hint: "Ctrl+Shift+D" };
    expect(panels.shell.pillName({ ...parts, dropped: undefined })).toBe(
      "Qadi devtools: 1 allowed, 2 denied, 3 failed. Open with Ctrl+Shift+D.",
    );
    expect(panels.shell.pillName({ ...parts, dropped: "dropped: unknown" })).toBe(
      "Qadi devtools: 1 allowed, 2 denied, 3 failed, dropped: unknown. Open with Ctrl+Shift+D.",
    );
  });

  it("an obligation outcome's question names its subject and only the parts it holds", () => {
    expect(panels.inspector.orphanQuestion({ subjectId: "u1", action: undefined, resourceId: undefined })).toBe("for subject u1");
    expect(panels.inspector.orphanQuestion({ subjectId: "u1", action: "read", resourceId: "doc-1" })).toBe(
      "for subject u1, action read, resource doc-1",
    );
  });

  it("a policy node reads its effect in lower case and lists the fields it exposes", () => {
    expect(panels.tree.when("Allow")).toBe("allow when");
    expect(panels.tree.exposing(["id", "title"])).toBe("exposing only id, title");
  });

  it("the counts, the depth and the jump button say their numbers", () => {
    expect(panels.roles.counts(3, 2)).toBe("3 own · 2 inherited");
    expect(panels.roles.own(4)).toBe("4 own");
    expect(panels.explorer.depth(3, 5)).toBe("depth 3 of 5");
    expect(panels.log.jumpToLatest(12)).toBe("Jump to latest · 12 new");
    expect(panels.log.point("A")).toBe("point A, ");
  });

  it("a sentence that holds markup is its segments, which the panel puts around its element", () => {
    const { lead, code, tail } = panels.explorer.empty;
    expect(`${lead} ${code} ${tail}`).toBe(
      "No policies to show. This rail lists what the log has seen, so it fills as decisions arrive — pass a catalogue to name policies that have not run yet.",
    );
    expect(panels.whatIf.columns).toEqual(["edit", "verdict", "what changed"]);
  });
  it("the obligation sentences, the flags and the diagnostics note keep the words the panels painted", () => {
    expect(panels.inspector.obligationReported("Discharged")).toBe(
      "Gate outcome: Discharged. Per-duty state is not observable — a handler receives the whole set and reports once.",
    );
    expect(panels.inspector.obligationUnreported).toMatch(/^Outcome not yet reported\. An undischarged binding duty/);
    expect(panels.questions.notKeyable).toEqual({ text: "not keyable", label: "not keyable: joins no question" });
    expect(panels.questions.collided.label).toBe("hash collision: these guards may ask different questions");
    expect(panels.diagnosticsNotice.lead).toBe("Waiting for the first sample.");
    expect([panels.explorer.simplifies, panels.explorer.simplest]).toEqual([
      "simplification would collapse or flatten this tree",
      "already as simple as this policy gets",
    ]);
  });
});
