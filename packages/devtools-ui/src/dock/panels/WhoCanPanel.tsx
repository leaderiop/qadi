/**
 * The Access tab's Who can view (ADR-QD-248, BEH-QD-1027, BEH-QD-1030, DVEXR-02): the run row, the limits of the answer, and the
 * three lists of candidates.
 *
 * It paints `whoCanLayout`'s layout of the model's `whoCan` session and forwards `chooseAction`, `chooseResource`, `run`,
 * `stop`, `verifyRemedies` and a row's seed; every word is `whoCanText`'s, `matrixText`'s or `dockText`'s, which the
 * `dock-panel-words` house rule holds, and every string reaches the DOM as a text node. **Nothing is evaluated when the view
 * opens or a select changes**: the one command that evaluates is `run`, which only a press on the run button reaches, after
 * the plan sentence that states its cost. The panel is drawn only while the who-can grant is held, so a viewer refused it never
 * sees one element of it, and there is no copy or export of a list (T-126-68, T-126-70).
 *
 * **The limits panel precedes the lists in the document**, so a reader meets what the answer is not about before the names it
 * lists (T-126-23), and it is never collapsed. A row's disclosure holds the explanation of the decision the row already holds,
 * through the matrix detail pane's own body, and for a denied row, under both grants, its remedies through the Why not view's
 * own run controls. `Open in Simulator` seeds the Simulator and runs nothing.
 *
 * The end of a run follows rule F1 as the matrix's does: focus moves to the summary only where the run button or the stop
 * button it removed held it, and a press on `Stop` hands it to the run button.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import type { DockModel } from "@qadi/devtools";
import { focusAfterRun } from "../../state/AccessView.ts";
import type { Line, MatrixSnapshot } from "../../state/AccessView.ts";
import type { RunAnnouncements } from "../../state/RunAnnouncements.ts";
import { actionAt, resourceAt, toggleRow, whoCanLayout } from "../../state/WhoCanView.ts";
import type { ListView, OpenRows, RowView, SelectView } from "../../state/WhoCanView.ts";
import type { FocusTarget } from "../../state/WhyNotView.ts";
import { focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";
import { focusNow } from "./AccessFocus.ts";
import { bodyOf } from "./MatrixGrid.tsx";
import { RemedyResultsView, RunControls } from "./WhyNotPanel.tsx";

/** What the Who can view is drawn from. */
export interface WhoCanPanelProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of this view's elements derive from. */
  readonly idBase: string;
  /** The matrix session's snapshot, whose plan sentence and source the two views share. */
  readonly matrix: MatrixSnapshot;
  /** Records that a run's end is owed a polite announcement, which the mount says when the run ends. */
  readonly runs: RunAnnouncements;
  /** Asks for the tabpanel's focus, after a press removed the control that held it. */
  readonly focusPanel: () => void;
}

const toneOf = ({ warn }: Line): string => (warn ? "qd-ink--error" : "qd-muted");

function Pick({ view, testId, onPick }: { readonly view: SelectView; readonly testId: string; readonly onPick: (value: string) => void }): ReactElement {
  return (
    <label className="qd-access-field">
      <span className="qd-muted qd-small">{view.label}</span>
      <select className="qd-input" value={view.value} data-testid={testId} onChange={(event) => onPick(event.target.value)}>
        {view.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A row's classes: the error card for an unanswered one, and the selected bar while its disclosure is open (the matrix cell's). */
const rowClass = (row: RowView): string =>
  ["qd-insp-panel", row.unanswered ? "qd-insp-panel--error" : "", "qd-whocan-row", row.open ? "qd-whocan-row--selected" : ""].filter((name) => name !== "").join(" ");

function Row(props: {
  readonly row: RowView;
  readonly bodyId: string;
  readonly onToggle: () => void;
  readonly onOpenSimulator: () => void;
  readonly onVerify: () => void;
  readonly onStop: () => void;
}): ReactElement {
  const { row, bodyId, onToggle, onOpenSimulator, onVerify, onStop } = props;
  const targets = useRef(new Map<FocusTarget, HTMLElement>());
  return (
    <li className={rowClass(row)} data-testid="qadi-whocan-row">
      <div className="qd-whocan-line">
        <span className={`qd-tag qd-verdict qd-verdict--${row.tone}`} data-testid="qadi-whocan-tag">
          {row.tag}
        </span>
        <span className="qd-whocan-sentence" data-testid="qadi-whocan-sentence">
          <span className="qd-strong">{row.who}</span>
          {row.rest}
        </span>
      </div>
      {row.detail === undefined ? null : (
        <p className="qd-muted qd-small" data-testid="qadi-whocan-detail">
          {row.detail}
        </p>
      )}
      <div className="qd-sim-row">
        <button className="qd-button" type="button" aria-expanded={row.open} aria-controls={row.open ? bodyId : undefined} data-testid="qadi-whocan-disclosure" onClick={onToggle}>
          {row.disclosure}
        </button>
        <button className="qd-button" type="button" data-testid="qadi-whocan-open" onClick={onOpenSimulator}>
          {row.openInSimulator}
        </button>
      </div>
      {row.body === undefined ? null : (
        <div id={bodyId} className="qd-whocan-body" data-testid="qadi-whocan-body">
          {bodyOf(row.body)}
          {row.remedies === undefined ? null : (
            <section className="qd-whynot-section" data-testid="qadi-whocan-remedies">
              <div className="qd-insp-heading" id={`${bodyId}-remedies`}>
                {row.remedies.heading}
              </div>
              <RunControls
                block={row.remedies}
                refusalId={`${bodyId}-refusal`}
                cardId={`${bodyId}-card`}
                buttonTarget="remediesButton"
                targets={targets}
                onRun={onVerify}
                onStop={onStop}
                onOpenSimulator={onOpenSimulator}
                testId="qadi-whocan-remedies-run"
              />
              {row.remedies.results === undefined ? null : <RemedyResultsView results={row.remedies.results} labelledBy={`${bodyId}-remedies`} />}
            </section>
          )}
        </div>
      )}
    </li>
  );
}

function List(props: { readonly list: ListView; readonly idBase: string; readonly row: (row: RowView, at: string) => ReactElement }): ReactElement {
  const { list, idBase, row } = props;
  const headingId = `${idBase}-whocan-${list.id}`;
  return (
    <section className="qd-whocan-list" aria-labelledby={headingId} data-testid={`qadi-whocan-${list.id}`}>
      <div className="qd-insp-heading" id={headingId}>
        {list.heading}
      </div>
      {list.empty === undefined ? null : (
        <p className="qd-muted qd-whocan-empty" data-testid={`qadi-whocan-${list.id}-empty`}>
          {list.empty}
        </p>
      )}
      {list.rows.length === 0 ? null : <ul className="qd-whocan-rows">{list.rows.map((one, index) => row(one, `${idBase}-whocan-${list.id}-${String(index)}`))}</ul>}
    </section>
  );
}

export function WhoCanPanel({ model, idBase, matrix, runs, focusPanel }: WhoCanPanelProps): ReactElement {
  const session = model.whoCan;
  const who = useStore(session);
  const [opened, setOpened] = useState<OpenRows>(new Set());
  const layout = useMemo(
    () => whoCanLayout(who, matrix, opened, { plan: session.remedyPlan, held: session.remediesOf }),
    [who, matrix, opened, session],
  );

  const container = useRef<HTMLDivElement | null>(null);
  const summary = useRef<HTMLDivElement | null>(null);
  const runButton = useRef<HTMLButtonElement | null>(null);
  const pressed = useRef<"run" | "stop" | undefined>(undefined);
  // Set when the stop button leaves while it holds the dock's focus: React detaches a ref before it removes the node.
  const stopHeldFocus = useRef(false);
  const stopRef = useCallback((node: HTMLButtonElement | null) => {
    if (node === null) return undefined;
    return () => {
      const root = node.getRootNode();
      if (root instanceof ShadowRoot && root.activeElement === node) stopHeldFocus.current = true;
    };
  }, []);

  const phase = who.state._tag;
  const before = useRef(phase);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = phase;
    if (phase === "Idle") pressed.current = undefined;
    if (phase !== "Held" && phase !== "RunFailed") return;
    if (was !== "Running" && pressed.current === undefined) return;
    const held = stopHeldFocus.current ? "stop" : undefined;
    stopHeldFocus.current = false;
    const asked = pressed.current;
    pressed.current = undefined;
    if (container.current === null) return;
    const target = focusAfterRun({ pressed: asked, held, now: focusNow(container.current, runButton.current) });
    const element = target === "summary" ? summary.current : target === "run" ? runButton.current : null;
    if (element !== null) focusWithRing(element);
  }, [phase]);

  const planId = `${idBase}-whocan-plan`;
  const progressId = `${idBase}-whocan-progress`;
  const { run, head } = layout;
  const answer = who.state._tag === "Held" ? who.state.answer : undefined;

  const openSimulator = (row: RowView): void => {
    // The Simulator takes the question and holds no result: its own Run is the only command that evaluates.
    model.simulation.seedFrom(row.seed);
    model.dock.setTab("simulator");
    focusPanel();
  };

  return (
    <div className="qd-whocan" data-testid="qadi-whocan" ref={container}>
      <div className="qd-access-run" data-testid="qadi-whocan-run">
        <Pick
          view={layout.action}
          testId="qadi-whocan-action"
          onPick={(value) => {
            const action = actionAt(who, value);
            if (action !== undefined) session.chooseAction(action);
          }}
        />
        <Pick
          view={layout.resource}
          testId="qadi-whocan-resource"
          onPick={(value) => {
            const resource = resourceAt(who, value);
            if (resource !== undefined) session.chooseResource(resource);
          }}
        />
        <p id={planId} className={`qd-access-plan ${run.plan.warn ? "qd-ink--error" : ""}`} data-testid="qadi-whocan-plan">
          {run.plan.text}
        </p>
        <button
          className="qd-button"
          type="button"
          ref={runButton}
          aria-disabled={run.run.disabled ? true : undefined}
          aria-describedby={run.run.describedBy === "plan" ? planId : run.run.describedBy === "progress" ? progressId : undefined}
          data-testid="qadi-whocan-run-button"
          onClick={() => {
            if (run.run.disabled) return;
            pressed.current = "run";
            runs.owe("whoCan");
            session.run();
          }}
        >
          {run.run.text}
        </button>
        {run.stop === undefined ? null : (
          <>
            <span id={progressId} data-testid="qadi-whocan-progress">
              {run.progress}
            </span>
            <button
              className="qd-button"
              type="button"
              ref={stopRef}
              data-testid="qadi-whocan-stop"
              onClick={() => {
                pressed.current = "stop";
                runs.owe("whoCan");
                session.stop();
              }}
            >
              {run.stop}
            </button>
          </>
        )}
        {run.outcome === undefined ? null : (
          <span className={toneOf(run.outcome)} data-testid="qadi-whocan-outcome">
            {run.outcome.text}
          </span>
        )}
      </div>
      {run.noResult === undefined ? null : (
        <p className="qd-muted" data-testid="qadi-whocan-no-result">
          {run.noResult}
        </p>
      )}
      {head === undefined || answer === undefined ? null : (
        <section className="qd-matrix-result" data-testid="qadi-whocan-result">
          <div className="qd-matrix-head">
            <div className="qd-matrix-title">
              <div className="qd-card-title qd-matrix-summary" role="heading" aria-level={3} tabIndex={-1} ref={summary} data-testid="qadi-whocan-summary">
                {head.summary}
              </div>
              {head.tags.map((tag) => (
                <span key={tag} className="qd-tag qd-tag--muted" data-testid="qadi-whocan-tag-stale">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          {head.lines.map((line) => (
            <p key={line.text} className={`qd-matrix-line ${toneOf(line)}`} data-testid="qadi-whocan-line">
              {line.text}
            </p>
          ))}
          <section className="qd-insp-panel qd-whocan-limits" aria-labelledby={`${idBase}-whocan-limits`} data-testid="qadi-whocan-limits">
            <div className="qd-insp-heading" id={`${idBase}-whocan-limits`}>
              {head.limits.heading}
            </div>
            {head.limits.lines.map((line) => (
              <p key={line.text} className={toneOf(line)} data-testid="qadi-whocan-limit">
                {line.text}
              </p>
            ))}
          </section>
          {head.lists.map((list) => (
            <List
              key={list.id}
              list={list}
              idBase={idBase}
              row={(row, at) => (
                <Row
                  key={at}
                  row={row}
                  bodyId={at}
                  onToggle={() => setOpened(toggleRow(opened, row.candidate))}
                  onOpenSimulator={() => openSimulator(row)}
                  onVerify={() => session.verifyRemedies(row.candidate)}
                  onStop={() => session.stop()}
                />
              )}
            />
          ))}
        </section>
      )}
    </div>
  );
}
