/**
 * Focus on open waits for the renderer's first commit, never for a frame count (BEH-QD-1079, ADR-QD-245).
 *
 * `requestAnimationFrame` is stubbed to a frame that never comes where a case says so, so a focus that still counted frames
 * would never land: the selected tab is focused at the commit or not at all.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sourceFromRecords } from "@qadi/devtools";
import { mountOpened } from "../src/mount/Eager.ts";
import type { DevtoolsHandle } from "../src/Options.ts";
import { decisionRecord } from "./support/records.ts";

const SELECTED = '[role="tab"][aria-selected="true"]';

const handles: Array<DevtoolsHandle> = [];
const hosts: Array<HTMLElement> = [];

/** A frame asked for is never run. */
const noFrames = (): void => {
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
};

afterEach(() => {
  for (const handle of handles.splice(0)) handle.unmount();
  for (const host of hosts.splice(0)) host.remove();
  vi.unstubAllGlobals();
});

const host = <K extends keyof HTMLElementTagNameMap>(tag: K): HTMLElementTagNameMap[K] => {
  const element = document.body.appendChild(document.createElement(tag));
  hosts.push(element);
  return element;
};

const rootOf = (element: HTMLElement): ShadowRoot | null | undefined => element.children[0]?.shadowRoot;

describe("focus on open, at the renderer's first commit (BEH-QD-1079)", () => {
  // The commit is React's own, scheduled outside `act`, as it is in a browser.
  beforeEach(() => void Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false));
  afterEach(() => void Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true));

  it("BEH-QD-1079: the opened dock focuses its selected tab, with its ring, though no animation frame ever runs", async () => {
    noFrames();
    const element = host("div");
    handles.push(mountOpened(element, {}, () => true));

    await vi.waitFor(() => expect(rootOf(element)?.querySelector(SELECTED)).toBeInstanceOf(HTMLElement));
    const tab = rootOf(element)?.querySelector(SELECTED);
    await vi.waitFor(() => expect(rootOf(element)?.activeElement).toBe(tab));
    expect(tab?.hasAttribute("data-programmatic-focus")).toBe(true);
  });

  it("BEH-QD-1079: a dock opened on a 5,042-row log focuses its selected tab as an empty one does", async () => {
    const records = Array.from({ length: 5_042 }, (_, index) => decisionRecord({ evaluationId: `ev-${index}` }));
    const element = host("div");
    handles.push(mountOpened(element, { source: sourceFromRecords(records), capacity: 10_000 }, () => true));

    await vi.waitFor(() => expect(rootOf(element)?.querySelector('[role="grid"]')?.getAttribute("aria-rowcount")).toBe("5043"));
    const tab = rootOf(element)?.querySelector(SELECTED);
    expect(tab?.textContent).toContain("Log");
    expect(rootOf(element)?.activeElement).toBe(tab);
    expect(tab?.hasAttribute("data-programmatic-focus")).toBe(true);
  });

  it("BEH-QD-1079: when focusIf no longer holds at the commit, focus stays on the host button", async () => {
    noFrames();
    const button = host("button");
    button.focus();
    const element = host("div");
    let checked = 0;
    handles.push(
      mountOpened(element, {}, () => {
        checked += 1;
        return false;
      }),
    );

    await vi.waitFor(() => expect(checked).toBe(1));
    expect(rootOf(element)?.querySelector(SELECTED)).not.toBeNull();
    expect(document.activeElement).toBe(button);
    expect(rootOf(element)?.activeElement).toBeNull();
  });
});
