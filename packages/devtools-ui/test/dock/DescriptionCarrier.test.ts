/**
 * One description carrier per element (BEH-QD-1077): an element with `aria-describedby` carries no `title`, so a reader
 * hears its sentence once. The rule is read over the Log's grid, and shown to report a planted element first.
 */
import { CausedBy, dockText, entryKey, erasedText } from "@qadi/devtools";
import type { CommandIndex } from "@qadi/devtools";
import { beforeEach, describe, expect, it } from "vitest";
import { inAct } from "./act.ts";
import { bodyRows, decisionRecord, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

beforeEach(() => localStorage.clear());

/** Every element of `root` that carries its description twice: by `aria-describedby` and by a `title`. */
export const doubleCarriers = (root: ParentNode): ReadonlyArray<Element> =>
  Array.from(root.querySelectorAll("[aria-describedby][title]"));

/** The Log's grid: the Lens button and the other carriers outside it are another plan's rows of BEH-QD-1077. */
const logOf = (dock: MountedDock): HTMLElement => dock.within.getByRole("grid", "Decisions");

/** The pair cell's hover text: its only carrier, since no description names it (`state/LogRow.ts`' `pairHint`). */
const PAIR_HINT = "Press p to move to the other row of this pair.";

/** A host's Command index that names the Command behind trace `t-1`. */
const index: CommandIndex = { coversFrom: 0, byTrace: new Map([["t-1", { name: "test/Publish", path: "/Article", seq: 0 }]]) };

/** The cause the index names for trace `t-1`. */
const publish = CausedBy.Command({ name: "test/Publish", path: "/Article" });

/** The span an element's `aria-describedby` names, in the dock's root. */
const describing = (dock: MountedDock, element: Element | null | undefined): Element | null =>
  dock.root.getElementById(element?.getAttribute("aria-describedby") ?? "");

/** A record whose id cell has a description: it carries a trace and a span id. */
const traced = () => decisionRecord({ evaluationId: "ev-traced", at: 1, traceId: "t-1", spanId: "s-1" });

describe("doubleCarriers (BEH-QD-1077)", () => {
  it("reports a planted element that carries both, and not one that carries either alone", () => {
    const root = document.createElement("div");
    const both = document.createElement("span");
    both.setAttribute("aria-describedby", "d");
    both.setAttribute("title", "the sentence");
    const described = document.createElement("span");
    described.setAttribute("aria-describedby", "d");
    const titled = document.createElement("span");
    titled.setAttribute("title", "the full value");
    root.append(both, described, titled);

    expect(doubleCarriers(root)).toEqual([both]);
  });
});

describe("the Log carries each description once (BEH-QD-1077)", () => {
  it("draws the id cell with its hidden description and no `title`", async () => {
    const dock = await mountOpen([traced()]);
    const idCell = bodyRows(dock)[0]?.querySelector<HTMLElement>(".qd-col-id");
    const described = idCell?.getAttribute("aria-describedby") ?? "";

    expect(described).not.toBe("");
    expect(idCell?.querySelector(`#${described}`)?.textContent).toBe("trace t-1 · span s-1");
    // Out of the cell's name, so the sentence is not read again as part of it.
    expect(idCell?.querySelector(`#${described}`)?.getAttribute("aria-hidden")).toBe("true");
    expect(idCell?.hasAttribute("title")).toBe(false);
    expect(doubleCarriers(logOf(dock))).toEqual([]);
  });

  it("draws the cause cell and the erased mark with their hidden descriptions and no `title`", async () => {
    const erased = decisionRecord({ evaluationId: "ev-erased", at: 1, traceId: "t-1", resource: { id: "doc-1" }, erased: { resourceId: 1 } });
    const dock = await mountOpen([erased], { commands: () => index });
    const row = bodyRows(dock)[0];
    const cause = row?.querySelector<HTMLElement>(".qd-col-cause");
    const mark = row?.querySelector<HTMLElement>("[data-testid=qadi-erased-mark]");

    expect(describing(dock, cause)?.textContent).toBe(dockText.joins.description(publish));
    expect(describing(dock, cause)?.getAttribute("aria-hidden")).toBe("true");
    expect(cause?.hasAttribute("title")).toBe(false);
    expect(describing(dock, mark)?.textContent).toBe(erasedText({ resourceId: 1 }));
    // A word inside the resource cell, not a cell: its sentence stays in the cell's content, where every reader meets it.
    expect(describing(dock, mark)?.hasAttribute("aria-hidden")).toBe(false);
    expect(mark?.hasAttribute("title")).toBe(false);
    expect(doubleCarriers(logOf(dock))).toEqual([]);
  });

  it("keeps the pair cell's `title`, which no description names", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-7", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "ev-7", at: 200, environment: "Client" }),
    ]);
    const pair = bodyRows(dock)[0]?.querySelector<HTMLElement>(".qd-col-pair");

    expect(pair?.getAttribute("title")).toBe(PAIR_HINT);
    expect(pair?.hasAttribute("aria-describedby")).toBe(false);
    expect(doubleCarriers(logOf(dock))).toEqual([]);
  });
});

describe("the Inspector carries each description once (BEH-QD-1077)", () => {
  it("draws the Trace sub-view of a traced entry with the copy button's hidden description and no `title`", async () => {
    const dock = await mountOpen([traced()]);
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a timeline entry");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));
    await inAct(() => dock.within.getByRole("tab", "Trace").click());
    const copy = dock.root.querySelector<HTMLElement>("[data-testid=qadi-trace-copy]");

    expect(dock.within.getByRole("tab", "Trace").getAttribute("aria-selected")).toBe("true");
    expect(describing(dock, copy)?.textContent).toBe(dockText.joins.copyTraceDescription);
    expect(copy?.hasAttribute("title")).toBe(false);
    const inspector = dock.root.querySelector("[data-testid=qadi-inspector]");
    if (inspector === null) throw new Error("expected the Inspector");
    expect(doubleCarriers(inspector)).toEqual([]);
  });
});
