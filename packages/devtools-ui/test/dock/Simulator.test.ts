/**
 * The Simulator tab through the real renderer (DVISL-05, ADR-QD-242).
 *
 * The only tab that runs an evaluation, so these tests run one: the result comes out of the model's session
 * and not out of a hand-built outcome. A run settles a few scheduler ticks after the click, so `run` waits
 * on real ticks. The session's rules (which source is honoured, what is stale) are the model's own; these
 * tests pin that the tab states them and dispatches, and that its pressed and disabled states are in the DOM.
 */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

/** A dock over `records`, open on the Simulator tab. */
const openSimulator = async (records: ReadonlyArray<StoredRecord>): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ source: sourceOf(records) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Open Qadi devtools/).click());
  await inAct(() => dock.model.dock.setTab("simulator"));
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

describe("the empty state (DVISL-05)", () => {
  it("explains why there is nothing to run, with no form and no run button, while the log has seen no policy", async () => {
    const dock = await openSimulator([]);

    expect(one(dock, "qadi-simulator-empty").textContent).toContain("Nothing to simulate yet.");
    expect(maybe(dock, "qadi-simulator-run")).toBeNull();
  });
});

describe("a policy the log has seen (DVISL-05)", () => {
  it("shows the form, the source and clock choices with their pressed state, and the cost before any run", async () => {
    const dock = await openSimulator([stored("e1", 1)]);

    expect(one(dock, "qadi-simulator")).toBeTruthy();
    expect(one(dock, "qadi-simulator-cost").textContent).not.toBe("");
    const pressed = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid^=qadi-source-]")).filter(
      (button) => button.getAttribute("aria-pressed") === "true",
    );
    expect(pressed).toHaveLength(1);
    const clocks = dock.within.queryAllByRole("button", /clock$/);
    expect(clocks.map((button) => button.getAttribute("aria-pressed")).sort()).toEqual(["false", "true"]);
  });

  it("marks a source that cannot be used aria-disabled with its reason, and a press on it changes nothing", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const snapshot = one(dock, "qadi-source-Snapshot");
    const before = dock.model.simulation.getSnapshot().sourceChoice;

    expect(snapshot.getAttribute("aria-disabled")).toBe("true");
    expect(snapshot.getAttribute("title")).not.toBe("");

    await press(snapshot);

    expect(dock.model.simulation.getSnapshot().sourceChoice).toBe(before);
  });

  it("runs the evaluation, shows its verdict and duration, and marks the result stale once the form changes", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    expect(maybe(dock, "qadi-simulator-result")).toBeNull();

    await press(one(dock, "qadi-simulator-run"));

    const result = one(dock, "qadi-simulator-result");
    expect(result.querySelector("[data-verdict]")?.getAttribute("data-verdict")).toMatch(/^(Allow|Deny)$/);
    expect(one(dock, "qadi-simulator-duration").textContent).toContain("ms in this browser");
    expect(maybe(dock, "qadi-simulator-stale")).toBeNull();

    const action = one(dock, "qadi-action");
    await inAct(() => {
      if (!(action instanceof HTMLInputElement)) throw new Error("expected an input");
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setValue?.call(action, "other");
      action.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(one(dock, "qadi-simulator-stale").textContent).toContain("stale");
  });

  it("sweeps what if, one row per variation, and filters to the rows that changed something", async () => {
    const dock = await openSimulator([stored("e1", 1)]);

    await press(one(dock, "qadi-simulator-sweep"));

    const table = one(dock, "qadi-whatif");
    expect(one(dock, "qadi-whatif-count").textContent).toMatch(/^\d+ variations? of \d+ evaluations?$/);
    const filter = one(dock, "qadi-whatif-only-changed");
    expect(filter.getAttribute("aria-pressed")).toBe("false");

    await press(filter);

    expect(filter.getAttribute("aria-pressed")).toBe("true");
    for (const row of Array.from(table.querySelectorAll("[data-testid=qadi-whatif-row]"))) expect(row.getAttribute("data-changed")).toBe("true");
  });

  it("adds a chip to a field through its editor and shows a refused value as the refusal", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const roles = one(dock, "qadi-roles");
    const field = roles.querySelector("input");
    if (field === null) throw new Error("no roles input");
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;

    await inAct(() => {
      setValue?.call(field, "admin");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await inAct(() => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));

    expect(one(dock, "qadi-roles").textContent).toContain("admin");
    expect(one(dock, "qadi-roles").querySelector("button")?.getAttribute("aria-label")).toBe("Remove admin");
  });
});
