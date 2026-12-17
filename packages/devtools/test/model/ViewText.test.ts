/**
 * The words the island's `state/` modules used to compose (INV-QD-478, ADR-QD-246 f).
 *
 * The island's tests pin what each view says; these pin the sentences built from a value, so a plural, a joined clause or a
 * swapped pair of words cannot drift where only a CLI or an MCP server would read them.
 */
import { describe, expect, it } from "vitest";
import { dockText } from "../../src/model/DockText.ts";

const { views } = dockText;

describe("the views' words are built from the values they are given", () => {
  it("the polite summary names its total, each part it was given and a drop clause only when there is one", () => {
    expect(views.announcer.summary("5", [views.announcer.allowed("3"), views.announcer.denied("2")], undefined)).toBe("5 new: 3 allowed, 2 denied");
    expect(views.announcer.summary("5", [views.announcer.failed("5")], views.drops.atLeast("2"))).toBe("5 new: 5 failed; at least 2 dropped");
    expect([views.drops.exact("1,200"), views.drops.unknown]).toEqual(["1,200 dropped", "dropped: unknown"]);
  });

  it("a row's question and cues read as the Changes tab and the Log say them", () => {
    expect(views.rows.question("u1", views.rows.noAction, views.rows.none)).toBe("u1 · no action · none");
    expect(views.rows.pairHint("p")).toBe("Press p to move to the other row of this pair.");
    expect([views.rows.inlinePolicy, views.rows.policyOf("doc.read")]).toEqual(["inline policy", "policy doc.read"]);
  });

  it("the guard popover's closest line agrees in number with the requirements it counts", () => {
    expect(views.guards.closestMeasured(1, "Edit")).toBe("Closest: 1 requirement away: Edit");
    expect(views.guards.closestMeasured(2, "Edit")).toBe("Closest: 2 requirements away: Edit");
    expect(views.guards.closestBlocker("it is blocked")).toBe("Closest: none. it is blocked");
    expect(views.guards.dialogOf("Can")).toBe("Guard: Can");
    expect(views.guards.noDecision("none held")).toBe("No decision to link: none held.");
  });

  it("the what-if phrases pair a verdict with its flip, and the count line pluralises both nouns", () => {
    expect(views.whatIf.flipped("AllOf", "root", views.whatIf.allowed, views.whatIf.denied, undefined)).toBe("AllOf at root allowed → denied");
    expect(views.whatIf.flipped("AllOf", "root", "allowed", "denied", "Edit")).toBe("AllOf at root allowed → denied (Edit)");
    expect(views.whatIf.variationCount(1, 1)).toBe("1 variation of 1 evaluation");
    expect(views.whatIf.variationCount(3, 2)).toBe("3 variations of 2 evaluations");
    expect(views.whatIf.omittedPairs(1)).toContain("1 further pair was not tried");
    expect(views.whatIf.omittedPairs(2)).toContain("2 further pairs were not tried");
  });

  it("the strip names the redaction classes it was given, and a count reads in the singular for one", () => {
    expect(views.strip.erases([views.strip.wholeRecord, views.strip.resourceId])).toBe("erases: whole record, resource id");
    expect(views.strip.stopped(views.strip.stream)).toBe("stream · stopped");
    expect([views.words.decisions(1), views.words.decisions(2)]).toEqual(["1 decision", "2 decisions"]);
    expect(views.words.droppedParents(["a"])).toBe("⚠ dropped unknown parent: a — those roles grant less than their author wrote.");
  });
});
