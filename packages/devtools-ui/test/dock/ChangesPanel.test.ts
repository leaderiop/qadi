import { beforeEach, describe, expect, it } from "vitest";
import { Decided } from "@qadi/core";
import { allow, bodyRows, decisionRecord, deny, mountOpen } from "../support/fixtures.ts";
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

describe("the Changes tab opens on a compare and lists what changed (BEH-QD-989, DVEXP-05)", () => {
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
