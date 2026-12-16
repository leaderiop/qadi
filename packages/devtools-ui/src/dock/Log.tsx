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
 *
 * While the sandbox lane holds a decision the toolbar offers a `Log source` segment, `Page` or `Sandbox lane`. The lane is
 * drawn by this same grid over the lane's own session and rows, under its caption, and never through the page's rows, its
 * filters, its marked points or its counts: a lane row is not page traffic (ADR-QD-248, BEH-QD-1035, INV-QD-502).
 */
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import { StoppedFeed, dockText, noFilters } from "@qadi/devtools";
import type { DockModel, PairedEntry, Verdict } from "@qadi/devtools";
import {
  GridCommand,
  COMPARE_KEY,
  GridFollow,
  MARK_KEY,
  ROW_HEIGHT,
  ariaRowCount,
  ariaRowIndex,
  followOffset,
  heldScrollTop,
  isAtBottom,
  newerThan,
  tabStopKey,
} from "../state/Grid.ts";
import type { ChangesSession } from "../state/ChangesSession.ts";
import type { GridSession } from "../state/GridSession.ts";
import { laneCaptionOf, laneEntryOf, sourceSegmentOf } from "../state/LaneView.ts";
import type { LaneSession, SourceSegment } from "../state/LaneView.ts";
import { joinRead } from "../state/CauseView.ts";
import type { JoinRead } from "../state/CauseView.ts";
import { LogBody, VERDICT_OPTIONS, countsLine, idDescription, isStripedRow, logBody, logRowView, logWaiting } from "../state/LogRow.ts";
import type { Joins } from "../joins/Joins.ts";
import { compareButton, markButton, pointTag, pointsReason } from "../state/PointsSession.ts";
import type { PointButton, Points, PointsSession } from "../state/PointsSession.ts";
import { stopCardOf } from "../state/StopCard.ts";
import type { LogRowView } from "../state/LogRow.ts";
import { focusWithRing } from "../Focus.ts";
import { StoppedBox } from "./panels/StoppedBox.tsx";
import { useStore } from "./Store.ts";
import type { CustomProperties } from "./Store.ts";

/** What the log is drawn from. */
export interface LogProps {
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly grid: GridSession;
  /** The sandbox lane's source choice and grid, built by the renderer beside the page's so they outlive a visit to another tab. */
  readonly lane: LaneSession;
  /** The two marked points, built by the renderer so they outlive a visit to another tab. */
  readonly points: PointsSession;
  /** The Changes tab's session: a compare goes through it, so the tab switches and the result is said in one place. */
  readonly changes: ChangesSession;
  /** Says what a mark or a compare did, in the polite region. */
  readonly announce: (text: string) => void;
  /** Asks the shell to focus the dock's tabpanel once the Changes tab is drawn. */
  readonly focusPanel: () => void;
  /** The id of the explanation's title, which labels its region; minted by the mount. */
  readonly titleId: string;
  /** What the dock may join; the `cause` column exists only where it holds a join and the model an index (BEH-QD-1074). */
  readonly joins: Joins;
}

/**
 * Compares `key` with point A, the one path the `c` key and the Compare button share, so they never disagree.
 *
 * The session answers what to say and whether it opened the Changes tab; the panel's focus follows that commit.
 */
const compareRow = (props: Pick<LogProps, "changes" | "announce" | "focusPanel">, key: string): void => {
  const result = props.changes.compare(key);
  props.announce(result.text);
  if (result.opened) props.focusPanel();
};

const COLUMNS = ["env", "subject", "action", "resource", "verdict", "ms", "pair", "id", "policy"] as const;
/** The grid's columns while the dock has a join: the nine, then the Command that caused each record. */
const COLUMNS_WITH_CAUSE = [...COLUMNS, "cause"] as const;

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

/** A toolbar button that acts on the selected row; when it cannot, the toolbar's one reason is its description. */
function PointControl(props: {
  readonly button: PointButton;
  readonly shortcut: string;
  readonly reasonId: string;
  readonly onAct: () => void;
}): ReactElement {
  const { button, shortcut, reasonId, onAct } = props;
  return (
    <button
      className="qd-button"
      type="button"
      aria-keyshortcuts={shortcut}
      aria-disabled={button.reason !== undefined}
      aria-describedby={button.reason === undefined ? undefined : reasonId}
      onClick={() => {
        if (button.reason === undefined) onAct();
      }}
    >
      {button.label}
    </button>
  );
}

/** The `Log source` segment: the page's rows, or the sandbox lane's. */
function SourceControl(props: { readonly segment: SourceSegment; readonly onChange: (source: "page" | "lane") => void }): ReactElement {
  const { segment, onChange } = props;
  return (
    <div className="qd-segment" role="group" aria-label={segment.group} data-testid="qadi-log-source">
      <button className="qd-button" type="button" aria-pressed={segment.page.pressed} onClick={() => onChange("page")}>
        {segment.page.text}
      </button>
      <button className="qd-button" type="button" aria-pressed={segment.lane.pressed} onClick={() => onChange("lane")}>
        {segment.lane.text} <span className="qd-label qd-lane-count">{segment.lane.count}</span>
      </button>
    </div>
  );
}

function LogToolbar(
  props: Pick<LogProps, "model" | "lane" | "points" | "changes" | "announce" | "focusPanel" | "titleId"> & {
    /** The filter's input, where `Clear filters` puts focus once its card is gone (ledger L-99). */
    readonly filter?: RefObject<HTMLInputElement | null>;
  },
): ReactElement {
  const { model, lane, points, changes, announce, titleId, filter } = props;
  const source = useStore(lane.source);
  const laneEntries = useStore(model.sandboxLane);
  const segment = sourceSegmentOf(source, laneEntries.length);
  const dock = useStore(model.dock);
  const marked = useStore(points.points);
  // A lane entry the Inspector holds is not a page row, so it is never the row a mark or a compare acts on.
  const selected = laneEntryOf(laneEntries, dock.selectedKey) === undefined ? dock.selectedKey : undefined;
  const paused = useSyncExternalStore(model.timeline.subscribe, model.timeline.isPaused);
  const { filters, environments } = dock;
  const reason = pointsReason(marked, selected);
  const reasonId = `${titleId}-points`;
  const current = (): typeof filters => model.dock.getSnapshot().filters;
  const sourceControl = segment === undefined ? null : <SourceControl segment={segment} onChange={lane.show} />;
  // The page's filters, pause, clear and points act on the page's rows only, so while the lane is shown they are absent, not inert.
  if (source === "lane") return <div className="qd-log-toolbar">{sourceControl}</div>;
  return (
    <div className="qd-log-toolbar">
      {sourceControl}
      <label className="qd-filter">
        <span className="qd-label">{dockText.panels.log.filter}</span>
        <input
          ref={filter}
          className="qd-input"
          type="text"
          aria-label={dockText.panels.log.filterName}
          placeholder={dockText.panels.log.filterPlaceholder}
          value={filters.text}
          onChange={(event) => model.dock.setFilters({ ...current(), text: event.target.value })}
        />
      </label>
      <Segment
        group={dockText.panels.log.environmentGroup}
        all={dockText.panels.log.environmentAll}
        options={environments}
        value={filters.environment}
        onChange={(environment) => model.dock.setFilters({ ...current(), environment })}
      />
      <Segment<Verdict>
        group={dockText.panels.log.verdictGroup}
        all={dockText.panels.log.verdictAny}
        options={VERDICT_OPTIONS}
        value={filters.verdict}
        onChange={(verdict) => model.dock.setFilters({ ...current(), verdict })}
      />
      <button className="qd-button" type="button" aria-pressed={paused} onClick={() => model.timeline.setPaused(!paused)}>
        {paused ? dockText.log.paused : dockText.log.live}
      </button>
      {/* Clears the view and the points; it deliberately does not reach back to any sink's own log. */}
      <button className="qd-button" type="button" onClick={() => changes.clearView()}>
        {dockText.log.clearView}
      </button>
      {/* Each acts on the selected row; the keys act on the focused one. */}
      <PointControl
        button={markButton(marked, selected)}
        shortcut={MARK_KEY}
        reasonId={reasonId}
        onAct={() => selected !== undefined && announce(points.mark(selected))}
      />
      <PointControl
        button={compareButton(marked, selected)}
        shortcut={COMPARE_KEY}
        reasonId={reasonId}
        onAct={() => selected !== undefined && compareRow(props, selected)}
      />
      {/* One reason for both, the line's one shrinking item: a long one is cut with an ellipsis and kept whole in its title. */}
      {reason !== undefined && (
        <span className="qd-muted qd-points-reason" id={reasonId} title={reason}>
          {reason}
        </span>
      )}
    </div>
  );
}

function Cell(props: {
  readonly column: (typeof COLUMNS_WITH_CAUSE)[number];
  readonly children?: ReactNode;
  readonly hidden?: true;
  /** Hover text for a cell with no description: a described cell carries its sentence once, by `describedBy` (BEH-QD-1077). */
  readonly title?: string | undefined;
  /** The id of a visually hidden description span inside the cell, which names the cell's description. */
  readonly describedBy?: string | undefined;
}): ReactElement {
  return (
    <div
      role="gridcell"
      className={`qd-cell qd-col-${props.column}`}
      aria-hidden={props.hidden}
      aria-describedby={props.describedBy}
      title={props.title}
    >
      {props.children}
    </div>
  );
}

function RowCells(props: { readonly view: LogRowView; readonly point: "A" | "B" | undefined; readonly idBase: string }): ReactElement {
  const { view, point, idBase } = props;
  const causeDescribed = view.cause === undefined ? undefined : `${idBase}-cause`;
  const idText = idDescription(view);
  const idDescribed = idText === undefined ? undefined : `${idBase}-id`;
  // One condition for the id and the span that carries it: a record that erased only text or paths has an `erasedDetail` and no mark.
  const erasedSentence = view.erased === undefined ? undefined : view.erasedDetail;
  const erasedDescribed = erasedSentence === undefined ? undefined : `${idBase}-erased`;
  return (
    <>
      <Cell column="env">
        {/* Said here as the id cell is, because a narrow dock hides it. */}
        {point !== undefined && <span className="qd-visually-hidden">{dockText.panels.log.point(point)}</span>}
        {/* A narrow dock hides the pair column, so the cue is also said here, where it is never hidden. */}
        {view.pair !== undefined && <span className="qd-visually-hidden">{`${view.pair} `}</span>}
        {view.pairHint !== undefined && <span className="qd-visually-hidden">{`${view.pairHint} `}</span>}
        <span className="qd-tag">{view.environment}</span>
      </Cell>
      <Cell column="subject">{view.subject}</Cell>
      <Cell column="action">{view.action}</Cell>
      {/* The cell names the erased mark's sentence too, the way the id cell names its own: a screen reader may never announce
          the description of the mark alone, a generic span (BEH-QD-1077). */}
      <Cell column="resource" describedBy={erasedDescribed}>
        {view.resource}
        {view.erased !== undefined && (
          <span className="qd-muted" data-testid="qadi-erased-mark" aria-describedby={erasedDescribed}>
            {dockText.panels.log.erased}
            {erasedSentence !== undefined && (
              <span className="qd-visually-hidden" id={erasedDescribed} aria-hidden="true">
                {erasedSentence}
              </span>
            )}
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
      <Cell column="id" describedBy={idDescribed}>
        {point !== undefined && <span className="qd-tag qd-point">{point}</span>}
        {view.evaluationId}
        {/* Hidden from the cell's name, so the sentence is read once, as its description (BEH-QD-1077). */}
        {idText !== undefined && (
          <span className="qd-visually-hidden" id={idDescribed} aria-hidden="true">
            {idText}
          </span>
        )}
      </Cell>
      <Cell column="policy">{view.policy}</Cell>
      {view.cause !== undefined && (
        <Cell column="cause" describedBy={causeDescribed}>
          {view.cause.cell}
          {/* Hidden from the cell's name, as the id cell's is (BEH-QD-1077). */}
          <span className="qd-visually-hidden" id={causeDescribed} aria-hidden="true">
            {view.cause.description}
          </span>
        </Cell>
      )}
    </>
  );
}

function DecisionGrid(
  props: Pick<LogProps, "root" | "model" | "grid" | "points" | "changes" | "announce" | "focusPanel" | "titleId" | "joins"> & {
    /** The rows the grid draws, in the order of the session's keys: the page's, or the lane's. */
    readonly rows: ReadonlyArray<PairedEntry>;
    /** Whether the rows are the sandbox lane's, whose rows are never marked or compared. */
    readonly lane: boolean;
  },
): ReactElement {
  const { root, model, grid, points, announce, titleId, rows, lane, joins } = props;
  const dock = useStore(model.dock);
  // Subscribed, so a Command the interval read picks up redraws the rows its trace joins without another record.
  const commands = useStore(model.commands);
  // A lane row is never page traffic, so it is never joined to a Command (INV-QD-502); a page row is, when both halves of the join exist.
  const join: JoinRead | undefined = lane ? undefined : joinRead(joins, commands);
  const marked: Points = useStore(points.points);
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
        className={classes("qd-grid", join !== undefined && "qd-grid--cause")}
        role="grid"
        aria-label={lane ? dockText.lane.lane : dockText.panels.log.grid}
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
          if (lane) return;
          if (GridCommand.$is("Mark")(command)) announce(points.mark(command.key));
          if (GridCommand.$is("Compare")(command)) compareRow(props, command.key);
        }}
      >
        <div className="qd-row qd-row--header" role="row" aria-rowindex={1}>
          {(join === undefined ? COLUMNS : COLUMNS_WITH_CAUSE).map((column) => (
            <div key={column} role="columnheader" className={`qd-cell qd-col-${column}`}>
              {column}
            </div>
          ))}
        </div>
        <div className="qd-rows" role="rowgroup" style={rowsHeight}>
          {indices.flatMap((index) => {
            const row = rows[index];
            if (row === undefined) return [];
            const view = logRowView(row, join);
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
                <RowCells view={view} point={pointTag(marked, view.key)} idBase={`${titleId}-r${String(index)}`} />
              </div>,
            ];
          })}
        </div>
      </div>
      {newer > 0 && (
        <button className="qd-button qd-jump" type="button" onClick={() => grid.jumpToLatest()}>
          {dockText.panels.log.jumpToLatest(newer)}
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
export function Log(props: LogProps): ReactElement {
  const { root, model, grid, lane, points, changes, announce, titleId, focusPanel, joins } = props;
  const dock = useStore(model.dock);
  const explanation = useStore(model.explanation);
  const source = useStore(lane.source);
  const laneRows = useStore(lane.rows);
  const cleared = useStore(changes.viewCleared);
  const records = dock.counts.decisions + dock.counts.orphans;
  const body = logBody({ records, rows: dock.rows.length, explanation });
  const waiting = logWaiting({ records, explanation, cleared });
  const stop = stopCardOf(explanation);
  const filter = useRef<HTMLInputElement>(null);
  if (source === "lane") {
    const words = laneCaptionOf(laneRows.length);
    return (
      <div className="qd-log">
        <LogToolbar model={model} lane={lane} points={points} changes={changes} announce={announce} focusPanel={focusPanel} titleId={titleId} />
        <p className="qd-muted qd-lane-caption" data-testid="qadi-lane-caption">
          {words.caption}
        </p>
        {words.empty === undefined ? (
          <DecisionGrid
            key="lane"
            root={root}
            model={model}
            grid={lane.grid}
            points={points}
            changes={changes}
            announce={announce}
            focusPanel={focusPanel}
            titleId={titleId}
            rows={laneRows}
            lane
            joins={joins}
          />
        ) : (
          <p className="qd-muted" data-testid="qadi-lane-empty">
            {words.empty}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="qd-log">
      <LogToolbar
        model={model}
        lane={lane}
        points={points}
        changes={changes}
        announce={announce}
        focusPanel={focusPanel}
        titleId={titleId}
        filter={filter}
      />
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
              {fix !== undefined && <p className="qd-card-fix">{dockText.panels.log.fix(fix)}</p>}
            </div>
          ),
        FilteredEmpty: () => (
          <div className="qd-card qd-card--empty qd-card--filtered">
            <div className="qd-card-title">{dockText.panels.log.filteredEmpty}</div>
            {/* The button leaves with its card, so focus goes to the filter it emptied, never to nothing (ledger L-99). */}
            <button
              className="qd-button"
              type="button"
              onClick={() => {
                model.dock.setFilters(noFilters);
                if (filter.current !== null) focusWithRing(filter.current);
              }}
            >
              {dockText.panels.log.clearFilters}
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
            {/* A source that answered and has sent nothing yet: said in words until the Silent card takes over (NEW-20). */}
            {waiting !== undefined && (
              <p className="qd-muted" data-testid="qadi-log-waiting">
                {waiting}
              </p>
            )}
            <DecisionGrid
              key="page"
              root={root}
              model={model}
              grid={grid}
              points={points}
              changes={changes}
              announce={announce}
              focusPanel={focusPanel}
              titleId={titleId}
              rows={dock.rows}
              lane={false}
              joins={joins}
            />
          </>
        ),
      })}
      {/* The whole timeline's counts, never the filtered rows': a filter does not move them. */}
      <span className="qd-muted qd-log-counts" data-testid="qadi-counts">
        {countsLine(dock.counts)}
      </span>
    </div>
  );
}
