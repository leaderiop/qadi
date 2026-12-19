import { describe, expect, it } from "vitest";
import {
  COLLAPSED,
  DEFAULT_SIZE,
  ResizeOutcome,
  ShellState,
  clampSize,
  dragSize,
  lensControl,
  lensLeaves,
  makeShellSessions,
  nextTheme,
  placeShell,
  placementControl,
  resizeShell,
  separatorStep,
  sizeBounds,
  toggleHint,
  toggleShell,
} from "../../src/state/Shell.ts";

describe("toggleShell (DVISL-02, ADR-QD-242)", () => {
  const restored = { placement: "right", size: 400 } as const;

  it("opens a collapsed shell with the restored placement and size", () => {
    expect(toggleShell(COLLAPSED, restored)).toEqual(ShellState.Open({ placement: "right", size: 400 }));
  });

  it("collapses an open shell whatever it holds", () => {
    expect(toggleShell(ShellState.Open({ placement: "bottom", size: 300 }), restored)).toBe(COLLAPSED);
  });

  it("states the defaults per placement: 320 at the bottom, 420 at the right", () => {
    expect(DEFAULT_SIZE).toEqual({ bottom: 320, right: 420 });
    expect(Object.isFrozen(DEFAULT_SIZE)).toBe(true);
  });

  it("clamps into the bounds at both ends and leaves a size inside as it is", () => {
    const bounds = { min: 120, max: 900 };
    expect([clampSize(50, bounds), clampSize(120, bounds), clampSize(500, bounds), clampSize(900, bounds), clampSize(901, bounds)]).toEqual([
      120, 120, 500, 900, 900,
    ]);
  });
});

describe("resizeShell (DVISL-02, ADR-QD-242)", () => {
  const viewport = { width: 1600, height: 1000 };
  const open = ShellState.Open({ placement: "bottom", size: 320 });

  it("accepts exactly 120 and exactly 90% of the axis, and refuses a pixel beyond either", () => {
    expect(resizeShell(open, 120, viewport)).toEqual(ResizeOutcome.Resized({ state: ShellState.Open({ placement: "bottom", size: 120 }) }));
    expect(resizeShell(open, 900, viewport)).toEqual(ResizeOutcome.Resized({ state: ShellState.Open({ placement: "bottom", size: 900 }) }));
    expect(resizeShell(open, 119, viewport)).toEqual(ResizeOutcome.OutOfBounds({ min: 120, max: 900 }));
    expect(resizeShell(open, 901, viewport)).toEqual(ResizeOutcome.OutOfBounds({ min: 120, max: 900 }));
  });

  it("measures the right dock against the viewport's width", () => {
    const right = ShellState.Open({ placement: "right", size: 420 });

    expect(resizeShell(right, 1440, viewport)).toEqual(ResizeOutcome.Resized({ state: ShellState.Open({ placement: "right", size: 1440 }) }));
    expect(resizeShell(right, 1441, viewport)).toEqual(ResizeOutcome.OutOfBounds({ min: 120, max: 1440 }));
  });

  it("refuses a size that is not a number and leaves the state to the caller unchanged", () => {
    expect(ResizeOutcome.$is("OutOfBounds")(resizeShell(open, Number.NaN, viewport))).toBe(true);
    expect(ResizeOutcome.$is("OutOfBounds")(resizeShell(open, Number.POSITIVE_INFINITY, viewport))).toBe(true);
  });

  it("has no size to change while collapsed", () => {
    expect(resizeShell(COLLAPSED, 5, viewport)).toEqual(ResizeOutcome.Resized({ state: COLLAPSED }));
  });

  it("raises the maximum to the minimum in a viewport too small for both", () => {
    expect(sizeBounds("bottom", { width: 100, height: 100 })).toEqual({ min: 120, max: 120 });
  });
});

describe("placeShell", () => {
  it("moves an open dock to the new placement at that placement's default size", () => {
    expect(placeShell(ShellState.Open({ placement: "bottom", size: 500 }), "right")).toEqual(
      ShellState.Open({ placement: "right", size: 420 }),
    );
  });

  it("leaves a collapsed shell collapsed", () => {
    expect(placeShell(COLLAPSED, "right")).toBe(COLLAPSED);
  });
});

describe("separatorStep (DVISL-02, ADR-QD-242)", () => {
  const bounds = { min: 120, max: 900 };

  it("grows a bottom dock on ArrowUp and shrinks it on ArrowDown, by 16 or 64 with Shift", () => {
    expect(separatorStep("ArrowUp", false, 300, bounds, "bottom")).toBe(316);
    expect(separatorStep("ArrowDown", false, 300, bounds, "bottom")).toBe(284);
    expect(separatorStep("ArrowUp", true, 300, bounds, "bottom")).toBe(364);
    expect(separatorStep("ArrowDown", true, 300, bounds, "bottom")).toBe(236);
  });

  it("answers undefined for a bottom dock's cross-axis arrows", () => {
    expect(separatorStep("ArrowLeft", false, 300, bounds, "bottom")).toBeUndefined();
    expect(separatorStep("ArrowRight", false, 300, bounds, "bottom")).toBeUndefined();
  });

  it("grows a right dock on ArrowLeft and shrinks it on ArrowRight, by 16 or 64 with Shift", () => {
    expect(separatorStep("ArrowLeft", false, 300, bounds, "right")).toBe(316);
    expect(separatorStep("ArrowRight", false, 300, bounds, "right")).toBe(284);
    expect(separatorStep("ArrowLeft", true, 300, bounds, "right")).toBe(364);
    expect(separatorStep("ArrowRight", true, 300, bounds, "right")).toBe(236);
  });

  it("answers undefined for a right dock's cross-axis arrows", () => {
    expect(separatorStep("ArrowUp", false, 300, bounds, "right")).toBeUndefined();
    expect(separatorStep("ArrowDown", true, 300, bounds, "right")).toBeUndefined();
  });

  it.each(["bottom", "right"] as const)("maps Home to the minimum and End to the maximum on a %s dock", (placement) => {
    expect(separatorStep("Home", false, 300, bounds, placement)).toBe(120);
    expect(separatorStep("End", false, 300, bounds, placement)).toBe(900);
  });

  it.each(["bottom", "right"] as const)("stops at the bound on a %s dock instead of passing it", (placement) => {
    const [grow, shrink] = placement === "bottom" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];

    expect(separatorStep(grow ?? "", true, 890, bounds, placement)).toBe(900);
    expect(separatorStep(shrink ?? "", true, 130, bounds, placement)).toBe(120);
    expect(separatorStep("KeyA", false, 300, bounds, placement)).toBeUndefined();
    expect(separatorStep("Enter", true, 300, bounds, placement)).toBeUndefined();
  });
});

describe("nextTheme and toggleHint", () => {
  it("cycles system, light, dark and round again", () => {
    expect(nextTheme("system")).toBe("light");
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("system");
  });

  it("writes the default chord as ⌥⇧Q on macOS and Alt+Shift+Q elsewhere", () => {
    const key = { code: "KeyQ", alt: true, shift: true };

    expect(toggleHint(key, true)).toBe("⌥⇧Q");
    expect(toggleHint(key, false)).toBe("Alt+Shift+Q");
  });

  it("orders every modifier and names digit and named keys", () => {
    const key = { code: "Digit1", ctrl: true, alt: true, shift: true, meta: true };

    expect(toggleHint(key, true)).toBe("⌃⌥⇧⌘1");
    expect(toggleHint(key, false)).toBe("Ctrl+Alt+Shift+Meta+1");
    expect(toggleHint({ code: "F12" }, false)).toBe("F12");
    expect(toggleHint({ code: "ArrowLeft", meta: true, alt: false }, true)).toBe("⌘ArrowLeft");
  });
});

describe("makeShellSessions", () => {
  const viewport = () => ({ width: 1600, height: 1000 });

  it("persists the remembered placement and size with the theme, and nothing on a refusal", () => {
    const saved: Array<unknown> = [];
    const sessions = makeShellSessions({ stored: undefined, shell: undefined, viewport, persist: (p) => saved.push(p) });
    sessions.toggle();

    sessions.resize(100);
    sessions.resize(640);
    sessions.cycleTheme();

    expect(saved).toEqual([
      { placement: "bottom", size: 640, theme: "system" },
      { placement: "bottom", size: 640, theme: "light" },
    ]);
  });

  it("remembers a placement chosen while collapsed for the next open", () => {
    const sessions = makeShellSessions({ stored: undefined, shell: undefined, viewport, persist: () => undefined });

    sessions.place("right");
    sessions.toggle();

    expect(sessions.state.getSnapshot()).toEqual(ShellState.Open({ placement: "right", size: 420 }));
  });

  it("tells a store no change when it collapses what is collapsed", () => {
    const sessions = makeShellSessions({ stored: undefined, shell: undefined, viewport, persist: () => undefined });
    let notified = 0;
    sessions.state.subscribe(() => void (notified += 1));

    sessions.collapse();

    expect(notified).toBe(0);
  });
});

describe("placementControl (DVISL-02, ADR-QD-242)", () => {
  it("names the action: a bottom dock offers the right and a right dock the bottom", () => {
    expect(placementControl("bottom")).toEqual({ next: "right", name: "Dock to the right", text: "\u21e8 Right" });
    expect(placementControl("right")).toEqual({ next: "bottom", name: "Dock to the bottom", text: "\u21e9 Bottom" });
  });
});

describe("dragSize (DVISL-02, ADR-QD-242)", () => {
  const viewport = { width: 1600, height: 1000 };

  it("is the distance from the pointer to the edge the dock sits against", () => {
    expect(dragSize("bottom", { x: 10, y: 600 }, viewport)).toBe(400);
    expect(dragSize("right", { x: 1100, y: 10 }, viewport)).toBe(500);
  });

  it("stops at both bounds instead of leaving them", () => {
    expect(dragSize("bottom", { x: 0, y: 990 }, viewport)).toBe(120);
    expect(dragSize("bottom", { x: 0, y: 0 }, viewport)).toBe(900);
    expect(dragSize("right", { x: 1590, y: 0 }, viewport)).toBe(120);
    expect(dragSize("right", { x: 0, y: 0 }, viewport)).toBe(1440);
  });
});

describe("lensControl (DVISL-07, INV-QD-478)", () => {
  it("toggles the lens when a registry was handed, and closes the popover instead while one is open", () => {
    expect(lensControl(true, false, false)).toEqual({ pressed: false, disabled: false, title: undefined, action: "Toggle" });
    expect(lensControl(true, true, false)).toMatchObject({ pressed: true, action: "Toggle" });
    expect(lensControl(true, false, true)).toMatchObject({ pressed: true, action: "ClosePopover" });
  });

  it("does nothing, and says why, with no registry", () => {
    expect(lensControl(false, true, true)).toMatchObject({
      disabled: true,
      title: "No gate registry was handed to the dock, so there is nothing to pick.",
      action: "None",
    });
  });
});

describe("lensControl and lensLeaves while the page is paused (DVEXP-06, BEH-QD-992, T-124-45)", () => {
  const REASON = "The page is paused. Resume it to use the lens.";

  it("disables the lens with the paused reason, whether it was picking, showing a popover or idle", () => {
    for (const [picking, popover] of [[false, false], [true, false], [false, true]] as const) {
      expect(lensControl(true, picking, popover, true)).toMatchObject({ disabled: true, title: REASON, action: "None" });
    }
  });

  it("keeps the unhanded registry's reason first, and an unpaused page as it was", () => {
    expect(lensControl(false, false, false, true).title).toBe("No gate registry was handed to the dock, so there is nothing to pick.");
    expect(lensControl(true, false, false, false)).toEqual(lensControl(true, false, false));
  });

  it("leaves a picking lens, else closes an open popover, and does nothing for a page that is not paused", () => {
    expect(lensLeaves(true, true, false)).toBe("Toggle");
    expect(lensLeaves(true, true, true)).toBe("Toggle");
    expect(lensLeaves(true, false, true)).toBe("ClosePopover");
    expect(lensLeaves(true, false, false)).toBe("None");
    expect(lensLeaves(false, true, true)).toBe("None");
  });
});
