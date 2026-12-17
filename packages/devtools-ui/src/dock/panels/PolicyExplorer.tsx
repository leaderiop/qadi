/**
 * The Policies tab: what a rule *says*, with no subject and no evaluation anywhere in it (ADR-QD-242,
 * DVISL-05).
 *
 * That is the whole distinction from the Inspector, and it is enforced rather than remembered: the tree is
 * given `showStatus={false}`, so no node here can carry a verdict (INV-QD-041). `inspect(policy, undefined)`
 * marks every node `NeverResolved`, which in the Inspector truthfully reads *this branch was short-circuited*
 * and here would say a policy was skipped when it was simply never run.
 *
 * It renders the model's explorer session and decides nothing: which policy is shown, what a preview is and
 * what the JSON pane describes are the session's. Every word is the former `DevtoolsDock`'s, kept, and every string reaches the DOM as
 * a text node.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactElement, RefObject } from "react";
import type { Policy } from "@qadi/core";
import { coverageText, dockText, inspect } from "@qadi/devtools";
import type { DockModel, ExplorerSession, ExplorerSnapshot } from "@qadi/devtools";
import { canReset, coverageOverlay, coverageRow } from "../../state/CoverageView.ts";
import type { CoverageRowView } from "../../state/CoverageView.ts";
import type { RunAnnouncements } from "../../state/RunAnnouncements.ts";
import { decisionCountText, railRevisions } from "../../state/Words.ts";
import { focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";
import { DiffPanel } from "./DiffPanel.tsx";
import { PolicyTree } from "./PolicyTree.tsx";

/** What the explorer is drawn from. */
export interface PolicyExplorerProps {
  /** Owned by the dock, so what this shows survives leaving the tab (INV-QD-107): the model holds the explorer and the diff session. */
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of this tab's elements derive from. */
  readonly idBase: string;
  /** Says a coverage reset in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** What a diff or replay run owes a screen reader, which the mount holds so a run outlives this panel. */
  readonly runs: RunAnnouncements;
  /** Asks the shell to focus the dock's tabpanel once the commit that changes it is drawn. */
  readonly focusPanel: () => void;
}

type Showing = Extract<ExplorerSnapshot, { readonly _tag: "Showing" }>;

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

/**
 * The toolbar's three groups, each `nowrap`, so a reason is never separated from the control it explains: the
 * `Policy view` segment with the `Diff` reason beside it, then the kept `simplify` and `apply` controls and their
 * sentence, the one flexible item. The coverage group sits between them, in the Tree view only, and holds the
 * `Coverage` toggle alone: its source and reset are in the coverage row under the toolbar, so no control is parted
 * from its reason (UI-SPEC, Policies tab).
 */
function Toolbar(props: {
  readonly snapshot: Showing;
  readonly session: ExplorerSession;
  readonly idBase: string;
  readonly coverageOn: boolean;
  readonly onCoverage: () => void;
}): ReactElement {
  const { snapshot, session, idBase, coverageOn, onCoverage } = props;
  const { simplification, view, diffAvailable } = snapshot;
  const reasonId = `${idBase}-diff-reason`;
  const remedyId = `${idBase}-diff-remedy`;
  const effect = simplification.changes
    ? dockText.panels.explorer.simplifies
    : // `simplify` rewrites two ways, single-child collapse and same-tag flattening; it does NOT eliminate double negation.
      dockText.panels.explorer.simplest;
  return (
    <div className="qd-explorer-toolbar">
      <div className="qd-explorer-group qd-explorer-views">
        <span className="qd-segment" role="group" aria-label={dockText.diff.policyView}>
          <button className={on(view === "Tree")} type="button" aria-pressed={view === "Tree"} onClick={() => session.setView("Tree")}>
            {dockText.diff.tree}
          </button>
          <button className={on(view === "Json")} type="button" aria-pressed={view === "Json"} onClick={() => session.setView("Json")}>
            {dockText.diff.json}
          </button>
          {/* Unavailable stays focusable and says why, rather than vanishing: the reason is described, visible and beside it,
              and carried once, so no `title` repeats it (BEH-QD-1077). The remedy rides in the same description (P-IN-05). */}
          <button
            className={on(view === "Diff")}
            type="button"
            aria-pressed={view === "Diff"}
            aria-disabled={diffAvailable ? undefined : true}
            aria-describedby={diffAvailable ? undefined : `${reasonId} ${remedyId}`}
            data-testid="qadi-view-diff"
            onClick={() => {
              if (diffAvailable) session.setView("Diff");
            }}
          >
            {dockText.diff.diff}
          </button>
        </span>
        {diffAvailable ? null : (
          <>
            <span className="qd-muted qd-explorer-reason" id={reasonId} data-testid="qadi-diff-reason">
              {dockText.diff.unavailable.visible}
            </span>
            {/* How to make Diff available: read as the button's description after the reason, never drawn, so the reason stays one short line. */}
            <span className="qd-visually-hidden" id={remedyId} aria-hidden="true">
              {dockText.diff.unavailable.remedy}
            </span>
          </>
        )}
      </div>

      {view === "Tree" ? (
        <div className="qd-explorer-group qd-explorer-coverage">
          <button className={on(coverageOn)} type="button" aria-pressed={coverageOn} data-testid="qadi-coverage-toggle" onClick={onCoverage}>
            {dockText.coverage.toggle}
          </button>
        </div>
      ) : null}

      <div className="qd-explorer-group qd-explorer-simplify">
        {/* Never automatic (ADR-QD-030), and never applied without being shown first: simplification rewrites the tree a reviewer is reading. */}
        <button
          className={on(simplification.previewing)}
          type="button"
          data-testid="qadi-simplify"
          onClick={() => session.setPreviewing(!simplification.previewing)}
        >
          {simplification.previewing ? dockText.explorer.cancel : dockText.explorer.simplify}
        </button>

        {simplification.previewing ? (
          <button className={on(false)} type="button" onClick={() => session.apply()}>
            {dockText.explorer.apply}
          </button>
        ) : null}

        <span className="qd-muted qd-explorer-sentence" data-testid="qadi-simplify-effect" title={effect}>
          {effect}
        </span>
      </div>
    </div>
  );
}

/**
 * The coverage row under the toolbar, present only while the toggle is on: the source, the reset with its inline
 * confirmation, the summary and the bound and drops lines. Every sentence is `coverageText`'s.
 */
function CoverageRow(props: {
  readonly row: CoverageRowView;
  readonly onSource: (source: "Recorded" | "Pins") => void;
  readonly onAsk: () => void;
  readonly onKeep: () => void;
  readonly onConfirm: () => void;
  readonly resetRef: RefObject<HTMLButtonElement | null>;
  readonly keepRef: RefObject<HTMLButtonElement | null>;
}): ReactElement {
  const { row, onSource, onAsk, onKeep, onConfirm, resetRef, keepRef } = props;
  const { reset } = row;
  return (
    <div data-testid="qadi-coverage">
      <div className="qd-coverage-row">
        <span className="qd-segment" role="group" aria-label={row.sourceLabel}>
          {row.sources.map(({ source, text, pressed }) => (
            <button key={source} className={on(pressed)} type="button" aria-pressed={pressed} onClick={() => onSource(source)}>
              {text}
            </button>
          ))}
        </span>
        {reset === undefined ? null : reset.confirming ? (
          <>
            <span className="qd-coverage-summary" data-testid="qadi-coverage-confirm">
              {reset.sentence}
            </span>
            <span className="qd-explorer-group">
              <button className="qd-button qd-button--destructive" type="button" onClick={onConfirm}>
                {reset.confirm}
              </button>
              <button className={on(false)} type="button" ref={keepRef} onClick={onKeep}>
                {reset.keep}
              </button>
            </span>
          </>
        ) : (
          <button className={on(false)} type="button" ref={resetRef} onClick={onAsk}>
            {reset.text}
          </button>
        )}
        {reset?.confirming === true ? null : (
          <span className="qd-muted qd-coverage-summary" data-testid="qadi-coverage-summary">
            {row.summary}
          </span>
        )}
      </div>
      {row.lines.map((line) => (
        <div
          key={line.id}
          className={line.warn ? "qd-ink--error qd-coverage-line" : "qd-muted qd-coverage-line"}
          data-testid={`qadi-coverage-${line.id}`}
        >
          {line.text}
        </div>
      ))}
    </div>
  );
}

function DepthLine({ depth }: { readonly depth: Showing["depth"] }): ReactElement {
  return (
    <div className="qd-muted qd-explorer-line" data-testid="qadi-policy-depth">
      {dockText.panels.explorer.depth(depth.depth, depth.bound)}
      {depth.overBound ? (
        <span className="qd-ink--error qd-explorer-over" data-testid="qadi-depth-over">
          {dockText.panels.explorer.overBound}
        </span>
      ) : null}
    </div>
  );
}

/**
 * The real codec, not `JSON.stringify`: `toJson` is the encoder a persisted policy round-trips through, so
 * what this shows is what a caller would store. Both run in the session, which also decides when an unloaded
 * edit and a refusal are still describing the text in the box.
 */
function JsonView({ snapshot, session }: { readonly snapshot: Showing; readonly session: ExplorerSession }): ReactElement {
  return (
    <div>
      <textarea
        className="qd-input qd-explorer-json"
        aria-label={dockText.panels.explorer.jsonName}
        data-testid="qadi-policy-json"
        value={snapshot.json.text}
        onChange={(event) => session.editJson(event.target.value)}
        // Chromium reveals only a textbox's caret on focus; the whole box comes into the explorer's view (R2).
        onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
      />
      <div className="qd-explorer-toolbar">
        <button className={on(false)} type="button" onClick={() => session.load()} data-testid="qadi-policy-load">
          {dockText.explorer.load}
        </button>
        {snapshot.json.refusal === undefined ? null : (
          <span className="qd-ink--error" data-testid="qadi-policy-json-error">
            {snapshot.json.refusal}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Where focus goes when the Diff view leaves while a control inside it had it: the view returns to Tree on its own
 * when the draft is dropped, and the focused control goes with it (124's rule: the tabpanel).
 */
function useFocusLeavingDiff(view: Showing["view"] | undefined, focusPanel: () => void): RefObject<HTMLDivElement | null> {
  const root = useRef<HTMLDivElement | null>(null);
  const previous = useRef(view);
  useLayoutEffect(() => {
    const was = previous.current;
    previous.current = view;
    if (was !== "Diff" || view === "Diff") return;
    const scope = root.current?.getRootNode();
    const inDock = scope !== undefined && "activeElement" in scope ? scope.activeElement : null;
    const page = root.current?.ownerDocument;
    const outside = page?.activeElement ?? null;
    // Focus was removed with a Diff control: the dock's root holds none and the document fell back to its body (or
    // still names the dock's own host). Focus the host page holds elsewhere, in a form the view left without any user
    // action, is not the dock's to take.
    const lost = inDock === null && (outside === null || outside === page?.body || (scope instanceof ShadowRoot && outside === scope.host));
    if (lost || (inDock instanceof HTMLElement && !inDock.isConnected)) focusPanel();
  });
  return root;
}

/** What the tree is drawn from, and the row's inputs, kept apart from the render so the coverage hooks stay unconditional. */
const treeOf = (snapshot: ExplorerSnapshot): Policy | undefined => (snapshot._tag === "Showing" ? snapshot.tree : undefined);

/** The policy rail and the shown policy, or the sentence that says where policies come from. */
export function PolicyExplorer({ model, idBase, announce, focusPanel, runs }: PolicyExplorerProps): ReactElement {
  const session = model.explorer;
  const snapshot = useStore(session);
  const coverage = useStore(model.coverage);
  const root = useFocusLeavingDiff(snapshot._tag === "Showing" ? snapshot.view : undefined, focusPanel);

  // Coverage is a lens on the tree and not a preference: it is the panel's own state, off on every return to the tab.
  const [coverageOn, setCoverageOn] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const resetRef = useRef<HTMLButtonElement | null>(null);
  const keepRef = useRef<HTMLButtonElement | null>(null);
  const focusAfter = useRef<"keep" | "reset" | "panel" | undefined>(undefined);
  useLayoutEffect(() => {
    const wanted = focusAfter.current;
    if (wanted === undefined) return;
    const target = wanted === "keep" ? keepRef.current : wanted === "reset" ? resetRef.current : null;
    // A control that is not there yet waits for the commit that draws it; the tabpanel is always there.
    if (target !== null) focusWithRing(target);
    else if (wanted === "panel") focusPanel();
    else return;
    focusAfter.current = undefined;
  });
  // The Roles tab reads the recorded window, so the pins source never outlives the toggle or the tab.
  useEffect(() => () => model.coverage.setSource("Recorded"), [model]);
  // A reset that has nothing left to discard (another reset, a source change) cannot stay half asked.
  const resettable = canReset(coverage);
  useEffect(() => {
    if (!resettable) setConfirming(false);
  }, [resettable]);

  const tree = treeOf(snapshot);
  const overlay = useMemo(() => (coverageOn && tree !== undefined ? coverageOverlay(coverage, tree) : undefined), [coverageOn, coverage, tree]);

  if (snapshot._tag === "Empty") {
    return (
      <p className="qd-muted qd-panel-note" data-testid="qadi-policies-empty">
        {dockText.panels.explorer.empty.lead} <code>{dockText.panels.explorer.empty.code}</code> {dockText.panels.explorer.empty.tail}
      </p>
    );
  }

  const showCoverage = coverageOn && snapshot.view === "Tree";
  const toggle = (): void => {
    if (coverageOn) {
      model.coverage.setSource("Recorded");
      setConfirming(false);
    }
    setCoverageOn(!coverageOn);
  };
  const row = showCoverage ? coverageRow(coverage, snapshot.tree, confirming && resettable, snapshot.shown._tag === "Draft") : undefined;

  const revisions = railRevisions(snapshot.sightings);

  return (
    <div className="qd-explorer" data-testid="qadi-policies" ref={root}>
      <div className="qd-rail">
        {snapshot.sightings.map((entry, index) => (
          <button
            key={`${entry.label}-${index}`}
            className={index === snapshot.railIndex ? "qd-rail-item qd-rail-item--selected" : "qd-rail-item"}
            type="button"
            aria-current={index === snapshot.railIndex ? "true" : undefined}
            data-testid="qadi-policy-rail-item"
            onClick={() => session.choose(entry.policy)}
          >
            <div>{entry.label}</div>
            {revisions[index] === undefined ? null : (
              <div className="qd-muted" data-testid="qadi-policy-rail-revision">
                {revisions[index]}
              </div>
            )}
            <div className="qd-muted">{decisionCountText(entry.count)}</div>
          </button>
        ))}
      </div>

      <div className="qd-explorer-main">
        {snapshot.shown._tag === "Evicted" ? (
          <div className="qd-muted qd-explorer-line" data-testid="qadi-policies-evicted">
            {dockText.panels.explorer.evicted(snapshot.shown.value.label)}
          </div>
        ) : null}
        <Toolbar snapshot={snapshot} session={session} idBase={idBase} coverageOn={coverageOn} onCoverage={toggle} />
        {row === undefined ? null : (
          <CoverageRow
            row={row}
            resetRef={resetRef}
            keepRef={keepRef}
            onSource={(source) => model.coverage.setSource(source)}
            onAsk={() => {
              focusAfter.current = "keep";
              setConfirming(true);
            }}
            onKeep={() => {
              focusAfter.current = "reset";
              setConfirming(false);
            }}
            onConfirm={() => {
              model.coverage.reset();
              announce(coverageText.reset.done);
              focusAfter.current = "panel";
              setConfirming(false);
            }}
          />
        )}
        <DepthLine depth={snapshot.depth} />
        {snapshot.view === "Json" ? (
          <JsonView snapshot={snapshot} session={session} />
        ) : snapshot.view === "Diff" ? (
          <DiffPanel model={model} idBase={idBase} runs={runs} />
        ) : (
          <PolicyTree node={inspect(snapshot.tree, undefined)} showStatus={false} coverage={overlay} />
        )}
      </div>
    </div>
  );
}
