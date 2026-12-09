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
import { useLayoutEffect, useRef } from "react";
import type { ReactElement, RefObject } from "react";
import { dockText, inspect } from "@qadi/devtools";
import type { DockModel, ExplorerSession, ExplorerSnapshot } from "@qadi/devtools";
import { decisionCountText } from "../../state/Words.ts";
import { useStore } from "../Store.ts";
import { DiffPanel } from "./DiffPanel.tsx";
import { PolicyTree } from "./PolicyTree.tsx";

/** What the explorer is drawn from. */
export interface PolicyExplorerProps {
  /** Owned by the dock, so what this shows survives leaving the tab (INV-QD-107): the model holds the explorer and the diff session. */
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of this tab's elements derive from. */
  readonly idBase: string;
  /** Says a diff run's end in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** Asks the shell to focus the dock's tabpanel once the commit that changes it is drawn. */
  readonly focusPanel: () => void;
}

type Showing = Extract<ExplorerSnapshot, { readonly _tag: "Showing" }>;

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

/**
 * The toolbar's three groups, each `nowrap`, so a reason is never separated from the control it explains: the
 * `Policy view` segment with the `Diff` reason beside it, then the kept `simplify` and `apply` controls and their
 * sentence, the one flexible item. The coverage group, between them, is plan 23's.
 */
function Toolbar(props: {
  readonly snapshot: Showing;
  readonly session: ExplorerSession;
  readonly idBase: string;
}): ReactElement {
  const { snapshot, session, idBase } = props;
  const { simplification, view, diffAvailable } = snapshot;
  const reasonId = `${idBase}-diff-reason`;
  const effect = simplification.changes
    ? "simplification would collapse or flatten this tree"
    : // `simplify` rewrites two ways, single-child collapse and same-tag flattening; it does NOT eliminate double negation.
      "already as simple as this policy gets";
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
          {/* Unavailable stays focusable and says why, rather than vanishing: the reason is described, visible and beside it. */}
          <button
            className={on(view === "Diff")}
            type="button"
            aria-pressed={view === "Diff"}
            aria-disabled={diffAvailable ? undefined : true}
            aria-describedby={diffAvailable ? undefined : reasonId}
            title={diffAvailable ? undefined : dockText.diff.unavailable.full}
            data-testid="qadi-view-diff"
            onClick={() => {
              if (diffAvailable) session.setView("Diff");
            }}
          >
            {dockText.diff.diff}
          </button>
        </span>
        {diffAvailable ? null : (
          <span className="qd-muted qd-explorer-reason" id={reasonId} data-testid="qadi-diff-reason">
            {dockText.diff.unavailable.visible}
          </span>
        )}
      </div>

      <div className="qd-explorer-group qd-explorer-simplify">
        {/* Never automatic (ADR-QD-030), and never applied without being shown first: simplification rewrites the tree a reviewer is reading. */}
        <button
          className={on(simplification.previewing)}
          type="button"
          data-testid="qadi-simplify"
          onClick={() => session.setPreviewing(!simplification.previewing)}
        >
          {simplification.previewing ? "cancel" : "simplify"}
        </button>

        {simplification.previewing ? (
          <button className={on(false)} type="button" onClick={() => session.apply()}>
            apply
          </button>
        ) : null}

        <span className="qd-muted qd-explorer-sentence" data-testid="qadi-simplify-effect" title={effect}>
          {effect}
        </span>
      </div>
    </div>
  );
}

function DepthLine({ depth }: { readonly depth: Showing["depth"] }): ReactElement {
  return (
    <div className="qd-muted qd-explorer-line" data-testid="qadi-policy-depth">
      depth {depth.depth} of {depth.bound}
      {depth.overBound ? (
        <span className="qd-ink--error qd-explorer-over" data-testid="qadi-depth-over">
          — deeper than the default bound; `evaluate` would raise PolicyTooDeep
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
        aria-label="Policy JSON"
        data-testid="qadi-policy-json"
        value={snapshot.json.text}
        onChange={(event) => session.editJson(event.target.value)}
      />
      <div className="qd-explorer-toolbar">
        <button className={on(false)} type="button" onClick={() => session.load()} data-testid="qadi-policy-load">
          load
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
    const active = scope !== undefined && "activeElement" in scope ? scope.activeElement : null;
    if (!(active instanceof HTMLElement) || !active.isConnected || active === document.body) focusPanel();
  });
  return root;
}

/** The policy rail and the shown policy, or the sentence that says where policies come from. */
export function PolicyExplorer({ model, idBase, announce, focusPanel }: PolicyExplorerProps): ReactElement {
  const session = model.explorer;
  const snapshot = useStore(session);
  const root = useFocusLeavingDiff(snapshot._tag === "Showing" ? snapshot.view : undefined, focusPanel);

  if (snapshot._tag === "Empty") {
    return (
      <p className="qd-muted qd-panel-note" data-testid="qadi-policies-empty">
        No policies to show. This rail lists what the log has seen, so it fills as
        decisions arrive — pass a <code>catalogue</code> to name policies that have not run yet.
      </p>
    );
  }

  return (
    <div className="qd-explorer" data-testid="qadi-policies" ref={root}>
      <div className="qd-rail">
        {snapshot.sightings.map((entry, index) => (
          <button
            key={`${entry.label}-${index}`}
            className={index === snapshot.railIndex ? "qd-rail-item qd-rail-item--selected" : "qd-rail-item"}
            type="button"
            data-testid="qadi-policy-rail-item"
            onClick={() => session.choose(entry.policy)}
          >
            <div>{entry.label}</div>
            <div className="qd-muted">{decisionCountText(entry.count)}</div>
          </button>
        ))}
      </div>

      <div className="qd-explorer-main">
        {snapshot.shown._tag === "Evicted" ? (
          <div className="qd-muted qd-explorer-line" data-testid="qadi-policies-evicted">
            {snapshot.shown.value.label} is no longer in the log
          </div>
        ) : null}
        <Toolbar snapshot={snapshot} session={session} idBase={idBase} />
        <DepthLine depth={snapshot.depth} />
        {snapshot.view === "Json" ? (
          <JsonView snapshot={snapshot} session={session} />
        ) : snapshot.view === "Diff" ? (
          <DiffPanel model={model} idBase={idBase} announce={announce} />
        ) : (
          <PolicyTree node={inspect(snapshot.tree, undefined)} showStatus={false} />
        )}
      </div>
    </div>
  );
}
