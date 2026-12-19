/**
 * The matrix grid's pure state (ADR-QD-248, BEH-QD-1025, INV-QD-478, INV-QD-499): where each key sends the roving cell, what names
 * a selected cell, what the pane reads, and the tone of a failure. Nothing here renders.
 */
import { describe, expect, it } from "vitest";
import { makeSubject } from "@qadi/core";
import { CandidateSubject, dockText, matrixText } from "@qadi/devtools";
import type { CapturedAnswers } from "@qadi/devtools";
import {
  INITIAL_AXES,
  MatrixGridCommand,
  candidateKeyOf,
  capturedOf,
  cellAt,
  chooseAction,
  chooseAxis,
  chooseResource,
  clampPosition,
  detailOf,
  entryAt,
  firstStop,
  isDetail,
  isBodyCell,
  matrixGridKey,
  matrixGridView,
  resourceKeyOf,
  sameCell,
  seedOf,
  selectionAfter,
  shapeOf,
} from "../../src/state/MatrixGrid.ts";
import type { CellKey, GridShape } from "../../src/state/MatrixGrid.ts";
import {
  aliceCandidate,
  allowCell,
  denyCell,
  doc1,
  doc2,
  editorCandidate,
  failedCell,
  readerCandidate,
  resultOfGrid,
  twoByTwo,
  uncapturedCell,
} from "../support/matrixGrid.ts";

const shape: GridShape = { rows: 3, columns: 4 };
const capturedAnswers: CapturedAnswers = Object.create(null);
const key = (name: string, extra: { ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean } = {}) => ({ key: name, ctrlKey: false, ...extra });
const go = (row: number, column: number) => MatrixGridCommand.Move({ position: { row, column } });

describe("the keys of the roving cell (BEH-QD-1025)", () => {
  it("moves one cell with an arrow, from the first body row up into the header row and from the first column into the row headers", () => {
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("ArrowUp"))).toEqual(go(1, 2));
    expect(matrixGridKey(shape, { row: 1, column: 2 }, key("ArrowUp"))).toEqual(go(0, 2));
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("ArrowDown"))).toEqual(go(3, 2));
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("ArrowLeft"))).toEqual(go(2, 1));
    expect(matrixGridKey(shape, { row: 2, column: 1 }, key("ArrowLeft"))).toEqual(go(2, 0));
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("ArrowRight"))).toEqual(go(2, 3));
  });

  it("stays on the edge cell at an edge, and never leaves the grid", () => {
    expect(matrixGridKey(shape, { row: 0, column: 0 }, key("ArrowUp"))).toEqual(go(0, 0));
    expect(matrixGridKey(shape, { row: 0, column: 0 }, key("ArrowLeft"))).toEqual(go(0, 0));
    expect(matrixGridKey(shape, { row: 3, column: 4 }, key("ArrowDown"))).toEqual(go(3, 4));
    expect(matrixGridKey(shape, { row: 3, column: 4 }, key("ArrowRight"))).toEqual(go(3, 4));
  });

  it("sends Home and End to the row's ends, Ctrl+Home to the corner and Ctrl+End to the last body cell", () => {
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("Home"))).toEqual(go(2, 0));
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("End"))).toEqual(go(2, 4));
    expect(matrixGridKey(shape, { row: 2, column: 2 }, key("Home", { ctrlKey: true }))).toEqual(go(0, 0));
    expect(matrixGridKey(shape, { row: 1, column: 1 }, key("End", { ctrlKey: true }))).toEqual(go(3, 4));
  });

  it("selects on Enter and Space for a body cell and does nothing on a header or the corner", () => {
    expect(matrixGridKey(shape, { row: 2, column: 3 }, key("Enter"))).toEqual(MatrixGridCommand.Select({ position: { row: 2, column: 3 } }));
    expect(matrixGridKey(shape, { row: 2, column: 3 }, key(" "))).toEqual(MatrixGridCommand.Select({ position: { row: 2, column: 3 } }));
    for (const header of [{ row: 0, column: 2 }, { row: 2, column: 0 }, { row: 0, column: 0 }]) {
      expect(matrixGridKey(shape, header, key("Enter"))).toBeUndefined();
      expect(matrixGridKey(shape, header, key(" "))).toBeUndefined();
    }
  });

  it("leaves every other key, and every chord of the browser's or the page's, alone", () => {
    expect(matrixGridKey(shape, { row: 1, column: 1 }, key("a"))).toBeUndefined();
    expect(matrixGridKey(shape, { row: 1, column: 1 }, key("Tab"))).toBeUndefined();
    expect(matrixGridKey(shape, { row: 1, column: 1 }, key("ArrowDown", { ctrlKey: true }))).toBeUndefined();
    expect(matrixGridKey(shape, { row: 1, column: 1 }, key("ArrowDown", { altKey: true }))).toBeUndefined();
    expect(matrixGridKey(shape, { row: 1, column: 1 }, key("Home", { metaKey: true }))).toBeUndefined();
  });

  it("reads a position left over from a larger grid as its nearest cell, and the first stop of an empty grid as the corner", () => {
    expect(clampPosition({ rows: 1, columns: 1 }, { row: 5, column: 9 })).toEqual({ row: 1, column: 1 });
    expect(clampPosition(shape, { row: -2, column: -1 })).toEqual({ row: 0, column: 0 });
    expect(firstStop(shape)).toEqual({ row: 1, column: 1 });
    expect(firstStop({ rows: 0, columns: 0 })).toEqual({ row: 0, column: 0 });
    expect(isBodyCell({ row: 0, column: 3 })).toBe(false);
    expect(isBodyCell({ row: 1, column: 1 })).toBe(true);
  });
});

describe("a selection is keyed by candidate, column and resource, never by a position (BEH-QD-1025)", () => {
  const result = twoByTwo();
  const view = matrixGridView(result, INITIAL_AXES);
  const cell = cellAt(view.grid, { row: 2, column: 1 });

  it("names a cell by its candidate's phrase, its action column and its resource", () => {
    expect(cell?.key).toEqual({
      axis: "actions",
      candidate: "Role:role:reader",
      column: "edit",
      action: "edit",
      resource: "id:doc-1",
    });
    expect(resourceKeyOf({ id: "doc-1" })).toBe("id:doc-1");
    expect(resourceKeyOf({ b: 1, a: 2 })).toBe("keys:a,b");
    expect(candidateKeyOf(readerCandidate)).toBe("Role:role:reader");
  });

  it("holds the same cell when the run is re-held with its candidates in the other order", () => {
    const reordered = resultOfGrid({
      candidates: [readerCandidate, editorCandidate],
      actions: ["edit", "read"],
      resources: [doc1],
      cell: (candidate, action) => (candidate === readerCandidate && action === "edit" ? denyCell("again") : allowCell(`again-${action}`)),
    });
    const selected = cell?.key;
    if (selected === undefined) throw new Error("the 2x2 has no cell at row 2, column 1");
    expect(sameCell(selected, { ...selected })).toBe(true);
    expect(sameCell(selected, undefined)).toBe(false);
    const again = detailOf(reordered, selected);
    expect(isDetail(again) && again.entry.candidate === readerCandidate && again.entry.action === "edit").toBe(true);
    expect(entryAt(reordered, selected)?.cell._tag).toBe("Deny");
  });

  it("reads a key that names no cell of the result as no selection", () => {
    const gone: CellKey = { axis: "actions", candidate: "dora (directory)", column: "edit", action: "edit", resource: "id:doc-1" };
    expect(isDetail(detailOf(result, gone))).toBe(false);
    expect(detailOf(result, undefined)).toEqual({ heading: matrixText.detail.heading, none: matrixText.detail.none });
  });

  it("clears the selection once the result is dropped, and keeps it while one is held or being replaced", () => {
    const selected = cell?.key;
    expect(selectionAfter(selected, "Held")).toBe(selected);
    expect(selectionAfter(selected, "Running")).toBe(selected);
    expect(selectionAfter(selected, "Idle")).toBeUndefined();
    expect(selectionAfter(selected, "RunFailed")).toBeUndefined();
  });
});

describe("the grid's view (BEH-QD-1022, BEH-QD-1023)", () => {
  it("heads a held 2x2 with the corner, the actions and one row per candidate, each cell in the model's words", () => {
    const { grid } = matrixGridView(twoByTwo(), INITIAL_AXES);
    expect(grid?.corner).toBe(dockText.matrix.corner);
    expect(grid?.columns).toEqual(["edit", "read"]);
    expect(grid?.rows.map((row) => row.header)).toEqual(["any subject holding role editor", "any subject holding role reader"]);
    expect(shapeOf(grid)).toEqual({ rows: 2, columns: 2 });
    expect(grid?.rows.flatMap((row) => row.cells.map((one) => [one.text, one.tone]))).toEqual([
      ["ALLOW", "allow"],
      ["ALLOW", "allow"],
      ["DENY", "deny"],
      ["ALLOW", "allow"],
    ]);
  });

  it("tones a failure and a miss as an error, so only a denial is ever the deny tone", () => {
    const result = resultOfGrid({
      candidates: [editorCandidate, readerCandidate, aliceCandidate],
      actions: ["edit"],
      resources: [doc1],
      cell: (candidate) => (candidate === editorCandidate ? denyCell() : candidate === readerCandidate ? failedCell : uncapturedCell),
    });
    const tones = matrixGridView(result, INITIAL_AXES).grid?.rows.map((row) => row.cells[0]?.tone);
    expect(tones).toEqual(["deny", "error", "error"]);
  });

  it("draws a stopped result's whole grid: the finished cells as measured, the rest not run, muted and not selectable (WR-A-01)", () => {
    const full = resultOfGrid({
      candidates: [editorCandidate, readerCandidate, aliceCandidate],
      actions: ["edit", "read"],
      resources: [doc1],
      cell: (candidate) => (candidate === editorCandidate ? allowCell() : denyCell()),
    });
    const stopped = { ...full, entries: full.entries.slice(0, 2), completed: false };
    const { grid } = matrixGridView(stopped, INITIAL_AXES);

    expect(grid?.rows.map((row) => row.cells.map((cell) => [cell.tone, cell.selectable]))).toEqual([
      [["allow", true], ["allow", true]],
      [["none", false], ["none", false]],
      [["none", false], ["none", false]],
    ]);
    const notRun = grid?.rows[1]?.cells[0];
    expect(notRun?.text).toBe(matrixText.cell({ _tag: "NotRun" }).tag);
    expect(notRun?.name).toBe(matrixText.cellName({ candidate: readerCandidate, action: "edit", cell: { _tag: "NotRun" } }));
    // A not-run cell names no entry, so no explanation can open from it.
    expect(notRun === undefined ? undefined : entryAt(stopped, notRun.key)).toBeUndefined();
    expect(entryAt(stopped, grid?.rows[0]?.cells[0]?.key ?? { axis: "actions", candidate: "", column: "", action: "", resource: "" })?.candidate).toBe(editorCandidate);
  });

  it("says a stopped run's empty Fields grid names no allow among the finished candidates, and not that no candidate is allowed", () => {
    const full = resultOfGrid({
      candidates: [editorCandidate, readerCandidate],
      actions: ["edit"],
      resources: [doc1],
      cell: () => denyCell(),
    });
    const axes = chooseAxis(INITIAL_AXES, "fields");
    expect(matrixGridView(full, axes).empty).toBe(matrixText.noFields("edit", doc1));
    expect(matrixGridView({ ...full, entries: full.entries.slice(0, 1), completed: false }, axes).empty).toBe(matrixText.partialFields("edit", doc1));
  });

  it("reads the fields axis under the chosen action and resource, and keeps a choice that names nothing at the first", () => {
    const result = resultOfGrid({
      candidates: [editorCandidate],
      actions: ["edit", "read"],
      resources: [doc1, doc2],
      cell: () => allowCell("e", ["title"]),
    });
    const axes = chooseAction(chooseResource(result, chooseAxis(INITIAL_AXES, "fields"), "1"), "read");
    expect(axes).toEqual({ axis: "fields", resource: "id:doc-2", action: "read" });
    expect(matrixGridView(result, axes).grid?.name).toBe(dockText.matrix.fieldsGridName("read", "doc-2"));
    expect(chooseResource(result, axes, "9")).toBe(axes);
    expect(chooseAxis(axes, "fields")).toBe(axes);
    expect(chooseAction(axes, "read")).toBe(axes);
    expect(matrixGridView(result, { axis: "fields", resource: "id:gone", action: "gone" }).grid?.name).toBe(
      dockText.matrix.fieldsGridName("edit", "doc-1"),
    );
  });
});

describe("the pane reads the held decision and seeds the Simulator from the cell (INV-QD-504)", () => {
  const result = twoByTwo();

  it("explains a deny cell from the decision it holds, with the measured-under line", () => {
    const view = matrixGridView(result, INITIAL_AXES);
    const detail = detailOf(result, cellAt(view.grid, { row: 2, column: 1 })?.key);
    expect(isDetail(detail)).toBe(true);
    if (!isDetail(detail)) return;
    expect(detail.title).toBe("any subject holding role reader · edit · doc-1");
    expect(detail.body._tag).toBe("Explained");
    expect(detail.measured).toBe(matrixText.measuredUnder(result.measured));
    expect(detail.open).toBe(matrixText.detail.open);
  });

  it("words a failed cell and a miss with the model's sentences and no explanation", () => {
    const mixed = resultOfGrid({ candidates: [readerCandidate, aliceCandidate], actions: ["edit"], resources: [doc1], cell: (c) => (c === readerCandidate ? failedCell : uncapturedCell) });
    const grid = matrixGridView(mixed, INITIAL_AXES).grid;
    const failed = detailOf(mixed, cellAt(grid, { row: 1, column: 1 })?.key);
    const missed = detailOf(mixed, cellAt(grid, { row: 2, column: 1 })?.key);
    expect(isDetail(failed) && failed.body._tag).toBe("Failed");
    expect(isDetail(missed) && missed.body._tag === "NotCaptured" && missed.body.sentence).toBe(matrixText.detail.notCaptured("AttributeResolver"));
  });

  it("hands the Simulator the answers a snapshot cell was measured on, and none for another source (WR-A-04)", () => {
    const entry = entryAt(result, { axis: "actions", candidate: candidateKeyOf(readerCandidate), column: "edit", action: "edit", resource: "id:doc-1" });
    if (entry === undefined) return expect.fail("the cell is missing");
    expect(capturedOf({ _tag: "Fixtures" })).toBeUndefined();
    const held = { ...result, measured: { ...result.measured, question: { ...result.measured.question, source: { _tag: "Fixtures" as const } } } };
    expect(seedOf(held, entry).capture).toBeUndefined();
    const taken = { ...held.measured.question, source: { _tag: "Snapshot" as const, answers: capturedAnswers } };
    expect(capturedOf(taken.source)).toBe(capturedAnswers);
    expect(seedOf({ ...held, measured: { ...held.measured, question: taken } }, entry).capture).toBe(capturedAnswers);
  });

  it("seeds the Simulator with the policy, candidate, action, resource and source the cell was asked under", () => {
    const entry = entryAt(result, { axis: "actions", candidate: candidateKeyOf(readerCandidate), column: "edit", action: "edit", resource: "id:doc-1" });
    expect(entry).toBeDefined();
    if (entry === undefined) return;
    expect(seedOf(result, entry)).toEqual({
      policy: result.measured.question.policy,
      candidate: readerCandidate,
      action: "edit",
      resource: doc1,
      source: "Fixtures",
    });
  });
});

describe("two typed subjects that share an id are two rows and two cells (WR-B-04)", () => {
  const editing = CandidateSubject.Typed({ subject: makeSubject({ id: "alice", roles: ["editor"] }) });
  const reading = CandidateSubject.Typed({ subject: makeSubject({ id: "alice", roles: ["reader"] }), ordinal: 1 });
  const both = resultOfGrid({
    candidates: [editing, reading],
    actions: ["edit"],
    resources: [doc1],
    cell: (candidate) => (candidate === editing ? allowCell("e-editing") : denyCell("e-reading")),
  });
  const { grid } = matrixGridView(both, INITIAL_AXES);
  if (grid === undefined) throw new Error("the result draws a grid");

  it("keys each row apart, and each row's cell by its own candidate", () => {
    expect(grid.rows.map((row) => row.key)).toEqual(["Typed:alice", "Typed:alice#1"]);
    expect(grid.rows.map((row) => row.header)).toEqual([matrixText.candidate(editing), matrixText.candidate(reading)]);
    expect(cellAt(grid, { row: 2, column: 1 })?.key.candidate).toBe("Typed:alice#1");
  });

  it("opens the second candidate's own decision from its cell, not the first's", () => {
    const entry = entryAt(both, cellAt(grid, { row: 2, column: 1 })?.key ?? { axis: "actions", candidate: "", column: "", action: "", resource: "" });
    expect(entry?.candidate).toBe(reading);
    expect(entry?.cell._tag).toBe("Deny");
  });
});
