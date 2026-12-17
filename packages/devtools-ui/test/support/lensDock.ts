/**
 * What the ported lens tests share: the toolbar's `Lens` toggle, the overlay's boxes, the pick's row and the stubs
 * happy-dom needs because it performs no layout and no hit testing.
 *
 * Each ported file keeps its own registry and guard builders where the old file did; what is here is only what reads
 * the island: a button, the overlay root and the page's pointer.
 */
import { afterEach } from "vitest";
import { inAct } from "../dock/act.ts";
import { boxIds, boxOfGate, hitting } from "./lensPage.ts";
import type { MountedDock } from "./mountDock.ts";

/** The toolbar's `Lens` toggle, which replaced the Guards tab's pick button. */
export const lensToggle = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", "Lens");

/** Whether the toggle reads as on: picking, or a pick's popover open. */
export const lensOn = (dock: MountedDock): boolean => lensToggle(dock).getAttribute("aria-pressed") === "true";

/** Presses the toolbar's `Lens` toggle. */
export const pressLens = (dock: MountedDock): Promise<void> => inAct(() => lensToggle(dock).click());

/** The Guards tab's instance rows the pick marked. */
export const pickedRows = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-instance]")).filter((row) => row.dataset["qadiPicked"] === "true");

/** Every instance row the Guards tab lists. */
export const instanceRows = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-instance]"));

/** The ids of the boxes the overlay marks as hovered. */
export const hoveredIds = (): ReadonlyArray<string> =>
  boxIds().filter((id) => boxOfGate(id)?.classList.contains("qd-lens-box--hovered") === true);

let undoHit: (() => void) | undefined;

/** Makes the page's hit test answer `element` (or nothing); undone after the test. */
export const pointingAt = (element: Element | null): void => {
  undoHit?.();
  undoHit = hitting(document, element === null ? [] : [element]);
};

afterEach(() => {
  undoHit?.();
  undoHit = undefined;
});

/** A pointer move over the page, at a point the hit test is stubbed for. */
export const moveOverPage = (): Promise<boolean> =>
  inAct(() => document.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 5, clientY: 5 })));

/** A click on the page's document, at a point the hit test is stubbed for; answers whether its default action was left alone. */
export const clickDocument = (): Promise<boolean> =>
  inAct(() => document.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })));

/** Escape, as the page's own keyboard sends it. */
export const pressEscape = (): Promise<boolean> =>
  inAct(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
