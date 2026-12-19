import { beforeEach, describe, expect, it } from "vitest";
import { Decided, anyOf, hasRole } from "@qadi/core";
import { allow, bodyRows, click, decisionRecord, deny, goTo, mountOpen } from "../support/fixtures.ts";
import { entryKey } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { evaluatedRecord } from "../support/denials.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const key = (name: string): KeyboardEvent => new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });

const press = (target: Element, name: string): Promise<boolean> => inAct(() => target.dispatchEvent(key(name)));

const rowOf = (dock: MountedDock, id: string): HTMLElement => {
  const row = bodyRows(dock).find((candidate) => candidate.querySelector(".qd-col-id")?.textContent?.includes(id) === true);
  if (row === undefined) throw new Error(`no row ${id}`);
  return row;
};

/** Focuses the row of evaluation `id` and presses `name` on the grid. */
const pressOn = async (dock: MountedDock, id: string, name: string): Promise<void> => {
  await inAct(() => rowOf(dock, id).focus());
  await press(dock.within.getByRole("grid", "Decisions"), name);
};

/** One question asked twice: denied first, allowed after. */
const deniedThenAllowed = () => [
  decisionRecord({
    evaluationId: "ev-a",
    at: 1_000,
    outcome: new Decided({ decision: deny({ evaluationId: "ev-a" }) }),
  }),
  decisionRecord({
    evaluationId: "ev-b",
    at: 2_000,
    outcome: new Decided({ decision: allow({ evaluationId: "ev-b" }) }),
  }),
];

const status = (dock: MountedDock): string | undefined => dock.root.querySelector("[role=status]")?.textContent ?? undefined;

describe("the Changes tab opens on a compare and lists what changed (BEH-QD-988, DVEXP-05)", () => {
  it("marks the denial as point A, compares the allow, and reads the one question whose verdict changed", async () => {
    const dock = await mountOpen(deniedThenAllowed());

    await pressOn(dock, "ev-a", "m");
    await pressOn(dock, "ev-b", "c");

    const tab = dock.within.getByRole("tab", /^Changes/);
    expect(tab.getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
    expect(dock.root.querySelector("[data-testid=qadi-changes] [role=heading]")?.textContent).toBe(
      "1 question changed between A and B.",
    );
    const cards = Array.from(dock.root.querySelectorAll("[data-testid=qadi-changed]"));
    expect(cards.length).toBe(1);
    expect(cards[0]?.textContent).toContain("alice · no action · none · inline");
    expect(cards[0]?.textContent).toContain("verdict changed");
    expect(status(dock)).toBe("1 question changed between A and B.");
  });

  it("shows the changed-question count after the tab's label", async () => {
    const dock = await mountOpen(deniedThenAllowed());
    expect(dock.within.getByRole("tab", /^Changes/).querySelector(".qd-tab-count")).toBeNull();

    await pressOn(dock, "ev-a", "m");
    await pressOn(dock, "ev-b", "c");

    expect(dock.within.getByRole("tab", /^Changes/).querySelector(".qd-tab-count")?.textContent).toBe("1");
  });
});

const panelText = (dock: MountedDock): string => dock.within.getByRole("tabpanel").textContent ?? "";

/** The Changes tab with `records` compared from the first's row to the second's. */
const compared = async (records: ReadonlyArray<ReturnType<typeof decisionRecord>>, first = "ev-a", second = "ev-b") => {
  const dock = await mountOpen(records);
  await pressOn(dock, first, "m");
  await pressOn(dock, second, "c");
  return dock;
};

describe("clear view clears the comparison with the rows (BEH-QD-988)", () => {
  it("leaves the Changes tab reading no comparison, not a card that blames the log's bound", async () => {
    const dock = await compared(deniedThenAllowed());

    await goTo(dock, /^Log/);
    await inAct(() => dock.within.getByRole("button", "Clear view").click());
    await goTo(dock, /^Changes/);

    expect(dock.root.querySelector("[data-testid=qadi-changes-empty] .qd-card-title")?.textContent).toBe("No comparison yet.");
    expect(dock.within.getByRole("tabpanel").textContent).not.toContain("scrolled out of the log");
  });
});

describe("every state the Changes tab can be in (BEH-QD-988, DVEXP-05)", () => {
  it("shows the empty card with its title, body and fix while no point A is marked", async () => {
    const dock = await mountOpen(deniedThenAllowed());
    await goTo(dock, /^Changes/);

    const card = dock.root.querySelector("[data-testid=qadi-changes-empty]");
    expect(card?.querySelector(".qd-card-title")?.textContent).toBe("No comparison yet.");
    expect(card?.querySelector(".qd-card-body")?.textContent).toBe(
      "Mark one log row as point A, then compare a later row with it. Every question whose decision changed between the two points is listed here, with both explanations.",
    );
    expect(card?.querySelector(".qd-card-fix")?.textContent).toBe(
      "Fix: in the Log, focus a row and press m to mark it as point A, then focus a later row and press c to compare. The Mark as point A and Compare with A buttons do the same.",
    );
  });

  it("shows `Point A is marked.` naming the row, with its fix, once A alone is marked", async () => {
    const dock = await mountOpen(deniedThenAllowed());
    await pressOn(dock, "ev-a", "m");
    await goTo(dock, /^Changes/);

    const card = dock.root.querySelector("[data-testid=qadi-changes-empty]");
    expect(card?.querySelector(".qd-card-title")?.textContent).toBe("Point A is marked.");
    expect(card?.querySelector(".qd-card-body")?.textContent).toBe("Point A is alice · no action · none, evaluation ev-a.");
    expect(card?.querySelector(".qd-card-fix")?.textContent).toBe(
      "Fix: select a later row in the Log and press c, or choose Compare with A.",
    );
  });

  it("shows `Point A has scrolled out of the log.` with its body and fix once the view no longer holds the row", async () => {
    const dock = await compared(deniedThenAllowed());

    await inAct(() => dock.model.timeline.clear());

    const card = dock.root.querySelector("[data-testid=qadi-changes-empty]");
    expect(card?.querySelector(".qd-card-title")?.textContent).toBe("Point A has scrolled out of the log.");
    expect(card?.querySelector(".qd-card-body")?.textContent).toBe(
      "The log is bounded and dropped that row to make room, so the two points can no longer be compared.",
    );
    expect(card?.querySelector(".qd-card-fix")?.textContent).toBe("Fix: mark a row that is still in the log as point A.");
    expect(dock.root.querySelector("[data-testid=qadi-changes]")).toBeNull();
  });

  it("announces the diff's summary on a compare, and the key and the button refuse a compare with A in the same words", async () => {
    const dock = await mountOpen(deniedThenAllowed());
    await pressOn(dock, "ev-a", "m");

    await pressOn(dock, "ev-a", "c");
    expect(status(dock)).toBe("Select a row other than point A.");
    expect(dock.within.getByRole("tab", /^Log/).getAttribute("aria-selected")).toBe("true");

    await click(rowOf(dock, "ev-a"));
    await goTo(dock, /^Log/);
    const compare = dock.within.getByRole("button", /^Compare with A/);
    expect(compare.getAttribute("aria-disabled")).toBe("true");
    await click(compare);
    expect(status(dock)).toBe("Select a row other than point A.");
    expect(dock.within.getByRole("tab", /^Log/).getAttribute("aria-selected")).toBe("true");

    await click(rowOf(dock, "ev-b"));
    await goTo(dock, /^Log/);
    await click(dock.within.getByRole("button", /^Compare with A/));
    expect(status(dock)).toBe("1 question changed between A and B.");
    expect(dock.within.getByRole("tab", /^Changes/).getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });

  it("reads `No decision changed between A and B.` for two points of an unchanged question", async () => {
    const dock = await compared([
      decisionRecord({ evaluationId: "ev-a", at: 1_000, outcome: new Decided({ decision: deny({ evaluationId: "ev-a" }) }) }),
      decisionRecord({ evaluationId: "ev-b", at: 2_000, outcome: new Decided({ decision: deny({ evaluationId: "ev-b" }) }) }),
    ]);

    expect(dock.root.querySelector("[data-testid=qadi-changes] [role=heading]")?.textContent).toBe("No decision changed between A and B.");
    expect(dock.root.querySelector("[data-testid=qadi-changed]")).toBeNull();
    expect(dock.within.getByRole("tab", /^Changes/).querySelector(".qd-tab-count")?.textContent).toBe("0");
  });

  it("lists what the diff covers: the log's own bound, the question counts, and a dropped count it cannot state in warn ink", async () => {
    const dock = await compared([
      ...deniedThenAllowed(),
      decisionRecord({ evaluationId: "ev-n", at: 1_500, subjectId: "bob", outcome: new Decided({ decision: allow({ evaluationId: "ev-n" }) }) }),
    ]);

    const scope = dock.root.querySelector("[data-testid=qadi-changes-scope]");
    expect(scope?.querySelector(".qd-insp-heading")?.textContent).toBe("what this covers");
    const lines = Array.from(scope?.querySelectorAll("p") ?? []);
    // Both rows were held before the session started, so what was lost before them is a lower bound of nothing: unknown.
    expect(lines.map((line) => line.textContent)).toEqual([
      "Only what the log still holds between the two points.",
      "1 question was first asked after A, so it has nothing to compare against.",
      "The number of records dropped between the two points is unknown.",
    ]);
    expect(lines.map((line) => line.classList.contains("qd-ink--error"))).toEqual([false, false, true]);
  });

  it("Clear points clears both points, announces it, keeps the Changes tab and focuses its tabpanel", async () => {
    const dock = await compared(deniedThenAllowed());

    await click(dock.within.getByRole("button", "Clear points"));

    expect(dock.root.querySelector("[data-testid=qadi-changes-empty] .qd-card-title")?.textContent).toBe("No comparison yet.");
    expect(status(dock)).toBe("Point A cleared.");
    expect(dock.within.getByRole("tab", /^Changes/).getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
    expect(dock.within.getByRole("tab", /^Changes/).querySelector(".qd-tab-count")).toBeNull();
  });

  it("writes nothing to the timeline when it compares, shows both explanations or clears (T-124-44)", async () => {
    const dock = await mountOpen(deniedThenAllowed());
    const before = dock.model.timeline.getSnapshot();

    await pressOn(dock, "ev-a", "m");
    await pressOn(dock, "ev-b", "c");
    await click(dock.within.getByRole("button", /Show both explanations/));
    await click(dock.within.getByRole("button", "Clear points"));

    expect(dock.model.timeline.getSnapshot()).toBe(before);
  });
});

describe("both explanations side by side (BEH-QD-988, DVEXP-05)", () => {
  const flipping = async () => {
    const policy = anyOf([hasRole("admin"), hasRole("editor")]);
    const first = await evaluatedRecord(policy, [], 1_000);
    const second = await evaluatedRecord(policy, ["admin"], 2_000);
    return compared([first, second], first.record.evaluationId, second.record.evaluationId);
  };

  it("opens a region of `At A` and `At B` trees on the disclosure, which names it with aria-controls and flips aria-expanded", async () => {
    const dock = await flipping();
    const toggle = dock.within.getByRole("button", /Show both explanations/);
    await inAct(() => toggle.focus());
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(dock.root.querySelector("[data-testid=qadi-compare-a]")).toBeNull();

    await click(toggle);

    expect(toggle.textContent).toBe("Hide both explanations");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const region = dock.root.querySelector(`#${toggle.getAttribute("aria-controls") ?? ""}`);
    expect(region).not.toBeNull();
    expect(Array.from(region?.querySelectorAll(".qd-compare-head") ?? []).map((head) => head.textContent)).toEqual(["At A", "At B"]);
    expect(dock.root.activeElement).toBe(toggle);

    await click(toggle);
    expect(dock.root.querySelector("[data-testid=qadi-compare-a]")).toBeNull();
  });

  it("marks the flipped node in both trees with the class and the word `flipped`, and names it above them", async () => {
    const dock = await flipping();
    await click(dock.within.getByRole("button", /Show both explanations/));

    const line = dock.root.querySelector(".qd-compare-line")?.textContent ?? "";
    expect(line.startsWith("Flipped at: ")).toBe(true);
    const paths: Array<string | null> = [];
    for (const side of ["a", "b"]) {
      const region = dock.root.querySelector(`[data-testid=qadi-compare-${side}]`);
      const rows = Array.from(region?.querySelectorAll(".qd-node--flipped") ?? []);
      expect(rows.length, `flipped rows at ${side}`).toBe(1);
      expect(rows[0]?.textContent).toContain("flipped");
      paths.push(rows[0]?.closest("[data-path]")?.getAttribute("data-path") ?? null);
      expect(region?.querySelectorAll("[data-status]").length).toBeGreaterThan(0);
    }
    expect(paths[0]).not.toBeNull();
    expect(paths[0]).toBe(paths[1]);
  });

  it("says the policy changed and marks no node when the two points answer two policies under one name", async () => {
    const first = await evaluatedRecord(anyOf([hasRole("admin")]), [], 1_000, { policyRef: "docs#one" });
    const second = await evaluatedRecord(anyOf([hasRole("admin"), hasRole("editor")]), ["admin"], 2_000, { policyRef: "docs#two" });
    const dock = await compared([first, second], first.record.evaluationId, second.record.evaluationId);
    await click(dock.within.getByRole("button", /Show both explanations/));

    expect(dock.root.querySelector(".qd-compare-line")?.textContent).toBe(
      "The policy changed: docs#one → docs#two. The explanations are of two different policies.",
    );
    expect(dock.root.querySelector(".qd-node--flipped")).toBeNull();
    expect(panelText(dock)).not.toContain("flipped");
  });

  it("opens A or B in the Inspector on that point's decision and focuses its tabpanel", async () => {
    const dock = await flipping();
    const keys = dock.model.timeline.getSnapshot().entries.map(entryKey);

    await click(dock.within.getByRole("button", "Open A in inspector"));
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    expect(dock.model.dock.getSnapshot().selectedKey).toBe(keys[0]);
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel", "Inspector"));

    await goTo(dock, /^Changes/);
    await click(dock.within.getByRole("button", "Open B in inspector"));
    expect(dock.model.dock.getSnapshot().selectedKey).toBe(keys[1]);
  });
});

describe("the Changes tab's rules (BEH-QD-988, UI-SPEC Changes tab)", () => {
  const rule = (selector: string, options: Parameters<typeof declarationsOf>[2] = {}) => declarationsOf(ISLAND_CSS, selector, options);

  it("tints the flipped node's row with the warn tint", () => {
    expect(rule(".qd-node--flipped").get("background")).toBe("var(--qd-warn-tint)");
  });

  it("puts the two explanations in two equal columns 8 px apart, and stacks them below a 560 px container", () => {
    expect(rule(".qd-compare-cols").get("display")).toBe("grid");
    expect(rule(".qd-compare-cols").get("grid-template-columns")).toBe("minmax(0, 1fr) minmax(0, 1fr)");
    expect(rule(".qd-compare-cols").get("gap")).toBe("var(--qd-space-sm)");
    expect(rule(".qd-compare-cols", { container: "(width < 560px)" }).get("grid-template-columns")).toBe("minmax(0, 1fr)");
  });

  it("lets a long question, change and scope line wrap anywhere, and the panel scroll on its own", () => {
    for (const selector of [".qd-changed-question", ".qd-changed-change", ".qd-changes-scope-line", ".qd-changes-summary"]) {
      expect(rule(selector).get("overflow-wrap"), selector).toBe("anywhere");
    }
    expect(rule(".qd-changes").get("overflow-y")).toBe("auto");
  });

  it("leaves 48 px above the empty card in a tall panel and none in a short one", () => {
    expect(rule(".qd-changes-empty").get("margin-top")).toBe("0");
    expect(rule(".qd-changes-empty", { media: "(min-height: 600px)" }).get("margin-top")).toBe("var(--qd-space-3xl)");
  });
});
