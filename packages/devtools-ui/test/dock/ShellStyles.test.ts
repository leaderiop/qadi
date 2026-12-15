import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { describe, expect, it, vi } from "vitest";
import { GapCount, NO_DROPS } from "@qadi/core";
import type { DroppedRecords } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";

const rule = (selector: string, media?: string): ReadonlyMap<string, string> =>
  declarationsOf(ISLAND_CSS, selector, media === undefined ? {} : { media });

/** The stated declarations of `selector`, each compared as the stylesheet writes it. */
const declares = (selector: string, expected: Readonly<Record<string, string>>, media?: string): void => {
  const found = rule(selector, media);
  expect(found.size, `${selector} has a rule`).toBeGreaterThan(0);
  for (const [property, value] of Object.entries(expected)) expect(found.get(property), `${selector} ${property}`).toBe(value);
};

const open = (dock: MountedDock): Promise<void> => inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());

const sourceOf = (dropped: DroppedRecords = NO_DROPS): Source => ({
  read: Effect.succeed({ backlog: [], live: Stream.empty, dropped: Effect.succeed(dropped) }),
});

describe("the shell's rules (DVISL-02, DVISL-04, DVISL-06, ADR-QD-242)", () => {
  it(".qd-pill is a fixed 36 px pill --qd-space-lg plus the safe area from the bottom right, raised, bordered, round and shadowed", () => {
    declares(".qd-pill", {
      position: "fixed",
      right: "calc(var(--qd-space-lg) + env(safe-area-inset-right))",
      bottom: "calc(var(--qd-space-lg) + env(safe-area-inset-bottom))",
      height: "36px",
      background: "var(--qd-raised)",
      border: "1px solid var(--qd-border-strong)",
      "border-radius": "999px",
      "box-shadow": "var(--qd-shadow)",
      "font-variant-numeric": "tabular-nums",
      "max-width": "calc(100vw - 2 * var(--qd-space-lg))",
      "z-index": "2147483647",
    });
  });

  it("draws the pill's glyph, counts and chord as generated content, keeping their colours", () => {
    expect(rule(".qd-pill-mark::before").get("content")).toBe('"◆ "');
    for (const part of ["allow", "deny", "failed", "dropped", "hint"]) {
      expect(rule(`.qd-pill-${part}::before`).get("content"), part).toBe("attr(data-text)");
    }
    declares(".qd-pill-allow", { color: "var(--qd-allow)", "font-weight": "600" });
    declares(".qd-pill-deny", { color: "var(--qd-deny)", "font-weight": "600" });
    declares(".qd-pill-failed", { color: "var(--qd-warn)", "font-weight": "600" });
    declares(".qd-pill-hint", { color: "var(--qd-muted)" });
  });

  it(".qd-dock overlays the page above everything, and each placement fills its edge at --qd-size with one 1 px border on the page-facing side", () => {
    declares(".qd-dock", {
      position: "fixed",
      background: "var(--qd-surface)",
      "box-shadow": "var(--qd-shadow)",
      "z-index": "2147483647",
    });
    declares(".qd-dock--bottom", {
      left: "0",
      right: "0",
      bottom: "0",
      height: "var(--qd-size)",
      "border-top": "1px solid var(--qd-border-strong)",
    });
    declares(".qd-dock--right", {
      top: "var(--qd-banner-block, 0px)",
      right: "0",
      bottom: "0",
      width: "var(--qd-size)",
      "border-left": "1px solid var(--qd-border-strong)",
    });
  });

  it(".qd-dock-body is a size container that hides its own horizontal overflow", () => {
    declares(".qd-dock-body", { "container-type": "inline-size", "overflow-x": "hidden" });
  });

  it(".qd-separator has a 12 px hit area around a 4 px strong line, accent on hover, focus and drag, and the resize cursor of its axis", () => {
    declares(".qd-separator", {
      padding: "var(--qd-space-xs)",
      "background-color": "var(--qd-border-strong)",
      "background-clip": "content-box",
    });
    declares(".qd-separator--bottom", { height: "12px", "padding-inline": "0", cursor: "ns-resize" });
    declares(".qd-separator--right", { width: "12px", "padding-block": "0", cursor: "ew-resize" });
    for (const selector of [".qd-separator:hover", ".qd-separator:focus-visible", ".qd-separator--dragging"]) {
      declares(selector, { "background-color": "var(--qd-accent)" });
    }
  });

  it(".qd-toolbar is a wrapping flex row of 8 px padding on the raised fill", () => {
    declares(".qd-toolbar", { display: "flex", "flex-wrap": "wrap", padding: "var(--qd-space-sm)", background: "var(--qd-raised)" });
  });

  it(".qd-button is 32 px high at 12 px with a strong 4 px-radius border, accent when pressed and 40% when disabled", () => {
    declares(".qd-button", {
      "min-height": "32px",
      padding: "0 var(--qd-space-sm)",
      "font-size": "12px",
      border: "1px solid var(--qd-border-strong)",
      "border-radius": "4px",
    });
    declares('.qd-button[aria-pressed="true"]', {
      background: "var(--qd-accent)",
      color: "var(--qd-on-accent)",
      "font-weight": "600",
    });
    declares('.qd-button[aria-disabled="true"]', { opacity: "0.4" });
  });

  it(".qd-tablist scrolls inside its own box, and .qd-tab is 32 px high, muted, and joined to its panel with an accent underline when selected", () => {
    declares(".qd-tablist", { "overflow-x": "auto" });
    declares(".qd-tab", {
      "min-height": "32px",
      padding: "0 var(--qd-space-md)",
      color: "var(--qd-muted)",
      "font-size": "12px",
      "border-bottom": "2px solid transparent",
    });
    declares('.qd-tab[aria-selected="true"]', {
      color: "var(--qd-text)",
      "font-weight": "600",
      "border-bottom-color": "var(--qd-accent)",
      background: "var(--qd-surface)",
    });
    declares(".qd-tab-count", { "font-size": "11px", color: "var(--qd-muted)" });
  });

  it(".qd-strip wraps its items 4 px by 16 px apart, and each dot is 8 px with one tone class per state, the absent dot filled muted and never in a verdict colour (L-08)", () => {
    declares(".qd-strip", { display: "flex", "flex-wrap": "wrap", gap: "var(--qd-space-xs) var(--qd-space-lg)", "font-size": "12px" });
    declares(".qd-strip-dot", { width: "8px", height: "8px" });
    declares(".qd-strip-dot--healthy", { background: "var(--qd-allow)" });
    declares(".qd-strip-dot--warn", { background: "var(--qd-warn)" });
    declares(".qd-strip-dot--absent", { background: "var(--qd-muted)" });
    declares(".qd-strip-dot--not-handed", { "border-color": "var(--qd-muted)" });
    declares(".qd-strip-dot--muted", { "border-color": "var(--qd-muted)" });
  });

  it(".qd-visually-hidden is the clip pattern", () => {
    declares(".qd-visually-hidden", {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      "clip-path": "inset(50%)",
      "white-space": "nowrap",
    });
  });

  it("fades the dock in over 120 ms only where the reader has not asked for reduced motion, and never the pill", () => {
    declares(".qd-dock", { animation: "qd-dock-fade 120ms linear" }, "(prefers-reduced-motion: no-preference)");
    expect(rule(".qd-dock").has("animation")).toBe(false);
    expect(rule(".qd-pill", "(prefers-reduced-motion: no-preference)").size).toBe(0);
    expect(ISLAND_CSS).toContain("@keyframes qd-dock-fade { from { opacity: 0; } to { opacity: 1; } }");
  });
});

describe("the rendered shell carries the classes those rules target (DVISL-02, DVISL-04, DVISL-06)", () => {
  it("puts .qd-pill on the pill and .qd-visually-hidden on both live regions", async () => {
    const dock = await inAct(() => mountDock());

    expect(dock.within.getByRole("button", /^Qadi devtools/).classList.contains("qd-pill")).toBe(true);
    expect(dock.within.getByRole("status").classList.contains("qd-visually-hidden")).toBe(true);
    expect(dock.within.getByRole("alert").classList.contains("qd-visually-hidden")).toBe(true);
  });

  it("puts .qd-dock and its placement class on the dock, in each placement, over a .qd-dock-body", async () => {
    const bottom = await inAct(() => mountDock());
    await open(bottom);
    const bottomDock = bottom.within.getByRole("region", "Qadi devtools");
    expect([...bottomDock.classList]).toEqual(["qd-dock", "qd-dock--bottom"]);
    expect(bottomDock.querySelector(":scope > .qd-dock-body")).not.toBeNull();
    expect(bottomDock.querySelector(".qd-pill")).toBeNull();

    const right = await inAct(() => mountDock({ shell: { placement: "right" } }));
    await open(right);
    expect([...right.within.getByRole("region", "Qadi devtools").classList]).toEqual(["qd-dock", "qd-dock--right"]);
  });

  it("puts the separator, toolbar, buttons, tablist, tabs and strip classes on their elements", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf() }));
    await open(dock);

    expect([...dock.within.getByRole("separator", "Resize dock").classList]).toEqual(["qd-separator", "qd-separator--bottom"]);
    expect(dock.root.querySelector(".qd-dock-body > .qd-toolbar")).not.toBeNull();
    expect(dock.within.getByRole("tablist").classList.contains("qd-tablist")).toBe(true);
    expect(dock.within.queryAllByRole("tab").every((tab) => tab.classList.contains("qd-tab"))).toBe(true);
    for (const name of ["Theme: system", "Dock to the right", "Collapse to pill"]) {
      expect(dock.within.getByRole("button", name).classList.contains("qd-button")).toBe(true);
    }
    expect(dock.root.querySelector(".qd-dock-body > .qd-strip")).not.toBeNull();
    expect(dock.root.querySelector(".qd-dock-body > .qd-panel")?.getAttribute("role")).toBe("tabpanel");
    expect(dock.root.querySelector(".qd-tab-count")?.textContent).toBe("0");
  });

  it("puts the separator's right class on a right dock", async () => {
    const dock = await inAct(() => mountDock({ shell: { placement: "right" } }));
    await open(dock);

    expect([...dock.within.getByRole("separator", "Resize dock").classList]).toEqual(["qd-separator", "qd-separator--right"]);
  });

  it("gives each strip dot the tone class of its state", async () => {
    const none = await inAct(() => mountDock());
    await open(none);
    const tones = (dock: MountedDock): ReadonlyArray<string> =>
      Array.from(dock.root.querySelectorAll(".qd-strip-dot")).map((dot) => [...dot.classList].filter((name) => name !== "qd-strip-dot").join(""));

    expect(tones(none)).toEqual([
      "qd-strip-dot--not-handed",
      "qd-strip-dot--absent",
      "qd-strip-dot--muted",
      "qd-strip-dot--muted",
    ]);

    const live = await inAct(() =>
      mountDock({ source: sourceOf({ serverQueue: 2, disconnectGap: GapCount.Exact({ count: 0 }) }) }),
    );
    await open(live);
    await inAct(() =>
      vi.waitFor(() => expect(live.root.querySelectorAll(".qd-strip-item")[3]?.textContent).not.toBe("no records lost")),
    );

    expect(tones(live)[0]).toBe("qd-strip-dot--healthy");
    expect(tones(live)[3]).toBe("qd-strip-dot--warn");
  });
});
