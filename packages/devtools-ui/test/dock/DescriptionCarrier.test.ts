/**
 * One description carrier per element (BEH-QD-1077): an element with `aria-describedby` carries no `title`, so a reader
 * hears its sentence once. The rule is read over the Log's grid, and shown to report a planted element first.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { bodyRows, decisionRecord, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

beforeEach(() => localStorage.clear());

/** Every element of `root` that carries its description twice: by `aria-describedby` and by a `title`. */
export const doubleCarriers = (root: ParentNode): ReadonlyArray<Element> =>
  Array.from(root.querySelectorAll("[aria-describedby][title]"));

/** The Log's grid: the Lens button and the other carriers outside it are another plan's rows of BEH-QD-1077. */
const logOf = (dock: MountedDock): HTMLElement => dock.within.getByRole("grid", "Decisions");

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
});
