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
import type { ReactElement } from "react";
import { inspect } from "@qadi/devtools";
import type { ExplorerSession, ExplorerSnapshot } from "@qadi/devtools";
import { decisionCountText } from "../../state/Words.ts";
import { useStore } from "../Store.ts";
import { PolicyTree } from "./PolicyTree.tsx";

/** What the explorer is drawn from. */
export interface PolicyExplorerProps {
  /** Owned by the dock, so what this shows survives leaving the tab (INV-QD-107). */
  readonly session: ExplorerSession;
}

type Showing = Extract<ExplorerSnapshot, { readonly _tag: "Showing" }>;

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

function Toolbar({ snapshot, session }: { readonly snapshot: Showing; readonly session: ExplorerSession }): ReactElement {
  const { simplification, view } = snapshot;
  return (
    <div className="qd-explorer-toolbar">
      <button className={on(view === "Tree")} type="button" onClick={() => session.setView(view === "Tree" ? "Json" : "Tree")}>
        {view === "Json" ? "JSON" : "Tree"}
      </button>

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

      <span className="qd-muted" data-testid="qadi-simplify-effect">
        {simplification.changes
          ? "simplification would collapse or flatten this tree"
          : // `simplify` rewrites two ways, single-child collapse and same-tag flattening; it does NOT eliminate double negation.
            "already as simple as this policy gets"}
      </span>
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

/** The policy rail and the shown policy, or the sentence that says where policies come from. */
export function PolicyExplorer({ session }: PolicyExplorerProps): ReactElement {
  const snapshot = useStore(session);

  if (snapshot._tag === "Empty") {
    return (
      <p className="qd-muted qd-panel-note" data-testid="qadi-policies-empty">
        No policies to show. This rail lists what the log has seen, so it fills as
        decisions arrive — pass a <code>catalogue</code> to name policies that have not run yet.
      </p>
    );
  }

  return (
    <div className="qd-explorer" data-testid="qadi-policies">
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
        <Toolbar snapshot={snapshot} session={session} />
        <DepthLine depth={snapshot.depth} />
        {snapshot.view === "Json" ? (
          <JsonView snapshot={snapshot} session={session} />
        ) : (
          <PolicyTree node={inspect(snapshot.tree, undefined)} showStatus={false} />
        )}
      </div>
    </div>
  );
}
