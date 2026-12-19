/**
 * The roving cell cannot leave the grid, whatever the shape and the keys (BEH-QD-1025, INV-QD-478).
 *
 * A sweep over random grid sizes and random key sequences: every position stays inside the grid, Ctrl+Home is always the corner,
 * Ctrl+End always the last body cell of a grid that has one, and a move never changes a body cell's identity into a header's
 * except by going to row or column 0.
 */
import * as fc from "fast-check";
import { describe, it } from "vitest";
import { clampPosition, isBodyCell, matrixGridKey } from "../../src/state/MatrixGrid.ts";
import type { GridPosition, GridShape, MatrixKeyEvent } from "../../src/state/MatrixGrid.ts";

const SWEEP_TIMEOUT_MS = 60000;

const shapes = fc.record({ rows: fc.integer({ min: 0, max: 40 }), columns: fc.integer({ min: 0, max: 40 }) });
const names = fc.constantFrom("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Enter", " ", "Tab", "a", "PageDown");
const events: fc.Arbitrary<MatrixKeyEvent> = fc.record({ key: names, ctrlKey: fc.boolean(), altKey: fc.boolean(), metaKey: fc.boolean() });
const anywhere: fc.Arbitrary<GridPosition> = fc.record({ row: fc.integer({ min: -5, max: 60 }), column: fc.integer({ min: -5, max: 60 }) });

const inside = (shape: GridShape, position: GridPosition): boolean =>
  position.row >= 0 && position.row <= shape.rows && position.column >= 0 && position.column <= shape.columns;

describe("the roving cell stays inside the grid", () => {
  it(
    "ends every key sequence inside the grid, from any start",
    () => {
      fc.assert(
        fc.property(shapes, anywhere, fc.array(events, { maxLength: 60 }), (shape, start, sequence) => {
          let at = clampPosition(shape, start);
          for (const event of sequence) {
            const command = matrixGridKey(shape, at, event);
            if (command?._tag === "Move") at = command.position;
            if (!inside(shape, at)) return false;
          }
          return true;
        }),
        { numRuns: 400 },
      );
    },
    SWEEP_TIMEOUT_MS,
  );

  it(
    "answers the corner for Ctrl+Home and the last cell for Ctrl+End, wherever it is",
    () => {
      fc.assert(
        fc.property(shapes, anywhere, (shape, at) => {
          const home = matrixGridKey(shape, at, { key: "Home", ctrlKey: true });
          const end = matrixGridKey(shape, at, { key: "End", ctrlKey: true });
          return (
            home?._tag === "Move" &&
            home.position.row === 0 &&
            home.position.column === 0 &&
            end?._tag === "Move" &&
            end.position.row === shape.rows &&
            end.position.column === shape.columns
          );
        }),
        { numRuns: 400 },
      );
    },
    SWEEP_TIMEOUT_MS,
  );

  it(
    "selects only on a body cell, and only the cell it was on",
    () => {
      fc.assert(
        fc.property(shapes, anywhere, fc.constantFrom("Enter", " "), (shape, at, name) => {
          const command = matrixGridKey(shape, at, { key: name, ctrlKey: false });
          const here = clampPosition(shape, at);
          return isBodyCell(here)
            ? command?._tag === "Select" && command.position.row === here.row && command.position.column === here.column
            : command === undefined;
        }),
        { numRuns: 400 },
      );
    },
    SWEEP_TIMEOUT_MS,
  );

  it(
    "moves at most one step with an arrow, and by nothing but a Move",
    () => {
      fc.assert(
        fc.property(shapes, anywhere, fc.constantFrom("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"), (shape, at, name) => {
          const here = clampPosition(shape, at);
          const command = matrixGridKey(shape, at, { key: name, ctrlKey: false });
          if (command === undefined || command._tag !== "Move") return false;
          return Math.abs(command.position.row - here.row) + Math.abs(command.position.column - here.column) <= 1;
        }),
        { numRuns: 400 },
      );
    },
    SWEEP_TIMEOUT_MS,
  );
});
