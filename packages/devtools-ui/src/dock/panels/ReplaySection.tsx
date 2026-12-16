/**
 * The replay section of the Diff view: which recorded decisions the held draft would have decided differently, how
 * many were replayed, and what was not (ADR-QD-247, DVPOL-04, BEH-QD-1013).
 *
 * It paints `replayView`'s layout of the model's `impactReplay` session and forwards `run` and `stop`; every sentence
 * is `impactReplayText`'s or `dockText.replay`'s, and nothing here counts, words or filters (INV-QD-478). A flip's two
 * explanations are the traces the replay already returned, each zipped against its own policy: opening them runs
 * nothing. What the panel holds itself is which disclosures are open, and the focus a press hands on: to the summary
 * when a run it started completes, and to the run button when it stopped one. The end a run owes a screen reader is not
 * the panel's: a press records it with `runs`, which says it once whichever panel is mounted when the run ends. Every
 * string reaches the DOM as a text node.
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { dockText } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import { Explanation, diffTreatment } from "../../state/ChangesSession.ts";
import { toggled } from "../../state/DiffView.ts";
import type { RunAnnouncements } from "../../state/RunAnnouncements.ts";
import { noReplayViewState, replayView } from "../../state/ReplayView.ts";
import type { FlipView, IdsDisclosure, ReplayViewState } from "../../state/ReplayView.ts";
import { focusIn, focusStillHere, focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";
import { PolicyTree } from "./PolicyTree.tsx";

/** What the section is drawn from. */
export interface ReplaySectionProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of this section's elements derive from. */
  readonly idBase: string;
  /** Records that a run's end is owed a polite announcement, which the mount says when the run ends. */
  readonly runs: RunAnnouncements;
}

/** What the last press on this section expects its run to come to: the focus it owes. */
type Pressed = "run" | "stop";

function VerdictWord({ verdict, label }: { readonly verdict: FlipView["before"]; readonly label: string }): ReactElement {
  const treatment = diffTreatment(verdict);
  return (
    <>
      <span className="qd-visually-hidden">{`${label}: `}</span>
      <span className={`qd-tag qd-verdict qd-verdict--${treatment.tone}`} data-verdict={verdict}>
        {treatment.label}
      </span>
    </>
  );
}

function Flip({ flip, id, onExplanations }: { readonly flip: FlipView; readonly id: string; readonly onExplanations: () => void }): ReactElement {
  const { explanations } = flip;
  return (
    <li className="qd-insp-panel qd-replay-flip" data-testid="qadi-replay-flip">
      <div className="qd-changed-question">{flip.question}</div>
      <div className="qd-changed-change">
        <VerdictWord verdict={flip.before} label={dockText.replay.recorded} />
        <span aria-hidden="true"> → </span>
        <VerdictWord verdict={flip.after} label={dockText.replay.draft} />
        <span className="qd-muted qd-changed-kind">{flip.kind}</span>
      </div>
      <div className="qd-muted qd-replay-evaluation">{flip.evaluation}</div>
      <div className="qd-changed-actions">
        <button className="qd-button" type="button" aria-expanded={explanations.open} aria-controls={id} onClick={onExplanations}>
          {explanations.button}
        </button>
      </div>
      {explanations.columns === undefined ? null : (
        <div id={id} className="qd-compare" role="group" aria-label={dockText.changes.bothExplanations}>
          <div className="qd-compare-cols">
            {explanations.columns.map((column) => (
              <section key={column.heading} className="qd-compare-col" aria-label={column.heading} data-testid="qadi-replay-column">
                <div className="qd-compare-head">{column.heading}</div>
                {Explanation.$match(column.explanation, {
                  Tree: ({ node }) => (
                    <div className="qd-compare-tree">
                      <PolicyTree node={node} showStatus />
                    </div>
                  ),
                  Note: ({ text }) => <p className="qd-muted qd-compare-note">{text}</p>,
                })}
              </section>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

/** A line that opens to the evaluation ids it counts. */
function Ids({ line, id, onToggle }: { readonly line: IdsDisclosure; readonly id: string; readonly onToggle: () => void }): ReactElement {
  return (
    <div className="qd-replay-ids" data-testid={`qadi-replay-${line.key === "Failed" ? "failed" : "reason"}`} data-reason={line.key}>
      <button
        className={line.warn ? "qd-button qd-ink--error" : "qd-button"}
        type="button"
        aria-expanded={line.open}
        aria-controls={id}
        onClick={onToggle}
      >
        {line.label}
      </button>
      {line.open && (
        <ul id={id} className="qd-replay-id-list">
          {line.ids.map((evaluationId) => (
            <li key={evaluationId} className="qd-muted">
              {evaluationId}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ReplaySection({ model, idBase, runs }: ReplaySectionProps): ReactElement | null {
  const session = model.impactReplay;
  const state = useStore(session);
  const explored = useStore(model.explorer);
  const draft = explored._tag === "Showing" && explored.shown._tag === "Draft" ? explored.shown.policy : undefined;
  const [view, setView] = useState<ReplayViewState>(noReplayViewState);
  const layout = useMemo(() => replayView(state, view, { draft }), [state, view, draft]);

  const summary = useRef<HTMLDivElement | null>(null);
  const runButton = useRef<HTMLButtonElement | null>(null);
  const pressed = useRef<Pressed | undefined>(undefined);
  const focusAtPress = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const asked = pressed.current;
    if (asked === undefined || state._tag === "Calibrating" || state._tag === "Replaying") return;
    pressed.current = undefined;
    const target =
      state._tag === "Done" ? (asked === "run" ? summary.current : runButton.current) : state._tag === "Cancelled" && asked === "stop" ? runButton.current : null;
    // Only while focus is still in this panel, or on nothing: a viewer who moved on is not pulled back (ledger L-105).
    if (target !== null && focusStillHere(target, focusAtPress.current)) focusWithRing(target);
  });

  if (layout === undefined) return null;
  const { run, scope, flips } = layout;
  const headingId = `${idBase}-replay`;
  return (
    <section className="qd-replay" aria-labelledby={headingId} data-testid="qadi-replay">
      <div className="qd-insp-heading" id={headingId}>
        {layout.heading}
      </div>
      {layout.plan === undefined ? null : <p data-testid="qadi-replay-plan">{layout.plan}</p>}
      {layout.nothing === undefined ? null : (
        <p className="qd-muted" data-testid="qadi-replay-nothing">
          {layout.nothing}
        </p>
      )}
      {run === undefined ? null : (
        <div className="qd-sim-row">
          <button
            className="qd-button"
            type="button"
            ref={runButton}
            aria-disabled={run.run.disabled ? true : undefined}
            data-testid="qadi-replay-run"
            onClick={(event) => {
              if (run.run.disabled) return;
              pressed.current = "run";
              focusAtPress.current = focusIn(event.currentTarget);
              runs.owe("replay");
              session.run();
            }}
          >
            {run.run.text}
          </button>
          {run.stop === undefined ? null : (
            <button
              className="qd-button"
              type="button"
              data-testid="qadi-replay-stop"
              onClick={(event) => {
                pressed.current = "stop";
                focusAtPress.current = focusIn(event.currentTarget);
                runs.owe("replay");
                session.stop();
              }}
            >
              {run.stop}
            </button>
          )}
          {run.status === undefined ? null : (
            <span className={run.status.warn ? "qd-ink--error" : "qd-muted"} data-testid="qadi-replay-status">
              {run.status.text}
            </span>
          )}
        </div>
      )}
      {layout.calibration === undefined ? null : (
        <p className="qd-muted" data-testid="qadi-replay-calibration">
          {layout.calibration}
        </p>
      )}
      {layout.summary === undefined ? null : (
        <div className="qd-card-title qd-replay-summary" role="heading" aria-level={3} tabIndex={-1} ref={summary} data-testid="qadi-replay-summary">
          {layout.summary}
        </div>
      )}
      {scope === undefined ? null : (
        <section className="qd-insp-panel" aria-label={scope.heading} data-testid="qadi-replay-scope">
          <div className="qd-insp-heading">{scope.heading}</div>
          {scope.lines.map(({ id, text, warn }) => (
            <p key={id} className={warn ? "qd-changes-scope-line qd-ink--error" : "qd-changes-scope-line qd-muted"}>
              {text}
            </p>
          ))}
          {scope.unreplayable === undefined ? null : (
            <>
              <p className="qd-changes-scope-line qd-muted">{scope.unreplayable.lead}</p>
              {scope.unreplayable.reasons.map((line) => (
                <Ids
                  key={line.key}
                  line={line}
                  id={`${headingId}-${line.key}`}
                  onToggle={() => setView({ ...view, reasons: toggled(view.reasons, line.key) })}
                />
              ))}
            </>
          )}
          {scope.failed === undefined ? null : (
            <Ids
              line={scope.failed}
              id={`${headingId}-${scope.failed.key}`}
              onToggle={() => setView({ ...view, reasons: toggled(view.reasons, "Failed") })}
            />
          )}
        </section>
      )}
      {flips === undefined ? null : (
        <>
          <ul className="qd-changes-list" data-testid="qadi-replay-flips">
            {flips.rows.map((flip, index) => (
              <Flip
                key={flip.key}
                flip={flip}
                id={`${headingId}-flip-${String(index)}`}
                onExplanations={() => setView({ ...view, explanations: toggled(view.explanations, flip.key) })}
              />
            ))}
          </ul>
          {flips.omitted === undefined ? null : (
            <p className="qd-muted qd-changes-omitted" data-testid="qadi-replay-omitted">
              {flips.omitted}
            </p>
          )}
        </>
      )}
    </section>
  );
}
