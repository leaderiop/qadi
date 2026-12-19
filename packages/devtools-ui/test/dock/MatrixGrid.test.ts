/**
 * The matrix grid and its detail pane, through the mounted dock and drawn alone (ADR-QD-248, BEH-QD-1025, INV-QD-499, INV-QD-504).
 *
 * The grid's view is pinned in `test/state/MatrixGrid.test.ts`; these tests pin what the panel paints from it: a held result is a
 * grid of cells named in the model's words, a failure and a miss are never painted as a denial, and selecting a cell shows the
 * outcome it holds and evaluates nothing.
 */
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dockText, matrixText } from "@qadi/devtools";
import type { MatrixResult } from "@qadi/devtools";
import { MatrixGrid } from "../../src/dock/panels/MatrixGrid.tsx";
import { INITIAL_AXES, detailOf, matrixGridView } from "../../src/state/MatrixGrid.ts";
import type { CellKey, MatrixAxes } from "../../src/state/MatrixGrid.ts";
import { accessDock, addTo, askEditOfDoc, one, press, runMatrix } from "../support/accessFixtures.ts";
import {
  aliceCandidate,
  allowCell,
  denyCell,
  doc1,
  doc2,
  editorCandidate,
  failedCell,
  owingCell,
  readerCandidate,
  resultOfGrid,
  twoByTwo,
  uncapturedCell,
} from "../support/matrixGrid.ts";
import { inAct } from "./act.ts";
import { drawAlone } from "./draw.ts";

const calls = vi.hoisted(() => ({ evaluations: 0 }));

// An evaluation is counted where devtools asks core for it, so a click that asked again would move the count.
vi.mock("@qadi/core", async (importOriginal) => {
  const original = await importOriginal<typeof import("@qadi/core")>();
  return {
    ...original,
    decideEach: (...args: Parameters<typeof original.decideEach>) => {
      calls.evaluations += 1;
      return original.decideEach(...args);
    },
    evaluate: (...args: Parameters<typeof original.evaluate>) => {
      calls.evaluations += 1;
      return original.evaluate(...args);
    },
  };
});

const cellsOf = (host: ParentNode): ReadonlyArray<HTMLElement> => Array.from(host.querySelectorAll<HTMLElement>("[role=gridcell]"));
const labels = (host: ParentNode): ReadonlyArray<string | null> => cellsOf(host).map((cell) => cell.getAttribute("aria-label"));

/** The grid and its pane for `result`, drawn alone with `selection` selected. */
const drawGrid = (result: MatrixResult, selection?: CellKey, axes: MatrixAxes = INITIAL_AXES, onSelect: (key: CellKey) => void = () => undefined) =>
  drawAlone(
    createElement(MatrixGrid, {
      view: matrixGridView(result, axes),
      detail: detailOf(result, selection),
      selection,
      idBase: "t",
      onSelect,
      onOpen: () => undefined,
    }),
  );

describe("a held matrix is a grid read in words (BEH-QD-1025)", () => {
  it("draws two roles by two actions as four cells named by the model's sentences, under a subject corner and the action columns", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await addTo(dock, dockText.access.form.addAction, "read");
    await runMatrix(dock);

    const snapshot = dock.model.matrix.getSnapshot();
    const entries = snapshot.state._tag === "Held" ? snapshot.state.result.entries : [];
    const grid = dock.root.querySelector("table[role=grid]");
    expect(entries).toHaveLength(4);
    expect(cellsOf(dock.root)).toHaveLength(4);
    expect(labels(dock.root)).toEqual(entries.map((entry) => matrixText.cellName(entry)));
    expect(labels(dock.root)).toEqual([
      "any subject holding role editor, edit: ALLOW, allowed.",
      "any subject holding role editor, read: ALLOW, allowed.",
      "any subject holding role reader, edit: DENY, denied.",
      "any subject holding role reader, read: DENY, denied.",
    ]);
    expect(grid?.getAttribute("aria-label")).toBe(dockText.matrix.gridName("docs:edit", "doc-1"));
    expect(Array.from(grid?.querySelectorAll("[role=columnheader]") ?? []).map((head) => head.textContent)).toEqual(["subject", "edit", "read"]);
    expect(Array.from(grid?.querySelectorAll("[role=rowheader]") ?? []).map((head) => head.textContent)).toEqual([
      "any subject holding role editor",
      "any subject holding role reader",
    ]);
  });

  it("shows a deny cell's own explanation when it is clicked, and asks core for nothing more", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await addTo(dock, dockText.access.form.addAction, "read");
    await runMatrix(dock);
    expect(one(dock, "qadi-matrix-pane-none")?.textContent).toBe(matrixText.detail.none);
    const before = calls.evaluations;
    expect(before).toBeGreaterThan(0);
    const runs = vi.fn();
    const stopListening = dock.model.matrix.subscribe(runs);

    const [, , denied] = cellsOf(dock.root);
    await press(denied ?? null);

    expect(denied?.getAttribute("aria-selected")).toBe("true");
    expect(one(dock, "qadi-matrix-pane-title")?.textContent).toBe("any subject holding role reader · edit · doc-1");
    // The pane's title is a card title, not the upper-case section label (UI review item 3).
    expect(one(dock, "qadi-matrix-pane-title")?.className).toContain("qd-card-title");
    expect(one(dock, "qadi-matrix-pane-title")?.className).not.toContain("qd-insp-heading");
    expect(dock.root.querySelector("[data-testid=qadi-matrix-explanation] [data-verdict]")?.getAttribute("data-verdict")).toBe("Deny");
    expect(one(dock, "qadi-matrix-measured")?.textContent).toMatch(/^Measured under: fixtures, run at \d\d:\d\d:\d\d, no faults\.$/);
    expect(one(dock, "qadi-matrix-open")?.textContent).toBe(matrixText.detail.open);
    // Selecting reads the held decision: the model's session stayed as it was and core was asked nothing.
    expect(calls.evaluations).toBe(before);
    expect(runs).not.toHaveBeenCalled();
    stopListening();
  });
});

describe("a cell is worded by its state, and a failure or a miss is never a denial (INV-QD-499, T-126-67)", () => {
  const mixed = resultOfGrid({
    candidates: [editorCandidate, readerCandidate, aliceCandidate],
    actions: ["edit", "read"],
    resources: [doc1],
    cell: (candidate, action) =>
      candidate === editorCandidate
        ? action === "edit"
          ? allowCell("e1")
          : owingCell("e2")
        : candidate === readerCandidate
          ? action === "edit"
            ? denyCell("e3")
            : failedCell
          : uncapturedCell,
  });

  it("gives each cell its tag, the obligation after an allow's tag, and the model's sentence as its name", async () => {
    const host = await drawGrid(mixed);
    const cells = cellsOf(host);

    expect(cells.map((cell) => cell.querySelector(".qd-matrix-mark")?.textContent)).toEqual([
      "ALLOW",
      "ALLOW",
      "DENY",
      "ERROR",
      "NOT CAPTURED",
      "NOT CAPTURED",
    ]);
    expect(cells[1]?.querySelector(".qd-matrix-owes")?.textContent).toBe("owes audit-edit");
    expect(labels(host)).toEqual(mixed.entries.map((entry) => matrixText.cellName(entry)));
    expect(labels(host)[3]).toBe("any subject holding role reader, read: ERROR, could not be answered, AttributeResolveError failed.");
    expect(labels(host)[4]).toBe("alice (typed), edit: NOT CAPTURED, not captured, the snapshot holds no answer from AttributeResolver.");
  });

  it("paints an error and a miss in the warn treatment, and only a denial in the deny one", async () => {
    const host = await drawGrid(mixed);
    const toneOf = (cell: HTMLElement | undefined): string => cell?.querySelector(".qd-matrix-mark")?.className ?? "";
    const cells = cellsOf(host);

    expect(toneOf(cells[2])).toContain("qd-verdict--deny");
    for (const failure of [cells[3], cells[4], cells[5]]) {
      expect(toneOf(failure)).toContain("qd-verdict--error");
      expect(toneOf(failure)).not.toContain("qd-verdict--deny");
    }
    expect(toneOf(cells[0])).toContain("qd-verdict--allow");
  });

  it("says a failed cell in the model's sentence with the note that a failure is not a denial, and a miss as the not-captured sentence", async () => {
    const failed = await drawGrid(mixed, { axis: "actions", candidate: "Role:role:reader", column: "read", action: "read", resource: "id:doc-1" });
    expect(failed.querySelector("[data-testid=qadi-matrix-failed] .qd-ink--error")?.textContent).toBe(
      "any subject holding role reader, read: ERROR, could not be answered, AttributeResolveError failed.",
    );
    expect(failed.querySelector("[data-testid=qadi-matrix-failed] .qd-muted")?.textContent).toMatch(/not a denial/i);
    expect(failed.querySelector("[data-verdict]")).toBeNull();

    const missed = await drawGrid(mixed, { axis: "actions", candidate: "Typed:alice", column: "edit", action: "edit", resource: "id:doc-1" });
    expect(missed.querySelector("[data-testid=qadi-matrix-not-captured]")?.textContent).toBe(matrixText.detail.notCaptured("AttributeResolver"));
    expect(missed.querySelector("[data-testid=qadi-matrix-not-captured]")?.className).toContain("qd-ink--error");
  });

  it("explains an allow with its obligation through the Simulator's own components", async () => {
    const host = await drawGrid(mixed, { axis: "actions", candidate: "Role:role:editor", column: "read", action: "read", resource: "id:doc-1" });
    expect(host.querySelector("[data-verdict]")?.getAttribute("data-verdict")).toBe("Allow");
    expect(host.querySelector("[data-testid=qadi-fields]")).not.toBeNull();
    expect(host.querySelector("[data-testid=qadi-simulator-obligations]")).not.toBeNull();
  });
});

describe("the fields axis reads the same held result field by field (BEH-QD-1023)", () => {
  const fielded = resultOfGrid({
    candidates: [editorCandidate, readerCandidate, aliceCandidate],
    actions: ["edit"],
    resources: [doc1, doc2],
    cell: (candidate) => (candidate === editorCandidate ? allowCell("e1", ["title", "body"]) : candidate === readerCandidate ? allowCell("e2", ["title"]) : failedCell),
  });

  it("has one column per field and one word-and-glyph state per cell, each named by the model", async () => {
    const host = await drawGrid(fielded, undefined, { axis: "fields", resource: undefined, action: undefined });

    expect(Array.from(host.querySelectorAll("[role=columnheader]")).map((head) => head.textContent)).toEqual(["subject", "body", "title"]);
    expect(cellsOf(host).map((cell) => cell.textContent)).toEqual(["✓ visible", "✓ visible", "○ hidden", "✓ visible", "! unanswered", "! unanswered"]);
    expect(labels(host)[2]).toBe("any subject holding role reader, field body: hidden.");
    expect(host.querySelector("table")?.getAttribute("aria-label")).toBe(dockText.matrix.fieldsGridName("edit", "doc-1"));
  });

  it("says in one sentence, in place of the grid, that no candidate is allowed when none is", async () => {
    const none = resultOfGrid({ candidates: [readerCandidate], actions: ["edit"], resources: [doc1], cell: () => denyCell() });
    const host = await drawGrid(none, undefined, { axis: "fields", resource: undefined, action: undefined });

    expect(host.querySelector("table")).toBeNull();
    expect(host.querySelector("[data-testid=qadi-matrix-empty]")?.textContent).toBe(matrixText.noFields("edit", doc1));
  });
});

describe("the axes through the mounted dock", () => {
  it("switches to the fields axis with its action and resource selects, and back", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await runMatrix(dock);
    expect(one(dock, "qadi-matrix-axis-actions")?.getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-matrix-action")).toBeNull();
    expect(one(dock, "qadi-matrix-resource")).toBeNull();

    await press(one(dock, "qadi-matrix-axis-fields"));

    expect(one(dock, "qadi-matrix-axis-fields")?.getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-matrix-action")).not.toBeNull();
    // The policy declares no field and an allow that narrows none shows every field, so there is no column and the sentence says so.
    expect(dock.root.querySelector("table[role=grid]")).toBeNull();
    expect(one(dock, "qadi-matrix-empty")?.textContent).toBe(matrixText.allFields("edit", { id: "doc-1" }));

    await press(one(dock, "qadi-matrix-axis-actions"));
    expect(dock.root.querySelector("table[role=grid]")?.getAttribute("aria-label")).toContain("Permissions of ");
  });
});

describe("the selection follows its cell through a re-run (BEH-QD-1025)", () => {
  it("keeps the selected cell and its pane when the held matrix is run again, and says so in the model's words", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await runMatrix(dock);
    const [first] = cellsOf(dock.root);
    await press(first ?? null);
    const title = one(dock, "qadi-matrix-pane-title")?.textContent;
    expect(title).toContain("edit");

    await press(one(dock, "qadi-access-run-button"));
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().state._tag).toBe("Held")));

    expect(one(dock, "qadi-matrix-pane-title")?.textContent).toBe(title);
    expect(cellsOf(dock.root).filter((cell) => cell.getAttribute("aria-selected") === "true")).toHaveLength(1);
  });
});

describe("Open in Simulator seeds the question and evaluates nothing (BEH-QD-1025, T-126-66)", () => {
  it("fills the Simulator with the cell's candidate, action and resource, switches to its tab, focuses the panel and holds no result", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await addTo(dock, dockText.access.form.addAction, "read");
    await runMatrix(dock);
    const [, , denied] = cellsOf(dock.root);
    await press(denied ?? null);
    const before = calls.evaluations;

    await press(one(dock, "qadi-matrix-open"));

    const simulator = dock.model.simulation.getSnapshot();
    expect(dock.model.dock.getSnapshot().tab).toBe("simulator");
    expect(dock.within.getByRole("tab", /^Simulator/).getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
    expect(simulator.draft.subject.id).toBe("role:reader");
    expect(simulator.draft.subject.roles).toEqual(["reader"]);
    expect(simulator.draft.action).toBe("edit");
    expect(simulator.draft.resource).toEqual({ id: "doc-1" });
    expect(simulator.sourceChoice).toBe("Fixtures");
    expect(simulator.run._tag).toBe("Idle");
    expect(calls.evaluations).toBe(before);
  });
});

describe("the two-by-two fixture", () => {
  it("holds the cells the tests above read", () => {
    expect(twoByTwo().entries.map(({ cell }) => cell._tag)).toEqual(["Allow", "Allow", "Deny", "Allow"]);
  });
});

describe("the grid is one tab stop, and its keys move the roving cell (BEH-QD-1025)", () => {
  const original = Element.prototype.scrollIntoView;
  const scrolled: Array<{ readonly node: Element; readonly options: unknown }> = [];

  beforeEach(() => {
    scrolled.length = 0;
    Element.prototype.scrollIntoView = function (this: Element, options?: boolean | ScrollIntoViewOptions) {
      scrolled.push({ node: this, options });
    };
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  const stopsOf = (host: ParentNode): ReadonlyArray<string> =>
    Array.from(host.querySelectorAll<HTMLElement>("[tabindex='0']")).map((node) => node.getAttribute("aria-label") ?? node.textContent ?? "");

  const pressKey = (node: Element | null, key: string, init: KeyboardEventInit = {}) =>
    inAct(() => {
      if (node === null) throw new Error("there is no cell to press a key in");
      node.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
    });

  const at = (host: ParentNode, row: number, column: number): HTMLElement | null =>
    host.querySelectorAll("tr")[row]?.querySelectorAll<HTMLElement>("th, td")[column] ?? null;

  it("has exactly one tab stop, the first body cell, before any key", async () => {
    const host = await drawGrid(twoByTwo());
    expect(stopsOf(host)).toEqual(["any subject holding role editor, edit: ALLOW, allowed."]);
    expect(Array.from(host.querySelectorAll("[tabindex='-1']"))).toHaveLength(8);
  });

  it("moves the stop and the focus with an arrow and scrolls the new cell into view once, nearest on both axes", async () => {
    const host = await drawGrid(twoByTwo());
    await pressKey(at(host, 1, 1), "ArrowRight");

    expect(stopsOf(host)).toEqual(["any subject holding role editor, read: ALLOW, allowed."]);
    expect(document.activeElement).toBe(at(host, 1, 2));
    expect(scrolled).toHaveLength(1);
    expect(scrolled[0]?.node).toBe(at(host, 1, 2));
    expect(scrolled[0]?.options).toEqual({ block: "nearest", inline: "nearest" });

    await pressKey(at(host, 1, 2), "ArrowUp");
    expect(document.activeElement).toBe(at(host, 0, 2));
    expect(stopsOf(host)).toEqual(["read"]);
    expect(scrolled).toHaveLength(2);
  });

  it("reaches the header row, the row headers and the corner by keys, and Ctrl+End the last cell", async () => {
    const host = await drawGrid(twoByTwo());
    await pressKey(at(host, 1, 1), "Home");
    expect(document.activeElement).toBe(at(host, 1, 0));
    await pressKey(at(host, 1, 0), "Home", { ctrlKey: true });
    expect(document.activeElement).toBe(at(host, 0, 0));
    await pressKey(at(host, 0, 0), "End", { ctrlKey: true });
    expect(document.activeElement).toBe(at(host, 2, 2));
    await pressKey(at(host, 2, 2), "End");
    expect(document.activeElement).toBe(at(host, 2, 2));
  });

  it("does not scroll, and keeps the stop, where a key moves nowhere", async () => {
    const host = await drawGrid(twoByTwo());
    await pressKey(at(host, 1, 1), "ArrowLeft");
    await pressKey(at(host, 1, 1), "ArrowLeft");
    expect(document.activeElement).toBe(at(host, 1, 0));
    const before = scrolled.length;
    await pressKey(at(host, 1, 0), "ArrowLeft");
    expect(scrolled).toHaveLength(before);
    expect(stopsOf(host)).toHaveLength(1);
  });

  it("only moves the stop, and never scrolls, when a press or a Tab lands focus on a cell", async () => {
    const host = await drawGrid(twoByTwo());
    await inAct(() => at(host, 2, 1)?.focus());
    expect(stopsOf(host)).toEqual(["any subject holding role reader, edit: DENY, denied."]);
    expect(scrolled).toHaveLength(0);
  });

  it("selects the cell on Enter and on Space, and a header does nothing on either", async () => {
    const selected: Array<CellKey> = [];
    const host = await drawGrid(twoByTwo(), undefined, INITIAL_AXES, (key) => selected.push(key));
    // A key acts where focus is, so each press follows a focus on its cell.
    for (const [row, column, key] of [[1, 2, "Enter"], [2, 1, " "], [0, 1, "Enter"], [1, 0, " "]] as const) {
      await inAct(() => at(host, row, column)?.focus());
      await pressKey(document.activeElement, key);
    }

    expect(selected.map(({ candidate, column }) => [candidate, column])).toEqual([
      ["Role:role:editor", "read"],
      ["Role:role:reader", "edit"],
    ]);
  });

  it("leaves a key the grid does not handle to the browser", async () => {
    const host = await drawGrid(twoByTwo());
    const event = new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true });
    await inAct(() => at(host, 1, 1)?.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(false);
    const arrow = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    await inAct(() => at(host, 1, 1)?.dispatchEvent(arrow));
    expect(arrow.defaultPrevented).toBe(true);
  });
});
