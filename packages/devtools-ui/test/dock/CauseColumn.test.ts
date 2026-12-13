/**
 * The Log's `cause` column and the Inspector's `caused by` line (ADR-QD-249, BEH-QD-1074, INV-QD-516), over the live joins
 * the test condition resolves `#joins` to. They exist only when the host handed the dock a Command index, and they
 * change no verdict, row or inspector field.
 */
import { CausedBy, dockText, entryKey } from "@qadi/devtools";
import type { CommandIndex } from "@qadi/devtools";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";
import { bodyRows, cellsOf, decisionRecord, goTo, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

beforeEach(() => localStorage.clear());

const index: CommandIndex = { coversFrom: 100, byTrace: new Map([["t-1", { name: "test/Publish", path: "/Article", seq: 0 }]]) };
const publish = CausedBy.Command({ name: "test/Publish", path: "/Article" });

/** One record per state: the Command's, an unindexed trace, no trace at all, and a trace older than the index. */
const records = () => [
  decisionRecord({ evaluationId: "ev-old", at: 50, traceId: "t-9" }),
  decisionRecord({ evaluationId: "ev-cmd", at: 200, traceId: "t-1" }),
  decisionRecord({ evaluationId: "ev-miss", at: 210, traceId: "t-2" }),
  decisionRecord({ evaluationId: "ev-none", at: 220 }),
];

const headers = (dock: MountedDock) => dock.within.queryAllByRole("columnheader").map((cell) => cell.textContent);

const rowOf = (dock: MountedDock, id: string): HTMLElement => {
  const row = bodyRows(dock).find((candidate) => candidate.querySelector(".qd-col-id")?.textContent?.includes(id) === true);
  if (row === undefined) throw new Error(`no row ${id}`);
  return row;
};

/** Selects the row of `id` through the model, so the Inspector shows it whichever tab is open. */
const inspect = async (dock: MountedDock, id: string): Promise<void> => {
  const row = dock.model.dock.getSnapshot().rows.find((candidate) => candidate.entry.evaluationId === id);
  if (row === undefined) throw new Error(`no row ${id}`);
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  await goTo(dock, /^Inspector/);
};

describe("the Log's cause column (BEH-QD-1074)", () => {
  it("is a tenth column after policy, headed `cause`, when the dock holds an index", async () => {
    const dock = await mountOpen(records(), { commands: () => index });

    expect(headers(dock)).toEqual(["env", "subject", "action", "resource", "verdict", "ms", "pair", "id", "policy", dockText.joins.cause]);
    expect(dock.sessions.joins.build).toBe("qadi-joins-live");
    expect(dock.root.querySelector(".qd-grid")?.classList.contains("qd-grid--cause")).toBe(true);
    for (const row of bodyRows(dock)) expect(cellsOf(row)).toHaveLength(10);
  });

  it("says the Command and its path, none recorded, not covered or no trace, each described by a hidden span", async () => {
    const dock = await mountOpen(records(), { commands: () => index });
    const states: ReadonlyArray<readonly [string, CausedBy]> = [
      ["ev-cmd", publish],
      ["ev-miss", CausedBy.NoCommandRecorded()],
      ["ev-none", CausedBy.Untraced()],
      ["ev-old", CausedBy.NotRecording()],
    ];

    for (const [id, state] of states) {
      const cell = rowOf(dock, id).querySelector<HTMLElement>(".qd-col-cause");
      const described = cell?.getAttribute("aria-describedby") ?? "";
      expect(cell?.textContent?.startsWith(dockText.joins.cell(state))).toBe(true);
      expect(cell?.querySelector(`#${described}`)?.textContent).toBe(dockText.joins.description(state));
      expect(cell?.querySelector(".qd-visually-hidden")).not.toBeNull();
      expect(cell?.getAttribute("title")).toBe(dockText.joins.description(state));
    }
    expect(rowOf(dock, "ev-cmd").querySelector(".qd-col-cause")?.firstChild?.textContent).toBe("test/Publish (/Article)");
  });

  it("gives each cause cell its own description id", async () => {
    const dock = await mountOpen(records(), { commands: () => index });
    const ids = bodyRows(dock).map((row) => row.querySelector(".qd-col-cause")?.getAttribute("aria-describedby") ?? "");

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id !== "")).toBe(true);
  });

  it("changes no verdict, row or order: every other cell reads the same with the join and without it", async () => {
    const joined = await mountOpen(records(), { commands: () => index });
    const plain = await mountOpen(records());
    const texts = (dock: MountedDock) => bodyRows(dock).map((row) => cellsOf(row).slice(0, 9).map((cell) => cell.textContent));

    expect(texts(joined)).toEqual(texts(plain));
    expect(joined.model.dock.getSnapshot().rows.map((row) => entryKey(row.entry))).toEqual(plain.model.dock.getSnapshot().rows.map((row) => entryKey(row.entry)));
  });

  it("is absent from a dock whose host handed no index: nine columns and no cause markup", async () => {
    const dock = await mountOpen(records());

    expect(headers(dock)).toHaveLength(9);
    expect(headers(dock)).not.toContain(dockText.joins.cause);
    for (const row of bodyRows(dock)) expect(cellsOf(row)).toHaveLength(9);
    expect(dock.root.querySelector(".qd-col-cause")).toBeNull();
    expect(dock.root.querySelector(".qd-grid--cause")).toBeNull();
  });
});

describe("the Inspector's caused-by line (BEH-QD-1074)", () => {
  const line = (dock: MountedDock) => dock.root.querySelector<HTMLElement>("[data-testid=qadi-inspector-cause]");

  it("sits directly under the ids line and says the Command, its name and path in code", async () => {
    const dock = await mountOpen(records(), { commands: () => index });
    await inspect(dock, "ev-cmd");

    const cause = line(dock);
    expect(cause?.tagName).toBe("P");
    expect(cause?.classList.contains("qd-insp-cause")).toBe(true);
    expect(cause?.textContent).toBe(dockText.joins.description(publish));
    expect(Array.from(cause?.querySelectorAll("code") ?? []).map((code) => code.textContent)).toEqual(["test/Publish", "/Article"]);
    expect(dock.root.querySelector("[data-testid=qadi-inspector-ids]")?.nextElementSibling).toBe(cause);
  });

  it("says the other states in one sentence, with no code", async () => {
    const dock = await mountOpen(records(), { commands: () => index });
    await inspect(dock, "ev-miss");
    expect(line(dock)?.textContent).toBe(dockText.joins.description(CausedBy.NoCommandRecorded()));
    expect(line(dock)?.querySelector("code")).toBeNull();

    await inspect(dock, "ev-old");
    expect(line(dock)?.textContent).toBe(dockText.joins.description(CausedBy.NotRecording()));
  });

  it("is absent without an index, and changes no other line of the header", async () => {
    const joined = await mountOpen(records(), { commands: () => index });
    await inspect(joined, "ev-cmd");
    const plain = await mountOpen(records());
    await inspect(plain, "ev-cmd");
    const ids = (dock: MountedDock) => dock.root.querySelector("[data-testid=qadi-inspector-ids]")?.textContent;

    expect(line(plain)).toBeNull();
    expect(ids(joined)).toBe(ids(plain));
  });
});

describe("the join follows the index, not only the records (BEH-QD-1075)", () => {
  it("redraws a row and the Inspector's line when the interval read picks up a Command, with no record arriving", async () => {
    // The host's recorder answers a new index once a Command has started, after its trace's decision was drawn.
    let current: CommandIndex = { coversFrom: 100, byTrace: new Map() };
    const dock = await mountOpen(records(), { commands: () => current, questionsIntervalMillis: 10 });
    const cell = () => rowOf(dock, "ev-cmd").querySelector(".qd-col-cause")?.firstChild?.textContent;
    const line = () => dock.root.querySelector("[data-testid=qadi-inspector-cause]")?.textContent;
    const drawn = dock.model.timeline.getSnapshot();
    expect(cell()).toBe(dockText.joins.cell(CausedBy.NoCommandRecorded()));

    current = index;
    await inAct(() => vi.waitFor(() => expect(cell()).toBe(dockText.joins.cell(publish))));

    await inspect(dock, "ev-miss");
    expect(line()).toBe(dockText.joins.description(CausedBy.NoCommandRecorded()));
    const other = CausedBy.Command({ name: "test/Edit", path: "/Draft" });
    current = { coversFrom: 100, byTrace: new Map([...index.byTrace, ["t-2", { name: "test/Edit", path: "/Draft", seq: 1 }]]) };
    await inAct(() => vi.waitFor(() => expect(line()).toBe(dockText.joins.description(other))));
    // No record arrived: the timeline is the one drawn before either index moved.
    expect(dock.model.timeline.getSnapshot()).toBe(drawn);
  });
});

describe("the cause column's stylesheet (BEH-QD-1074)", () => {
  it("adds one track after the policy and hides it with the policy in a narrow dock", () => {
    const track = ISLAND_CSS.indexOf(".qd-grid--cause {");
    const narrow = ISLAND_CSS.indexOf("@container (width < 720px)");

    expect(track).toBeGreaterThan(-1);
    // Declared before the container rules, so a narrow dock's own tracks win over it.
    expect(track).toBeLessThan(narrow);
    expect(ISLAND_CSS).toContain(".qd-col-policy, .qd-col-cause { display: none; }");
    expect(ISLAND_CSS).toContain(".qd-insp-ids, .qd-insp-cause, .qd-insp-erased {");
  });

  it("keeps the upstreams strip item's digits aligned, as the faults item's are (`2 upstreams`, `1 of 2`)", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-strip-item--upstreams", {}).get("font-variant-numeric")).toBe("tabular-nums");
  });
});
