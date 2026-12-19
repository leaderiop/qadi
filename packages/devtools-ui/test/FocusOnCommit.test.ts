/**
 * Focus on open waits for the renderer's first commit, never for a frame count (BEH-QD-1079, ADR-QD-245).
 *
 * `requestAnimationFrame` is stubbed to a frame that never comes where a case says so, so a focus that still counted frames
 * would never land: the selected tab is focused at the commit or not at all.
 */
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sourceFromRecords } from "@qadi/devtools";
import { dockRenderer } from "../src/dock/Renderer.tsx";
import { focusSelectedTab, mountIsland } from "../src/Mount.ts";
import type { IslandInput, IslandRenderer } from "../src/Mount.ts";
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
  vi.restoreAllMocks();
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

/** The fibers waiting on a run's first commit: `Deferred`'s own list of the waiters it will resume. */
const waiters = (input: IslandInput | undefined): number => input?.committed.resumes?.length ?? 0;

/** Draws a selected tab into the root for as long as the run lasts, and never commits: the chunk that would never came. */
const neverCommits = (inputs: Array<IslandInput>) => (input: IslandInput) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      inputs.push(input);
      const tab = input.root.ownerDocument.createElement("button");
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", "true");
      return input.root.appendChild(tab);
    }),
    (tab) => Effect.sync(() => tab.remove()),
  );

/** One macrotask: a fiber resumed by a completed `Deferred` has run by then. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("a renderer that never commits (BEH-QD-1079)", () => {
  it("BEH-QD-1079: the opened dock moves no focus, and once unmounted no fiber waits on its commit", async () => {
    noFrames();
    const inputs: Array<IslandInput> = [];
    vi.spyOn(dockRenderer, "render").mockImplementation(neverCommits(inputs));
    const button = host("button");
    button.focus();
    const handle = mountOpened(host("div"), {}, () => true);
    const [input] = inputs;

    await settled();
    expect(waiters(input)).toBe(1);
    expect(document.activeElement).toBe(button);

    handle.unmount();
    await vi.waitFor(() => expect(waiters(input)).toBe(0));
    expect(input === undefined ? undefined : Deferred.isDoneUnsafe(input.committed)).toBe(false);
    expect(document.activeElement).toBe(button);
  });
});

describe("a committed dock with no selected tab (BEH-QD-1079)", () => {
  it("BEH-QD-1079: focusing the selected tab of a root that draws none moves no focus and throws nothing", () => {
    const button = host("button");
    button.focus();
    const root = host("div").attachShadow({ mode: "open" });
    root.appendChild(root.ownerDocument.createElement("button")).setAttribute("role", "tab");

    expect(() => focusSelectedTab(root)).not.toThrow();
    expect(root.activeElement).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

describe("focus across a rebuild, at the new run's first commit (BEH-QD-1079)", () => {
  /** A dock mounted over a renderer that never commits on its own, with its first tab holding focus. */
  const focusedDock = () => {
    noFrames();
    const inputs: Array<IslandInput> = [];
    const renderer: IslandRenderer = { render: neverCommits(inputs) };
    const handle = mountIsland(host("div"), { subjectKey: "alice" }, renderer, "Tab");
    handles.push(handle);
    const [first] = inputs;
    first?.root.querySelector<HTMLElement>(SELECTED)?.focus();
    return { inputs, handle, first };
  };

  it("BEH-QD-1079: a first run waits on nothing, and a rebuilt dock that held focus takes it at its commit, not before", async () => {
    const { inputs, handle, first } = focusedDock();
    await settled();
    expect(waiters(first)).toBe(0);
    expect(first?.root.activeElement).toBe(first?.root.querySelector(SELECTED));

    handle.configure({ subjectKey: "bob" });
    await vi.waitFor(() => expect(inputs.length).toBe(2));
    const next = inputs[1];
    const tab = next?.root.querySelector<HTMLElement>(SELECTED);
    expect(tab).toBeInstanceOf(HTMLElement);
    await settled();
    expect(waiters(next)).toBe(1);
    expect(next?.root.activeElement).toBeNull();

    if (next !== undefined) Deferred.doneUnsafe(next.committed, Effect.void);
    await vi.waitFor(() => expect(next?.root.activeElement).toBe(tab));
    expect(tab?.hasAttribute("data-programmatic-focus")).toBe(true);
  });

  it("BEH-QD-1079: a rebuilt dock whose renderer never commits moves nothing, and once unmounted no fiber waits", async () => {
    const { inputs, handle } = focusedDock();

    handle.configure({ subjectKey: "bob" });
    await vi.waitFor(() => expect(inputs.length).toBe(2));
    const next = inputs[1];
    await settled();
    expect(waiters(next)).toBe(1);

    handle.unmount();
    await vi.waitFor(() => expect(waiters(next)).toBe(0));
    expect(next?.root.activeElement ?? null).toBeNull();
  });

  it("BEH-QD-1079: a rebuilt dock that did not hold focus waits on nothing", async () => {
    const { inputs, handle, first } = focusedDock();
    first?.root.querySelector<HTMLElement>(SELECTED)?.blur();

    handle.configure({ subjectKey: "bob" });
    await vi.waitFor(() => expect(inputs.length).toBe(2));
    await settled();
    expect(waiters(inputs[1])).toBe(0);
  });
});
