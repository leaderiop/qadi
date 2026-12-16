/**
 * The Access tab's matrix grid and its detail pane (ADR-QD-248, BEH-QD-1025, DVEXR-01).
 *
 * A held result is a `<table role="grid">` in its own scroll box: a corner header, one column header per action (or field), one
 * row header per candidate and one cell per column, never virtualised, because the question's size is bounded before it runs.
 * Each cell says its verdict in words and carries the model's sentence as its accessible name, so colour is never the only
 * signal, and a failure or a miss takes the warn treatment and never the deny one (INV-QD-499).
 *
 * It paints `state/MatrixGrid.ts`'s view and decides nothing (INV-QD-478): every word is `matrixText`'s or `dockText`'s, which
 * the `dock-panel-words` house rule holds, and every string reaches the DOM as a text node. **Nothing here evaluates.** A
 * selection reads the outcome the cell already holds, through the Simulator's own `resultBody` and `resultGrant`, so there is
 * one explanation component and no second answer that could differ from the cell's (INV-QD-504).
 *
 * The grid is one tab stop with a roving cell (`matrixGridKey` says where a key goes). A key that moves the stop moves focus
 * with the ring and brings the cell into the scroll box's view once, with `block` and `inline` both `nearest`, so a cell
 * already in view does not scroll the page; a press or Tab that lands focus on a cell only moves the stop.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactElement } from "react";
import type { MatrixEntry } from "@qadi/devtools";
import { DetailBody, MatrixGridCommand, cellAt, clampPosition, firstStop, isDetail, matrixGridKey, sameCell, shapeOf } from "../../state/MatrixGrid.ts";
import type {
  AxesView,
  AxisSelect,
  CellKey,
  DetailNone,
  DetailView,
  GridCellView,
  GridPosition,
  MatrixAxis,
  MatrixGridView,
} from "../../state/MatrixGrid.ts";
import { focusWithRing } from "../../Focus.ts";
import { resultBody, resultGrant } from "./Simulator.tsx";
import { VerdictTag } from "./VerdictTag.tsx";

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

/** What the axes segment and its selects are drawn from, and the commands a press forwards. */
export interface MatrixAxesBarProps {
  readonly view: AxesView;
  readonly onAxis: (axis: MatrixAxis) => void;
  readonly onResource: (value: string) => void;
  readonly onAction: (action: string) => void;
}

function AxisSelectControl(props: { readonly select: AxisSelect; readonly testId: string; readonly onChange: (value: string) => void }): ReactElement {
  const { select, testId, onChange } = props;
  return (
    <label className="qd-access-field">
      <span className="qd-muted qd-small">{select.label}</span>
      <select className="qd-input" value={select.value} data-testid={testId} onChange={(event) => onChange(event.target.value)}>
        {select.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The axes segment and the selects it owns, on the right of the result head. */
export function MatrixAxesBar({ view, onAxis, onResource, onAction }: MatrixAxesBarProps): ReactElement {
  return (
    <div className="qd-matrix-axes" data-testid="qadi-matrix-axes">
      <span className="qd-access-group" role="group" aria-label={view.group}>
        {view.buttons.map((button) => (
          <button
            key={button.id}
            className={on(button.pressed)}
            type="button"
            aria-pressed={button.pressed}
            data-testid={`qadi-matrix-axis-${button.id}`}
            onClick={() => onAxis(button.id)}
          >
            {button.text}
          </button>
        ))}
      </span>
      {view.resource === undefined ? null : <AxisSelectControl select={view.resource} testId="qadi-matrix-resource" onChange={onResource} />}
      {view.action === undefined ? null : <AxisSelectControl select={view.action} testId="qadi-matrix-action" onChange={onAction} />}
    </div>
  );
}

/** One cell's mark: the verdict tag on the actions axis, a coloured word on the fields axis. */
function CellMark({ cell }: { readonly cell: GridCellView }): ReactElement {
  return (
    <>
      <span className={cell.key.axis === "actions" ? `qd-matrix-mark qd-tag qd-verdict qd-verdict--${cell.tone}` : `qd-matrix-mark qd-ink--${cell.tone}`}>{cell.text}</span>
      {cell.owes === undefined ? null : <span className="qd-muted qd-matrix-owes">{cell.owes}</span>}
    </>
  );
}

/** The detail pane's body: the Simulator's reading of a decision, or the model's sentence for a failure or a miss. Shared by the who-can rows' disclosure. */
export const bodyOf = (body: DetailBody): ReactElement =>
  DetailBody.$match(body, {
    Explained: ({ reading, verdict }) => (
      <div className="qd-matrix-explanation" data-testid="qadi-matrix-explanation">
        <VerdictTag verdict={verdict} />
        {resultBody(reading)}
        {resultGrant(reading)}
      </div>
    ),
    Failed: ({ sentence, note }) => (
      <div data-testid="qadi-matrix-failed">
        <p className="qd-ink--error">{sentence}</p>
        <p className="qd-muted">{note}</p>
      </div>
    ),
    NotCaptured: ({ sentence }) => (
      <p className="qd-ink--error" data-testid="qadi-matrix-not-captured">
        {sentence}
      </p>
    ),
  });

/** The pane beside or under the grid: the selected cell's held explanation, or the line that asks for a selection. */
function DetailPane(props: { readonly detail: DetailView | DetailNone; readonly idBase: string; readonly onOpen: (entry: MatrixEntry) => void }): ReactElement {
  const { detail, idBase, onOpen } = props;
  const titleId = `${idBase}-matrix-title`;
  const headingId = `${idBase}-matrix-heading`;
  if (!isDetail(detail)) {
    return (
      <section className="qd-matrix-pane" aria-labelledby={headingId} data-testid="qadi-matrix-pane">
        <div className="qd-label" id={headingId}>
          {detail.heading}
        </div>
        <p className="qd-muted" data-testid="qadi-matrix-pane-none">
          {detail.none}
        </p>
      </section>
    );
  }
  return (
    <section className="qd-matrix-pane" aria-labelledby={titleId} data-testid="qadi-matrix-pane">
      <div className="qd-label">{detail.heading}</div>
      <div className="qd-card-title qd-matrix-pane-title" id={titleId} data-testid="qadi-matrix-pane-title">
        {detail.title}
      </div>
      {bodyOf(detail.body)}
      <p className="qd-muted" data-testid="qadi-matrix-measured">
        {detail.measured}
      </p>
      <button className="qd-button" type="button" data-testid="qadi-matrix-open" onClick={() => onOpen(detail.entry)}>
        {detail.open}
      </button>
    </section>
  );
}

/** What the grid body is drawn from, and the commands a press forwards. */
export interface MatrixGridProps {
  readonly view: MatrixGridView;
  readonly detail: DetailView | DetailNone;
  readonly selection: CellKey | undefined;
  readonly idBase: string;
  readonly onSelect: (key: CellKey) => void;
  readonly onOpen: (entry: MatrixEntry) => void;
}

const placeKey = (position: GridPosition): string => `${String(position.row)}:${String(position.column)}`;

const samePlace = (a: GridPosition, b: GridPosition): boolean => a.row === b.row && a.column === b.column;

/** The grid box and the detail pane, for a held result. */
export function MatrixGrid({ view, detail, selection, idBase, onSelect, onOpen }: MatrixGridProps): ReactElement {
  const { grid } = view;
  const shape = shapeOf(grid);
  const [roving, setRoving] = useState<GridPosition | undefined>(undefined);
  const stop = clampPosition(shape, roving ?? firstStop(shape));
  const nodes = useRef(new Map<string, HTMLElement>());
  // Set only by a key that moved the stop, so a press or a Tab that focuses a cell never scrolls.
  const moved = useRef<GridPosition | undefined>(undefined);

  useLayoutEffect(() => {
    const target = moved.current;
    moved.current = undefined;
    const node = target === undefined ? undefined : nodes.current.get(placeKey(target));
    if (node === undefined) return;
    focusWithRing(node);
    node.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [stop.row, stop.column]);

  const remember = (position: GridPosition) => (node: HTMLElement | null) => {
    if (node === null) nodes.current.delete(placeKey(position));
    else nodes.current.set(placeKey(position), node);
  };
  const tabIndexAt = (position: GridPosition): number => (samePlace(position, stop) ? 0 : -1);
  const landOn = (position: GridPosition) => () => {
    if (!samePlace(position, stop)) setRoving(position);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const command = matrixGridKey(shape, stop, event);
    if (command === undefined) return;
    event.preventDefault();
    MatrixGridCommand.$match(command, {
      Move: ({ position }) => {
        if (samePlace(position, stop)) return;
        moved.current = position;
        setRoving(position);
      },
      Select: ({ position }) => {
        const cell = cellAt(grid, position);
        if (cell?.selectable === true) onSelect(cell.key);
      },
    });
  };

  return (
    <div className="qd-matrix-body" data-testid="qadi-matrix-body">
      {grid === undefined ? (
        view.empty === undefined ? null : (
          <p className="qd-muted" data-testid="qadi-matrix-empty">
            {view.empty}
          </p>
        )
      ) : (
        <div className="qd-matrix-scroll" data-testid="qadi-matrix-scroll">
          <table className="qd-matrix-grid" role="grid" aria-label={grid.name} data-testid="qadi-matrix-grid" onKeyDown={onKeyDown}>
            <thead>
              <tr>
                <th
                  className="qd-matrix-corner"
                  role="columnheader"
                  scope="col"
                  tabIndex={tabIndexAt({ row: 0, column: 0 })}
                  ref={remember({ row: 0, column: 0 })}
                  onFocus={landOn({ row: 0, column: 0 })}
                >
                  {grid.corner}
                </th>
                {grid.columns.map((column, at) => (
                  <th
                    key={column}
                    className="qd-matrix-column"
                    role="columnheader"
                    scope="col"
                    tabIndex={tabIndexAt({ row: 0, column: at + 1 })}
                    ref={remember({ row: 0, column: at + 1 })}
                    onFocus={landOn({ row: 0, column: at + 1 })}
                  >
                    <code>{column}</code>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.rows.map((row, rowAt) => (
                <tr key={row.key}>
                  <th
                    className="qd-matrix-rowhead"
                    role="rowheader"
                    scope="row"
                    tabIndex={tabIndexAt({ row: rowAt + 1, column: 0 })}
                    ref={remember({ row: rowAt + 1, column: 0 })}
                    onFocus={landOn({ row: rowAt + 1, column: 0 })}
                  >
                    {row.header}
                    {row.seenInLog === undefined ? null : <span className="qd-tag qd-tag--muted">{row.seenInLog}</span>}
                  </th>
                  {row.cells.map((cell, columnAt) => {
                    const selected = sameCell(selection, cell.key);
                    const place = { row: rowAt + 1, column: columnAt + 1 };
                    return (
                      <td
                        key={cell.key.column}
                        className={selected ? "qd-matrix-cell qd-matrix-cell--selected" : "qd-matrix-cell"}
                        role="gridcell"
                        tabIndex={tabIndexAt(place)}
                        ref={remember(place)}
                        aria-label={cell.name}
                        aria-selected={selected}
                        aria-disabled={cell.selectable ? undefined : true}
                        onFocus={landOn(place)}
                        onClick={() => {
                          if (cell.selectable) onSelect(cell.key);
                        }}
                      >
                        <CellMark cell={cell} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <DetailPane detail={detail} idBase={idBase} onOpen={onOpen} />
    </div>
  );
}
