/**
 * The Access tab's Matrix view up to the grid (ADR-QD-248, BEH-QD-1022, BEH-QD-1030, DVEXR-01): the toolbar, the question form,
 * the run row (its plan sentence first), the result head, and the focus a run's end owes.
 *
 * It paints `accessLayout`'s layout of the model's `matrix` session and forwards `run`, `stop`, `chooseSource` and the next
 * draft; every string reaches the DOM as a text node and no word is written here, which the `dock-panel-words` house rule
 * holds. **Nothing is evaluated when the tab opens or the form changes**: the one command that evaluates is `run`, which only
 * a press on `Run matrix` reaches, after the plan sentence that states its cost. The end a run owes a screen reader is not the
 * panel's: a press records it with `runs`, which says it once whichever tab is open when the run ends.
 *
 * **Rule F1, the host page keeps its focus.** A run's end moves focus only when the dock's own run button still holds it, or
 * the stop button that held it was removed by that end (to the summary heading), or the press that ended the run was `Stop
 * matrix` (to the run button). Where focus is anywhere else, on the host page or in another control, nothing moves.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import type { DockModel } from "@qadi/devtools";
import type { FaultArming } from "../../sandbox/Sandbox.ts";
import { accessLayout, disclosureAfterPress, focusAfterRun, simulatorSubject, viewIn } from "../../state/AccessView.ts";
import type { AccessViewId, Line, QuestionDisclosure } from "../../state/AccessView.ts";
import type { RunAnnouncements } from "../../state/RunAnnouncements.ts";
import { INITIAL_AXES, chooseAction, chooseAxis, chooseResource, detailOf, matrixGridView, seedOf, selectionAfter } from "../../state/MatrixGrid.ts";
import type { CellKey, MatrixAxes } from "../../state/MatrixGrid.ts";
import { focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";
import { focusNow } from "./AccessFocus.ts";
import { AccessForm } from "./AccessForm.tsx";
import { FaultList, FaultsToggle } from "./FaultList.tsx";
import { MatrixAxesBar, MatrixGrid } from "./MatrixGrid.tsx";
import { WhoCanPanel } from "./WhoCanPanel.tsx";

/** What the Access tab is drawn from. */
export interface AccessPanelProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of this tab's elements derive from. */
  readonly idBase: string;
  /** Records that a run's end is owed a polite announcement, which the mount says when the run ends. */
  readonly runs: RunAnnouncements;
  /** Asks for the tabpanel's focus, after a press removed the control that held it. */
  readonly focusPanel: () => void;
  /** Whether this run may arm port faults: the toolbar's disclosure and its list are drawn from `Armable` only. */
  readonly faults: FaultArming;
}

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

const toneOf = ({ warn }: Line): string => (warn ? "qd-ink--error" : "qd-muted");

export function AccessPanel({ model, idBase, runs, focusPanel, faults }: AccessPanelProps): ReactElement {
  const session = model.matrix;
  const snapshot = useStore(session);
  const [disclosure, setDisclosure] = useState<QuestionDisclosure | undefined>(undefined);
  const [faultsOpen, setFaultsOpen] = useState(false);
  const who = useStore(model.whoCan);
  const [chosen, setChosen] = useState<AccessViewId>("matrix");
  // A withdrawn grant returns the tab to the matrix and forgets the choice, so a later grant does not reopen a view the viewer left
  // (adjusted while rendering, React's own pattern).
  if (chosen !== viewIn(chosen, who.offered)) setChosen("matrix");
  const layout = useMemo(() => accessLayout(snapshot, disclosure, { chosen, whoCan: who }), [snapshot, disclosure, chosen, who]);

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

  const phase = snapshot.state._tag;
  const result = snapshot.state._tag === "Held" ? snapshot.state.result : undefined;
  const [axes, setAxes] = useState<MatrixAxes>(INITIAL_AXES);
  const [selection, setSelection] = useState<CellKey | undefined>(undefined);
  // The selection is view state: it outlives a re-run, and a result that is dropped takes it (adjusted while rendering, React's own pattern).
  const kept = selectionAfter(selection, phase);
  if (kept !== selection) setSelection(kept);
  const gridView = useMemo(() => (result === undefined ? undefined : matrixGridView(result, axes)), [result, axes]);
  const detail = useMemo(() => (result === undefined ? undefined : detailOf(result, selection)), [result, selection]);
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

  // A withdrawal removes the `Who can` button and the view it opened: where that took the dock's focus with it, the tabpanel takes it.
  const offered = useRef(who.offered);
  useLayoutEffect(() => {
    const was = offered.current;
    offered.current = who.offered;
    if (!was || who.offered || container.current === null) return;
    if (focusNow(container.current, null) === "lost") focusPanel();
  }, [who.offered, focusPanel]);

  const planId = `${idBase}-access-plan`;
  const progressId = `${idBase}-access-progress`;
  const formId = `${idBase}-access-form`;
  const faultsId = `${idBase}-access-faults`;
  const armed = faults._tag === "Armable" ? faults.session : undefined;

  if (layout.empty !== undefined) {
    return (
      <div className="qd-access" data-testid="qadi-access" ref={container}>
        <section className="qd-card qd-card--empty" data-testid="qadi-access-empty">
          <div className="qd-card-title">{layout.empty.title}</div>
          <p className="qd-card-body">{layout.empty.body}</p>
          <p className="qd-card-fix">{layout.empty.fix}</p>
        </section>
      </div>
    );
  }

  const { toolbar, run, head, form } = layout;
  return (
    <div className="qd-access" data-testid="qadi-access" ref={container}>
      {toolbar === undefined ? null : (
        <div className="qd-access-toolbar" data-testid="qadi-access-toolbar">
          <span className="qd-access-group" role="group" aria-label={toolbar.views.group}>
            {toolbar.views.buttons.map((button) => (
              <button key={button.id} className={on(button.pressed)} type="button" aria-pressed={button.pressed} data-testid={`qadi-access-view-${button.id}`} onClick={() => setChosen(button.id)}>
                {button.text}
              </button>
            ))}
          </span>
          <span className="qd-access-group" role="group" aria-label={toolbar.source.group}>
            {toolbar.source.buttons.map((button) => (
              <button
                key={button.id}
                className={on(button.pressed)}
                type="button"
                title={button.why}
                aria-pressed={button.pressed}
                aria-disabled={button.enabled ? undefined : true}
                data-testid={`qadi-access-source-${button.id}`}
                onClick={() => {
                  if (button.enabled) session.chooseSource(button.id);
                }}
              >
                {button.text}
              </button>
            ))}
          </span>
          {armed !== undefined && (
            <span className="qd-access-group">
              <FaultsToggle session={armed} open={faultsOpen} controls={faultsId} onToggle={() => setFaultsOpen(!faultsOpen)} />
            </span>
          )}
          <span className="qd-access-question">
            <span className="qd-muted qd-access-line" title={toolbar.question.line} data-testid="qadi-access-question">
              {toolbar.question.line}
            </span>
            <button
              className="qd-button"
              type="button"
              aria-expanded={toolbar.question.open}
              aria-controls={toolbar.question.open ? formId : undefined}
              onClick={() => setDisclosure(disclosureAfterPress(phase, toolbar.question.open))}
            >
              {toolbar.question.toggle}
            </button>
          </span>
        </div>
      )}
      {faultsOpen && armed !== undefined && <FaultList session={armed} live={snapshot.source.chosen === "Live"} id={faultsId} />}
      {form === undefined ? null : (
        <AccessForm
          id={formId}
          form={form}
          snapshot={snapshot}
          ask={session.setQuestion}
          session={session}
          timeline={model.timeline}
          simulatorSubject={() => simulatorSubject(model.simulation.getSnapshot().draft.subject)}
          focusPanel={focusPanel}
        />
      )}
      {layout.view === "whoCan" ? (
        <WhoCanPanel model={model} idBase={idBase} matrix={snapshot} runs={runs} focusPanel={focusPanel} />
      ) : null}
      {run === undefined ? null : (
        <div className="qd-access-run" data-testid="qadi-access-run">
          <p id={planId} className={`qd-access-plan ${run.plan.warn ? "qd-ink--error" : ""}`} data-testid="qadi-access-plan">
            {run.plan.text}
          </p>
          <button
            className="qd-button"
            type="button"
            ref={runButton}
            aria-disabled={run.run.disabled ? true : undefined}
            aria-describedby={run.run.describedBy === "plan" ? planId : run.run.describedBy === "progress" ? progressId : undefined}
            data-testid="qadi-access-run-button"
            onClick={() => {
              if (run.run.disabled) return;
              pressed.current = "run";
              runs.owe("matrix");
              session.run();
            }}
          >
            {run.run.text}
          </button>
          {run.stop === undefined ? null : (
            <>
              <span id={progressId} data-testid="qadi-access-progress">
                {run.progress}
              </span>
              <button
                className="qd-button"
                type="button"
                ref={stopRef}
                data-testid="qadi-access-stop"
                onClick={() => {
                  pressed.current = "stop";
                  runs.owe("matrix");
                  session.stop();
                }}
              >
                {run.stop}
              </button>
            </>
          )}
          {run.outcome === undefined ? null : (
            <span className={toneOf(run.outcome)} data-testid="qadi-access-outcome">
              {run.outcome.text}
            </span>
          )}
        </div>
      )}
      {run?.noResult === undefined ? null : (
        <p className="qd-muted" data-testid="qadi-access-no-result">
          {run.noResult}
        </p>
      )}
      {head === undefined ? null : (
        <section className="qd-matrix-result" data-testid="qadi-matrix-result">
          <div className="qd-matrix-head">
            <div className="qd-matrix-title">
              <div className="qd-card-title qd-matrix-summary" role="heading" aria-level={3} tabIndex={-1} ref={summary} data-testid="qadi-matrix-summary">
                {head.summary}
              </div>
              {head.tags.map((tag) => (
                <span key={tag} className="qd-tag qd-tag--muted" data-testid="qadi-matrix-tag">
                  {tag}
                </span>
              ))}
            </div>
            {result === undefined || gridView === undefined ? null : (
              <MatrixAxesBar
                view={gridView.axes}
                onAxis={(axis) => setAxes(chooseAxis(axes, axis))}
                onResource={(value) => setAxes(chooseResource(result, axes, value))}
                onAction={(action) => setAxes(chooseAction(axes, action))}
              />
            )}
          </div>
          {head.lines.map((line) => (
            <p key={line.text} className={`qd-matrix-line ${toneOf(line)}`} data-testid="qadi-matrix-line">
              {line.text}
            </p>
          ))}
        </section>
      )}
      {layout.view !== "matrix" || result === undefined || gridView === undefined || detail === undefined ? null : (
        <MatrixGrid
          view={gridView}
          detail={detail}
          selection={selection}
          idBase={idBase}
          onSelect={setSelection}
          onOpen={(entry) => {
            // The Simulator takes the question and holds no result: its own Run is the only command that evaluates.
            model.simulation.seedFrom(seedOf(result, entry));
            model.dock.setTab("simulator");
            focusPanel();
          }}
        />
      )}
    </div>
  );
}
