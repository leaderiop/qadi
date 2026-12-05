import { describe, expect, it } from "vitest";
import { COLLAPSED, DEFAULT_SIZE, ShellState, clampSize, toggleShell } from "../../src/state/Shell.ts";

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
