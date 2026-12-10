/**
 * The Log's sandbox lane, the Inspector's lane entry and the copied JSON of one, through the real renderer
 * (ADR-QD-248, BEH-QD-1035, INV-QD-480, INV-QD-487, INV-QD-502, DVEXR-04).
 *
 * The lane is the model's store, appended to the way the sandbox's sink appends. What is read is the DOM a viewer sees: the toolbar's
 * `Log source` segment, the grid's rows, the Inspector's header and its copied text.
 */
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import type { PortName } from "@qadi/core";
import { PortFault, dockText, entryKey, sandboxText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { laneEntry, originOf } from "../support/laneEntries.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const sourceOf = (records: ReadonlyArray<ReturnType<typeof stored>>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

/** A dock over one page record, open on its Log. */
const openLog = async (): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ source: sourceOf([stored("page-1", 1)]) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  return dock;
};

const bodyRows = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  dock.within.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1");

const idsOf = (dock: MountedDock): ReadonlyArray<string | null | undefined> => bodyRows(dock).map((row) => row.querySelector(".qd-col-id")?.textContent);

const sourceGroup = (dock: MountedDock): HTMLElement | null => dock.within.queryByRole("group", dockText.lane.group);

const laneButton = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", /^Sandbox lane/);

const append = (dock: MountedDock, ...ids: ReadonlyArray<string>): Promise<void> =>
  inAct(() => {
    ids.forEach((id, index) => dock.model.sandboxLane.append(laneEntry(id, 10 + index + dock.model.sandboxLane.getSnapshot().length)));
  });

const tab = (dock: MountedDock, name: RegExp): HTMLElement => dock.within.getByRole("tab", name);

describe("the Log source segment", () => {
  it("is absent while the lane holds nothing, so the toolbar is today's", async () => {
    const dock = await openLog();

    expect(sourceGroup(dock)).toBeNull();
    expect(dock.within.queryByRole("button", /^Sandbox lane/)).toBeNull();
    expect(dock.root.querySelector('input[aria-label="Filter decisions"]')).not.toBeNull();
  });

  it("appears with Page pressed and the lane's count once the lane holds entries, and leaves the page's rows and counts alone", async () => {
    const dock = await openLog();
    await append(dock, "s1", "s2");

    const group = sourceGroup(dock);
    expect(group).not.toBeNull();
    expect(dock.within.getByRole("button", "Page").getAttribute("aria-pressed")).toBe("true");
    expect(laneButton(dock).getAttribute("aria-pressed")).toBe("false");
    expect(laneButton(dock).querySelector(".qd-label")?.textContent).toBe("2");
    // The Log tab's count and the page's rows are the page's.
    expect(tab(dock, /^Log/).textContent).toBe("Log 1");
    expect(idsOf(dock)).toEqual(["page-1"]);
    expect(dock.root.querySelector("[data-testid=qadi-counts]")?.textContent).toBe("1 decisions · 0 denied · 0 errors");
  });

  it("is the first control of the toolbar", async () => {
    const dock = await openLog();
    await append(dock, "s1");

    expect(dock.root.querySelector(".qd-log-toolbar")?.firstElementChild).toBe(sourceGroup(dock));
  });
});

describe("the lane shown in the grid", () => {
  it("lists the lane's rows in the same columns with their caption, the page's controls absent, and the page's rows and tab count unchanged", async () => {
    const dock = await openLog();
    await append(dock, "s1", "s2");

    await inAct(() => laneButton(dock).click());

    expect(laneButton(dock).getAttribute("aria-pressed")).toBe("true");
    expect(dock.root.querySelector("[data-testid=qadi-lane-caption]")?.textContent).toBe(sandboxText.laneCaption);
    expect(idsOf(dock)).toEqual(["s1", "s2"]);
    expect(dock.within.getByRole("grid", dockText.lane.lane)).toBeDefined();
    expect(dock.within.queryAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["env", "subject", "action", "resource", "verdict", "ms", "pair", "id", "policy"]);
    expect(bodyRows(dock).every((row) => row.querySelector(".qd-col-env")?.textContent === "devtools sandbox")).toBe(true);
    expect(dock.root.querySelector('input[aria-label="Filter decisions"]')).toBeNull();
    expect(dock.root.querySelector("[data-testid=qadi-counts]")).toBeNull();
    expect(tab(dock, /^Log/).textContent).toBe("Log 1");

    await inAct(() => dock.within.getByRole("button", "Page").click());
    expect(idsOf(dock)).toEqual(["page-1"]);
    expect(dock.root.querySelector("[data-testid=qadi-lane-caption]")).toBeNull();
  });

  it("never gives the page's Log, its row count, the timeline or the dock's rows a lane entry", async () => {
    const dock = await openLog();
    await append(dock, "s1", "s2", "s3");

    expect(dock.model.dock.getSnapshot().rows.map((row) => row.entry.evaluationId)).toEqual(["page-1"]);
    expect(dock.model.timeline.getSnapshot().entries.map((entry) => entry.evaluationId)).toEqual(["page-1"]);
    expect(dock.model.dock.getSnapshot().counts.decisions).toBe(1);
    expect(idsOf(dock)).toEqual(["page-1"]);
  });

  it("lists the lane in the page grid's order, the newest at the end where the grid follows it, and keeps a selected row selected as entries arrive", async () => {
    const dock = await openLog();
    await append(dock, "s1", "s2");
    await inAct(() => laneButton(dock).click());
    const second = bodyRows(dock)[1];
    if (second === undefined) throw new Error("expected two lane rows");
    await inAct(() => second.click());
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");

    await append(dock, "s3");
    await inAct(() => tab(dock, /^Log/).click());

    expect(idsOf(dock)).toEqual(["s1", "s2", "s3"]);
    const selected = bodyRows(dock).filter((row) => row.getAttribute("aria-selected") === "true");
    expect(selected.map((row) => row.querySelector(".qd-col-id")?.textContent)).toEqual(["s2"]);
  });

  it("says the sandbox has decided nothing while the lane is shown and holds nothing, and keeps the way back to the page", async () => {
    const dock = await openLog();
    await append(dock, "s1");
    await inAct(() => laneButton(dock).click());

    await inAct(() => dock.model.sandboxLane.clear());

    expect(dock.root.querySelector("[data-testid=qadi-lane-empty]")?.textContent).toBe(sandboxText.laneEmpty);
    expect(dock.within.queryByRole("grid", dockText.lane.lane)).toBeNull();
    await inAct(() => dock.within.getByRole("button", "Page").click());
    expect(sourceGroup(dock)).toBeNull();
    expect(idsOf(dock)).toEqual(["page-1"]);
  });
});

describe("a lane entry in the Inspector", () => {
  const openEntry = async (origin = originOf()) => {
    const dock = await openLog();
    await inAct(() => dock.model.sandboxLane.append(laneEntry("s1", 10, "deny", origin)));
    await inAct(() => laneButton(dock).click());
    const [row] = bodyRows(dock);
    if (row === undefined) throw new Error("expected a lane row");
    await inAct(() => row.click());
    return dock;
  };

  it("opens by its key and reads the SANDBOX tag, then devtools sandbox, the subject, the faults and `operator: this page`", async () => {
    const dock = await openEntry(originOf({ faults: HashMap.fromIterable<PortName, PortFault>([["AttributeResolver", PortFault.Fail()]]) }));

    const origin = dock.root.querySelector("[data-testid=qadi-inspector-origin]");
    expect(origin?.querySelector(".qd-tag")?.textContent).toBe("SANDBOX");
    expect(origin?.textContent).toBe("SANDBOX devtools sandbox · as any subject holding role editor · AttributeResolver fails · operator: this page");
    expect(dock.root.querySelector("[data-testid=qadi-inspector-id]")?.textContent).toBe("s1");
  });

  it("reads the operator the sandbox was started by", async () => {
    const dock = await openEntry(originOf({ operator: "staging-tab" }));

    expect(dock.root.querySelector("[data-testid=qadi-inspector-origin]")?.textContent).toContain("operator: staging-tab");
  });

  it("offers Explanation, Trace and Raw JSON, and no replay, pin, Why not or Test, even for a denial", async () => {
    const dock = await openEntry();

    expect(dock.within.queryAllByRole("tab").filter((one) => one.closest(".qd-subtabs") !== null).map((one) => one.textContent)).toEqual(["Explanation", "Trace", "Raw JSON"]);
    expect(dock.root.querySelector("[data-testid=qadi-replay]")).toBeNull();
    expect(dock.root.querySelector("[data-testid=qadi-pin-entry]")).toBeNull();
    expect(dock.root.querySelector("[data-testid=qadi-page-pause]")).toBeNull();
  });

  it("copies one JSON object whose `sandbox` key is the origin and whose `record` is the record's own encoding", async () => {
    const dock = await openEntry(originOf({ operator: "staging-tab" }));
    await inAct(() => dock.within.getByRole("tab", "Raw JSON").click());

    const text = dock.root.querySelector("[data-testid=qadi-raw-json-text]")?.textContent ?? "";
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null) throw new Error("not an object");
    expect(Object.keys(parsed)).toEqual(["sandbox", "record"]);
    expect(parsed).toMatchObject({ sandbox: { subject: "any subject holding role editor", operator: "staging-tab" }, record: { _tag: "Decision", evaluationId: "s1" } });
  });

  it("says the entry scrolled out of the log when the lane no longer holds it", async () => {
    const dock = await openEntry();
    expect(dock.root.querySelector("[data-testid=qadi-inspector]")).not.toBeNull();

    await inAct(() => dock.model.sandboxLane.clear());

    expect(dock.root.querySelector("[data-testid=qadi-inspector-evicted]")).not.toBeNull();
  });

  it("is never the row the page toolbar's Mark acts on once the Log shows the page again", async () => {
    const dock = await openEntry();
    await inAct(() => tab(dock, /^Log/).click());
    await inAct(() => dock.within.getByRole("button", "Page").click());

    const mark = dock.within.getByRole("button", /^Mark/);
    expect(mark.getAttribute("aria-disabled")).toBe("true");
    expect(entryKey(dock.model.sandboxLane.getSnapshot()[0]?.entry ?? (() => { throw new Error("lane"); })())).toBe(dock.model.dock.getSnapshot().selectedKey);
  });
});
