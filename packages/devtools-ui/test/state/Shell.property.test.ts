import * as fc from "fast-check";
import { describe, it } from "vitest";
import {
  ResizeOutcome,
  ShellState,
  resizeShell,
  separatorStep,
  sizeBounds,
} from "../../src/state/Shell.ts";

const placement = fc.constantFrom("bottom" as const, "right" as const);
const viewport = fc.record({ width: fc.integer({ min: 0, max: 8000 }), height: fc.integer({ min: 0, max: 8000 }) });
const key = fc.constantFrom("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "KeyA", "Enter", "");

describe("the separator and the resize command stay inside the bounds (T-122-24, DVISL-02)", () => {
  it("answers undefined or a size inside the bounds for any key, placement, viewport and current size", () => {
    fc.assert(
      fc.property(key, fc.boolean(), placement, viewport, fc.integer({ min: 0, max: 20000 }), (k, shift, p, v, current) => {
        const bounds = sizeBounds(p, v);
        const next = separatorStep(k, shift, current, bounds, p);
        return next === undefined || (next >= bounds.min && next <= bounds.max);
      }),
    );
  });

  it("never answers less than the current size on the growing arrow, nor more on the shrinking one", () => {
    fc.assert(
      fc.property(fc.boolean(), placement, viewport, fc.double({ min: 0, max: 1, noNaN: true }), (shift, p, v, unit) => {
        const bounds = sizeBounds(p, v);
        const current = bounds.min + Math.floor(unit * (bounds.max - bounds.min));
        const [grow, shrink] = p === "bottom" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
        const up = separatorStep(grow ?? "", shift, current, bounds, p);
        const down = separatorStep(shrink ?? "", shift, current, bounds, p);
        return up !== undefined && down !== undefined && up >= current && down <= current;
      }),
    );
  });

  it("answers the cross-axis arrows with undefined on both placements", () => {
    fc.assert(
      fc.property(fc.boolean(), placement, viewport, fc.integer({ min: 0, max: 20000 }), (shift, p, v, current) => {
        const cross = p === "bottom" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
        return cross.every((k) => separatorStep(k, shift, current, sizeBounds(p, v), p) === undefined);
      }),
    );
  });

  it("answers Resized only with a size inside the bounds, and OutOfBounds with the bounds themselves", () => {
    fc.assert(
      fc.property(placement, viewport, fc.double({ min: -1000, max: 10000, noNaN: false }), (p, v, size) => {
        const bounds = sizeBounds(p, v);
        const outcome = resizeShell(ShellState.Open({ placement: p, size: 200 }), size, v);
        return ResizeOutcome.$is("Resized")(outcome)
          ? ShellState.$is("Open")(outcome.state) && outcome.state.size >= bounds.min && outcome.state.size <= bounds.max
          : outcome.min === bounds.min && outcome.max === bounds.max && !(size >= bounds.min && size <= bounds.max);
      }),
    );
  });

  it("never lets the maximum fall under the minimum", () => {
    fc.assert(fc.property(placement, viewport, (p, v) => sizeBounds(p, v).max >= sizeBounds(p, v).min));
  });
});
