/**
 * What the replay section of the Diff view shows, as a pure function of the replay session's state (ADR-QD-247,
 * BEH-QD-1013, DVPOL-04).
 *
 * `replayView` turns an `ImpactReplayState` and the panel's view state (which disclosures are open) into one layout
 * the panel paints: the plan or the progress, the calibration line, the summary, the scope block and the flips. It
 * decides what to show and nothing else: the replay is the model's, every sentence is `impactReplayText`'s or
 * `dockText.replay`'s, and no policy is walked here beyond `inspect` zipping a policy with the trace a row names
 * (INV-QD-478). It imports neither React nor Effect UI.
 *
 * **The scope is part of every result** (T-125-80). A layout built for an empty, a cancelled, a failed or a zero
 * result carries the scope block as a done one does, so a flip, or the absence of one, never reads as a claim about
 * decisions the replay did not run: the share it replayed, the records the viewer lost, the other revisions, what the
 * timeline keeps, and every record it could not replay with its reason.
 */
import * as Match from "effect/Match";
import type { Policy } from "@qadi/core";
import { dockText, impactReplayText, inspect } from "@qadi/devtools";
import type {
  DiffVerdict,
  ImpactReplayPlan,
  ImpactReplayReport,
  ImpactReplayState,
  ReplayScope,
  TimelineDecision,
} from "@qadi/devtools";
import { Explanation } from "./ChangesSession.ts";
import type { ColumnView } from "./DiffView.ts";
import { pageTime } from "./PageSession.ts";
import { resourceText } from "./Words.ts";

/** Which disclosures are open: the panel's own state, which runs nothing. */
export interface ReplayViewState {
  /** Unreplayable reasons (by tag) and the failed line (`"Failed"`) whose evaluation ids are listed. */
  readonly reasons: ReadonlyArray<string>;
  /** Flips (by evaluation id) whose two explanations are open. */
  readonly explanations: ReadonlyArray<string>;
}

export const noReplayViewState: ReplayViewState = { reasons: [], explanations: [] };

/** What the view reads beyond the state: the draft the explorer holds, which a flip's draft column is read against. */
export interface ReplayContext {
  readonly draft: Policy | undefined;
}

/** The run row: the button, the stop while a run is in flight, and the progress or the reason a run ended as it did. */
export interface ReplayRunView {
  readonly run: { readonly text: string; readonly disabled: boolean };
  readonly stop: string | undefined;
  readonly status: { readonly text: string; readonly warn: boolean } | undefined;
}

/** One muted line of the scope block. */
export interface ScopeLine {
  readonly id: string;
  readonly text: string;
  readonly warn: boolean;
}

/** A line that opens to the evaluation ids it counts. */
export interface IdsDisclosure {
  readonly key: string;
  readonly label: string;
  readonly warn: boolean;
  readonly open: boolean;
  /** The ids, listed only while the disclosure is open. */
  readonly ids: ReadonlyArray<string>;
}

/** The scope block: what the replay covered and what it could not replay. */
export interface ScopeView {
  readonly heading: string;
  readonly lines: ReadonlyArray<ScopeLine>;
  readonly unreplayable: { readonly lead: string; readonly reasons: ReadonlyArray<IdsDisclosure> } | undefined;
  readonly failed: IdsDisclosure | undefined;
}

/** `Show both explanations`, and the two columns it opens. */
export interface FlipDisclosure {
  readonly button: string;
  readonly open: boolean;
  readonly columns: readonly [ColumnView, ColumnView] | undefined;
}

/** One changed decision. */
export interface FlipView {
  readonly key: string;
  readonly question: string;
  readonly before: DiffVerdict;
  readonly after: DiffVerdict;
  readonly kind: string;
  readonly evaluation: string;
  readonly explanations: FlipDisclosure;
}

/** The changed decisions and the line saying how many more were left out. */
export interface FlipsView {
  readonly rows: ReadonlyArray<FlipView>;
  readonly omitted: string | undefined;
}

/** The whole section. */
export interface ReplayLayout {
  readonly heading: string;
  /** Said before the run and never after. */
  readonly plan: string | undefined;
  /** The line of a replay with no decision of the base to run. */
  readonly nothing: string | undefined;
  readonly run: ReplayRunView | undefined;
  readonly calibration: string | undefined;
  readonly summary: string | undefined;
  readonly scope: ScopeView | undefined;
  readonly flips: FlipsView | undefined;
}

type Changed = ImpactReplayReport["flips"][number];

/** `HH:MM:SS` in the page's zone: the record's own clock, read as the page reads its own. */
const clockOf = (millis: number): string => pageTime(millis).slice(0, 8);

const hasDrops = (scope: ReplayScope): boolean => !(scope.drops._tag === "Exact" && scope.drops.count === 0);

const idsDisclosure = (key: string, label: string, warn: boolean, ids: ReadonlyArray<string>, view: ReplayViewState): IdsDisclosure => {
  const open = view.reasons.includes(key);
  return { key, label, warn, open, ids: open ? ids : [] };
};

/** The lines under `what this covers`, after the replayed lines. */
const tailLines = (scope: ReplayScope, plan: ImpactReplayPlan): ReadonlyArray<ScopeLine> => {
  const other = impactReplayText.scope.otherRevisions(plan.otherRevisions, plan.name);
  return [
    { id: "drops", text: impactReplayText.scope.drops(scope.drops), warn: hasDrops(scope) },
    ...(other === undefined ? [] : [{ id: "other-revisions", text: other, warn: false }]),
    { id: "retention", text: impactReplayText.scope.retention(scope.retained), warn: false },
  ];
};

/** The scope of a state with no report: one windowless replayed line. */
const partialScope = (plan: ImpactReplayPlan, scope: ReplayScope, replayed: number): ScopeView => ({
  heading: impactReplayText.scopeHeading,
  lines: [
    {
      id: "replayed",
      text: impactReplayText.scope.replayed({ replayed, of: plan.records, name: plan.name, hash: plan.hash }),
      warn: false,
    },
    ...tailLines(scope, plan),
  ],
  unreplayable: undefined,
  failed: undefined,
});

/** The scope of a report: the one replayed line, then the rest, then what could not be replayed. */
const reportScope = (report: ImpactReplayReport, scope: ReplayScope, view: ReplayViewState): ScopeView => {
  const { plan } = report;
  const rows =
    report.byEnvironment.length === 0
      ? [{ environment: "", of: plan.records, replayed: report.calibrated, first: undefined, last: undefined }]
      : report.byEnvironment;
  // One `Replayed` line, whatever the number of environments: the windows are each environment's own clock.
  const windows = rows.flatMap(({ environment, replayed: done, first, last }) =>
    done > 0 && first !== undefined && last !== undefined ? [{ first: clockOf(first), last: clockOf(last), environment }] : [],
  );
  const replayed: ReadonlyArray<ScopeLine> = [
    {
      id: "replayed",
      text: impactReplayText.scope.replayed({
        replayed: rows.reduce((sum, row) => sum + row.replayed, 0),
        of: rows.reduce((sum, row) => sum + row.of, 0),
        name: plan.name,
        hash: plan.hash,
        windows,
      }),
      warn: false,
    },
  ];
  const unreplayed = report.unreplayable.reduce((sum, { evaluationIds }) => sum + evaluationIds.length, 0);
  return {
    heading: impactReplayText.scopeHeading,
    lines: [...replayed, ...tailLines(scope, plan)],
    unreplayable:
      unreplayed === 0
        ? undefined
        : {
            lead: impactReplayText.scope.unreplayable(unreplayed),
            reasons: report.unreplayable.map(({ reason, evaluationIds }) =>
              idsDisclosure(reason, impactReplayText.scope.reason(reason, evaluationIds.length), false, evaluationIds, view),
            ),
          },
    failed:
      report.failed.length === 0
        ? undefined
        : idsDisclosure("Failed", impactReplayText.scope.failed(report.failed.length), true, report.failed, view),
  };
};

const questionOf = (flip: Changed, entry: TimelineDecision | undefined): string => {
  const record = entry?.decision;
  return impactReplayText.flip.question({
    subject: record?.subjectId ?? flip.before.decision.subjectId,
    action: record?.action ?? dockText.views.rows.noAction,
    resource: record?.resource === undefined ? dockText.views.rows.noResource : resourceText(record.resource),
  });
};

const flipView = (flip: Changed, entry: TimelineDecision | undefined, view: ReplayViewState, context: ReplayContext): FlipView => {
  const open = view.explanations.includes(flip.evaluationId);
  const change = impactReplayText.flip.change(flip);
  return {
    key: flip.evaluationId,
    question: questionOf(flip, entry),
    before: change.before,
    after: change.after,
    kind: change.kind,
    evaluation: impactReplayText.flip.evaluation(flip.evaluationId),
    explanations: {
      button: dockText.replay.explanations(open),
      open,
      columns:
        open && entry !== undefined && context.draft !== undefined
          ? [
              {
                heading: dockText.replay.recorded,
                explanation: Explanation.Tree({ node: inspect(entry.decision.policy, flip.before.decision.trace) }),
              },
              {
                heading: dockText.replay.draft,
                explanation: Explanation.Tree({ node: inspect(context.draft, flip.after.decision.trace) }),
              },
            ]
          : undefined,
    },
  };
};

const flipsOf = (report: ImpactReplayReport, view: ReplayViewState, context: ReplayContext): FlipsView | undefined => {
  if (report.flips.length === 0) return undefined;
  const entries = new Map(report.plan.entries.map((entry) => [entry.evaluationId, entry] as const));
  return {
    rows: report.flips.map((flip) => flipView(flip, entries.get(flip.evaluationId), view, context)),
    omitted: report.omittedFlips === 0 ? undefined : impactReplayText.flip.omitted(report.omittedFlips),
  };
};

const nothing = (): ReplayLayout => ({
  heading: impactReplayText.heading,
  plan: undefined,
  nothing: undefined,
  run: undefined,
  calibration: undefined,
  summary: undefined,
  scope: undefined,
  flips: undefined,
});

const runButton = (disabled: boolean): ReplayRunView["run"] => ({ text: dockText.replay.run, disabled });

const planWords = (plan: ImpactReplayPlan) => ({
  name: plan.name,
  hash: plan.hash,
  records: plan.records,
  maxEvaluations: plan.maxEvaluations,
});

/** What the replay section shows for `state`, `view` saying which disclosures are open; `undefined` when there is no replay to show. */
export const replayView = (state: ImpactReplayState, view: ReplayViewState, context: ReplayContext = { draft: undefined }): ReplayLayout | undefined =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Unavailable: () => undefined,
      Empty: ({ plan, scope }) => ({
        ...nothing(),
        nothing: impactReplayText.nothingToReplay(plan),
        scope: partialScope(plan, scope, 0),
      }),
      Planned: ({ plan }) => ({
        ...nothing(),
        plan: impactReplayText.plan(planWords(plan)),
        run: { run: runButton(false), stop: undefined, status: undefined },
      }),
      Calibrating: ({ done, total }) => ({
        ...nothing(),
        run: {
          run: runButton(true),
          stop: dockText.replay.stop,
          status: { text: impactReplayText.calibrating(done, total), warn: false },
        },
      }),
      Replaying: ({ plan, calibrated, done }) => ({
        ...nothing(),
        run: {
          run: runButton(true),
          stop: dockText.replay.stop,
          status: { text: impactReplayText.replaying({ calibrated, of: plan.records, done }), warn: false },
        },
      }),
      Cancelled: ({ plan, scope, pass, done, total, partial }) => ({
        ...nothing(),
        run: {
          run: runButton(false),
          stop: undefined,
          status: { text: impactReplayText.cancelled(pass, done, total), warn: false },
        },
        calibration: partial.calibrated === undefined ? undefined : impactReplayText.calibration(partial.calibrated, plan.records),
        scope: partialScope(plan, scope, partial.replayed),
      }),
      Done: ({ report, scope }) => ({
        ...nothing(),
        run: { run: runButton(false), stop: undefined, status: undefined },
        calibration: impactReplayText.calibration(report.calibrated, report.plan.records),
        summary: impactReplayText.summary({ changed: report.changed, same: report.same, calibrated: report.calibrated }),
        scope: reportScope(report, scope, view),
        flips: flipsOf(report, view, context),
      }),
      RunFailed: ({ plan, scope, error }) => ({
        ...nothing(),
        run: {
          run: runButton(false),
          stop: undefined,
          status: { text: impactReplayText.runFailed(error), warn: true },
        },
        scope: partialScope(plan, scope, 0),
      }),
    }),
  );

/**
 * What the polite region says when a replay ends: the result of a finished one, the cancel sentence of a stopped one,
 * and the failure of one that could not finish; `undefined` for a state that is no end.
 */
export const replayAnnouncement: (state: ImpactReplayState) => string | undefined = Match.type<ImpactReplayState>().pipe(
  Match.tagsExhaustive({
    Unavailable: () => undefined,
    Empty: () => undefined,
    Planned: () => undefined,
    Calibrating: () => undefined,
    Replaying: () => undefined,
    Cancelled: () => impactReplayText.cancelledAnnouncement,
    Done: ({ report }) =>
      impactReplayText.finishedAnnouncement({ changed: report.changed, same: report.same, calibrated: report.calibrated }),
    RunFailed: ({ error }) => impactReplayText.runFailed(error),
  }),
);
