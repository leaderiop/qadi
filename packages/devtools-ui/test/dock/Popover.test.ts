/**
 * The pick popover and the `Lens` toggle, through the real renderer (DVISL-07, ADR-QD-242).
 *
 * The page is a registry the test writes to, a marker element in the light DOM for each guard, and a click
 * the way a keyboard makes one (`detail: 0`, placed by the element it was made on), because happy-dom has
 * no hit testing. The popover lives in the lens overlay's own open root, so its queries are scoped there.
 */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { mountDock, within } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { gatePage } from "../support/lensPage.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const markers: Array<HTMLElement> = [];
afterEach(() => {
  for (const marker of markers.splice(0)) marker.remove();
});

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

const marker = (): HTMLElement => {
  const element = document.createElement("span");
  document.body.appendChild(element);
  markers.push(element);
  return element;
};

/** A click the way a keyboard makes it: no pointer, so the guard is the element it was made on. */
const press = (target: Element): Promise<boolean> =>
  inAct(() => target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 })));

/** A dock over a registry holding the guards `register` adds, open on the Log tab, over `records`. */
const openDock = async (records: ReadonlyArray<StoredRecord>) => {
  const page = gatePage();
  const dock = await inAct(() => mountDock({ gates: page.registry, source: sourceOf(records) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Open Qadi devtools/).click());
  return { page, dock };
};

const lensToggle = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", "Lens");

/** The overlay's open root, where the popover is drawn. */
const overlayRoot = (): ShadowRoot => {
  const root = document.body.querySelector(".qd-lens-host")?.shadowRoot;
  if (root === undefined || root === null) throw new Error("no lens overlay");
  return root;
};

describe("one pick end to end: the toggle, the popover, Open in inspector (DVISL-07, ADR-QD-242)", () => {
  it("turns the lens on, opens a dialog named for the guard in the overlay, and lands focus on the linked decision", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    page.register("g1", guard, { state: "Allowed", decisionId: "e1" });

    await inAct(() => lensToggle(dock).click());
    expect(lensToggle(dock).getAttribute("aria-pressed")).toBe("true");

    await press(guard);

    const dialog = within(overlayRoot()).getByRole("dialog", "Guard: Can");
    expect(dialog.textContent).toContain("State: Allowed");
    expect(dialog.textContent).toContain("ALLOW · Can · react");

    await inAct(() => within(overlayRoot()).getByRole("button", "Open in inspector").click());

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });
});
