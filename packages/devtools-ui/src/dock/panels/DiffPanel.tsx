/**
 * The Diff view of the Policies tab (ADR-QD-247, DVPOL-03, BEH-QD-1009): what a draft, or a newer revision, lets in
 * that the loaded policy did not, for whom, and what this diff could not see.
 *
 * It paints `diffView`'s layout of the model's `policyDiff` session and forwards `run`, `stop` and `compareWith`;
 * every sentence is `policyDiffText`'s or `dockText.diff`'s, and nothing here counts, words or filters (INV-QD-478).
 * A widening is a witnessed pair of evaluations, and showing both explanations runs nothing: the two trees are the
 * traces `simulate` already returned, each zipped against its own policy. What the panel holds itself is which
 * disclosures are open, and the focus a press hands on: to the summary when a run it started completes, and to the
 * run button when it stopped one. The end a run owes a screen reader is not the panel's: a press records it with `runs`,
 * which says it once whichever panel is mounted when the run ends. Every string reaches the DOM as a text node. The replay section (`ReplaySection`) is the view's last
 * section, after the limits, and is present only while the model holds a draft to replay.
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { dockText } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import { Explanation } from "../../state/ChangesSession.ts";
import { diffView, noDiffViewState, toggled } from "../../state/DiffView.ts";
import type { RunAnnouncements } from "../../state/RunAnnouncements.ts";
import type { ColumnView, DiffViewState, RowView, SectionView } from "../../state/DiffView.ts";
import { focusIn, focusStillHere, focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";
import { PolicyTree } from "./PolicyTree.tsx";
import { ReplaySection } from "./ReplaySection.tsx";

/** What the Diff view is drawn from. */
export interface DiffPanelProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of this view's elements derive from. */
  readonly idBase: string;
  /** Records that a run's end is owed a polite announcement, which the mount says when the run ends. */
  readonly runs: RunAnnouncements;
}

function Column({ column, path }: { readonly column: ColumnView; readonly path: string | undefined }): ReactElement {
  return (
    <section className="qd-compare-col" aria-label={column.heading} data-testid="qadi-diff-column">
      <div className="qd-compare-head">{column.heading}</div>
      {Explanation.$match(column.explanation, {
        Tree: ({ node }) => (
          <div className="qd-compare-tree">
            <PolicyTree node={node} showStatus flippedPath={path} />
          </div>
        ),
        Note: ({ text }) => <p className="qd-muted qd-compare-note">{text}</p>,
      })}
    </section>
  );
}

function Row(props: {
  readonly row: RowView;
  readonly id: string;
  readonly onSubjects: () => void;
  readonly onExplanations: () => void;
}): ReactElement {
  const { row, id, onSubjects, onExplanations } = props;
  const { explanations } = row;
  return (
    <li className="qd-insp-panel qd-diff-row" data-testid="qadi-diff-row">
      <div className={row.warn ? "qd-strong qd-ink--error" : "qd-strong"}>{row.lead}</div>
      {row.note === undefined ? null : <div className="qd-muted">{row.note}</div>}
      {row.affected === undefined ? null : (
        <div className="qd-diff-affected" data-testid="qadi-diff-affected">
          <span>{row.affected.text}</span>
          {row.affected.toggle === undefined ? null : (
            <button className="qd-button" type="button" aria-expanded={row.affected.toggle.expanded} onClick={onSubjects}>
              {row.affected.toggle.text}
            </button>
          )}
        </div>
      )}
      {row.witness === undefined ? null : <div className="qd-muted">{row.witness}</div>}
      <div className="qd-changed-actions">
        <button className="qd-button" type="button" aria-expanded={explanations.open} aria-controls={id} onClick={onExplanations}>
          {explanations.button}
        </button>
      </div>
      {explanations.columns === undefined ? null : (
        <div id={id} className="qd-compare" role="group" aria-label={dockText.changes.bothExplanations}>
          <div className="qd-compare-cols">
            <Column column={explanations.columns[0]} path={explanations.path} />
            <Column column={explanations.columns[1]} path={explanations.path} />
          </div>
        </div>
      )}
    </li>
  );
}

function Section(props: {
  readonly section: SectionView;
  readonly idBase: string;
  readonly view: DiffViewState;
  readonly onView: (next: DiffViewState) => void;
}): ReactElement {
  const { section, idBase, view, onView } = props;
  const headingId = `${idBase}-diff-${section.id}`;
  return (
    <section aria-labelledby={headingId} data-testid={`qadi-diff-${section.id}`}>
      <div className="qd-insp-heading" id={headingId}>
        {section.heading}
        {section.partial === undefined ? null : <span className="qd-tag qd-tag--muted qd-diff-partial">{section.partial}</span>}
      </div>
      {section.extra === undefined ? null : <p className="qd-ink--error qd-diff-extra">{section.extra}</p>}
      {section.empty === undefined ? null : <p className="qd-muted">{section.empty}</p>}
      {section.rows.length === 0 ? null : (
        <ul className="qd-changes-list">
          {section.rows.map((row, index) => (
            <Row
              key={row.key}
              row={row}
              id={`${headingId}-${String(index)}`}
              onSubjects={() => onView({ ...view, subjects: toggled(view.subjects, row.key) })}
              onExplanations={() => onView({ ...view, explanations: toggled(view.explanations, row.key) })}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** What the last press on this panel expects its run to come to: the focus it owes. */
type Pressed = "run" | "stop";

export function DiffPanel({ model, idBase, runs }: DiffPanelProps): ReactElement {
  const session = model.policyDiff;
  const state = useStore(session);
  const granted = useStore(model.grants).remedies._tag === "Granted";
  const [view, setView] = useState<DiffViewState>(noDiffViewState);
  // The two policies are read with the state they describe: a held result matches the target they come from.
  const layout = useMemo(() => diffView(state, view, { compared: session.policies(), granted }), [state, view, granted, session]);

  const summary = useRef<HTMLDivElement | null>(null);
  const runButton = useRef<HTMLButtonElement | null>(null);
  const pressed = useRef<Pressed | undefined>(undefined);
  const focusAtPress = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const asked = pressed.current;
    if (asked === undefined || state._tag === "Running") return;
    pressed.current = undefined;
    const target =
      state._tag === "Done" ? (asked === "run" ? summary.current : runButton.current) : state._tag === "Cancelled" && asked === "stop" ? runButton.current : null;
    // Only while focus is still in this panel, or on nothing: a viewer who moved on is not pulled back (ledger L-105).
    if (target !== null && focusStillHere(target, focusAtPress.current)) focusWithRing(target);
  });

  const { run } = layout;
  return (
    <div className="qd-diff" data-testid="qadi-diff">
      {layout.base === undefined ? null : (
        <p className="qd-diff-base" data-testid="qadi-diff-base">
          {layout.base}
        </p>
      )}
      {layout.compare === undefined ? null : (
        <label className="qd-diff-compare">
          <span className="qd-muted">{layout.compare.label}</span>
          <select
            className="qd-input"
            value={layout.compare.selected}
            data-testid="qadi-diff-compare"
            onChange={(event) => session.compareWith(event.target.value)}
          >
            {layout.compare.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.text}
              </option>
            ))}
          </select>
        </label>
      )}
      {layout.identical === undefined ? null : (
        <p className="qd-muted" data-testid="qadi-diff-identical">
          {layout.identical}
        </p>
      )}
      {run === undefined ? null : (
        <div className="qd-diff-run">
          {run.plan === undefined ? null : <p data-testid="qadi-diff-plan">{run.plan}</p>}
          {run.source === undefined ? null : (
            <p className="qd-muted" data-testid="qadi-diff-source">
              {run.source}
            </p>
          )}
          <div className="qd-sim-row">
            <button
              className="qd-button"
              type="button"
              ref={runButton}
              aria-disabled={run.run.disabled ? true : undefined}
              data-testid="qadi-diff-run"
              onClick={(event) => {
                if (run.run.disabled) return;
                pressed.current = "run";
                focusAtPress.current = focusIn(event.currentTarget);
                runs.owe("diff");
                session.run();
              }}
            >
              {run.run.text}
            </button>
            {run.stop === undefined ? null : (
              <button
                className="qd-button"
                type="button"
                data-testid="qadi-diff-stop"
                onClick={(event) => {
                  pressed.current = "stop";
                  focusAtPress.current = focusIn(event.currentTarget);
                  runs.owe("diff");
                  session.stop();
                }}
              >
                {run.stop}
              </button>
            )}
            {run.status === undefined ? null : (
              <span className={run.status.warn ? "qd-ink--error" : "qd-muted"} data-testid="qadi-diff-status">
                {run.status.text}
              </span>
            )}
          </div>
          {run.stale === undefined ? null : (
            <p className="qd-ink--error" data-testid="qadi-diff-stale">
              {run.stale}
            </p>
          )}
        </div>
      )}
      {layout.result === undefined ? null : (
        <>
          <div className="qd-card-title qd-diff-summary" role="heading" aria-level={3} tabIndex={-1} ref={summary} data-testid="qadi-diff-summary">
            {layout.result.summary}
          </div>
          {layout.result.sections.map((section) => (
            <Section key={section.id} section={section} idBase={idBase} view={view} onView={setView} />
          ))}
          {layout.result.changedNodes === undefined ? null : (
            <section className="qd-diff-nodes" data-testid="qadi-diff-nodes">
              <button
                className="qd-button"
                type="button"
                aria-expanded={layout.result.changedNodes.open}
                aria-controls={`${idBase}-diff-nodes`}
                onClick={() => setView({ ...view, changedNodes: !view.changedNodes })}
              >
                {layout.result.changedNodes.button}
              </button>
              {layout.result.changedNodes.open && (
                <div id={`${idBase}-diff-nodes`}>
                  <ul className="qd-diff-node-lines">
                    {layout.result.changedNodes.lines.map((line, index) => (
                      <li key={`${String(index)}-${line}`} className="qd-muted">
                        {line}
                      </li>
                    ))}
                  </ul>
                  <p className="qd-muted">{layout.result.changedNodes.note}</p>
                </div>
              )}
            </section>
          )}
          <section className="qd-insp-panel" data-testid="qadi-diff-limits">
            <div className="qd-insp-heading">{layout.result.limits.heading}</div>
            {layout.result.limits.lines.map(({ text, warn }) => (
              <p key={text} className={warn ? "qd-changes-scope-line qd-ink--error" : "qd-changes-scope-line qd-muted"}>
                {text}
              </p>
            ))}
          </section>
        </>
      )}
      <ReplaySection model={model} idBase={idBase} runs={runs} />
    </div>
  );
}
