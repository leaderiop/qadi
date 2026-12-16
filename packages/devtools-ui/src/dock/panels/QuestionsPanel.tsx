/**
 * The Guards tab: the questions asked, keyed by question, with the guards asking each underneath (ADR-QD-242,
 * DVISL-05, DVISL-07).
 *
 * The panel shows both views, and they are different questions rather than rival answers. What has been
 * **asked** is the atom layer's view; who is **asking**, right now, and what each rendered, is the registry's.
 * `Atom.family` compares with `Equal.equals`, so ten `<Can policy={isAdmin}>` in different places are one
 * atom and the library cannot tell them apart: the grouping still goes through `Equal.equals`, so a group is
 * exactly an atom and the panel cannot claim two questions where the evaluator sees one (ADR-QD-053). A reader
 * arrives asking "why is this button missing", which the first view cannot answer and the second can.
 *
 * A group the join cannot stand behind is listed apart, under a marker that says why: a guard with no key
 * joins no question, and guards a hash collision put together may ask different ones (ADR-QD-239). A guard the
 * lens cannot outline is listed with the lens's own reason, never outlined and never silently missing: an
 * Effect UI gate has no node of its own, and a marker inside a closed shadow root cannot be entered.
 *
 * Each guard that renders a decision the log holds offers `Show decision`; one that does not states the
 * model's reason in plain text, never a disabled button (ADR-QD-243). The toolbar's `Lens` toggle replaced
 * the old pick button. Every word is the former `DevtoolsDock`'s, kept, or the model's, and every string reaches the DOM as a text node.
 */
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import { useEffect, useRef } from "react";
import type { ReactElement, ReactNode } from "react";
import type { GateInstance } from "@qadi/core";
import { GatesView, HydrationDropsView, QuestionsView, displayOfGateState, dockText, policyLabel } from "@qadi/devtools";
import type { DockModel, GateGroup, HydrationView, QuestionRow, Timeline } from "@qadi/devtools";
import { Locatability, locatability } from "../../lens/Geometry.ts";
import type { IslandSessions } from "../../Mount.ts";
import { DecisionLink, decisionLinkOf, highlightControl, resourceText } from "../../state/GuardsView.ts";
import { treatmentOf } from "../../state/VerdictTreatment.ts";
import type { GridSession } from "../../state/GridSession.ts";
import { useStore } from "../Store.ts";
import { DiagnosticsNotice } from "./DiagnosticsNotice.tsx";

/** What the Guards tab is drawn from. */
export interface QuestionsPanelProps {
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  /** The Log's grid, which `Show decision` anchors on the row it selects (ledger L-115). */
  readonly grid: Pick<GridSession, "focusRow">;
}

const NO_COUNTS_YET = "no counts read yet.";

const GATES_ABSENT_TEXT =
  "No live guards were handed to the dock. Pass gates — usually atoms.gates, from @qadi/react — to list who is asking.";
const GATES_EMPTY_TEXT = "No guard is registered. Pass instrument to QadiProvider to let them say that they exist.";

/** What each flag says: the marker's visible text, and the sentence a screen reader gets. */
interface FlagText {
  readonly text: string;
  readonly label: string;
}

const NOT_KEYABLE: FlagText = { text: "not keyable", label: "not keyable: joins no question" };
const COLLIDED: FlagText = { text: "hash collision", label: "hash collision: these guards may ask different questions" };

function Flag({ flag, testId }: { readonly flag: FlagText; readonly testId: string }): ReactElement {
  return (
    <span role="note" aria-label={flag.label} title={flag.label} className="qd-ink--error qd-small" data-testid={testId}>
      {flag.text}
    </span>
  );
}

/** What a row needs of the panel: the lens it drives, the log it links into and the dock's focus request. */
interface Rows {
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly grid: Pick<GridSession, "focusRow">;
  readonly timeline: Timeline;
  readonly picked: string | undefined;
}

/** One guard, and whether the reader just picked it off the page. */
function InstanceRow({ instance, rows }: { readonly instance: GateInstance; readonly rows: Rows }): ReactElement {
  const { model, sessions, grid, timeline } = rows;
  const picked = rows.picked === instance.id;
  const node = useRef<HTMLDivElement | null>(null);
  const state = displayOfGateState(instance.state);
  const treatment = treatmentOf(state);
  const found = locatability(instance);
  const link = decisionLinkOf(instance, timeline);

  useEffect(() => {
    // The row reveals itself, from its own ref, and only for the pick the session armed, so a row that is
    // marked again on a return to the panel does not scroll a second time.
    if (picked && model.lens.takeReveal(instance.id)) node.current?.scrollIntoView({ block: "nearest" });
  }, [picked, model, instance.id]);

  return (
    <div
      ref={node}
      className={picked ? "qd-guard-line qd-guard-instance qd-guard--picked" : "qd-guard-line qd-guard-instance"}
      data-testid="qadi-instance"
      data-qadi-picked={picked ? "true" : undefined}
    >
      <span className="qd-muted qd-small">{instance.kind}</span>
      {/* Its own name, even when unrecognised: a wrong label is visible. */}
      <span className={`qd-ink--${treatment.tone}`} data-testid="qadi-instance-state" data-treatment={state}>
        {instance.state}
      </span>
      {Locatability.$is("NotLocatable")(found) && (
        <span className="qd-muted qd-small qd-wrap" data-testid="qadi-instance-unlocatable">
          {found.reason}
        </span>
      )}
      {DecisionLink.$match(link, {
        Linked: ({ entryKey }) => (
          <button
            className="qd-button"
            type="button"
            data-testid="qadi-show-decision"
            onClick={() => {
              model.dock.select(entryKey);
              // The grid's stop and anchor, so the row is drawn and the next Tab lands on it, not on the tail (ledger L-115).
              grid.focusRow(entryKey);
              model.dock.setTab("log");
              sessions.panelFocus.request();
            }}
          >
            {dockText.panels.questions.showDecision}
          </button>
        ),
        Unlinked: ({ reason }) => (
          <span className="qd-muted qd-small qd-wrap" data-testid="qadi-instance-no-decision">
            {reason}
          </span>
        ),
      })}
    </div>
  );
}

/** The groups the join cannot stand behind, each with its guards; nothing when every group is plain. */
function FlaggedGroups({ groups, rows }: { readonly groups: ReadonlyArray<GateGroup>; readonly rows: Rows }): ReactElement | null {
  const flagged = groups.filter((group) => Option.isNone(group.key) || group.collided);
  return flagged.length === 0 ? null : (
    <div data-testid="qadi-flagged-groups">
      {flagged.map((group, index) => (
        <div key={`${group.label}-${String(index)}`} data-testid="qadi-flagged-group">
          <div className="qd-guard-line">
            <span>{group.label}</span>
            <span className="qd-muted qd-small">{group.resource === undefined ? dockText.panels.questions.noResource : resourceText(group.resource)}</span>
            {Option.isNone(group.key) ? <Flag flag={NOT_KEYABLE} testId="qadi-group-unkeyable" /> : null}
            {group.collided ? <Flag flag={COLLIDED} testId="qadi-group-collided" /> : null}
          </div>
          {group.instances.map((instance) => (
            <InstanceRow key={instance.id} instance={instance} rows={rows} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** One question, and the guards currently asking it. */
function Question({ entry, rows }: { readonly entry: QuestionRow; readonly rows: Rows }): ReactElement {
  const { question, asking } = entry;
  // `undefined`: the registry could not be read, so this row says nothing about who is asking.
  const highlight = highlightControl(asking ?? []);

  return (
    <div data-testid="qadi-question-block">
      <div className="qd-guard-line" data-testid="qadi-question">
        <span>{policyLabel(question.policy)}</span>
        <span className="qd-muted qd-small" data-testid="qadi-question-scope">
          {question.resource === undefined ? dockText.panels.questions.noResource : resourceText(question.resource)}
        </span>
        {asking === undefined ? null : asking.length === 0 ? (
          <span className="qd-muted qd-small" data-testid="qadi-question-unmounted">
            {/* Not an error. A component that asked and then unmounted leaves its question behind in the atom layer. */}
            {dockText.panels.questions.nothingMounted}
          </span>
        ) : (
          <button
            className="qd-button"
            type="button"
            data-testid="qadi-highlight"
            aria-disabled={highlight.ids === undefined ? true : undefined}
            title={highlight.title}
            onClick={() => {
              if (highlight.ids !== undefined) rows.model.lens.highlight(highlight.ids);
            }}
          >
            {highlight.text}
          </button>
        )}
      </div>

      {(asking ?? []).map((instance) => (
        <InstanceRow key={instance.id} instance={instance} rows={rows} />
      ))}
    </div>
  );
}

const gatesNote = (text: string): ReactElement => (
  <p className="qd-muted qd-small qd-wrap" data-testid="qadi-gates-absent">
    {text}
  </p>
);

const gatesBlock = (view: GatesView): ReactNode =>
  GatesView.$match(view, {
    Absent: () => gatesNote(GATES_ABSENT_TEXT),
    Empty: () => gatesNote(GATES_EMPTY_TEXT),
    Listed: () => null,
    // The precedent's wording: `ServicesPanel`'s `qadi-wiring-failed`.
    Failed: ({ reason }) => (
      <p className="qd-muted qd-ink--error qd-wrap" data-testid="qadi-gates-failed">
        {dockText.panels.questions.registryThrew(reason)}
      </p>
    ),
  });

const questionsBlock = (view: QuestionsView, rows: Rows): ReactNode =>
  QuestionsView.$match(view, {
    Absent: () => (
      <p className="qd-muted qd-wrap" data-testid="qadi-questions-absent">
        {dockText.panels.questions.absent.lead} <code>{dockText.panels.questions.absent.questions}</code> {dockText.panels.questions.absent.usually} <code>{dockText.panels.questions.absent.asked}</code>{" "}
        {dockText.panels.questions.absent.tail}
      </p>
    ),
    Empty: () => (
      <p className="qd-muted qd-wrap" data-testid="qadi-questions-empty">
        {dockText.panels.questions.empty}
      </p>
    ),
    Rows: (found) =>
      found.rows.map((entry, index) => <Question key={`${policyLabel(entry.question.policy)}-${String(index)}`} entry={entry} rows={rows} />),
    // The sibling of `gatesBlock`'s `qadi-gates-failed`: same shape of sentence.
    Failed: ({ reason }) => (
      <p className="qd-muted qd-ink--error qd-wrap" data-testid="qadi-questions-failed">
        {dockText.panels.questions.questionsThrew(reason)}
      </p>
    ),
  });

/** The four counts, the re-check rate, the drops and the scope note. */
type CountsView = Extract<HydrationView, { readonly _tag: "Counts" }>;

function Count({ label, value, testId }: { readonly label: string; readonly value: number; readonly testId: string }): ReactElement {
  return (
    <span data-testid={testId}>
      <span className="qd-count">{value}</span>
      <span className="qd-muted qd-small qd-count-label">{label}</span>
    </span>
  );
}

const dropsBlock = (drops: HydrationDropsView): ReactNode =>
  HydrationDropsView.$match(drops, {
    None: ({ text }) => (
      // Said rather than left blank: every reason is watched for, and none of them fired.
      <div className="qd-muted qd-small" data-testid="qadi-hydration-no-drops">
        {text}
      </div>
    ),
    Raised: ({ rows }) => (
      <div data-testid="qadi-hydration-drops">
        {rows.map((drop) => (
          <div key={drop.reason} className="qd-guard-line qd-guard-instance" data-testid="qadi-hydration-drop">
            {/* An error mark, not a denial: a dropped entry is a fault to chase, and a wiring bug is not a policy saying no. */}
            <span className="qd-ink--error">{drop.count}</span>
            <span>{drop.reason}</span>
            <span className="qd-muted qd-small">— {drop.meaning}</span>
          </div>
        ))}
      </div>
    ),
  });

function Counts({ counts }: { readonly counts: CountsView }): ReactElement {
  return (
    <>
      <div className="qd-hydration-counts">
        <Count label={dockText.panels.questions.dehydrated} value={counts.dehydrated} testId="qadi-hydration-dehydrated" />
        <Count label={dockText.panels.questions.seeded} value={counts.seeded} testId="qadi-hydration-seeded" />
        <Count label={dockText.panels.questions.rechecked} value={counts.rechecked} testId="qadi-hydration-rechecked" />
        <Count label={dockText.panels.questions.mismatched} value={counts.mismatched} testId="qadi-hydration-mismatched" />
      </div>
      {counts.rate === undefined ? null : (
        <div className="qd-muted qd-small" data-testid="qadi-hydration-rate">
          {counts.rate}
        </div>
      )}
      {dropsBlock(counts.drops)}
      {/* The reader will try to subtract one from the other, so the shape of the numbers is stated before they do. */}
      <div className="qd-muted qd-small qd-wrap" data-testid="qadi-hydration-scope">
        {counts.scope}
      </div>
    </>
  );
}

const hydrationBlock: (view: HydrationView) => ReactNode = Match.type<HydrationView>().pipe(
  Match.tagsExhaustive({
    // Advice to pass `diagnostics` would be wrong: it was passed, and nothing has been read yet.
    Pending: () => (
      <span className="qd-muted" data-testid="qadi-hydration-pending">
        {NO_COUNTS_YET}
      </span>
    ),
    Unwired: () => (
      <span className="qd-muted qd-wrap" data-testid="qadi-hydration-unwired">
        {dockText.panels.questions.unwired.lead} <code>{dockText.panels.questions.unwired.diagnostics}</code> {dockText.panels.questions.unwired.toSample}{" "}
        <code>{dockText.panels.questions.unwired.hydration}</code> {dockText.panels.questions.unwired.resultOf} <code>{dockText.panels.questions.unwired.activity}</code>
        {dockText.panels.questions.unwired.tail}
      </span>
    ),
    Counts: (view) => <Counts counts={view} />,
  }),
);

/** The Guards tab: the registry's note, the flagged groups, the questions, the hydration block and `Invalidate all`. */
export function QuestionsPanel({ model, sessions, grid }: QuestionsPanelProps): ReactElement {
  const read = useStore(model.questions);
  const lens = useStore(model.lens);
  const timeline = useStore(model.timeline);
  const hydration = useStore(model.hydration);
  const invalidate = useStore(sessions.onInvalidate);
  const { status } = useStore(model.diagnostics);
  const rows: Rows = {
    model,
    sessions,
    grid,
    timeline,
    picked: lens._tag === "Idle" ? lens.picked : undefined,
  };

  return (
    <div className="qd-guards" data-testid="qadi-questions" data-diagnostics-status={status._tag}>
      <DiagnosticsNotice model={model} />
      <p className="qd-muted qd-small qd-wrap" data-testid="qadi-keying-note">
        {/* Said up front, because a reader counting rows against components in their tree would otherwise conclude the panel is
            broken. Both halves have to be said: the row count is questions, the nested count is components, and they are
            different numbers on purpose. */}
        {dockText.panels.questions.keying.lead} <em>{dockText.panels.questions.keying.question}</em>
        {dockText.panels.questions.keying.body}
      </p>

      {gatesBlock(read.gates)}
      <FlaggedGroups groups={read.groups} rows={rows} />
      {questionsBlock(read.questions, rows)}

      <div data-testid="qadi-hydration">
        <div className="qd-insp-heading">{dockText.panels.questions.hydrationHeading}</div>
        {hydrationBlock(hydration)}
      </div>

      {invalidate === undefined ? null : (
        <button className="qd-button" type="button" data-testid="qadi-invalidate" onClick={() => invalidate()}>
          {dockText.guards.invalidateAll}
        </button>
      )}
    </div>
  );
}
