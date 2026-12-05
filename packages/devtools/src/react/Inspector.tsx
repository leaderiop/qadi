"use client";
/**
 * Screen 2 — the decision inspector.
 *
 * Four panels, and three of them exist to say something the row itself cannot:
 * *why* it was decided, *what* the caller may see, and *what they still owe*.
 *
 * Two states are rendered explicitly rather than as an empty panel, because an
 * empty panel reads as "nothing was required", which reads as "allowed":
 * a **failed** evaluation has no tree at all, and a **hydrated** decision may
 * carry a reduced one. Both say so in words.
 */
import type { FC, ReactNode } from "react";
import * as Match from "effect/Match";
import type { EvaluationError, Obligation } from "@qadi/core";
import {
  isTruncated,
  readOutcome,
  type InspectNode,
  type ObligationState,
  type RecordOutcome,
} from "../model/Inspect.ts";
import type { Selection } from "../model/Selection.ts";
import type { TimelineDecision, TimelineEntry, TimelineOrphan } from "../model/Timeline.ts";
import { FAILURE_IS_NOT_A_DENIAL, verdictOf, withheldSentence } from "../model/Verdict.ts";
import { button, colors, heading, muted, panel } from "./theme.ts";
import { FieldsPanel, ObligationList } from "./DecisionPanels.tsx";
import { PolicyTree } from "./PolicyTree.tsx";
import { EnvironmentTag, VerdictTag } from "./VerdictTag.tsx";

export interface InspectorProps {
  readonly selection: Selection;
  /**
   * Seeds the simulator from this row and switches to it.
   *
   * Optional, and **absent rather than inert** on a row that cannot be replayed:
   * a disabled button on an orphan invites a click that explains nothing, where
   * no button at all is answered by the panel beside it, which already says why
   * an orphan has nothing to explain.
   */
  readonly onReplay?: (entry: TimelineEntry) => void;
}

export const Inspector: FC<InspectorProps> = ({ selection, onReplay }) => {
  if (selection._tag === "NoSelection") {
    return (
      <p style={{ ...muted, padding: 16 }} data-testid="qadi-inspector-empty">
        Select a decision to inspect it.
      </p>
    );
  }

  if (selection._tag === "Evicted") {
    return (
      <p style={{ ...muted, padding: 16 }} data-testid="qadi-inspector-evicted">
        {/* Not a silent return to the placeholder: the row they were reading is
            gone, and a panel that empties itself without saying so reads as a
            bug in the tool rather than as a bounded buffer doing its job. */}
        That decision has scrolled out of the log — the buffer is bounded, and it
        was dropped to make room.
      </p>
    );
  }

  return (
    <Detail entry={selection.entry} {...(onReplay === undefined ? {} : { onReplay })} />
  );
};

const Detail: FC<{
  readonly entry: TimelineEntry;
  readonly onReplay?: (entry: TimelineEntry) => void;
}> = ({ entry, onReplay }) => (
  <div style={{ padding: 12 }} data-testid="qadi-inspector">
    <Header entry={entry} />
    {/* E8.2 — a decision row only. An orphan carries no policy, so there is
        nothing to replay and the action is absent rather than dead. */}
    {onReplay === undefined || entry._tag !== "TimelineDecision" ? null : (
      <button
        type="button"
        style={{ ...button(false), marginBottom: 10 }}
        data-testid="qadi-replay"
        onClick={() => onReplay(entry)}
      >
        replay in simulator
      </button>
    )}
    {entry._tag === "TimelineDecision" ? <DecisionPanels entry={entry} /> : <OrphanPanel entry={entry} />}
  </div>
);

const Header: FC<{ readonly entry: TimelineEntry }> = ({ entry }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
    <EnvironmentTag environment={entry.environment} />
    <VerdictTag verdict={verdictOf(entry)} />
    <span style={muted} data-testid="qadi-inspector-id">
      {entry.evaluationId}
    </span>
    <span style={muted}>qadi.evaluate</span>
  </div>
);

const OrphanPanel: FC<{ readonly entry: TimelineOrphan }> = ({ entry }) => {
  const { subjectId, action, resourceId } = entry.obligations;
  return (
    <section style={panel} data-testid="qadi-orphan">
      <div style={heading}>obligations</div>
      {/* Present only on a row written after the record named its question; an
          older row is anonymous, as every orphan used to be. */}
      {subjectId === undefined ? null : (
        <p style={{ ...muted, marginTop: 0 }} data-testid="qadi-orphan-question">
          for subject {subjectId}
          {action === undefined ? "" : `, action ${action}`}
          {resourceId === undefined ? "" : `, resource ${resourceId}`}
        </p>
      )}
      <p style={muted}>
        An obligation outcome arrived for this evaluation, but the decision it
        belongs to never did — so there is nothing to explain. It is kept because a
        duty that was refused turned someone&apos;s allow into an error.
      </p>
    </section>
  );
};

const DecisionPanels: FC<{ readonly entry: TimelineDecision }> = ({ entry }) => (
  <>
    {outcomePanels(readOutcome(entry.decision.policy, entry.decision.outcome, entry.obligations))}
    <CachePanel entry={entry} />
  </>
);

/**
 * The panels each outcome earns, in order.
 *
 * Only an allow has a field set or duties: `Deny` carries neither — a denial
 * permits nothing, so there is nothing for it to narrow and nothing it can
 * oblige — and a failure or a withheld record has no tree at all. A gate report is shown whatever
 * the outcome, because one that arrived is a fact.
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
        <section style={panel} data-testid="qadi-withheld">
          <div style={heading}>withheld</div>
          <p style={{ ...muted, marginTop: 0, marginBottom: 0 }}>{withheldSentence(kept)}</p>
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
 * The error panel, which replaces the requirement tree rather than sitting
 * beside it.
 *
 * There is no trace on a failed evaluation, so there is nothing to explain —
 * and rendering an empty tree here would be the inversion INV-QD-006 exists to
 * prevent.
 */
const FailurePanel: FC<{ readonly error: EvaluationError }> = ({ error }) => (
  <section style={{ ...panel, borderColor: colors.error }} data-testid="qadi-failure">
    <div style={{ ...heading, color: colors.error }}>error — no verdict was reached</div>
    <div data-testid="qadi-failure-tag">{error._tag}</div>
    <p style={{ ...muted, marginTop: 6, marginBottom: 0 }}>{FAILURE_IS_NOT_A_DENIAL}</p>
  </section>
);

const ExplanationPanel: FC<{ readonly tree: InspectNode }> = ({ tree }) => (
  <section style={panel} data-testid="qadi-explanation">
    <div style={heading}>explanation</div>
    {isTruncated(tree) ? (
      <p style={{ ...muted, marginTop: 0 }} data-testid="qadi-trace-undisclosed">
        {/* A trace cut off below its root (a hand-built or foreign one, or a replay
            baseline that was not disclosed) is a disclosure boundary rather than
            a defect, so the fix is to say so — never to fabricate a tree, and
            never to let the reader read "never resolved" as "short-circuited". */}
        Trace not disclosed below the root. This decision was hydrated from a
        payload that did not carry one.
      </p>
    ) : null}
    <PolicyTree node={tree} showStatus />
  </section>
);

/**
 * Duties, with the state marked **unobtainable per duty** rather than guessed.
 *
 * `ObligationHandler` receives one discharge (the question and the allow, so
 * every duty at once) and returns `void`, so the library observes that a set was
 * presented and that the handler succeeded or failed — never which individual
 * duty was met. Showing a per-duty tick would
 * be an invention.
 */
const ObligationsPanel: FC<{
  readonly duties: ReadonlyArray<Obligation>;
  readonly obligation: ObligationState;
}> = ({ duties, obligation }) => {
  const line = obligationLine(obligation);
  if (line === undefined) return null;

  return (
    <section style={panel} data-testid="qadi-obligations">
      <div style={heading}>obligations</div>
      <ObligationList duties={duties} />
      <p style={{ ...muted, marginBottom: 0, marginTop: 6 }} data-testid="qadi-obligation-state">
        {line}
      </p>
    </section>
  );
};

/** The Inspector's sentence for each obligation state; none owed has no panel to put one in. */
const obligationLine: (self: ObligationState) => string | undefined = Match.type<ObligationState>().pipe(
  Match.tagsExhaustive({
    NoneOwed: () => undefined,
    Unreported: () =>
      "Outcome not yet reported. An undischarged binding duty turns this allow into a refusal at the enforcement boundary.",
    Reported: ({ outcome }) =>
      `Gate outcome: ${outcome}. Per-duty state is not observable — a handler receives the whole set and reports once.`,
  }),
);

/**
 * Absent and `"miss"` are different facts and are worded differently.
 *
 * Absent means no cache was consulted at all; `"miss"` means one was asked and
 * did not have it.
 */
const CachePanel: FC<{ readonly entry: TimelineDecision }> = ({ entry }) => (
  <section style={panel} data-testid="qadi-cache">
    <div style={heading}>cache</div>
    <span data-testid="qadi-cache-state">
      {/* Worded without the phrase "as a miss": `scripts/check-house-style.mjs`
          matches `as` textually and reads it inside a template literal, so the
          sentence is phrased to avoid a false positive rather than the rule
          loosened to admit one. */}
      {entry.decision.cache === undefined
        ? "no cache was consulted"
        : `${entry.decision.cache} — a hit and a miss produce the same verdict, trace and fields`}
    </span>
  </section>
);
