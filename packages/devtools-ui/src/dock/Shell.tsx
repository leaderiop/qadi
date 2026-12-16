/**
 * The dock's shell as React components: the pill, the open dock with its toolbar, separator,
 * tablist, status strip and tabpanel frame, and the two live regions (ADR-QD-242, DVISL-02,
 * DVISL-04, DVISL-06).
 *
 * The components project state and decide nothing: every count, name, key step, bound and word
 * is a call into `src/state/**` or a public `@qadi/devtools` function, and every command is a
 * call on the mount's sessions or the model (INV-QD-478). Each store is read with its own
 * `useSyncExternalStore`, so a record batch re-renders only the parts that show it.
 *
 * Focus reads the open root's `activeElement` and never the document's, which is the host. A
 * shell that changes from collapsed to open focuses the selected tab, and from open to collapsed
 * the pill (DVISL-02's focus table); the first render moves nothing. The dock's size is
 * the custom property `--qd-size`, written by React as a CSSOM property when the element is
 * created, before any child's layout effect reads its height; a parent layout effect writing it
 * after the children's stalled the first render for seconds in the spike. Every string reaches the
 * DOM as a text node.
 */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement } from "react";
import { dockText, dropTotal, isPicking } from "@qadi/devtools";
import type { DockModel, TabId } from "@qadi/devtools";
import type { IslandSessions } from "../Mount.ts";
import type { DockPlacement } from "../Options.ts";
import type { Announcer } from "../state/Announcer.ts";
import type { ChangesSession } from "../state/ChangesSession.ts";
import { changedCount } from "../state/ChangesSession.ts";
import { resetFaults } from "../state/FaultsView.ts";
import type { GridSession } from "../state/GridSession.ts";
import type { LaneSession } from "../state/LaneView.ts";
import type { PointsSession } from "../state/PointsSession.ts";
import { NO_PAGE, PauseState, RESUME_LABEL } from "../state/PageSession.ts";
import { pillView } from "../state/Pill.ts";
import { ShellState, dragSize, lensControl, lensLeaves, placementControl, separatorStep, sizeBounds, toggleHint } from "../state/Shell.ts";
import type { LensAction } from "../state/Shell.ts";
import type { Viewport } from "../state/Shell.ts";
import { stripInputOf, stripItems } from "../state/StatusStrip.ts";
import type { RunAnnouncements } from "../state/RunAnnouncements.ts";
import { timelineStopCardAbove } from "../state/StopCard.ts";
import type { TestExportSession } from "../state/TestExportSession.ts";
import type { StripTone } from "../state/StatusStrip.ts";
import { TAB_LABELS, tabCount, tabKey } from "../state/Tabs.ts";
import { Log } from "./Log.tsx";
import { AccessPanel } from "./panels/AccessPanel.tsx";
import { ChangesPanel } from "./panels/ChangesPanel.tsx";
import { StoppedBox } from "./panels/StoppedBox.tsx";
import { Inspector } from "./panels/Inspector.tsx";
import { PinsPanel } from "./panels/PinsPanel.tsx";
import { PolicyExplorer } from "./panels/PolicyExplorer.tsx";
import { RoleViewer } from "./panels/RoleViewer.tsx";
import { SandboxPanel } from "./panels/SandboxPanel.tsx";
import { QuestionsPanel } from "./panels/QuestionsPanel.tsx";
import { ServicesPanel } from "./panels/ServicesPanel.tsx";
import { Simulator } from "./panels/Simulator.tsx";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "./Store.ts";
import type { CustomProperties } from "./Store.ts";

/** One tab and the id its element carries, minted by the mount. */
export interface TabIds {
  readonly tab: TabId;
  readonly id: string;
}

/** The ids the open dock's elements reference one another by, minted once per mount, in tab order. */
export interface ShellIds {
  readonly tabs: ReadonlyArray<TabIds>;
  readonly panel: string;
  /** The id of the status strip's guard-registry item, which the `Lens` toggle names as its reason when it is disabled. */
  readonly guards: string;
  /** The id of the log's explanation title, which labels the region that holds it. */
  readonly logTitle: string;
}

/** The window's size as the stores `useSyncExternalStore` reads, so the separator's bounds follow a resized window. */
export interface ViewportStores {
  readonly subscribe: (listener: () => void) => () => void;
  readonly width: () => number;
  readonly height: () => number;
}

/** What the shell is drawn from. */
export interface DockProps {
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly announcer: Announcer;
  readonly ids: ShellIds;
  readonly viewport: ViewportStores;
  /** The log grid's session, built by the renderer so its focus and anchor outlive a visit to another tab. */
  readonly grid: GridSession;
  /** The sandbox lane's source choice and grid, built by the renderer beside the page's grid for the same reason. */
  readonly lane: LaneSession;
  /** The two marked log points, built by the renderer beside the grid session for the same reason. */
  readonly points: PointsSession;
  /** The Changes tab's session, built by the renderer after the points session; it reads them and holds the diff. */
  readonly changes: ChangesSession;
  /** The export session, built by the renderer: the Inspector's `Test` sub-view and the Pins tab share it. */
  readonly exporter: TestExportSession;
  /** What a diff or replay run owes a screen reader, built by the renderer: a run outlives the panel that pressed it. */
  readonly runs: RunAnnouncements;
  /** Called from the first commit's layout effect, once the tree is drawn: the mount's focus on open waits on it (BEH-QD-1079). */
  readonly onFirstCommit: () => void;
}

// What the shell's two states focus when they arrive; a closed row per state.
const FOCUS_ON_ARRIVAL: Readonly<Record<ShellState["_tag"], string>> = {
  Collapsed: '[data-focus="pill"]',
  Open: '[role="tab"][aria-selected="true"]',
};

const ORIENTATION: Readonly<Record<DockPlacement, "horizontal" | "vertical">> = {
  bottom: "horizontal",
  right: "vertical",
};

const DOT_CLASS: Readonly<Record<StripTone, string>> = {
  Healthy: "qd-strip-dot--healthy",
  Warn: "qd-strip-dot--warn",
  Absent: "qd-strip-dot--absent",
  NotHanded: "qd-strip-dot--not-handed",
  Muted: "qd-strip-dot--muted",
};

const useViewport = (viewport: ViewportStores): Viewport => ({
  width: useSyncExternalStore(viewport.subscribe, viewport.width),
  height: useSyncExternalStore(viewport.subscribe, viewport.height),
});

function Pill({ model, sessions }: Pick<DockProps, "model" | "sessions">): ReactElement {
  const dock = useStore(model.dock);
  const drops = useStore(model.drops);
  const pill = pillView({
    allowed: dock.counts.allows,
    denied: dock.counts.denies,
    failed: dock.counts.errors,
    drops: dropTotal(drops),
    toggleKey: sessions.toggleKey,
    isMac: sessions.isMac,
  });
  // The button's one text node is `qadi`; the glyph, the counts and the chord are generated content read off `data-text`
  // (decoration, so the visible label is contained in the name), and the name states the counts.
  return (
    <button
      className="qd-pill"
      type="button"
      aria-expanded="false"
      aria-label={pill.name}
      data-focus="pill"
      onClick={() => sessions.shell.toggle()}
    >
      <span className="qd-pill-mark">{dockText.panels.shell.pillMark}</span>
      <span className="qd-pill-allow" aria-hidden="true" data-text={`✓ ${pill.allowed}`} />
      <span className="qd-pill-deny" aria-hidden="true" data-text={`✕ ${pill.denied}`} />
      <span className="qd-pill-failed" aria-hidden="true" data-text={`! ${pill.failed}`} />
      {pill.dropped !== undefined && <span className="qd-pill-dropped" aria-hidden="true" data-text={pill.dropped} />}
      <span className="qd-pill-hint" aria-hidden="true" data-text={pill.hint} />
    </button>
  );
}

function Separator(props: {
  readonly placement: DockPlacement;
  readonly size: number;
  readonly sessions: IslandSessions;
  readonly viewport: ViewportStores;
}): ReactElement {
  const { placement, size, sessions } = props;
  const viewport = useViewport(props.viewport);
  const bounds = sizeBounds(placement, viewport);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      className={`qd-separator qd-separator--${placement}${dragging ? " qd-separator--dragging" : ""}`}
      role="separator"
      tabIndex={0}
      aria-label={dockText.panels.shell.resize}
      aria-orientation={ORIENTATION[placement]}
      aria-valuenow={size}
      aria-valuemin={bounds.min}
      aria-valuemax={bounds.max}
      onKeyDown={(event) => {
        const next = separatorStep(event.key, event.shiftKey, size, bounds, placement);
        if (next === undefined) return;
        event.preventDefault();
        sessions.shell.resize(next);
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (dragging) sessions.shell.resize(dragSize(placement, { x: event.clientX, y: event.clientY }, viewport));
      }}
      onPointerUp={(event) => {
        event.currentTarget.releasePointerCapture(event.pointerId);
        setDragging(false);
      }}
      onPointerCancel={() => setDragging(false)}
    />
  );
}

function Toolbar(props: {
  readonly placement: DockPlacement;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly ids: ShellIds;
  readonly changes: ChangesSession;
}): ReactElement {
  const { placement, model, sessions, ids, changes } = props;
  const dock = useStore(model.dock);
  const changed = changedCount(useStore(changes.view));
  const pins = useStore(model.pins).rows.length;
  const sandboxOn = useStore(sessions.sandbox.state).sandbox !== undefined;
  const theme = useStore(sessions.shell.theme);
  const control = placementControl(placement);
  const questions = useStore(model.questions);
  const picking = isPicking(useStore(sessions.lens.snapshot));
  const popover = useStore(sessions.lens.popover);
  const paused = PauseState.$is("Paused")(useStore(sessions.page?.state ?? NO_PAGE.state));
  const lens = lensControl(questions.gates._tag !== "Absent", picking, popover !== undefined, paused);
  const lensCommands: { readonly [A in LensAction]: () => void } = {
    Toggle: () => sessions.lens.toggle(),
    ClosePopover: () => sessions.lens.closePopover(),
    None: () => undefined,
  };
  // The painted copy has no gate to outline, so a lens that was picking when the page paused leaves.
  const leaves = lensLeaves(paused, picking, popover !== undefined);
  useEffect(() => {
    if (leaves === "Toggle") sessions.lens.toggle();
    else if (leaves === "ClosePopover") sessions.lens.closePopover();
  }, [leaves, sessions.lens]);
  const [lensReasonId] = useState(() => sessions.ids("lens-reason"));
  const lensDescribedBy = paused ? lensReasonId : lens.disabled ? ids.guards : undefined;
  const tabRefs = useRef(new Map<TabId, HTMLButtonElement>());
  return (
    <div className="qd-toolbar">
      <span className="qd-mark" aria-hidden="true">
        {dockText.panels.shell.mark}
      </span>
      <div className="qd-tablist" role="tablist" aria-label={dockText.panels.shell.tablist}>
        {ids.tabs.map(({ tab: value, id }) => {
          const count = tabCount(value, { logRows: dock.rows.length, changed, pins, sandboxOn });
          return (
            <button
              key={value}
              ref={(node) => {
                if (node === null) tabRefs.current.delete(value);
                else tabRefs.current.set(value, node);
              }}
              className="qd-tab"
              type="button"
              role="tab"
              id={id}
              aria-selected={dock.tab === value}
              aria-controls={ids.panel}
              tabIndex={dock.tab === value ? 0 : -1}
              onClick={() => model.dock.setTab(value)}
              onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
              onKeyDown={(event) => {
                const next = tabKey(event.key, value);
                if (next === undefined) return;
                event.preventDefault();
                model.dock.setTab(next);
                tabRefs.current.get(next)?.focus();
              }}
            >
              {TAB_LABELS[value]}
              {count !== undefined && (
                <>
                  {" "}
                  <span className="qd-tab-count" aria-hidden="true">
                    {count}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <span className="qd-spacer" />
      <button
        className="qd-button"
        type="button"
        data-focus="lens"
        aria-pressed={lens.pressed}
        aria-disabled={lens.disabled ? true : undefined}
        aria-describedby={lensDescribedBy}
        // One carrier (BEH-QD-1077): a described Lens takes no `title` beside its description.
        title={lensDescribedBy === undefined ? lens.title : undefined}
        onClick={lensCommands[lens.action]}
      >
        <span aria-hidden="true">⌖ </span>
        {dockText.panels.shell.lens}
      </button>
      {paused && (
        <span className="qd-visually-hidden" id={lensReasonId}>
          {lens.title}
        </span>
      )}
      <button className="qd-button" type="button" onClick={() => sessions.shell.cycleTheme()}>
        {dockText.panels.shell.theme(theme)}
      </button>
      <button className="qd-button" type="button" aria-label={control.name} onClick={() => sessions.shell.place(control.next)}>
        {control.text}
      </button>
      <button
        className="qd-button"
        type="button"
        aria-label={dockText.panels.shell.collapse}
        title={toggleHint(sessions.toggleKey, sessions.isMac)}
        onClick={() => sessions.shell.collapse()}
      >
        —
      </button>
    </div>
  );
}

/**
 * A button inside the strip, whose press takes it out of the strip: when it goes while it holds the dock's focus, focus moves to
 * the tabpanel, because the pressed control left. A removal that happens while focus is elsewhere (the page resumed, or the
 * faults were reset from somewhere else, with focus on a host `<input>`) moves nothing: rule F1, the host page keeps its focus.
 */
function StripAction(props: {
  readonly root: ShadowRoot;
  readonly className: string;
  readonly testId: string;
  readonly label: string;
  readonly onPress: () => void;
  readonly focusPanel: () => void;
}): ReactElement {
  const { root, className, testId, label, onPress, focusPanel } = props;
  const node = useRef<HTMLButtonElement>(null);
  // Runs on unmount only, while the button is still attached: a focused control that goes leaves focus on nothing.
  useLayoutEffect(
    () => () => {
      if (node.current !== null && root.activeElement === node.current) focusPanel();
    },
    [root, focusPanel],
  );
  return (
    <button ref={node} className={className} type="button" data-testid={testId} onClick={onPress}>
      {label}
    </button>
  );
}

function Strip(props: {
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly guardsId: string;
  readonly announce: (text: string) => void;
}): ReactElement {
  const { root, model, sessions, guardsId, announce } = props;
  const connection = useStore(model.connection);
  const timeline = useStore(model.timelineStatus);
  const drops = useStore(model.drops);
  const { gates, instances } = useStore(model.questions);
  const diagnostics = useStore(model.diagnostics);
  const { entries } = useStore(model.timeline);
  const page = useStore(sessions.page?.state ?? NO_PAGE.state);
  const pins = useStore(model.pins);
  const faults = useStore(model.faults);
  const sandbox = useStore(sessions.sandbox.state);
  const upstreams = useStore(sessions.upstreams);
  const items = stripItems(stripInputOf({ connection, timeline, drops, gates, guardCount: instances.length, diagnostics, entries, page, pins, faults, sandbox, upstreams }));
  return (
    <div className="qd-strip">
      {items.map((item) => (
        <span key={item.id} className={`qd-strip-item qd-strip-item--${item.id}`} id={item.id === "guards" ? guardsId : undefined} title={item.description}>
          <span className={`qd-strip-dot ${DOT_CLASS[item.tone]}`} aria-hidden="true" />
          {item.text}
          {item.description !== undefined && <span className="qd-visually-hidden">{item.description}</span>}
          {item.id === "pause" && sessions.page !== undefined && (
            <StripAction
              root={root}
              className="qd-button qd-strip-resume"
              testId="qadi-strip-resume"
              label={RESUME_LABEL}
              onPress={() => sessions.page?.resume(announce)}
              focusPanel={sessions.panelFocus.request}
            />
          )}
          {item.id === "faults" && (
            <StripAction
              root={root}
              className="qd-button qd-strip-action"
              testId="qadi-strip-reset-faults"
              label={dockText.faults.reset}
              onPress={() => resetFaults(model.faults, announce)}
              focusPanel={sessions.panelFocus.request}
            />
          )}
        </span>
      ))}
    </div>
  );
}

function OpenDock(props: {
  readonly placement: DockPlacement;
  readonly size: number;
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly ids: ShellIds;
  readonly viewport: ViewportStores;
  readonly grid: GridSession;
  readonly lane: LaneSession;
  readonly points: PointsSession;
  readonly changes: ChangesSession;
  readonly exporter: TestExportSession;
  readonly runs: RunAnnouncements;
  readonly announce: Announcer["announce"];
}): ReactElement {
  const { placement, size, root, model, sessions, ids, viewport, grid, lane, points, changes, exporter, runs, announce } = props;
  const tab = useStore(model.dock).tab;
  // The timeline's stop is drawn above every timeline screen but the Log; the Log draws its own, and the card is silent.
  const stop = timelineStopCardAbove(tab, useStore(model.explanation));
  const geometry: CustomProperties = { "--qd-size": `${size}px` };
  return (
    <div className={`qd-dock qd-dock--${placement}`} role="region" aria-label={dockText.panels.shell.region} style={geometry}>
      <div className="qd-dock-body">
        <Toolbar placement={placement} model={model} sessions={sessions} ids={ids} changes={changes} />
        <Strip root={root} model={model} sessions={sessions} guardsId={ids.guards} announce={announce} />
        <div
          className="qd-panel"
          role="tabpanel"
          id={ids.panel}
          aria-labelledby={ids.tabs.find((entry) => entry.tab === tab)?.id}
          tabIndex={0}
          data-focus="panel"
        >
          {stop !== undefined && <StoppedBox view={stop} onRestart={() => model.timelineStatus.restart()} />}
          {tab === "log" && (
            <Log
              root={root}
              model={model}
              grid={grid}
              lane={lane}
              points={points}
              changes={changes}
              announce={announce}
              titleId={ids.logTitle}
              focusPanel={sessions.panelFocus.request}
              joins={sessions.joins}
            />
          )}
          {tab === "inspector" && (
            <Inspector model={model} idBase={ids.panel} announce={announce} focusPanel={sessions.panelFocus.request} page={sessions.page} exporter={exporter} joins={sessions.joins} />
          )}
          {tab === "changes" && (
            <ChangesPanel model={model} changes={changes} idBase={ids.panel} announce={announce} focusPanel={sessions.panelFocus.request} />
          )}
          {tab === "policies" && (
            <PolicyExplorer model={model} idBase={ids.panel} announce={announce} focusPanel={sessions.panelFocus.request} runs={runs} />
          )}
          {tab === "roles" && <RoleViewer choice={model.roles} unknownParents={sessions.unknownParents} coverage={model.coverage} />}
          {tab === "services" && <ServicesPanel model={model} />}
          {tab === "questions" && <QuestionsPanel model={model} sessions={sessions} grid={grid} />}
          {tab === "simulator" && (
            <Simulator session={model.simulation} pins={model.pins} faults={sessions.sandbox.faults} idBase={ids.panel} announce={announce} runs={runs} />
          )}
          {tab === "pins" && (
            <PinsPanel model={model} idBase={ids.panel} announce={announce} focusPanel={sessions.panelFocus.request} exporter={exporter} />
          )}
          {tab === "access" && <AccessPanel model={model} idBase={ids.panel} runs={runs} focusPanel={sessions.panelFocus.request} faults={sessions.sandbox.faults} />}
          {tab === "sandbox" && <SandboxPanel model={model} sessions={sessions} lane={lane} idBase={ids.panel} />}
        </div>
      </div>
      <Separator placement={placement} size={size} sessions={sessions} viewport={viewport} />
    </div>
  );
}

function LiveRegions({ announcer }: Pick<DockProps, "announcer">): ReactElement {
  const polite = useStore(announcer.polite);
  const alert = useStore(announcer.alert);
  return (
    <>
      <div className="qd-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="qd-visually-hidden" role="alert">
        {alert}
      </div>
    </>
  );
}

/** The island's root component: the pill or the open dock, and both live regions, present from mount. */
export function Dock(props: DockProps): ReactElement {
  const { root, model, sessions, announcer, ids, viewport, grid, lane, points, changes, exporter, runs, onFirstCommit } = props;
  const shell = useStore(sessions.shell.state);
  const arrivedFrom = useRef<ShellState["_tag"] | undefined>(undefined);

  // The first render moves no focus (and a StrictMode remount sees the same tag), so only a real change does.
  useLayoutEffect(() => {
    const was = arrivedFrom.current;
    arrivedFrom.current = shell._tag;
    if (was === undefined || was === shell._tag) return;
    root.querySelector<HTMLElement>(FOCUS_ON_ARRIVAL[shell._tag])?.focus();
  }, [shell._tag, root]);

  // A collapsed dock leaves no page painted behind it: the pill has no Resume to press.
  useLayoutEffect(() => {
    if (shell._tag === "Collapsed") sessions.page?.resume(announcer.announce);
  }, [shell._tag, sessions.page, announcer]);

  // A request for the tabpanel's focus (a popover action that selected a tab) is served after the commit that draws it, and after
  // the arrival focus above, so the panel wins where the same commit opened the dock.
  const panelRequests = useStore(sessions.panelFocus.requests);
  const served = useRef(panelRequests);
  useLayoutEffect(() => {
    if (panelRequests === served.current) return;
    served.current = panelRequests;
    const panel = root.querySelector<HTMLElement>('[data-focus="panel"]');
    if (panel !== null) focusWithRing(panel);
  }, [panelRequests, root]);

  // A child's layout effects run before its parent's, so at this one the whole first tree is committed. Once per tree: the
  // renderer's callback completes a signal, and a second call (a StrictMode remount) finds it complete.
  useLayoutEffect(() => onFirstCommit(), []);

  return (
    <div className="qd-root">
      {ShellState.$match(shell, {
        Collapsed: () => <Pill model={model} sessions={sessions} />,
        Open: ({ placement, size }) => (
          <OpenDock
            placement={placement}
            size={size}
            root={root}
            model={model}
            sessions={sessions}
            ids={ids}
            viewport={viewport}
            grid={grid}
            lane={lane}
            points={points}
            changes={changes}
            exporter={exporter}
            runs={runs}
            announce={announcer.announce}
          />
        ),
      })}
      <LiveRegions announcer={announcer} />
    </div>
  );
}
