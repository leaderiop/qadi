/**
 * The Changes tab: the questions whose decision changed between two marked log points, the scope of what was
 * compared, and both explanations side by side (BEH-QD-988, DVEXP-05, ADR-QD-246).
 *
 * The panel paints what `ChangesSession` holds and decides nothing (INV-QD-478): the diff is `timelineDiff`'s,
 * every sentence is `timelineDiffText`'s, and which side is point A, which node flipped and which scope line
 * carries the warn ink are answers of `state/ChangesSession.ts`. Showing a card's explanations is the panel's
 * own view state and runs nothing. The buttons forward commands to the dock model and the session; none writes
 * the timeline or a sink (T-124-44). Every string reaches the DOM as a text node.
 */
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { dockText, entryKey, timelineDiffText } from "@qadi/devtools";
import type { ChangedQuestion, DiffVerdict, DockModel, TimelineDecision } from "@qadi/devtools";
import {
  ChangesView,
  Explanation,
  atPoints,
  diffTreatment,
  explanationOf,
  policyNote,
  scopeLines,
} from "../../state/ChangesSession.ts";
import type { ChangesSession, ShownDiff } from "../../state/ChangesSession.ts";
import { useStore } from "../Store.ts";
import { PolicyTree } from "./PolicyTree.tsx";

/** What the panel is drawn from. */
export interface ChangesPanelProps {
  readonly model: DockModel;
  readonly changes: ChangesSession;
  /** The panel's id, which the ids of this tab's elements derive from. */
  readonly idBase: string;
  /** Says an action's result in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** Asks the shell to focus the dock's tabpanel once the commit that changes it is drawn. */
  readonly focusPanel: () => void;
}

/** A verdict word in the tag the log and the Inspector use, a withheld record reading as no answer. */
function VerdictWord({ verdict, point }: { readonly verdict: DiffVerdict; readonly point: "A" | "B" }): ReactElement {
  const treatment = diffTreatment(verdict);
  return (
    <>
      <span className="qd-visually-hidden">{`${point}: `}</span>
      <span className={`qd-tag qd-verdict qd-verdict--${treatment.tone}`} data-verdict={verdict}>
        {treatment.label}
      </span>
    </>
  );
}

/** One side of an open card: the entry's explanation at that point, the flipped node marked. */
function Side(props: {
  readonly point: "A" | "B";
  readonly entry: TimelineDecision;
  readonly flippedPath: string | undefined;
}): ReactElement {
  const { point, entry, flippedPath } = props;
  const heading = dockText.changes.at(point);
  const explanation = useMemo(() => explanationOf(entry), [entry]);
  return (
    <section className="qd-compare-col" aria-label={heading} data-testid={point === "A" ? "qadi-compare-a" : "qadi-compare-b"}>
      <div className="qd-compare-head">{heading}</div>
      {Explanation.$match(explanation, {
        Tree: ({ node }) => (
          <div className="qd-compare-tree">
            <PolicyTree node={node} showStatus flippedPath={flippedPath} />
          </div>
        ),
        Note: ({ text }) => <p className="qd-muted qd-compare-note">{text}</p>,
      })}
    </section>
  );
}

function ChangedCard(props: {
  readonly model: DockModel;
  readonly diff: ShownDiff;
  readonly changed: ChangedQuestion;
  readonly id: string;
  readonly focusPanel: () => void;
}): ReactElement {
  const { model, diff, changed, id, focusPanel } = props;
  const [open, setOpen] = useState(false);
  const sides = atPoints(diff, changed);
  const change = timelineDiffText.change(changed);
  const note = policyNote(changed.comparison);
  const openIn = (entry: TimelineDecision): void => {
    model.dock.select(entryKey(entry));
    focusPanel();
  };
  return (
    <li className="qd-insp-panel qd-changed" data-testid="qadi-changed">
      <div className="qd-changed-question">{timelineDiffText.question(changed)}</div>
      <div className="qd-changed-change">
        <VerdictWord verdict={sides.a.verdict} point="A" />
        <span aria-hidden="true"> → </span>
        <VerdictWord verdict={sides.b.verdict} point="B" />
        <span className="qd-muted qd-changed-kind">{change.kind}</span>
      </div>
      <div className="qd-changed-actions">
        <button className="qd-button" type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {dockText.changes.disclosure(open)}
        </button>
        <button className="qd-button" type="button" onClick={() => openIn(sides.a.entry)}>
          {dockText.changes.openInInspector("A")}
        </button>
        <button className="qd-button" type="button" onClick={() => openIn(sides.b.entry)}>
          {dockText.changes.openInInspector("B")}
        </button>
      </div>
      {open && (
        <div id={id} className="qd-compare" role="group" aria-label={dockText.changes.bothExplanations}>
          {note.line !== undefined && <p className="qd-compare-line">{note.line}</p>}
          <div className="qd-compare-cols">
            <Side point="A" entry={sides.a.entry} flippedPath={note.flippedPath} />
            <Side point="B" entry={sides.b.entry} flippedPath={note.flippedPath} />
          </div>
        </div>
      )}
    </li>
  );
}

function DiffView(props: ChangesPanelProps & { readonly diff: ShownDiff }): ReactElement {
  const { diff, model, changes, idBase, announce, focusPanel } = props;
  const omitted = timelineDiffText.omitted(diff);
  return (
    <div className="qd-changes" data-testid="qadi-changes">
      <div className="qd-changes-head">
        <div className="qd-card-title qd-changes-summary" role="heading" aria-level={3}>
          {timelineDiffText.summary(diff)}
        </div>
        <button
          className="qd-button"
          type="button"
          onClick={() => {
            announce(changes.clear());
            focusPanel();
          }}
        >
          {dockText.changes.clearPoints}
        </button>
      </div>
      <section className="qd-insp-panel" data-testid="qadi-changes-scope">
        <div className="qd-insp-heading">{dockText.changes.scopeHeading}</div>
        {scopeLines(diff).map(({ text, warn }) => (
          <p key={text} className={warn ? "qd-changes-scope-line qd-ink--error" : "qd-changes-scope-line qd-muted"}>
            {text}
          </p>
        ))}
      </section>
      <ul className="qd-changes-list">
        {diff.changed.map((changed, index) => (
          <ChangedCard
            key={changed.key}
            model={model}
            diff={diff}
            changed={changed}
            id={`${idBase}-changes-${String(index)}`}
            focusPanel={focusPanel}
          />
        ))}
      </ul>
      {omitted !== undefined && <p className="qd-muted qd-changes-omitted">{omitted}</p>}
    </div>
  );
}

/** The Changes tab's panel. */
export function ChangesPanel(props: ChangesPanelProps): ReactElement {
  const { changes, idBase } = props;
  const view = useStore(changes.view);
  return ChangesView.$match(view, {
    Card: ({ card }) => (
      <section
        className="qd-card qd-card--empty qd-changes-empty"
        aria-labelledby={`${idBase}-changes-title`}
        data-testid="qadi-changes-empty"
      >
        <div className="qd-card-title" id={`${idBase}-changes-title`}>
          {card.title}
        </div>
        <p className="qd-card-body">{card.body}</p>
        <p className="qd-card-fix">{card.fix}</p>
      </section>
    ),
    Diff: ({ diff }) => <DiffView {...props} diff={diff} />,
  });
}
