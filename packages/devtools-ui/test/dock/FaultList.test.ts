/**
 * The port-fault list through the real renderer (DVEXR-04, BEH-QD-1032, ADR-QD-248): one list in the Simulator's and the Access
 * tab's disclosures, the strip's `faults` item and its `Reset faults`, and the `Under faults` line on a result.
 *
 * The list holds no state, so every assertion reads the model's one faults store, and a segment is driven by a press on the
 * rendered button, never by a call on the store.
 */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS, PORT_NAMES } from "@qadi/core";
import type { PortName, StoredRecord } from "@qadi/core";
import { PortFault, dockText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

/** A dock over one logged decision, open on `tab`. */
const openOn = async (tab: "simulator" | "access" | "log"): Promise<MountedDock> => {
  const records = [stored("e1", 1)];
  const dock = await inAct(() => mountDock({ source: sourceOf(records) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.model.dock.setTab(tab));
  return dock;
};

const one = (dock: MountedDock, id: string): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (found === null) throw new Error(`no ${id}`);
  return found;
};

const maybe = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** Clicks a control and lets the session settle the run it started. */
const press = (control: HTMLElement): Promise<void> =>
  inAct(async () => {
    control.click();
    for (let tick = 0; tick < 6; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
  });

const rowOf = (dock: MountedDock, port: PortName): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>(`[data-testid="qadi-fault-row"][data-port="${port}"]`);
  if (found === null) throw new Error(`no fault row for ${port}`);
  return found;
};

const segment = (row: HTMLElement, text: string): HTMLButtonElement => {
  const found = Array.from(row.querySelectorAll("button")).find((button) => button.textContent === text);
  if (found === undefined) throw new Error(`no ${text} button`);
  return found;
};

const armedTag = (dock: MountedDock, port: PortName): string | undefined => {
  for (const [name, fault] of dock.model.faults.getSnapshot()) if (name === port) return fault._tag;
  return undefined;
};

const stripItem = (dock: MountedDock): Element | undefined => dock.root.querySelector(".qd-strip-item--faults") ?? undefined;

describe("arming a fault in the Simulator, end to end", () => {
  it("writes the store from the list, leads the strip with the model's sentence and says it on the result it changed", async () => {
    const dock = await openOn("simulator");
    expect(maybe(dock, "qadi-faults")).toBeNull();
    expect(stripItem(dock)).toBeUndefined();

    await inAct(() => one(dock, "qadi-faults-toggle").click());
    await inAct(() => segment(rowOf(dock, "AttributeResolver"), dockText.faults.fail).click());

    expect(armedTag(dock, "AttributeResolver")).toBe("Fail");
    const strip = stripItem(dock);
    expect(strip?.textContent).toBe(`1 port fault: AttributeResolver fails${dockText.faults.reset}`);
    expect(dock.root.querySelector(".qd-strip-item")).toBe(strip);

    await press(one(dock, "qadi-simulator-run"));

    expect(one(dock, "qadi-simulator-under-faults").textContent).toBe("Under faults: AttributeResolver fails.");
    expect(one(dock, "qadi-simulator-under-faults").className).toContain("qd-ink--error");
  });

  it("words the header from the faults the run was asked under, so a later reset leaves it and marks the result stale", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    await inAct(() => segment(rowOf(dock, "AttributeResolver"), dockText.faults.kill).click());
    await press(one(dock, "qadi-simulator-run"));

    await inAct(() => dock.model.faults.reset());

    expect(one(dock, "qadi-simulator-under-faults").textContent).toBe("Under faults: AttributeResolver dies.");
    expect(one(dock, "qadi-simulator-stale").textContent).toContain("stale");
  });

  it("shows no Under faults line on a result that ran with none armed", async () => {
    const dock = await openOn("simulator");

    await press(one(dock, "qadi-simulator-run"));

    expect(maybe(dock, "qadi-simulator-result")).not.toBeNull();
    expect(maybe(dock, "qadi-simulator-under-faults")).toBeNull();
  });

  it("lists every port in PORT_NAMES order, armed or not", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());

    const rows = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-fault-row]"));

    expect(rows.map((row) => row.getAttribute("data-port"))).toEqual([...PORT_NAMES]);
    expect(rows).toHaveLength(5);
  });
});

describe("the strip item", () => {
  it("is in Warn while any fault is armed, whatever tab is open, and leaves with the last one", async () => {
    const dock = await openOn("log");
    expect(stripItem(dock)).toBeUndefined();

    await inAct(() => dock.model.faults.arm("RelationshipResolver", PortFault.Fail()));

    expect(stripItem(dock)?.querySelector(".qd-strip-dot")?.className).toContain("qd-strip-dot--warn");
    expect(stripItem(dock)?.textContent).toContain("1 port fault: RelationshipResolver fails");

    await inAct(() => dock.model.faults.disarm("RelationshipResolver"));

    expect(stripItem(dock)).toBeUndefined();
  });
});
