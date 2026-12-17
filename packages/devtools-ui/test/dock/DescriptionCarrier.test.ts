/**
 * One description carrier per element (BEH-QD-1077): an element with `aria-describedby` carries no `title`, so a reader
 * hears its sentence once. The rule is read over the whole dock root in every described state (the Log's cells, the
 * Trace sub-view, Policies with Diff unavailable, the shell paused and with no guard registry), and shown to report a
 * planted element first. A `title` with no description stays: the strip items' and the collapse button's.
 */
import * as Effect from "effect/Effect";
import { CausedBy, dockText, entryKey, erasedText } from "@qadi/devtools";
import type { CommandIndex } from "@qadi/devtools";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PagePause } from "../../src/PagePause.ts";
import { toggleHint } from "../../src/state/Shell.ts";
import { LENS_PAUSED } from "../../src/state/PageSession.ts";
import { inAct } from "./act.ts";
import { button, one, policiesDock } from "../support/diffFixtures.ts";
import { bodyRows, decisionRecord, mountOpen } from "../support/fixtures.ts";
import { gate, gatesProp } from "../support/gatesInput.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { readPolicy } from "../support/records.ts";

beforeEach(() => localStorage.clear());

/** Every element of `root` that carries its description twice: by `aria-describedby` and by a `title`. */
export const doubleCarriers = (root: ParentNode): ReadonlyArray<Element> =>
  Array.from(root.querySelectorAll("[aria-describedby][title]"));

/** The pair cell's hover text: its only carrier, since no description names it (`state/LogRow.ts`' `pairHint`). */
const PAIR_HINT = "Press p to move to the other row of this pair.";

/** A host's Command index that names the Command behind trace `t-1`. */
const index: CommandIndex = { coversFrom: 0, byTrace: new Map([["t-1", { name: "test/Publish", path: "/Article", seq: 0 }]]) };

/** The cause the index names for trace `t-1`. */
const publish = CausedBy.Command({ name: "test/Publish", path: "/Article" });

/** The first span an element's `aria-describedby` names, in the dock's root. */
const describing = (dock: MountedDock, element: Element | null | undefined): Element | null =>
  dock.root.getElementById(element?.getAttribute("aria-describedby")?.split(" ")[0] ?? "");

/** The texts of every span an element's `aria-describedby` names, in order. */
const describedTexts = (dock: MountedDock, element: Element): ReadonlyArray<string | null | undefined> =>
  (element.getAttribute("aria-describedby") ?? "").split(" ").map((id) => dock.root.getElementById(id)?.textContent);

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
    expect(doubleCarriers(dock.root)).toEqual([]);
  });

  it("draws the cause cell and the erased mark's resource cell with their hidden descriptions and no `title`", async () => {
    const erased = decisionRecord({ evaluationId: "ev-erased", at: 1, traceId: "t-1", resource: { id: "doc-1" }, erased: { resourceId: 1 } });
    const dock = await mountOpen([erased], { commands: () => index });
    const row = bodyRows(dock)[0];
    const cause = row?.querySelector<HTMLElement>(".qd-col-cause");
    const mark = row?.querySelector<HTMLElement>("[data-testid=qadi-erased-mark]");
    const resource = row?.querySelector<HTMLElement>(".qd-col-resource");

    expect(describing(dock, cause)?.textContent).toBe(dockText.joins.description(publish));
    expect(describing(dock, cause)?.getAttribute("aria-hidden")).toBe("true");
    expect(cause?.hasAttribute("title")).toBe(false);
    // The resource cell names the mark's sentence as its description, out of its name, as the id and cause cells do: the
    // description of the mark alone, a generic span, is one a screen reader may never announce.
    expect(describing(dock, resource)?.textContent).toBe(erasedText({ resourceId: 1 }));
    expect(describing(dock, resource)?.getAttribute("aria-hidden")).toBe("true");
    expect(describing(dock, mark)).toBe(describing(dock, resource));
    expect(resource?.hasAttribute("title")).toBe(false);
    expect(mark?.hasAttribute("title")).toBe(false);
    expect(doubleCarriers(dock.root)).toEqual([]);
  });

  it("keeps the pair cell's `title`, which no description names", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-7", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "ev-7", at: 200, environment: "Client" }),
    ]);
    const pair = bodyRows(dock)[0]?.querySelector<HTMLElement>(".qd-col-pair");

    expect(pair?.getAttribute("title")).toBe(PAIR_HINT);
    expect(pair?.hasAttribute("aria-describedby")).toBe(false);
    expect(doubleCarriers(dock.root)).toEqual([]);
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
    expect(doubleCarriers(dock.root)).toEqual([]);
  });
});

/** The Lens toggle in the dock's header. */
const lens = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", "Lens");

/** A page that pauses at once and reports nothing left unshown. */
const page: PagePause = {
  latest: () => new Map([["s", 5]]),
  pauseAt: () => Effect.succeed({ unshown: 0, topLayer: false }),
  resume: Effect.void,
};

describe("Policies carries each description once (BEH-QD-1077)", () => {
  it("draws the unavailable Diff segment with its visible reason as its one description and no `title`", async () => {
    const dock = await policiesDock();
    const diff = button(dock, dockText.diff.diff);

    expect(diff.getAttribute("aria-disabled")).toBe("true");
    // The one carrier names two spans: the visible reason, then how to make Diff available (P-IN-05).
    expect(describing(dock, diff)).toBe(one(dock, "qadi-diff-reason"));
    expect(describing(dock, diff)?.textContent).toBe(dockText.diff.unavailable.visible);
    expect(describedTexts(dock, diff)).toEqual([dockText.diff.unavailable.visible, dockText.diff.unavailable.remedy]);
    expect(diff.hasAttribute("title")).toBe(false);
    expect(doubleCarriers(dock.root)).toEqual([]);
  });
});

describe("the shell carries each description once (BEH-QD-1077)", () => {
  it("draws the Lens with the paused reason as its one description and no `title` while the page is paused", async () => {
    const dock = await mountOpen([traced()], { page, gates: gatesProp([gate(readPolicy, { id: "g" })]) });
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a timeline entry");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));
    await inAct(() => dock.within.getByRole("button", "Pause page here").click());
    await inAct(() => vi.waitFor(() => expect(lens(dock).getAttribute("aria-disabled")).toBe("true")));

    expect(describing(dock, lens(dock))?.textContent).toBe(LENS_PAUSED);
    expect(lens(dock).hasAttribute("title")).toBe(false);
    expect(doubleCarriers(dock.root)).toEqual([]);
  });

  it("draws the Lens with the strip's guards item as its one description and no `title` when no guard registry is handed", async () => {
    const dock = await mountOpen([traced()]);
    const guards = dock.root.querySelector(".qd-strip-item--guards");

    expect(lens(dock).getAttribute("aria-disabled")).toBe("true");
    expect(describing(dock, lens(dock))).toBe(guards);
    expect(lens(dock).hasAttribute("title")).toBe(false);
    expect(doubleCarriers(dock.root)).toEqual([]);
  });

  it("keeps the `title` of the strip items and the collapse button, which no description names", async () => {
    // Two upstreams give the strip an item with a sentence of its own.
    const dock = await mountOpen([traced()], { upstreams: ["https://a.example.test", "https://b.example.test"] });
    const titled = Array.from(dock.root.querySelectorAll<HTMLElement>(".qd-strip-item[title]"));
    const collapse = dock.within.getByRole("button", "Collapse to pill");

    expect(titled).not.toEqual([]);
    for (const item of titled) {
      expect(item.hasAttribute("aria-describedby")).toBe(false);
      expect(item.querySelector(".qd-visually-hidden")?.textContent).toBe(item.title);
    }
    expect(collapse.title).toBe(toggleHint(dock.sessions.toggleKey, dock.sessions.isMac));
    expect(collapse.hasAttribute("aria-describedby")).toBe(false);
  });
});
