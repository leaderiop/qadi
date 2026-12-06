/**
 * The React candidate over the island's seam: an `IslandRenderer` that renders the same spike
 * scope as the Effect UI candidate (pill, shell, separator, toolbar, tablist, status strip, log
 * grid, empty-state card, live regions) with React 19 `createRoot` on a child of the open root.
 *
 * It reads the same island state modules the Effect UI candidate reads (`sessions.shell`, the grid
 * session, the announcer, the model's dock and lens) and decides nothing: a user action calls the
 * same state function the other candidate calls. The grid renders exactly the rows `gridWindow`
 * answers (`grid.window`), each at an absolute `top` of `index * ROW_HEIGHT` through React's
 * `style` prop, which writes CSSOM properties and never an attribute string; the dock's size is
 * the dock's `height` or `width` the same way (not `--qd-size`: a custom property set from a layout effect lands after the grid's own layout effects, and the first layout then ran against an unsized dock). No virtualization
 * library. Stores push one snapshot through one microtask and the component reads it with
 * `useSyncExternalStore`.
 */
import * as Effect from "effect/Effect";
import { memo, useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { dropTotal, entryKey, explanationFix, explanationText, makeExternalStore, noFilters, verdictOf } from "@qadi/devtools";
import type { Filters, PairedEntry, ReadableStore, TabId, TimelineEntry, Verdict } from "@qadi/devtools";
import type { IslandInput, IslandRenderer } from "../../src/Mount.ts";
import { DEFAULT_SHELL } from "../../src/Options.ts";
import type { DockPlacement, ThemeChoice } from "../../src/Options.ts";
import { makeAnnouncer } from "../../src/state/Announcer.ts";
import { GridCommand, ROW_HEIGHT, ariaRowCount, ariaRowIndex } from "../../src/state/Grid.ts";
import type { GridWindow } from "../../src/state/Grid.ts";
import { makeGridSession } from "../../src/state/GridSession.ts";
import { pillView } from "../../src/state/Pill.ts";
import type { PillView } from "../../src/state/Pill.ts";
import { ShellState, separatorStep, sizeBounds } from "../../src/state/Shell.ts";
import { stripItems } from "../../src/state/StatusStrip.ts";
import type { StripItem } from "../../src/state/StatusStrip.ts";
import { TAB_LABELS, TAB_ORDER, logTabCount, tabKey } from "../../src/state/Tabs.ts";
import { SPIKE_CSS } from "../effect-ui/Styles.ts";

/** One log row as the grid draws it: strings only. */
interface RowView {
  readonly key: string;
  readonly env: string;
  readonly subject: string;
  readonly action: string;
  readonly resource: string;
  readonly verdict: Verdict;
  readonly ms: string;
  readonly pair: string;
  readonly evaluation: string;
}

interface ExplanationCard {
  readonly title: string;
  readonly body: string;
  readonly fix: string | undefined;
}

/** A request to move DOM focus: the element is found by `selector` once rendered; `nonce` makes each request new. */
interface FocusRequest {
  readonly selector: string;
  readonly nonce: number;
}

/** A request to scroll the grid: to the row with `key`, or to the end when `key` is absent. */
interface ScrollRequest {
  readonly key: string | undefined;
  readonly nonce: number;
}

/** What the component is drawn from: one snapshot of the island's state modules. */
interface DockSnapshot {
  readonly shell: ShellState;
  readonly theme: ThemeChoice;
  readonly pill: PillView;
  readonly tab: TabId;
  readonly logCount: number;
  readonly strip: ReadonlyArray<StripItem>;
  readonly polite: string;
  readonly alert: string;
  readonly lensOn: boolean;
  readonly separator: { readonly min: number; readonly max: number };
  readonly explanation: ExplanationCard | undefined;
  readonly focus: FocusRequest;
  readonly grid: {
    readonly keys: ReadonlyArray<string>;
    readonly window: GridWindow;
    readonly rowAt: (index: number) => RowView | undefined;
    readonly focusKey: string | undefined;
    readonly following: boolean;
    readonly scrollTo: ScrollRequest | undefined;
    readonly selectedKey: string | undefined;
  };
}

/** What the user can do: each member calls the island state module the other candidate calls. */
interface Actions {
  readonly toggle: () => void;
  readonly collapse: () => void;
  readonly place: () => void;
  readonly cycleTheme: () => void;
  readonly toggleLens: () => void;
  readonly jumpToLatest: () => void;
  readonly selectTab: (tab: TabId) => void;
  readonly resize: (size: number) => void;
  /** Applies a grid key; answers whether the grid handled it, so the caller prevents the default. */
  readonly gridKey: (key: string, ctrl: boolean) => boolean;
  readonly focusRow: (key: string) => void;
  readonly scrolled: (offset: number, height: number, atEnd: boolean) => void;
  readonly measured: (offset: number, height: number) => void;
}

const subjectOf = (entry: TimelineEntry): string => (entry._tag === "TimelineDecision" ? entry.decision.subjectId : "");

const resourceOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const resource = entry.decision.resource;
  if (resource === undefined) return "";
  const id = resource["id"];
  return typeof id === "string" ? id : Object.keys(resource).join(", ");
};

const durationOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const outcome = entry.decision.outcome;
  if (outcome._tag === "Withheld") return "withheld";
  return outcome._tag === "Decided" ? String(outcome.decision.durationMillis) : "";
};

const pairOf = (row: PairedEntry): string =>
  row.partners.length === 0 ? "" : row.disagrees ? "⇅ differs" : row.role === "Origin" ? "⇅ continued" : "⇅ continues";

const rowViewOf = (row: PairedEntry): RowView => ({
  key: entryKey(row.entry),
  env: row.entry.environment,
  subject: subjectOf(row.entry),
  action: row.entry._tag === "TimelineDecision" ? (row.entry.decision.action ?? "") : "",
  resource: resourceOf(row.entry),
  verdict: verdictOf(row.entry),
  ms: durationOf(row.entry),
  pair: pairOf(row),
  evaluation: row.entry.evaluationId,
});

/** A row is built once per paired entry however many snapshots read it. */
const rowCache = new WeakMap<PairedEntry, RowView>();
const cachedRow = (row: PairedEntry): RowView => {
  const held = rowCache.get(row);
  if (held !== undefined) return held;
  const built = rowViewOf(row);
  rowCache.set(row, built);
  return built;
};

const rowSelector = (key: string): string => `[data-key="${CSS.escape(key)}"]`;

const verdictTag = (verdict: Verdict): { readonly text: string; readonly tone: string } =>
  verdict === "Allow"
    ? { text: "ALLOW", tone: "qd-tag-allow" }
    : verdict === "Deny"
      ? { text: "DENY", tone: "qd-tag-deny" }
      : verdict === "Error"
        ? { text: "ERROR", tone: "qd-tag-error" }
        : { text: "NONE", tone: "qd-tag-error" };

/** The React candidate's own layout: rows sit at an absolute `top` inside a box as tall as every row. */
const REACT_CSS = [
  `.qd-rows { position: relative; }`,
  `.qd-rows > .qd-row { position: absolute; left: 0; right: 0; }`,
].join("\n");

const COLUMNS = ["env", "subject", "action", "resource", "verdict", "ms", "pair", "evaluation"] as const;

const Row = memo(function Row(props: {
  readonly index: number;
  readonly row: RowView;
  readonly selected: boolean;
  readonly tabStop: boolean;
  readonly actions: Actions;
}): ReactElement {
  const { index, row, selected, tabStop, actions } = props;
  const tag = verdictTag(row.verdict);
  return (
    <div
      className="qd-row"
      role="row"
      data-index={index}
      data-key={row.key}
      aria-rowindex={ariaRowIndex(index)}
      aria-selected={selected}
      tabIndex={tabStop ? 0 : -1}
      style={{ top: index * ROW_HEIGHT }}
      onClick={() => actions.focusRow(row.key)}
      onFocus={() => actions.focusRow(row.key)}
      onKeyDown={(event) => {
        if (actions.gridKey(event.key, event.ctrlKey)) event.preventDefault();
      }}
    >
      <div className="qd-cell" role="gridcell">{row.env}</div>
      <div className="qd-cell" role="gridcell">{row.subject}</div>
      <div className="qd-cell" role="gridcell">{row.action}</div>
      <div className="qd-cell" role="gridcell">{row.resource}</div>
      <div className="qd-cell" role="gridcell">
        <span className={`qd-tag ${tag.tone}`}>{tag.text}</span>
      </div>
      <div className="qd-cell qd-cell-ms" role="gridcell">{row.ms}</div>
      <div className="qd-cell qd-cell-pair" role="gridcell">{row.pair}</div>
      <div className="qd-cell qd-cell-eval" role="gridcell">{row.evaluation}</div>
    </div>
  );
});

/** The indices to render: `gridWindow`'s `[start, end)` and the focused row when it is outside them, in order. */
const indicesOf = ({ start, end, extra }: GridWindow): ReadonlyArray<number> => {
  const inside = Array.from({ length: Math.max(0, end - start) }, (_, offset) => start + offset);
  if (extra === undefined) return inside;
  return extra < start ? [extra, ...inside] : [...inside, extra];
};

const atEndOf = (element: HTMLElement): boolean => element.scrollHeight - element.scrollTop - element.clientHeight <= 1;

function LogGrid({ grid, actions }: { readonly grid: DockSnapshot["grid"]; readonly actions: Actions }): ReactElement {
  const viewportRef = useRef<HTMLDivElement>(null);
  const indices = indicesOf(grid.window);
  const tabStopKey = grid.focusKey ?? grid.keys[indices[0] ?? 0];

  // The scroller's own height, now and whenever the dock is resized.
  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (element === null) return;
    actions.measured(element.scrollTop, element.clientHeight);
    const observer = new ResizeObserver(() => actions.measured(element.scrollTop, element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [actions]);

  // Following the newest row: the end of the box, after each commit.
  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (element !== null && grid.following) element.scrollTop = element.scrollHeight;
  });

  // A request to scroll: to a row ("nearest") or to the end.
  const request = grid.scrollTo;
  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (element === null || request === undefined) return;
    if (request.key === undefined) element.scrollTop = element.scrollHeight;
    else {
      const index = grid.keys.indexOf(request.key);
      if (index >= 0) {
        const top = index * ROW_HEIGHT;
        if (top < element.scrollTop) element.scrollTop = top;
        else if (top + ROW_HEIGHT > element.scrollTop + element.clientHeight) element.scrollTop = top + ROW_HEIGHT - element.clientHeight;
      }
    }
    actions.measured(element.scrollTop, element.clientHeight);
  }, [request?.nonce]);

  return (
    <div className="qd-grid" role="grid" aria-label="Decisions" aria-rowcount={ariaRowCount(grid.keys.length)}>
      <div className="qd-row qd-row-header" role="row" aria-rowindex={1}>
        {COLUMNS.map((name) => (
          <div
            key={name}
            className={`qd-cell${name === "ms" ? " qd-cell-ms" : ""}${name === "pair" ? " qd-cell-pair" : ""}${name === "evaluation" ? " qd-cell-eval" : ""}`}
            role="columnheader"
          >
            {name}
          </div>
        ))}
      </div>
      <div
        className="qd-viewport"
        ref={viewportRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          actions.scrolled(element.scrollTop, element.clientHeight, atEndOf(element));
        }}
      >
        <div className="qd-rows" role="rowgroup" style={{ height: grid.keys.length * ROW_HEIGHT }}>
          {indices.map((index) => {
            const row = grid.rowAt(index);
            const key = grid.keys[index];
            return row === undefined || key === undefined ? null : (
              <Row
                key={key}
                index={index}
                row={row}
                selected={grid.selectedKey === key}
                tabStop={tabStopKey === key}
                actions={actions}
              />
            );
          })}
        </div>
      </div>
      {!grid.following && (
        <button className="qd-button qd-jump" type="button" onClick={actions.jumpToLatest}>
          Jump to latest
        </button>
      )}
    </div>
  );
}

function Pill({ pill, actions }: { readonly pill: PillView; readonly actions: Actions }): ReactElement {
  return (
    <button className="qd-pill" type="button" aria-expanded="false" aria-label={pill.name} data-focus="pill" onClick={actions.toggle}>
      <span className="qd-pill-mark">◆ qadi</span>
      <span className="qd-pill-allow">
        <span aria-hidden="true">✓ </span>
        {pill.allowed}
      </span>
      <span className="qd-pill-deny">
        <span aria-hidden="true">✕ </span>
        {pill.denied}
      </span>
      <span className="qd-pill-failed">
        <span aria-hidden="true">! </span>
        {pill.failed}
      </span>
      {pill.dropped !== undefined && <span>{pill.dropped}</span>}
      <span className="qd-pill-hint" aria-hidden="true">
        {pill.hint}
      </span>
    </button>
  );
}

function EmptyCard({ card }: { readonly card: ExplanationCard }): ReactElement {
  const titleId = useId();
  return (
    <section className="qd-card" aria-labelledby={titleId}>
      <h3 id={titleId} className="qd-card-title">
        {card.title}
      </h3>
      <p>{card.body}</p>
      {card.fix !== undefined && <p className="qd-card-fix">{`Fix: ${card.fix}`}</p>}
    </section>
  );
}

function OpenDock(props: {
  readonly snapshot: DockSnapshot;
  readonly placement: DockPlacement;
  readonly size: number;
  readonly actions: Actions;
}): ReactElement {
  const { snapshot: s, placement, size, actions } = props;
  const tabId = useId();

  const tabRefs = useRef(new Map<TabId, HTMLButtonElement>());
  const logPanel = s.grid.keys.length === 0 && s.explanation !== undefined ? <EmptyCard card={s.explanation} /> : <LogGrid grid={s.grid} actions={actions} />;

  return (
    <section
      className="qd-dock"
      aria-label="Qadi devtools"
      data-placement={placement}
      // The dock's size, written by React as a CSSOM property when the element is created (before any
      // child's layout effect reads its height), never as an inline style attribute string.
      style={placement === "bottom" ? { height: size } : { width: size }}
    >
      <div
        className="qd-separator"
        role="separator"
        tabIndex={0}
        aria-label="Resize dock"
        aria-orientation={placement === "bottom" ? "horizontal" : "vertical"}
        aria-valuenow={size}
        aria-valuemin={s.separator.min}
        aria-valuemax={s.separator.max}
        onKeyDown={(event) => {
          const next = separatorStep(event.key, event.shiftKey, size, s.separator, placement);
          if (next === undefined) return;
          event.preventDefault();
          actions.resize(next);
        }}
      />
      <div className="qd-body">
        <div className="qd-toolbar">
          <span className="qd-mark" aria-hidden="true">◆ qadi</span>
          <div className="qd-tablist" role="tablist" aria-label="Qadi devtools sections">
            {TAB_ORDER.map((value) => (
              <button
                key={value}
                ref={(node) => {
                  if (node === null) tabRefs.current.delete(value);
                  else tabRefs.current.set(value, node);
                }}
                className="qd-tab"
                type="button"
                role="tab"
                id={`${tabId}-${value}`}
                aria-selected={s.tab === value}
                aria-controls={`${tabId}-panel`}
                tabIndex={s.tab === value ? 0 : -1}
                onClick={() => actions.selectTab(value)}
                onKeyDown={(event) => {
                  const next = tabKey(event.key, value);
                  if (next === undefined) return;
                  event.preventDefault();
                  actions.selectTab(next);
                  tabRefs.current.get(next)?.focus();
                }}
              >
                {TAB_LABELS[value]}
                {value === "log" && <span className="qd-tab-count" aria-hidden="true">{logTabCount(s.logCount)}</span>}
              </button>
            ))}
          </div>
          <span className="qd-spacer" />
          <button className="qd-button" type="button" aria-pressed={s.lensOn} onClick={actions.toggleLens}>
            ⌖ Lens
          </button>
          <button className="qd-button" type="button" onClick={actions.cycleTheme}>{`Theme: ${s.theme}`}</button>
          <button
            className="qd-button"
            type="button"
            aria-label={placement === "bottom" ? "Dock to the right" : "Dock to the bottom"}
            onClick={actions.place}
          >
            {placement === "bottom" ? "⇨ Right" : "⇩ Bottom"}
          </button>
          <button className="qd-button" type="button" aria-label="Collapse to pill" onClick={actions.collapse}>
            —
          </button>
        </div>
        <div className="qd-strip">
          {s.strip.map((item) => (
            <span key={item.id} className="qd-strip-item">
              <span className="qd-dot" data-tone={item.tone} aria-hidden="true" />
              {item.text}
            </span>
          ))}
        </div>
        <div className="qd-panel" role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${s.tab}`} data-focus="panel">
          {s.tab === "log" ? logPanel : <p>{`${TAB_LABELS[s.tab]} panel`}</p>}
        </div>
      </div>
    </section>
  );
}

function Dock(props: {
  readonly store: ReadableStore<DockSnapshot>;
  readonly root: ShadowRoot;
  readonly actions: Actions;
}): ReactElement {
  const { store, root, actions } = props;
  const s = useSyncExternalStore(store.subscribe, store.getSnapshot);

  // Moves DOM focus for each new request, trying a few frames because a row it asks for may mount a frame later.
  useLayoutEffect(() => {
    if (s.focus.nonce === 0) return;
    let frame = 0;
    let attempts = 0;
    const attempt = (): void => {
      const target = root.querySelector(s.focus.selector);
      if (target instanceof HTMLElement) return target.focus({ preventScroll: true });
      if (++attempts < 10) frame = requestAnimationFrame(attempt);
    };
    attempt();
    return () => cancelAnimationFrame(frame);
  }, [s.focus.nonce, root]);

  return (
    <div className="qd-root">
      {ShellState.$match(s.shell, {
        Collapsed: () => <Pill pill={s.pill} actions={actions} />,
        Open: ({ placement, size }) => <OpenDock snapshot={s} placement={placement} size={size} actions={actions} />,
      })}
      <div className="qd-live" role="status" aria-live="polite" aria-atomic="true">
        {s.polite}
      </div>
      <div className="qd-live" role="alert">
        {s.alert}
      </div>
    </div>
  );
}

const adoptSheet = (root: ShadowRoot, css: string) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return sheet;
    }),
    (sheet) => Effect.sync(() => void (root.adoptedStyleSheets = root.adoptedStyleSheets.filter((held) => held !== sheet))),
  );

/** The React candidate: one container in the open root, one `createRoot` on it, unmounted in the release. */
export const reactRenderer: IslandRenderer = {
  render: ({ root, model, sessions }: IslandInput) =>
    Effect.gen(function* () {
      const doc = root.ownerDocument;
      const filters = makeExternalStore<Filters>(noFilters);
      const syncFilters = (): void => filters.set(model.dock.getSnapshot().filters);
      syncFilters();
      const unsubscribeFilters = model.dock.subscribe(syncFilters);
      yield* Effect.addFinalizer(() => Effect.sync(unsubscribeFilters));
      const grid = yield* makeGridSession(model.timeline, filters);
      const announcer = yield* makeAnnouncer(model);
      yield* adoptSheet(root, SPIKE_CSS);
      yield* adoptSheet(root, REACT_CSS);

      let focus: FocusRequest = { selector: "", nonce: 0 };
      let scrollTo: ScrollRequest | undefined;
      let counter = 0;
      const requestFocus = (selector: string): void => {
        focus = { selector, nonce: ++counter };
      };
      const requestScroll = (key: string | undefined): void => {
        scrollTo = { key, nonce: ++counter };
      };

      const viewport = (): { readonly width: number; readonly height: number } => ({
        width: doc.defaultView?.innerWidth ?? 0,
        height: doc.defaultView?.innerHeight ?? 0,
      });

      const snapshot = (): DockSnapshot => {
        const dock = model.dock.getSnapshot();
        const shell = sessions.shell.state.getSnapshot();
        const keys = grid.keys.getSnapshot();
        const rows = dock.rows;
        const placement = ShellState.$is("Open")(shell) ? shell.placement : DEFAULT_SHELL.placement;
        const explanation = model.explanation.getSnapshot();
        const text = explanationText(explanation);
        const drops = model.drops.getSnapshot();
        return {
          shell,
          theme: sessions.shell.theme.getSnapshot(),
          pill: pillView({
            allowed: dock.counts.allows,
            denied: dock.counts.denies,
            failed: dock.counts.errors,
            drops: dropTotal(drops),
            toggleKey: DEFAULT_SHELL.toggleKey,
            isMac: sessions.isMac,
          }),
          tab: dock.tab,
          logCount: rows.length,
          strip: stripItems({
            connection: model.connection.getSnapshot(),
            timeline: model.timelineStatus.getSnapshot(),
            wiring: undefined,
            portCallsCollected: undefined,
            guards: undefined,
            erased: undefined,
            drops,
          }),
          polite: announcer.polite.getSnapshot(),
          alert: announcer.alert.getSnapshot(),
          lensOn: model.lens.getSnapshot()._tag === "Picking",
          separator: sizeBounds(placement, viewport()),
          explanation: text === undefined ? undefined : { ...text, fix: explanationFix(explanation) },
          focus,
          grid: {
            keys,
            window: grid.window.getSnapshot(),
            rowAt: (index) => {
              const row = rows[index];
              return row === undefined || entryKey(row.entry) !== keys[index] ? undefined : cachedRow(row);
            },
            focusKey: grid.focusKey.getSnapshot(),
            following: grid.follow.getSnapshot()._tag === "Following",
            scrollTo,
            selectedKey: dock.selectedKey,
          },
        };
      };

      const actions: Actions = {
        toggle: () => sessions.shell.toggle(),
        collapse: () => {
          sessions.shell.collapse();
          requestFocus('[data-focus="pill"]');
        },
        place: () => {
          const shell = sessions.shell.state.getSnapshot();
          if (ShellState.$is("Open")(shell)) sessions.shell.place(shell.placement === "bottom" ? "right" : "bottom");
        },
        cycleTheme: () => sessions.shell.cycleTheme(),
        toggleLens: () => sessions.lens.toggle(),
        jumpToLatest: () => {
          grid.jumpToLatest();
          requestScroll(undefined);
        },
        selectTab: (tab) => model.dock.setTab(tab),
        resize: (size) => void sessions.shell.resize(size),
        gridKey: (key, ctrl) => {
          const command = grid.key({ key, ctrlKey: ctrl });
          if (command === undefined) return false;
          GridCommand.$match(command, {
            Move: ({ key: target }) => {
              requestScroll(target);
              requestFocus(rowSelector(target));
            },
            Inspect: ({ key: target }) => {
              model.dock.select(target);
              requestFocus('[data-focus="panel"]');
            },
            Follow: () => {
              const last = grid.keys.getSnapshot().at(-1);
              requestScroll(undefined);
              if (last !== undefined) requestFocus(rowSelector(last));
            },
          });
          return true;
        },
        focusRow: (key) => grid.focusRow(key),
        scrolled: (offset, height, atEnd) => {
          grid.viewport(offset, height);
          grid.scrolled(atEnd);
        },
        measured: (offset, height) => grid.viewport(offset, height),
      };

      const store = makeExternalStore<DockSnapshot>(snapshot());
      let closed = false;
      let scheduled = false;
      const push = (): void => {
        if (scheduled || closed) return;
        scheduled = true;
        queueMicrotask(() => {
          scheduled = false;
          if (!closed) store.set(snapshot());
        });
      };
      yield* Effect.addFinalizer(() => Effect.sync(() => void (closed = true)));

      const watched: ReadonlyArray<ReadableStore<unknown>> = [
        model.dock,
        model.drops,
        model.connection,
        model.timelineStatus,
        model.explanation,
        model.lens,
        sessions.shell.state,
        sessions.shell.theme,
        grid.keys,
        grid.window,
        grid.focusKey,
        grid.follow,
        announcer.polite,
        announcer.alert,
      ];
      // A grid that mounts (the dock opens, or the log tab is selected) starts at the newest row.
      let gridWasShown = false;
      const startAtEnd = (): void => {
        const shown = ShellState.$is("Open")(sessions.shell.state.getSnapshot()) && model.dock.getSnapshot().tab === "log";
        if (shown && !gridWasShown) requestScroll(undefined);
        gridWasShown = shown;
      };
      const releases = [...watched.map((watch) => watch.subscribe(push)), sessions.shell.state.subscribe(startAtEnd), model.dock.subscribe(startAtEnd)];
      yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));

      const container = yield* Effect.acquireRelease(
        Effect.sync(() => root.appendChild(doc.createElement("div"))),
        (element) => Effect.sync(() => element.remove()),
      );
      const reactRoot = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const created = createRoot(container);
          created.render(<Dock store={store} root={root} actions={actions} />);
          return created;
        }),
        (created) => Effect.sync(() => created.unmount()),
      );
      void reactRoot;
    }),
};
