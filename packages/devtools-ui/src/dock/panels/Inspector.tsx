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
 *
 * A sandbox lane entry is selected by its key like any other, and the timeline does not hold it, so the selection reads
 * `Evicted` and the lane is asked for the key (ADR-QD-248, INV-QD-480). It opens read-only, under the `SANDBOX` tag and its
 * origin line, with the views of the record alone: the replay, the pin, the page pause, `Why not` and `Test` take a decision into
 * a run or into evidence, and the lane stays out of both.
 */
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import { useMemo, useRef, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import type { EvaluationError, Obligation } from "@qadi/core";
import {
  ExportSource,
  FAILURE_IS_NOT_A_DENIAL,
  dockText,
  entryKey,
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
  SandboxLaneEntry,
  SandboxOrigin,
  Selection,
  TimelineDecision,
  TimelineEntry,
  TimelineOrphan,
} from "@qadi/devtools";
import { copyText } from "../../Clipboard.ts";
import type { CopyResult } from "../../Clipboard.ts";
import {
  IDS_SEPARATOR,
  SUB_VIEW_LABELS,
  SUB_VIEW_TABLIST_LABEL,
  TRACE_ID_TEST_ID,
  defaultLaneSubView,
  defaultSubView,
  headerLines,
  laneSubViews,
  originLineOf,
  subViewIds,
  subViewKey,
  subViewPanelId,
  subViewsOf,
} from "../../state/InspectorView.ts";
import type { SubView } from "../../state/InspectorView.ts";
import type { Joins } from "../../joins/Joins.ts";
import { joinRead } from "../../state/CauseView.ts";
import { laneEntryOf } from "../../state/LaneView.ts";
import { pinEntryAnnouncement } from "../../state/PinsView.ts";
import { traceChipOf, traceCopySentence } from "../../state/TraceChip.ts";
import type { TraceChipView } from "../../state/TraceChip.ts";
import { NOT_RECORDED, PAUSE_LABEL, PageControl, RESUME_LABEL, controlOf } from "../../state/PageSession.ts";
import type { PageSession } from "../../state/PageSession.ts";
import { entryVerdictWord } from "../../state/TestExportSession.ts";
import type { TestExportSession } from "../../state/TestExportSession.ts";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "../Store.ts";
import { FieldsPanel, ObligationList } from "./DecisionPanels.tsx";
import { PolicyTree } from "./PolicyTree.tsx";
import { RawJsonPanel } from "./RawJsonPanel.tsx";
import { TestExportPanel } from "./TestExportPanel.tsx";
import { TracePanel } from "./TracePanel.tsx";
import { WhyNotPanel } from "./WhyNotPanel.tsx";
import { EnvironmentTag, VerdictTag } from "./VerdictTag.tsx";

const TONE_CLASS: Readonly<Record<NonNullable<TraceChipView["result"]>["tone"], string>> = { muted: "qd-muted", warn: "qd-ink--error" };

/** What the Inspector is drawn from. */
export interface InspectorProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the sub-view tabs and their panel derive their ids from. */
  readonly idBase: string;
  /** Says an action's result in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** Asks the shell to focus the dock's tabpanel once the tab it switched to is drawn. */
  readonly focusPanel: () => void;
  /** The page's pause, for an Effect UI host with time travel; absent for every other host, which shows no control. */
  readonly page?: PageSession | undefined;
  /** Runs the `Test` sub-view's export. */
  readonly exporter: TestExportSession;
  /** What the dock may join; the `caused by` line exists only where it holds a join and the model an index (BEH-QD-1074). */
  readonly joins: Joins;
}

/**
 * The Inspector's tab: the selected decision, or the sentence that says why there is none.
 *
 * `replay in simulator` is absent rather than inert on a row that cannot be replayed: a disabled button on
 * an orphan invites a click that explains nothing, where no button at all is answered by the panel beside it.
 */
export function Inspector({ model, idBase, announce, focusPanel, page, exporter, joins }: InspectorProps): ReactElement {
  const { selection } = useStore(model.dock);
  const lane = useStore(model.sandboxLane);
  return (
    <Selected
      model={model}
      selection={selection}
      lane={lane}
      idBase={idBase}
      announce={announce}
      onReplay={(entry) => model.dock.replay(entry)}
      focusPanel={focusPanel}
      page={page}
      exporter={exporter}
      joins={joins}
    />
  );
}

function Selected(props: {
  readonly model: DockModel;
  readonly selection: Selection;
  readonly lane: ReadonlyArray<SandboxLaneEntry>;
  readonly idBase: string;
  readonly announce: (text: string) => void;
  readonly onReplay: (entry: TimelineEntry) => void;
  readonly focusPanel: () => void;
  readonly page: PageSession | undefined;
  readonly exporter: TestExportSession;
  readonly joins: Joins;
}): ReactElement {
  const { model, selection, lane, idBase, announce, onReplay, focusPanel, page, exporter, joins } = props;
  if (selection._tag === "NoSelection") {
    return (
      <p className="qd-muted qd-inspector-note" data-testid="qadi-inspector-empty">
        Select a decision to inspect it.
      </p>
    );
  }
  const held = selection._tag === "Evicted" ? laneEntryOf(lane, selection.key) : undefined;
  if (held !== undefined) {
    return (
      <Detail
        key={entryKey(held.entry)}
        model={model}
        entry={held.entry}
        origin={held.origin}
        idBase={idBase}
        announce={announce}
        onReplay={onReplay}
        focusPanel={focusPanel}
        page={page}
        exporter={exporter}
        joins={joins}
      />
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
  // Keyed by the entry, so a new selection opens on its default sub-view and clears the last one's copy result.
  return (
    <Detail
      key={entryKey(selection.entry)}
      model={model}
      entry={selection.entry}
      origin={undefined}
      idBase={idBase}
      announce={announce}
      onReplay={onReplay}
      focusPanel={focusPanel}
      page={page}
      exporter={exporter}
      joins={joins}
    />
  );
}

function Detail(props: {
  readonly model: DockModel;
  readonly entry: TimelineEntry;
  /** Where a sandbox lane entry was decided; `undefined` for a page entry. */
  readonly origin: SandboxOrigin | undefined;
  readonly idBase: string;
  readonly announce: (text: string) => void;
  readonly onReplay: (entry: TimelineEntry) => void;
  readonly focusPanel: () => void;
  readonly page: PageSession | undefined;
  readonly exporter: TestExportSession;
  readonly joins: Joins;
}): ReactElement {
  const { model, entry, origin, idBase, announce, onReplay, focusPanel, page, exporter, joins } = props;
  // Subscribed, so the caused-by line follows the index as the Log's cells do.
  const commands = useStore(model.commands);
  // A lane entry was decided in the sandbox, never by a page Command, so it is never joined (INV-QD-502).
  const lines = headerLines(entry, origin === undefined ? joinRead(joins, commands) : undefined);
  const first = (): SubView => (origin === undefined ? defaultSubView(entry) : defaultLaneSubView());
  const [chosen, setChosen] = useState<SubView>(first);
  const available = useMemo(() => (origin === undefined ? subViewsOf(entry) : laneSubViews()), [entry, origin]);
  const current = available.includes(chosen) ? chosen : first();
  // What the Raw JSON view encodes: the entry, or the entry with where the sandbox decided it.
  const raw = useMemo(() => (origin === undefined ? entry : { entry, origin }), [entry, origin]);
  const originLine = origin === undefined ? undefined : originLineOf(origin);
  const tabRefs = useRef(new Map<SubView, HTMLButtonElement>());
  // The chip's last copy result is local state: the entry's own `key` resets it when another is selected. A lane entry has no chip, as it has no cause.
  const [traceCopy, setTraceCopy] = useState<CopyResult | undefined>(undefined);
  const traceNode = useRef<HTMLElement>(null);
  const chip = origin === undefined ? traceChipOf(joins, entry, traceCopy) : undefined;
  return (
    <div className="qd-inspector" data-testid="qadi-inspector">
      <div className="qd-insp-header">
        <EnvironmentTag environment={entry.environment} />
        <VerdictTag verdict={verdictOf(entry)} />
        {lines.policy !== undefined && (
          <span className="qd-muted" data-testid="qadi-inspector-policy">
            {lines.policy}
          </span>
        )}
      </div>
      <p className="qd-muted qd-insp-ids" data-testid="qadi-inspector-ids">
        {lines.ids.map((part, at) => (
          <span key={part.label}>
            {at === 0 ? "" : IDS_SEPARATOR}
            {part.label}{" "}
            {chip !== undefined && part.testId === TRACE_ID_TEST_ID ? (
              <code ref={traceNode} tabIndex={-1} data-testid={part.testId}>
                {part.value}
              </code>
            ) : (
              <span data-testid={part.testId}>{part.value}</span>
            )}
          </span>
        ))}
      </p>
      {lines.cause !== undefined && (
        <p className="qd-muted qd-insp-cause" data-testid="qadi-inspector-cause">
          {lines.cause.map((segment, at) => (segment.code ? <code key={at}>{segment.text}</code> : <span key={at}>{segment.text}</span>))}
        </p>
      )}
      {chip !== undefined && <TraceChipRow chip={chip} idBase={idBase} traceNode={traceNode} announce={announce} onCopied={setTraceCopy} />}
      {originLine !== undefined && (
        <p className="qd-muted qd-insp-origin" data-testid="qadi-inspector-origin">
          <span className="qd-tag qd-tag--muted">{originLine.tag}</span> {originLine.text}
        </p>
      )}
      {lines.erased !== undefined && (
        <p className="qd-muted qd-insp-erased" data-testid="qadi-inspector-erased">
          {lines.erased}
        </p>
      )}
      {/* A decision row only: an orphan carries no policy, so there is nothing to replay or to pin and both actions are absent rather than dead. */}
      {origin === undefined && entry._tag === "TimelineDecision" && (
        <div className="qd-sim-row">
          <button className="qd-button" type="button" data-testid="qadi-replay" onClick={() => onReplay(entry)}>
            replay in simulator
          </button>
          <button
            className="qd-button"
            type="button"
            data-testid="qadi-pin-entry"
            onClick={() => {
              const said = pinEntryAnnouncement(entry, model.pins.pinEntry(entry));
              if (said !== undefined) announce(said);
            }}
          >
            {dockText.pins.pinQuestion}
          </button>
        </div>
      )}
      {origin === undefined && page !== undefined && <PagePauseControl page={page} entry={entry} announce={announce} />}
      <div className="qd-subtabs" role="tablist" aria-label={SUB_VIEW_TABLIST_LABEL}>
        {available.map((view) => (
          <button
            key={view}
            ref={(node) => {
              if (node === null) tabRefs.current.delete(view);
              else tabRefs.current.set(view, node);
            }}
            className="qd-tab"
            type="button"
            role="tab"
            id={subViewIds(idBase, view)}
            aria-selected={current === view}
            aria-controls={subViewPanelId(idBase)}
            tabIndex={current === view ? 0 : -1}
            onClick={() => setChosen(view)}
            onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
            onKeyDown={(event) => {
              const next = subViewKey(event.key, view, available);
              if (next === undefined) return;
              event.preventDefault();
              setChosen(next);
              tabRefs.current.get(next)?.focus();
            }}
          >
            {SUB_VIEW_LABELS[view]}
          </button>
        ))}
      </div>
      <div className="qd-subpanel" role="tabpanel" id={subViewPanelId(idBase)} aria-labelledby={subViewIds(idBase, current)} tabIndex={0}>
        {current === "whyNot" ? (
          <WhyNotPanel
            model={model}
            idBase={idBase}
            announce={announce}
            onOpenSimulator={() => {
              onReplay(entry);
              focusPanel();
            }}
          />
        ) : current === "rawJson" ? (
          <RawJsonPanel entry={raw} announce={announce} />
        ) : current === "test" ? (
          <EntryExport entry={entry} exporter={exporter} announce={announce} />
        ) : current === "trace" ? (
          <TracePanel model={model} entry={entry} />
        ) : entry._tag === "TimelineDecision" ? (
          <DecisionPanels entry={entry} />
        ) : (
          <OrphanPanel entry={entry} />
        )}
      </div>
    </div>
  );
}

/**
 * The chip beside the ids line: the action that copies the trace id, its description, the last copy's result and, after one that
 * did not copy, the button that selects the id for the reader to copy by hand. The ids line keeps its own text, so the action and
 * its words sit in this row, below the ids and the cause lines, and not inside it. Copying runs `Clipboard.ts` from the click handler only.
 */
function TraceChipRow(props: {
  readonly chip: TraceChipView;
  readonly idBase: string;
  readonly traceNode: RefObject<HTMLElement | null>;
  readonly announce: (text: string) => void;
  readonly onCopied: (result: CopyResult) => void;
}): ReactElement {
  const { chip, idBase, traceNode, announce, onCopied } = props;
  const described = `${idBase}-trace-description`;
  const copy = (): void => {
    Effect.runFork(
      Effect.tap(copyText(chip.traceId), (outcome) =>
        Effect.sync(() => {
          onCopied(outcome);
          announce(traceCopySentence(outcome));
        }),
      ),
    );
  };
  const select = (): void => {
    const node = traceNode.current;
    if (node === null) return;
    globalThis.getSelection()?.selectAllChildren(node);
    focusWithRing(node);
  };
  return (
    <div className="qd-insp-trace" data-testid="qadi-inspector-trace-chip">
      <button className="qd-button" type="button" data-testid="qadi-trace-copy" aria-describedby={described} title={chip.description} onClick={copy}>
        {chip.action}
      </button>
      <span className="qd-visually-hidden" id={described}>
        {chip.description}
      </span>
      {chip.fallback !== undefined && (
        <button className="qd-button" type="button" data-testid="qadi-trace-select" onClick={select}>
          {chip.fallback}
        </button>
      )}
      {chip.result !== undefined && (
        <span className={TONE_CLASS[chip.result.tone]} data-testid="qadi-trace-result">
          {chip.result.sentence}
        </span>
      )}
    </div>
  );
}

/** The `Test` sub-view: the export of this entry, held by its identity so a re-render asks for it once. */
function EntryExport(props: { readonly entry: TimelineEntry; readonly exporter: TestExportSession; readonly announce: (text: string) => void }): ReactElement {
  const { entry, exporter, announce } = props;
  const source = useMemo(() => ExportSource.Decision({ entry }), [entry]);
  return <TestExportPanel session={exporter} source={source} verdict={entryVerdictWord(entry)} announce={announce} />;
}

/**
 * The actions row's page control: `Pause page here` for a row whose page state was recorded, `Resume page` on the row
 * the page is paused at, and the sentence that says why there is no button for a row that was not recorded.
 */
function PagePauseControl(props: { readonly page: PageSession; readonly entry: TimelineEntry; readonly announce: (text: string) => void }): ReactElement {
  const { page, entry, announce } = props;
  const key = entryKey(entry);
  const control = controlOf(useStore(page.state), useStore(page.stamps), key);
  return PageControl.$match(control, {
    Pause: ({ busy, failure }) => (
      <div className="qd-insp-page">
        <button
          className="qd-button"
          type="button"
          data-testid="qadi-page-pause"
          aria-disabled={busy ? true : undefined}
          onClick={() => page.pause(key, announce)}
        >
          {PAUSE_LABEL}
        </button>
        {failure !== undefined && (
          <p className="qd-muted qd-insp-note" data-testid="qadi-page-failure">
            {failure}
          </p>
        )}
      </div>
    ),
    Resume: () => (
      <div className="qd-insp-page">
        <button className="qd-button" type="button" data-testid="qadi-page-resume" onClick={() => page.resume(announce)}>
          {RESUME_LABEL}
        </button>
      </div>
    ),
    NotRecorded: () => (
      <p className="qd-muted qd-insp-note" data-testid="qadi-page-unrecorded">
        {NOT_RECORDED}
      </p>
    ),
  });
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
