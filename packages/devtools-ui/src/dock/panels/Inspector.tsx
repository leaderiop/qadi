/**
 * The decision Inspector (ADR-QD-242, DVISL-05).
 *
 * Four panels, and three of them exist to say something the row itself cannot: *why* it was decided, *what*
 * the caller may see, and *what they still owe*. Every word is the former `DevtoolsDock`'s, kept. Two states are rendered explicitly
 * rather than as an empty panel, because an empty panel reads as "nothing was required", which reads as
 * "allowed": a **failed** evaluation has no tree at all, and a **hydrated** decision may carry a reduced one.
 * Both say so in words.
 *
 * It reads the model's held selection and decides nothing: what an outcome earns is `readOutcome`, which
 * verdict a row has is `verdictOf`. Every string reaches the DOM as a text node.
 */
import * as Match from "effect/Match";
import type { ReactElement, ReactNode } from "react";
import type { EvaluationError, Obligation } from "@qadi/core";
import {
  FAILURE_IS_NOT_A_DENIAL,
  isTruncated,
  readOutcome,
  verdictOf,
  withheldSentence,
} from "@qadi/devtools";
import type {
  DockModel,
  InspectNode,
  ObligationState,
  RecordOutcome,
  Selection,
  TimelineDecision,
  TimelineEntry,
  TimelineOrphan,
} from "@qadi/devtools";
import { useStore } from "../Store.ts";
import { FieldsPanel, ObligationList } from "./DecisionPanels.tsx";
import { PolicyTree } from "./PolicyTree.tsx";
import { EnvironmentTag, VerdictTag } from "./VerdictTag.tsx";

/** What the Inspector is drawn from. */
export interface InspectorProps {
  readonly model: DockModel;
}

/**
 * The Inspector's tab: the selected decision, or the sentence that says why there is none.
 *
 * `replay in simulator` is absent rather than inert on a row that cannot be replayed: a disabled button on
 * an orphan invites a click that explains nothing, where no button at all is answered by the panel beside it.
 */
export function Inspector({ model }: InspectorProps): ReactElement {
  const { selection } = useStore(model.dock);
  return <Selected selection={selection} onReplay={(entry) => model.dock.replay(entry)} />;
}

function Selected(props: { readonly selection: Selection; readonly onReplay: (entry: TimelineEntry) => void }): ReactElement {
  const { selection, onReplay } = props;
  if (selection._tag === "NoSelection") {
    return (
      <p className="qd-muted qd-inspector-note" data-testid="qadi-inspector-empty">
        Select a decision to inspect it.
      </p>
    );
  }
  if (selection._tag === "Evicted") {
    return (
      <p className="qd-muted qd-inspector-note" data-testid="qadi-inspector-evicted">
        {/* Not a silent return to the placeholder: the row they were reading is gone, and a panel that empties itself without saying so reads as a bug in the tool rather than as a bounded buffer doing its job. */}
        That decision has scrolled out of the log — the buffer is bounded, and it was dropped to make room.
      </p>
    );
  }
  return <Detail entry={selection.entry} onReplay={onReplay} />;
}

function Detail({ entry, onReplay }: { readonly entry: TimelineEntry; readonly onReplay: (entry: TimelineEntry) => void }): ReactElement {
  return (
    <div className="qd-inspector" data-testid="qadi-inspector">
      <div className="qd-insp-header">
        <EnvironmentTag environment={entry.environment} />
        <VerdictTag verdict={verdictOf(entry)} />
        <span className="qd-muted" data-testid="qadi-inspector-id">
          {entry.evaluationId}
        </span>
        <span className="qd-muted">qadi.evaluate</span>
      </div>
      {/* A decision row only: an orphan carries no policy, so there is nothing to replay and the action is absent rather than dead. */}
      {entry._tag === "TimelineDecision" && (
        <button className="qd-button qd-insp-replay" type="button" data-testid="qadi-replay" onClick={() => onReplay(entry)}>
          replay in simulator
        </button>
      )}
      {entry._tag === "TimelineDecision" ? <DecisionPanels entry={entry} /> : <OrphanPanel entry={entry} />}
    </div>
  );
}

function OrphanPanel({ entry }: { readonly entry: TimelineOrphan }): ReactElement {
  const { subjectId, action, resourceId } = entry.obligations;
  return (
    <section className="qd-insp-panel" data-testid="qadi-orphan">
      <div className="qd-insp-heading">obligations</div>
      {/* Present only on a row written after the record named its question; an older row is anonymous, as every orphan used to be. */}
      {subjectId === undefined ? null : (
        <p className="qd-muted qd-insp-lead" data-testid="qadi-orphan-question">
          for subject {subjectId}
          {action === undefined ? "" : `, action ${action}`}
          {resourceId === undefined ? "" : `, resource ${resourceId}`}
        </p>
      )}
      <p className="qd-muted">
        An obligation outcome arrived for this evaluation, but the decision it belongs to never did — so there is nothing to explain. It is
        kept because a duty that was refused turned someone&apos;s allow into an error.
      </p>
    </section>
  );
}

function DecisionPanels({ entry }: { readonly entry: TimelineDecision }): ReactElement {
  return (
    <>
      {outcomePanels(readOutcome(entry.decision.policy, entry.decision.outcome, entry.obligations))}
      <CachePanel entry={entry} />
    </>
  );
}

/**
 * The panels each outcome earns, in order.
 *
 * Only an allow has a field set or duties: `Deny` carries neither (a denial permits nothing, so there is
 * nothing for it to narrow and nothing it can oblige), and a failure or a withheld record has no tree at
 * all. A gate report is shown whatever the outcome, because one that arrived is a fact.
 */
const outcomePanels: (self: RecordOutcome) => ReactNode = Match.type<RecordOutcome>().pipe(
  Match.tagsExhaustive({
    Failed: ({ error, obligation }) => (
      <>
        <FailurePanel error={error} />
        <ObligationsPanel duties={[]} obligation={obligation} />
      </>
    ),
    Withheld: ({ kept, obligation }) => (
      <>
        <section className="qd-insp-panel" data-testid="qadi-withheld">
          <div className="qd-insp-heading">withheld</div>
          <p className="qd-muted qd-insp-lead">{withheldSentence(kept)}</p>
        </section>
        <ObligationsPanel duties={[]} obligation={obligation} />
      </>
    ),
    Denied: ({ tree, obligation }) => (
      <>
        <ExplanationPanel tree={tree} />
        <ObligationsPanel duties={[]} obligation={obligation} />
      </>
    ),
    Allowed: ({ tree, fields, duties, obligation }) => (
      <>
        <ExplanationPanel tree={tree} />
        <FieldsPanel fields={fields} />
        <ObligationsPanel duties={duties} obligation={obligation} />
      </>
    ),
  }),
);

/**
 * The error panel, which replaces the requirement tree rather than sitting beside it.
 *
 * There is no trace on a failed evaluation, so there is nothing to explain, and rendering an empty tree
 * here would be the inversion INV-QD-006 exists to prevent.
 */
function FailurePanel({ error }: { readonly error: EvaluationError }): ReactElement {
  return (
    <section className="qd-insp-panel qd-insp-panel--error" data-testid="qadi-failure">
      <div className="qd-insp-heading qd-ink--error">error — no verdict was reached</div>
      <div data-testid="qadi-failure-tag">{error._tag}</div>
      <p className="qd-muted qd-insp-lead">{FAILURE_IS_NOT_A_DENIAL}</p>
    </section>
  );
}

function ExplanationPanel({ tree }: { readonly tree: InspectNode }): ReactElement {
  return (
    <section className="qd-insp-panel" data-testid="qadi-explanation">
      <div className="qd-insp-heading">explanation</div>
      {isTruncated(tree) ? (
        <p className="qd-muted qd-insp-lead" data-testid="qadi-trace-undisclosed">
          {/* A trace cut off below its root (a hand-built or foreign one, or a replay baseline that was not disclosed) is a disclosure boundary rather than a defect, so the fix is to say so: never to fabricate a tree, and never to let the reader read "never resolved" as "short-circuited". */}
          Trace not disclosed below the root. This decision was hydrated from a payload that did not carry one.
        </p>
      ) : null}
      <PolicyTree node={tree} showStatus />
    </section>
  );
}

/**
 * Duties, with the state marked **unobtainable per duty** rather than guessed.
 *
 * `ObligationHandler` receives one discharge (the question and the allow, so every duty at once) and
 * returns `void`, so the library observes that a set was presented and that the handler succeeded or
 * failed, never which individual duty was met. Showing a per-duty tick would be an invention.
 */
function ObligationsPanel(props: { readonly duties: ReadonlyArray<Obligation>; readonly obligation: ObligationState }): ReactElement | null {
  const line = obligationLine(props.obligation);
  if (line === undefined) return null;
  return (
    <section className="qd-insp-panel" data-testid="qadi-obligations">
      <div className="qd-insp-heading">obligations</div>
      <ObligationList duties={props.duties} />
      <p className="qd-muted qd-insp-trail" data-testid="qadi-obligation-state">
        {line}
      </p>
    </section>
  );
}

/** The Inspector's sentence for each obligation state; none owed has no panel to put one in. */
const obligationLine: (self: ObligationState) => string | undefined = Match.type<ObligationState>().pipe(
  Match.tagsExhaustive({
    NoneOwed: () => undefined,
    Unreported: () => "Outcome not yet reported. An undischarged binding duty turns this allow into a refusal at the enforcement boundary.",
    Reported: ({ outcome }) => `Gate outcome: ${outcome}. Per-duty state is not observable — a handler receives the whole set and reports once.`,
  }),
);

/**
 * Absent and `"miss"` are different facts and are worded differently.
 *
 * Absent means no cache was consulted at all; `"miss"` means one was asked and did not have it.
 */
function CachePanel({ entry }: { readonly entry: TimelineDecision }): ReactElement {
  return (
    <section className="qd-insp-panel" data-testid="qadi-cache">
      <div className="qd-insp-heading">cache</div>
      <span data-testid="qadi-cache-state">
        {/* Worded without the phrase "as a miss": `scripts/check-house-style.mjs` matches `as` textually and reads it inside a template literal, so the sentence is phrased to avoid a false positive rather than the rule loosened to admit one. */}
        {entry.decision.cache === undefined
          ? "no cache was consulted"
          : `${entry.decision.cache} — a hit and a miss produce the same verdict, trace and fields`}
      </span>
    </section>
  );
}
