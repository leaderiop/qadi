/**
 * The log tab as React components: the toolbar, the virtualized grid and the self-explaining empty
 * states (ADR-QD-242, DVISL-04, DVISL-06).
 *
 * The components project state and decide nothing (INV-QD-478): which rows exist, which one is the tab
 * stop, what a key asks for, what counts as new and what the body is are calls into `src/state/**`, and
 * the words of an empty log are the model's (`explanationText`, `explanationFix`). The grid renders
 * exactly the window the grid session answers, the focused row included, so a 5,000-row log holds a
 * bounded number of row elements; the scroller's inner height is the custom property `--qd-rows`, and a
 * row's offset `--qd-row`, both written by React as CSSOM properties and read by rules in the stylesheet.
 *
 * Focus is the session's entry key and never an index: DOM focus follows the key once the row it names
 * is rendered. Every string reaches the DOM as a text node, so a record whose resource looks like markup
 * is text.
 */
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode } from "react";
import { StoppedFeed, noFilters } from "@qadi/devtools";
import type { DockModel, Verdict } from "@qadi/devtools";
import {
  GridCommand,
  GridFollow,
  ROW_HEIGHT,
  ariaRowCount,
  ariaRowIndex,
  followOffset,
  heldScrollTop,
  isAtBottom,
  newerThan,
  tabStopKey,
} from "../state/Grid.ts";
import type { GridSession } from "../state/GridSession.ts";
import { LogBody, VERDICT_OPTIONS, countsLine, isStripedRow, logBody, logRowView } from "../state/LogRow.ts";
import { stopCardOf } from "../state/StopCard.ts";
import type { LogRowView } from "../state/LogRow.ts";
import { StoppedBox } from "./panels/StoppedBox.tsx";
import { useStore } from "./Store.ts";
import type { CustomProperties } from "./Store.ts";

/** What the log is drawn from. */
export interface LogProps {
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly grid: GridSession;
  /** The id of the explanation's title, which labels its region; minted by the mount. */
  readonly titleId: string;
}

const COLUMNS = ["env", "subject", "action", "resource", "verdict", "ms", "pair", "evaluation"] as const;

const classes = (...parts: ReadonlyArray<string | false>): string => parts.filter((part) => part !== false).join(" ");

function Segment<A extends string>(props: {
  readonly group: string;
  readonly all: string;
  readonly options: ReadonlyArray<A>;
  readonly value: A | undefined;
  readonly onChange: (next: A | undefined) => void;
}): ReactElement {
  const { group, all, options, value, onChange } = props;
  return (
    <div className="qd-segment" role="group" aria-label={group}>
      <button className="qd-button" type="button" aria-pressed={value === undefined} onClick={() => onChange(undefined)}>
        {all}
      </button>
      {options.map((option) => (
        <button
          key={option}
          className="qd-button"
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function LogToolbar({ model }: Pick<LogProps, "model">): ReactElement {
  const dock = useStore(model.dock);
  const paused = useSyncExternalStore(model.timeline.subscribe, model.timeline.isPaused);
  const { filters, environments } = dock;
  const current = (): typeof filters => model.dock.getSnapshot().filters;
  return (
    <div className="qd-log-toolbar">
      <label className="qd-filter">
        <span className="qd-label">filter</span>
        <input
          className="qd-input"
          type="text"
          aria-label="Filter decisions"
          placeholder="subject, action, resource…"
          value={filters.text}
          onChange={(event) => model.dock.setFilters({ ...current(), text: event.target.value })}
        />
      </label>
      <Segment
        group="Environment"
        all="All"
        options={environments}
        value={filters.environment}
        onChange={(environment) => model.dock.setFilters({ ...current(), environment })}
      />
      <Segment<Verdict>
        group="Verdict"
        all="Any"
        options={VERDICT_OPTIONS}
        value={filters.verdict}
        onChange={(verdict) => model.dock.setFilters({ ...current(), verdict })}
      />
      <button className="qd-button" type="button" aria-pressed={paused} onClick={() => model.timeline.setPaused(!paused)}>
        {paused ? "paused" : "live"}
      </button>
      {/* Clears the view; it deliberately does not reach back to any sink's own log. */}
      <button className="qd-button" type="button" onClick={() => model.timeline.clear()}>
        clear view
      </button>
      {/* The whole timeline's counts, never the filtered rows': a filter does not move them. */}
      <span className="qd-muted" data-testid="qadi-counts">
        {countsLine(dock.counts)}
      </span>
    </div>
  );
}

function Cell(props: {
  readonly column: (typeof COLUMNS)[number];
  readonly children?: ReactNode;
  readonly hidden?: true;
  /** The cell's description: its hover text and, to a reader that reaches the cell, what it adds to its name. */
  readonly title?: string | undefined;
}): ReactElement {
  return (
    <div role="gridcell" className={`qd-cell qd-col-${props.column}`} aria-hidden={props.hidden} title={props.title}>
      {props.children}
    </div>
  );
}

function RowCells({ view }: { readonly view: LogRowView }): ReactElement {
  return (
    <>
      <Cell column="env">
        {/* A narrow dock hides the pair column, so the cue is also said here, where it is never hidden. */}
        {view.pair !== undefined && <span className="qd-visually-hidden">{`${view.pair} `}</span>}
        {view.pairHint !== undefined && <span className="qd-visually-hidden">{`${view.pairHint} `}</span>}
        <span className="qd-tag">{view.environment}</span>
      </Cell>
      <Cell column="subject">{view.subject}</Cell>
      <Cell column="action">{view.action}</Cell>
      <Cell column="resource">
        {view.resource}
        {view.erased !== undefined && (
          <span className="qd-muted" data-testid="qadi-erased-mark" title={`${view.erased} erased by this record's redaction`}>
            {" (erased)"}
          </span>
        )}
      </Cell>
      <Cell column="verdict">
        <span className={`qd-tag qd-verdict qd-verdict--${view.verdict.tone}`}>{view.verdict.label}</span>
      </Cell>
      <Cell column="ms">{view.duration}</Cell>
      {/* Read once, in the first cell: the cue here is for the eye. */}
      <Cell column="pair" hidden title={view.pairHint}>
        <span className={classes("qd-pair", view.differs && "qd-pair--differs")}>{view.pair}</span>
      </Cell>
      <Cell column="evaluation">{view.evaluationId}</Cell>
    </>
  );
}

function DecisionGrid({ root, model, grid }: Pick<LogProps, "root" | "model" | "grid">): ReactElement {
  const dock = useStore(model.dock);
  const keys = useStore(grid.keys);
  const window = useStore(grid.window);
  const focusKey = useStore(grid.focusKey);
  const follow = useStore(grid.follow);
  const scroller = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLElement>());
  // A key moved focus, so DOM focus follows once the row it names is rendered.
  const moved = useRef(false);
  const held = useRef<{ readonly key: string; readonly index: number } | undefined>(undefined);
  // The newest row when the view was anchored: what is "new" is what came after it. State, adjusted while rendering
  // (React's own pattern for a value derived from a prop change), so a render that is started and thrown away leaves nothing.
  const [newest, setNewest] = useState<string | undefined>(undefined);
  const anchoredAt = GridFollow.$is("Following")(follow) ? undefined : (newest ?? keys[keys.length - 1]);
  if (anchoredAt !== newest) setNewest(anchoredAt);

  const scrollTo = (top: number): void => {
    const element = scroller.current;
    if (element === null) return;
    element.scrollTop = top;
    grid.viewport(top, element.clientHeight);
  };

  // Mounting reports what the scroller measures, and returns to an anchored row (leaving the tab unmounts the grid).
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null) return;
    const anchor = grid.follow.getSnapshot();
    if (GridFollow.$is("Anchored")(anchor)) scrollTo(Math.max(0, grid.keys.getSnapshot().indexOf(anchor.key)) * ROW_HEIGHT);
    else grid.viewport(element.scrollTop, element.clientHeight);
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => grid.viewport(element.scrollTop, element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [grid]);

  // Following sits at the newest row; an anchored row holds its offset when older rows leave and move it.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null) return;
    if (GridFollow.$is("Anchored")(follow)) {
      const index = keys.indexOf(follow.key);
      const was = held.current;
      if (was?.key === follow.key && index >= 0 && index !== was.index) scrollTo(heldScrollTop(element.scrollTop, was.index, index));
      held.current = index < 0 ? undefined : { key: follow.key, index };
    } else {
      held.current = undefined;
      scrollTo(followOffset(keys.length, element.clientHeight));
    }
  }, [follow, keys]);

  useLayoutEffect(() => {
    if (!moved.current || focusKey === undefined) return;
    moved.current = false;
    rowRefs.current.get(focusKey)?.focus();
  }, [focusKey]);

  const inspect = (key: string): void => {
    model.dock.select(key);
    root.querySelector<HTMLElement>('[data-focus="panel"]')?.focus();
  };

  const span = Array.from({ length: window.end - window.start }, (_, offset) => window.start + offset);
  const indices =
    window.extra === undefined ? span : window.extra < window.start ? [window.extra, ...span] : [...span, window.extra];
  const stop = tabStopKey(focusKey, follow, keys, window);
  const rowsHeight: CustomProperties = { "--qd-rows": String(keys.length) };
  const newer = GridFollow.$is("Anchored")(follow) ? newerThan(keys, anchoredAt) : 0;

  return (
    <div className="qd-grid-wrap">
      <div
        ref={scroller}
        className="qd-grid"
        role="grid"
        aria-label="Decisions"
        aria-rowcount={ariaRowCount(keys.length)}
        onScroll={(event) => {
          const element = event.currentTarget;
          grid.viewport(element.scrollTop, element.clientHeight);
          grid.scrolled(isAtBottom(element.scrollTop, element.clientHeight, grid.keys.getSnapshot().length));
        }}
        onKeyDown={(event) => {
          const before = grid.focusKey.getSnapshot();
          const command = grid.key({ key: event.key, ctrlKey: event.ctrlKey, altKey: event.altKey, metaKey: event.metaKey });
          if (command === undefined) return;
          event.preventDefault();
          if (grid.focusKey.getSnapshot() !== before) moved.current = true;
          if (GridCommand.$is("Inspect")(command)) inspect(command.key);
        }}
      >
        <div className="qd-row qd-row--header" role="row" aria-rowindex={1}>
          {COLUMNS.map((column) => (
            <div key={column} role="columnheader" className={`qd-cell qd-col-${column}`}>
              {column}
            </div>
          ))}
        </div>
        <div className="qd-rows" role="rowgroup" style={rowsHeight}>
          {indices.flatMap((index) => {
            const row = dock.rows[index];
            if (row === undefined) return [];
            const view = logRowView(row);
            const selected = view.key === dock.selectedKey;
            const position: CustomProperties = { "--qd-row": String(index) };
            return [
              <div
                key={view.key}
                ref={(node) => {
                  if (node === null) rowRefs.current.delete(view.key);
                  else rowRefs.current.set(view.key, node);
                }}
                className={classes(
                  "qd-row",
                  "qd-row--body",
                  isStripedRow(index) && "qd-row--even",
                  view.continues && "qd-row--continues",
                  view.differs && "qd-row--differs",
                  selected && "qd-row--selected",
                )}
                role="row"
                aria-rowindex={ariaRowIndex(index)}
                aria-selected={selected}
                tabIndex={view.key === stop ? 0 : -1}
                style={position}
                onFocus={() => grid.focusRow(view.key)}
                onClick={() => inspect(view.key)}
              >
                <RowCells view={view} />
              </div>,
            ];
          })}
        </div>
      </div>
      {newer > 0 && (
        <button className="qd-button qd-jump" type="button" onClick={() => grid.jumpToLatest()}>
          {`Jump to latest · ${newer} new`}
        </button>
      )}
    </div>
  );
}

/**
 * The log tab: its toolbar, the stop card when a feed stopped, and the card, the filtered-empty state or the
 * grid under it.
 *
 * A stop's card (`StoppedBox`) carries the stop's whole text and its way out, so the explanation's own card and
 * one-line notice give way to it rather than say the same words twice; the rows, if there are any, stay.
 */
export function Log({ root, model, grid, titleId }: LogProps): ReactElement {
  const dock = useStore(model.dock);
  const explanation = useStore(model.explanation);
  const body = logBody({ records: dock.counts.decisions + dock.counts.orphans, rows: dock.rows.length, explanation });
  const stop = stopCardOf(explanation);
  return (
    <div className="qd-log">
      <LogToolbar model={model} />
      {stop !== undefined && (
        <StoppedBox
          view={stop}
          onRestart={() =>
            StoppedFeed.$match(stop.feed, {
              Timeline: () => model.timelineStatus.restart(),
              Diagnostics: () => model.diagnostics.restart(),
            })
          }
        />
      )}
      {LogBody.$match(body, {
        Card: ({ title, body: text, fix }) =>
          stop === undefined && (
            <div className="qd-card qd-card--empty" role="region" aria-labelledby={titleId}>
              <div className="qd-card-title" id={titleId}>
                {title}
              </div>
              <p className="qd-card-body">{text}</p>
              {fix !== undefined && <p className="qd-card-fix">{`Fix: ${fix}`}</p>}
            </div>
          ),
        FilteredEmpty: () => (
          <div className="qd-card qd-card--empty qd-card--filtered">
            <div className="qd-card-title">No decision matches this filter.</div>
            <button className="qd-button" type="button" onClick={() => model.dock.setFilters(noFilters)}>
              Clear filters
            </button>
          </div>
        ),
        Grid: ({ notice }) => (
          <>
            {notice !== undefined && stop === undefined && (
              <div className="qd-notice" role="region" aria-labelledby={titleId}>
                <span id={titleId}>{notice}</span>
              </div>
            )}
            <DecisionGrid root={root} model={model} grid={grid} />
          </>
        ),
      })}
    </div>
  );
}
