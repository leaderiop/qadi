import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GapCount, NO_DROPS } from "@qadi/core";
import type { DroppedRecords } from "@qadi/core";
import { makeExternalStore, noFilters } from "@qadi/devtools";
import type { Filters, Source } from "@qadi/devtools";
import { Dock } from "../../src/dock/Shell.tsx";
import { makeLaneSession } from "../../src/state/LaneView.ts";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { PREFERENCES_KEY } from "../../src/Preferences.ts";
import { makeChangesSession } from "../../src/state/ChangesSession.ts";
import { makeGridSession } from "../../src/state/GridSession.ts";
import { makePointsSession } from "../../src/state/PointsSession.ts";
import { makeRunAnnouncements } from "../../src/state/RunAnnouncements.ts";
import { makeTestExportSession } from "../../src/state/TestExportSession.ts";
import { sizeBounds } from "../../src/state/Shell.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { TAB_ORDER } from "../../src/state/Tabs.ts";
import { mountDock, nameOf, within } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import type { DevtoolsHandle } from "../../src/Options.ts";
import { decisionRecord } from "../support/records.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const OPEN_PILL = /^Qadi devtools/;

/** What the pill draws as generated content: the `data-text` of one of its decorations. */
const drawn = (pill: Element, part: string): string | undefined => pill.querySelector(`.qd-pill-${part}`)?.getAttribute("data-text") ?? undefined;

const key = (name: string, init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });

const press = (target: Element, name: string, init: KeyboardEventInit = {}): Promise<boolean> =>
  inAct(() => target.dispatchEvent(key(name, init)));

const open = (dock: MountedDock): Promise<void> => inAct(() => dock.within.getByRole("button", OPEN_PILL).click());

const sourceOf = (records: ReadonlyArray<ReturnType<typeof stored>>, dropped: DroppedRecords = NO_DROPS): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(dropped) }),
});

/** Waits, inside `act`, until the model has published `rows` rows, so what React draws is current. */
const settled = (dock: MountedDock, rows: number): Promise<void> =>
  inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(rows)));

// What a test mounts by hand is released after it, whether or not its body reached the end, so one failure
// does not leave a dock, a key listener or a scope behind for the tests that follow.
const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** `mountDevtools` on a fresh container of the page, released after the test. */
const mountPublic = async (): Promise<{ readonly container: HTMLElement; readonly handle: DevtoolsHandle }> => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const handle = await inAct(() => mountDevtools(container, {}));
  cleanups.push(async () => {
    await inAct(() => handle.unmount());
    container.remove();
  });
  return { container, handle };
};

const viewportOf = (dock: MountedDock): { readonly width: number; readonly height: number } => {
  const win = dock.root.ownerDocument.defaultView;
  return { width: win?.innerWidth ?? 0, height: win?.innerHeight ?? 0 };
};

describe("mountDevtools renders the verdict's shell into the open root (ADR-QD-242, DVISL-02)", () => {
  it("renders one pill named with the counts, and nothing in the light DOM but the host", async () => {
    const { container } = await mountPublic();

    const host = container.children[0];
    const root = host?.shadowRoot;
    expect(container.children.length).toBe(1);
    expect(host?.children.length).toBe(0);
    if (root === null || root === undefined) throw new Error("no open root");
    const pills = within(root).queryAllByRole("button", "Qadi devtools: 0 allowed, 0 denied, 0 failed. Open with Alt+Shift+Q.");
    expect(pills.length).toBe(1);
    expect(pills[0]?.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens a region named Qadi devtools with a tablist of eleven tabs whose last reads Guards when the pill is clicked", async () => {
    const { container } = await mountPublic();
    const root = container.children[0]?.shadowRoot;
    if (root === null || root === undefined) throw new Error("no open root");
    const queries = within(root);

    await inAct(() => queries.getByRole("button", OPEN_PILL).click());

    expect(queries.getByRole("region", "Qadi devtools")).toBeDefined();
    const tabs = queries.queryAllByRole("tab");
    expect(queries.getByRole("tablist", "Qadi devtools sections")).toBeDefined();
    expect(tabs.length).toBe(11);
    expect(tabs.at(-1)?.textContent).toBe("Guards");
    expect(queries.queryByRole("button", OPEN_PILL)).toBeNull();
  });

  it("leaves the container empty when it unmounts", async () => {
    const { container, handle } = await mountPublic();
    expect(container.children.length).toBe(1);

    await inAct(() => handle.unmount());

    expect(container.children.length).toBe(0);
  });
});

describe("the collapsed pill (DVISL-02, BEH-QD-936)", () => {
  it("follows pillView: counts by verdict, and the drop short form only after a drop", async () => {
    const records = [stored("a", 1), stored("b", 2), stored("c", 3), stored("d", 4, "deny"), stored("e", 5, "deny"), stored("f", 6, "fail")];
    const quiet = await inAct(() => mountDock({ source: sourceOf(records) }));
    await settled(quiet, 6);

    const pill = quiet.within.getByRole("button", OPEN_PILL);
    expect(pill.getAttribute("aria-label")).toBe("Qadi devtools: 3 allowed, 2 denied, 1 failed. Open with Alt+Shift+Q.");
    expect(pill.textContent).toBe("qadi");
    expect(drawn(pill, "allow")).toBe("✓ 3");
    expect(drawn(pill, "deny")).toBe("✕ 2");
    expect(drawn(pill, "failed")).toBe("! 1");
    expect(drawn(pill, "dropped")).toBeUndefined();

    const lossy = await inAct(() =>
      mountDock({ source: sourceOf(records, { serverQueue: 4, disconnectGap: GapCount.Exact({ count: 0 }) }) }),
    );
    await settled(lossy, 6);
    await inAct(() => vi.waitFor(() => expect(drawn(lossy.within.getByRole("button", OPEN_PILL), "dropped")).toBe("4 dropped")));

    expect(lossy.within.getByRole("button", OPEN_PILL).getAttribute("aria-label")).toBe(
      "Qadi devtools: 3 allowed, 2 denied, 1 failed, 4 dropped. Open with Alt+Shift+Q.",
    );
  });

  it("says an unknown gap as `dropped: unknown`, never as zero", async () => {
    const dock = await inAct(() =>
      mountDock({ source: sourceOf([stored("a", 1)], { serverQueue: 0, disconnectGap: GapCount.Unknown() }) }),
    );

    await inAct(() => vi.waitFor(() => expect(drawn(dock.within.getByRole("button", OPEN_PILL), "dropped")).toBe("dropped: unknown")));
  });

  it("reads the toggle hint from the platform the mount read once: ⌥⇧Q on Apple, Alt+Shift+Q elsewhere", async () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    const apple = await inAct(() => mountDock());
    expect(apple.within.getByRole("button", OPEN_PILL).querySelector(".qd-pill-hint")?.getAttribute("data-text")).toBe("⌥⇧Q");

    vi.stubGlobal("navigator", { platform: "Linux x86_64" });
    const other = await inAct(() => mountDock());
    expect(other.within.getByRole("button", OPEN_PILL).querySelector(".qd-pill-hint")?.getAttribute("data-text")).toBe("Alt+Shift+Q");
  });

  it("shows the host's own toggle key in the hint", async () => {
    vi.stubGlobal("navigator", { platform: "Linux x86_64" });

    const dock = await inAct(() => mountDock({ shell: { toggleKey: { code: "KeyD", ctrl: true } } }));

    expect(dock.within.getByRole("button", OPEN_PILL).querySelector(".qd-pill-hint")?.getAttribute("data-text")).toBe("Ctrl+D");
  });

  it("moves no focus when it first renders", async () => {
    const dock = await inAct(() => mountDock());

    expect(dock.root.activeElement).toBeNull();
  });
});

describe("the open shell's toolbar (DVISL-02, BEH-QD-936)", () => {
  it("names the theme, cycles it system, light, dark, and the host's data-theme follows", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const host = dock.root.host;
    expect(host.hasAttribute("data-theme")).toBe(false);

    await inAct(() => dock.within.getByRole("button", "Theme: system").click());
    expect(dock.within.queryByRole("button", "Theme: light")).not.toBeNull();
    expect(host.getAttribute("data-theme")).toBe("light");

    await inAct(() => dock.within.getByRole("button", "Theme: light").click());
    expect(dock.within.queryByRole("button", "Theme: dark")).not.toBeNull();
    expect(host.getAttribute("data-theme")).toBe("dark");

    await inAct(() => dock.within.getByRole("button", "Theme: dark").click());
    expect(dock.within.queryByRole("button", "Theme: system")).not.toBeNull();
    expect(host.hasAttribute("data-theme")).toBe(false);
  });

  it("names the placement action, and moves the dock to the other edge and back", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const region = (): HTMLElement => dock.within.getByRole("region", "Qadi devtools");
    expect(region().classList.contains("qd-dock--bottom")).toBe(true);

    await inAct(() => dock.within.getByRole("button", "Dock to the right").click());

    expect(region().classList.contains("qd-dock--right")).toBe(true);
    expect(region().style.getPropertyValue("--qd-size")).toBe("420px");

    await inAct(() => dock.within.getByRole("button", "Dock to the bottom").click());

    expect(region().classList.contains("qd-dock--bottom")).toBe(true);
    expect(region().style.getPropertyValue("--qd-size")).toBe("320px");
  });

  it("collapses to the pill, and the pill opens it again", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);

    await inAct(() => dock.within.getByRole("button", "Collapse to pill").click());

    expect(dock.within.queryByRole("region", "Qadi devtools")).toBeNull();
    expect(dock.within.queryByRole("button", OPEN_PILL)).not.toBeNull();
  });

  it("shows the toggle chord as the collapse control's tooltip", async () => {
    vi.stubGlobal("navigator", { platform: "Linux x86_64" });
    const dock = await inAct(() => mountDock());
    await open(dock);

    expect(dock.within.getByRole("button", "Collapse to pill").getAttribute("title")).toBe("Alt+Shift+Q");
  });

  it("restores the placement and size on the next mount, which still starts collapsed", async () => {
    const first = await inAct(() => mountDock());
    await open(first);
    await inAct(() => first.within.getByRole("button", "Dock to the right").click());
    await inAct(() => first.handle.unmount());
    expect(localStorage.getItem(PREFERENCES_KEY)).toContain('"placement":"right"');

    const second = await inAct(() => mountDock());

    expect(second.within.queryByRole("region", "Qadi devtools")).toBeNull();
    await open(second);
    expect(second.within.getByRole("region", "Qadi devtools").classList.contains("qd-dock--right")).toBe(true);
    expect(second.within.getByRole("button", "Dock to the bottom")).toBeDefined();
  });
});

describe("the resize separator (DVISL-02, BEH-QD-937)", () => {
  const separatorOf = (dock: MountedDock): HTMLElement => dock.within.getByRole("separator", "Resize dock");
  const sizeOf = (dock: MountedDock): number => Number(separatorOf(dock).getAttribute("aria-valuenow"));

  it("reports its orientation and a minimum of 120, a maximum of 90% of the axis, and the current size", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const separator = separatorOf(dock);

    expect(separator.getAttribute("aria-orientation")).toBe("horizontal");
    expect(separator.getAttribute("aria-valuemin")).toBe("120");
    expect(separator.getAttribute("aria-valuemax")).toBe(String(sizeBounds("bottom", viewportOf(dock)).max));
    expect(separator.getAttribute("aria-valuenow")).toBe("320");
    expect(separator.tabIndex).toBe(0);
    expect(dock.within.getByRole("region", "Qadi devtools").style.getPropertyValue("--qd-size")).toBe("320px");
  });

  it("grows on ArrowUp by 16, shrinks on ArrowDown by 16, grows by 64 with Shift, and ignores the cross-axis arrows at the bottom", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const separator = separatorOf(dock);

    await press(separator, "ArrowUp");
    expect(sizeOf(dock)).toBe(336);
    await press(separator, "ArrowDown");
    expect(sizeOf(dock)).toBe(320);
    await press(separator, "ArrowUp", { shiftKey: true });
    expect(sizeOf(dock)).toBe(384);
    await press(separator, "ArrowLeft");
    await press(separator, "ArrowRight");
    expect(sizeOf(dock)).toBe(384);
    expect(dock.within.getByRole("region", "Qadi devtools").style.getPropertyValue("--qd-size")).toBe("384px");
  });

  it("goes to the bounds on Home and End, and stops there", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const separator = separatorOf(dock);
    const { min, max } = sizeBounds("bottom", viewportOf(dock));

    await press(separator, "Home");
    expect(sizeOf(dock)).toBe(min);
    await press(separator, "ArrowDown");
    expect(sizeOf(dock)).toBe(min);
    await press(separator, "End");
    expect(sizeOf(dock)).toBe(max);
    await press(separator, "ArrowUp", { shiftKey: true });
    expect(sizeOf(dock)).toBe(max);
  });

  it("follows the placement: at the right ArrowLeft grows, ArrowRight shrinks, ArrowUp changes nothing, Home and End go to the bounds", async () => {
    const dock = await inAct(() => mountDock({ shell: { placement: "right" } }));
    await open(dock);
    const separator = separatorOf(dock);
    expect(separator.getAttribute("aria-orientation")).toBe("vertical");
    expect(sizeOf(dock)).toBe(420);

    await press(separator, "ArrowLeft");
    expect(sizeOf(dock)).toBe(436);
    await press(separator, "ArrowRight");
    expect(sizeOf(dock)).toBe(420);
    await press(separator, "ArrowUp");
    await press(separator, "ArrowDown");
    expect(sizeOf(dock)).toBe(420);
    const { min, max } = sizeBounds("right", viewportOf(dock));
    await press(separator, "Home");
    expect(sizeOf(dock)).toBe(min);
    await press(separator, "End");
    expect(sizeOf(dock)).toBe(max);
  });

  it("drags with pointer capture: the size follows the pointer to the page edge, never past a bound, and the drag ends on release", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const separator = separatorOf(dock);
    const { height } = viewportOf(dock);
    const pointer = (type: string, clientY: number): PointerEvent =>
      new PointerEvent(type, { pointerId: 3, clientX: 10, clientY, bubbles: true, cancelable: true });

    await inAct(() => separator.dispatchEvent(pointer("pointermove", height - 200)));
    expect(sizeOf(dock)).toBe(320);

    await inAct(() => separator.dispatchEvent(pointer("pointerdown", height - 320)));
    expect(separator.classList.contains("qd-separator--dragging")).toBe(true);
    await inAct(() => separator.dispatchEvent(pointer("pointermove", height - 200)));
    expect(sizeOf(dock)).toBe(200);
    await inAct(() => separator.dispatchEvent(pointer("pointermove", height - 5)));
    expect(sizeOf(dock)).toBe(120);
    await inAct(() => separator.dispatchEvent(pointer("pointerup", height - 5)));
    expect(separator.classList.contains("qd-separator--dragging")).toBe(false);
    await inAct(() => separator.dispatchEvent(pointer("pointermove", height - 300)));
    expect(sizeOf(dock)).toBe(120);
  });
});

describe("the tablist (DVISL-04, BEH-QD-941)", () => {
  const tabsOf = (dock: MountedDock): ReadonlyArray<HTMLElement> => dock.within.queryAllByRole("tab");
  const selectedOf = (dock: MountedDock): HTMLElement | undefined =>
    tabsOf(dock).find((tab) => tab.getAttribute("aria-selected") === "true");
  const selectedName = (dock: MountedDock): string | undefined => {
    const tab = selectedOf(dock);
    return tab === undefined ? undefined : nameOf(dock.root, tab);
  };

  it("labels the eleven tabs Log, Inspector, Changes, Policies, Roles, Services, Simulator, Pins, Access, Sandbox and Guards, with roving tabindex", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);

    expect(tabsOf(dock).map((tab) => nameOf(dock.root, tab))).toEqual([
      "Log",
      "Inspector",
      "Changes",
      "Policies",
      "Roles",
      "Services",
      "Simulator",
      "Pins",
      "Access",
      "Sandbox",
      "Guards",
    ]);
    expect(tabsOf(dock).map((tab) => tab.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1]);
    expect(tabsOf(dock).map((tab) => tab.getAttribute("aria-selected"))).toEqual([
      "true",
      "false",
      "false",
      "false",
      "false",
      "false",
      "false",
      "false",
      "false",
      "false",
      "false",
    ]);
  });

  it("shows the Log count in an aria-hidden element, so the tab's name stays Log while its text reads Log 5,000", async () => {
    const records = Array.from({ length: 5000 }, (_, i) => stored(`e${String(i)}`, i));
    const dock = await inAct(() => mountDock({ source: sourceOf(records), capacity: 6000 }));
    await settled(dock, 5000);
    await open(dock);

    const log = tabsOf(dock)[0];
    expect(log?.textContent).toBe("Log 5,000");
    expect(log === undefined ? "" : nameOf(dock.root, log)).toBe("Log");
    const count = log?.querySelector(".qd-tab-count");
    expect(count?.getAttribute("aria-hidden")).toBe("true");
    expect(count?.textContent).toBe("5,000");
    expect(tabsOf(dock)[1]?.querySelector(".qd-tab-count")).toBeNull();
  });

  it("moves with ArrowRight to the next tab, selecting and focusing it, and wraps from Guards to Log", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    expect(dock.root.activeElement).toBe(selectedOf(dock));

    await press(selectedOf(dock) ?? dock.root.host, "ArrowRight");
    expect(selectedName(dock)).toBe("Inspector");
    expect(dock.root.activeElement).toBe(selectedOf(dock));
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");

    await press(selectedOf(dock) ?? dock.root.host, "ArrowLeft");
    expect(selectedName(dock)).toBe("Log");

    await press(selectedOf(dock) ?? dock.root.host, "End");
    expect(selectedName(dock)).toBe("Guards");
    expect(dock.root.activeElement).toBe(selectedOf(dock));

    await press(selectedOf(dock) ?? dock.root.host, "ArrowRight");
    expect(selectedName(dock)).toBe("Log");
    expect(dock.root.activeElement).toBe(selectedOf(dock));

    await press(selectedOf(dock) ?? dock.root.host, "Home");
    expect(selectedName(dock)).toBe("Log");
  });

  it("leaves the vertical arrows and Tab to the page", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const tab = selectedOf(dock);

    // `dispatchEvent` answers false when a handler called preventDefault, and true when the page keeps the key.
    for (const name of ["ArrowDown", "ArrowUp", "Tab"]) expect(tab === undefined ? undefined : await press(tab, name)).toBe(true);

    expect(selectedName(dock)).toBe("Log");
  });

  it("scrolls the focused tab into view inside the tablist", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const dock = await inAct(() => mountDock());
    await open(dock);
    scroll.mockClear();

    await press(selectedOf(dock) ?? dock.root.host, "ArrowRight");

    expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
  });

  it("reaches the Changes tab by ArrowRight and by focus at a 320 px dock width, the tablist scrolling inside its own box", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const dock = await inAct(() => mountDock());
    await open(dock);
    await inAct(() => dock.sessions.shell.place("right"));
    await inAct(() => dock.sessions.shell.resize(320));
    // The dock is 320 px wide here, and eleven tabs do not fit it: the tablist is the box that scrolls.
    expect(dock.within.getByRole("region", "Qadi devtools").style.getPropertyValue("--qd-size")).toBe("320px");
    expect(declarationsOf(ISLAND_CSS, ".qd-tablist").get("overflow-x")).toBe("auto");
    expect(tabsOf(dock).length).toBe(11);

    await press(dock.within.getByRole("tab", /^Log/), "ArrowRight");
    scroll.mockClear();
    await press(selectedOf(dock) ?? dock.root.host, "ArrowRight");

    const changes = dock.within.getByRole("tab", /^Changes/);
    expect(selectedOf(dock)).toBe(changes);
    expect(dock.root.activeElement).toBe(changes);
    expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(scroll.mock.contexts).toContain(changes);
  });

  it("clicking a tab selects it and the tabpanel is labelled by it", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const roles = dock.within.getByRole("tab", /^Roles/);

    await inAct(() => roles.click());

    const panel = dock.within.getByRole("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(roles.id);
    expect(panel.tabIndex).toBe(0);
    expect(panel.getAttribute("data-focus")).toBe("panel");
    expect(dock.within.getByRole("tabpanel", "Roles")).toBe(panel);
  });

  it("resolves every aria-controls and aria-labelledby inside the dock's root, with ids unique within it", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    const simulator = dock.within.getByRole("tab", /^Simulator/);
    await inAct(() => simulator.click());
    // The click took: the references below are checked with the Simulator's panel open, not the Log's.
    expect(simulator.getAttribute("aria-selected")).toBe("true");

    const references = Array.from(dock.root.querySelectorAll("[aria-controls], [aria-labelledby]"));
    expect(references.length).toBeGreaterThanOrEqual(8);
    for (const element of references) {
      for (const attribute of ["aria-controls", "aria-labelledby"]) {
        const value = element.getAttribute(attribute);
        if (value === null) continue;
        for (const id of value.split(/\s+/)) expect(dock.root.getElementById(id)).not.toBeNull();
      }
    }
    const ids = Array.from(dock.root.querySelectorAll("[id]")).map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The tabs, the panel, and the guard-registry strip item the `Lens` toggle names as its reason.
    expect(ids.length).toBe(TAB_ORDER.length + 2);
  });
});

describe("the status strip (DVISL-06, BEH-QD-948)", () => {
  it("shows the four items of stripItems a dock handed no wiring has, in order, each dot aria-hidden, and the words carry the state", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);

    const items = Array.from(dock.root.querySelectorAll(".qd-strip-item"));

    expect(items.map((item) => item.textContent)).toEqual([
      "no source",
      "no guard registry",
      "no redaction stated",
      "no records lost",
    ]);
    expect(items.every((item) => item.querySelector(".qd-strip-dot")?.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(dock.root.querySelector(".qd-strip")?.getAttribute("role")).toBeNull();
  });

  it("states the redaction the newest record carries, so the strip never says none when a row is marked erased", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([decisionRecord({ evaluationId: "r1", erased: { resourceId: 1 } })]) }));
    await open(dock);
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-erased-mark]")).not.toBeNull()));

    const items = Array.from(dock.root.querySelectorAll(".qd-strip-item")).map((item) => item.textContent);

    expect(items).toContain("erases: resource id");
    expect(items).not.toContain("no redaction stated");
  });
});

describe("the live regions (DVISL-04, BEH-QD-944)", () => {
  it("has a polite status region and one alert region, both empty from mount, collapsed or open", async () => {
    const dock = await inAct(() => mountDock());
    const regions = (): { readonly status: HTMLElement; readonly alert: HTMLElement } => ({
      status: dock.within.getByRole("status"),
      alert: dock.within.getByRole("alert"),
    });

    expect(regions().status.textContent).toBe("");
    expect(regions().alert.textContent).toBe("");
    expect(regions().status.getAttribute("aria-live")).toBe("polite");
    expect(regions().status.getAttribute("aria-atomic")).toBe("true");
    expect(dock.root.querySelectorAll("[role=alert]").length).toBe(1);

    await open(dock);

    expect(regions().status.textContent).toBe("");
    expect(regions().alert.textContent).toBe("");
    expect(dock.root.querySelectorAll("[role=alert]").length).toBe(1);
    expect(dock.root.querySelectorAll("[aria-live]").length).toBe(1);
  });

  it("shows the announcer's two texts and nothing else", async () => {
    const dock = await inAct(() => mountDock());
    const polite = makeExternalStore("");
    const alert = makeExternalStore("");
    const host = document.createElement("div");
    document.body.appendChild(host);
    const react = createRoot(host);
    const scope = Scope.makeUnsafe();
    cleanups.push(async () => {
      await inAct(() => react.unmount());
      Effect.runSync(Scope.close(scope, Exit.void));
      host.remove();
    });
    const grid = Effect.runSync(makeGridSession(dock.model.timeline, makeExternalStore<Filters>(noFilters)).pipe(Scope.provide(scope)));
    const lane = Effect.runSync(makeLaneSession(dock.model.sandboxLane).pipe(Scope.provide(scope)));
    const points = Effect.runSync(makePointsSession().pipe(Scope.provide(scope)));
    const changes = Effect.runSync(makeChangesSession(dock.model, points).pipe(Scope.provide(scope)));
    const exporter = Effect.runSync(makeTestExportSession({ catalog: () => undefined, declared: () => undefined }).pipe(Scope.provide(scope)));
    const runs = Effect.runSync(makeRunAnnouncements(dock.model, () => undefined).pipe(Scope.provide(scope)));
    await inAct(() =>
      react.render(
        createElement(Dock, {
          grid,
          lane,
          points,
          changes,
          exporter,
          runs,
          root: dock.root,
          model: dock.model,
          sessions: dock.sessions,
          announcer: { polite, alert, announce: () => undefined },
          ids: { tabs: TAB_ORDER.map((tab) => ({ tab, id: `own-${tab}` })), panel: "own-panel", guards: "own-guards", logTitle: "own-log-title" },
          viewport: { subscribe: () => () => undefined, width: () => 1000, height: () => 800 },
          onFirstCommit: () => undefined,
        }),
      ),
    );
    expect(host.querySelector("[role=status]")?.textContent).toBe("");

    await inAct(() => polite.set("2 new: 1 allowed, 1 denied"));
    await inAct(() => alert.set("Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions."));

    expect(host.querySelector("[role=status]")?.textContent).toBe("2 new: 1 allowed, 1 denied");
    expect(host.querySelector("[role=alert]")?.textContent).toBe(
      "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.",
    );
    expect(host.querySelectorAll("[role=alert]").length).toBe(1);
  });
});

describe("focus across the shadow boundary (DVISL-02, BEH-QD-945)", () => {
  it("moves focus to the selected tab when the dock opens, and to the pill when it collapses", async () => {
    const dock = await inAct(() => mountDock());

    await open(dock);

    expect(dock.root.activeElement?.getAttribute("role")).toBe("tab");
    expect(dock.root.activeElement?.getAttribute("aria-selected")).toBe("true");

    await inAct(() => dock.within.getByRole("button", "Collapse to pill").click());

    expect(dock.root.activeElement?.getAttribute("data-focus")).toBe("pill");
  });

  it("focuses the tab that is selected, not the first, when the dock reopens", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);
    await inAct(() => dock.within.getByRole("tab", "Services").click());
    await inAct(() => dock.within.getByRole("button", "Collapse to pill").click());

    await open(dock);

    expect(dock.root.activeElement?.textContent).toBe("Services");
  });

  it("moves focus on the toggle key too, since it is the shell state that changes", async () => {
    const dock = await inAct(() => mountDock());

    await inAct(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyQ", altKey: true, shiftKey: true, cancelable: true })));
    expect(dock.root.activeElement?.getAttribute("role")).toBe("tab");

    await inAct(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyQ", altKey: true, shiftKey: true, cancelable: true })));
    expect(dock.root.activeElement?.getAttribute("data-focus")).toBe("pill");
  });

  it("never reads the document's active element, which is the host", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);

    expect(document.activeElement).toBe(dock.root.host);
    expect(dock.root.activeElement).not.toBe(dock.root.host);
  });
});
