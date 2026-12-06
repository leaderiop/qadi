import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { gridWindow } from "../../src/state/Grid.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

/** The scroller's height in the tests that need one: happy-dom has no layout, so `clientHeight` is read as 0 unless a test fixes it. */
const fixClientHeight = (height: number): void => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => height });
  restores.push(() => {
    if (original === undefined) Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
    else Object.defineProperty(HTMLElement.prototype, "clientHeight", original);
  });
};
const restores: Array<() => void> = [];
afterEach(() => {
  for (const restore of restores.splice(0)) restore();
  localStorage.clear();
  vi.restoreAllMocks();
});

const sourceOf = (records: ReadonlyArray<ReturnType<typeof stored>>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

const key = (name: string, init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });

const press = (target: Element, name: string, init: KeyboardEventInit = {}): Promise<boolean> =>
  inAct(() => target.dispatchEvent(key(name, init)));

const settled = (dock: MountedDock, rows: number): Promise<void> =>
  inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(rows)));

const open = (dock: MountedDock): Promise<void> =>
  inAct(() => dock.within.getByRole("button", /^Open Qadi devtools/).click());

/** The data rows: every `row` but the header, which is `aria-rowindex` 1. */
const bodyRows = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  dock.within.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1");

const records = (count: number) => Array.from({ length: count }, (_, i) => stored(`e${i}`, i));

describe("the log grid renders a bounded window (DVISL-04, ADR-QD-242)", () => {
  it("renders a window of a 5,000-record log, moves the roving row with ArrowDown and opens the decision in the inspector on Enter (DVISL-04)", async () => {
    fixClientHeight(320);
    const dock = await inAct(() => mountDock({ capacity: 5000, source: sourceOf(records(5000)) }));
    await settled(dock, 5000);
    await open(dock);

    const grid = dock.within.getByRole("grid", "Decisions");
    expect(grid.getAttribute("aria-rowcount")).toBe("5001");
    const rendered = bodyRows(dock);
    // The window is arithmetic over the scroller's height and offset; at the top, at the bottom or anywhere between, it is the same size.
    const window = gridWindow({ scrollTop: 0, viewportHeight: 320, rowCount: 5000, focusIndex: undefined });
    expect(rendered.length).toBeGreaterThanOrEqual(Math.ceil(320 / 28));
    expect(rendered.length).toBeLessThanOrEqual(100);
    expect(rendered.length).toBe(window.end - window.start);

    const [first, second] = rendered;
    if (first === undefined || second === undefined) throw new Error("no rows rendered");
    await inAct(() => first.focus());
    expect(first.getAttribute("tabindex")).toBe("0");
    await press(first, "ArrowDown");
    expect(second.getAttribute("tabindex")).toBe("0");
    expect(first.getAttribute("tabindex")).toBe("-1");
    expect(dock.root.activeElement).toBe(second);

    await press(second, "Enter");
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    expect(dock.within.getByRole("tab", "Inspector").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });
});
