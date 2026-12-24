/**
 * One requirement tree, rendered with a verdict on every node, or with none at all (ADR-QD-242, DVISL-05).
 *
 * Shared by the Inspector and the policy explorer, which want the same shape and emphatically not the same
 * content. **A policy shown without an evaluation must state no verdict** (INV-QD-041): `inspect(policy,
 * undefined)` marks every node `NeverResolved`, which in the Inspector correctly reads *this branch was
 * short-circuited* and in the explorer would be a lie. So `showStatus` is not a display preference: it is
 * the difference between reporting an evaluation and describing a rule.
 *
 * A node's depth is the custom property `--qd-depth`, written by React as a CSSOM property and read by the
 * stylesheet; its mark's tone is the class `VerdictTreatment` names, and its words are that treatment's label, said
 * in visually hidden text beside the `aria-hidden` glyph.
 */
import type { ReactElement } from "react";
import { displayOfNodeStatus, dockText } from "@qadi/devtools";
import type { InspectNode } from "@qadi/devtools";
import { FLIPPED_WORD } from "../../state/ChangesSession.ts";
import type { CoverageOverlay } from "../../state/CoverageView.ts";
import { treatmentOf } from "../../state/VerdictTreatment.ts";
import type { CustomProperties } from "../Store.ts";

const STATUS_MARK: { readonly [S in InspectNode["status"]]: string } = {
  Allowed: "✓",
  Denied: "✗",
  NeverResolved: "·",
};

/** What the tree is drawn from. */
export interface PolicyTreeProps {
  readonly node: InspectNode;
  /**
   * Render each node's verdict.
   *
   * `false` renders the rule alone (no marks, no dimming, no reasons), which is what a policy nobody has
   * evaluated actually warrants.
   */
  readonly showStatus: boolean;
  readonly depth?: number;
  /**
   * The path of the node to mark `flipped`, in the Changes tab's two trees: the node whose verdict turned between
   * the two points. The mark is the row's tint and its word, so it does not rest on colour.
   */
  readonly flippedPath?: string | undefined;
  /**
   * What coverage says of each node, by path, for the Policies tab's Coverage toggle (ADR-QD-247).
   *
   * It is not a verdict: `showStatus` stays false beside it. A marked row has the shade, a swatch and, for a reached
   * node, its count, and every one of them has its words in visually hidden text, so the shade is never the only signal.
   * Absent, nothing of coverage renders: no class, no span and no swatch.
   */
  readonly coverage?: CoverageOverlay | undefined;
}

/** One node and, below it, its children. */
export function PolicyTree({ node, showStatus, depth = 0, flippedPath, coverage }: PolicyTreeProps): ReactElement {
  const display = displayOfNodeStatus(node.status);
  const unreached = showStatus && node.status === "NeverResolved";
  const flipped = flippedPath !== undefined && node.path === flippedPath;
  const mark = coverage?.get(node.path);
  const shade = mark === undefined ? "" : mark.reached ? " qd-cov--reached" : " qd-cov--unreached";
  const indent: CustomProperties = { "--qd-depth": String(depth) };
  return (
    <div data-testid="qadi-node" data-path={node.path} {...(showStatus ? { "data-status": node.status } : {})}>
      {/* A node nobody evaluated is dimmed and dotted, never struck through or marked with a cross: it was not rejected, it was not reached. */}
      <div className={`${unreached ? "qd-node qd-node--unreached" : "qd-node"}${flipped ? " qd-node--flipped" : ""}${shade}`} style={indent}>
        {mark === undefined ? null : <span className="qd-cov-swatch" aria-hidden="true" />}
        {showStatus ? (
          <>
            {/* The glyph is a picture of the status; the words come from the same treatment the verdict tags read. */}
            <span className={`qd-node-mark qd-ink--${treatmentOf(display).tone}`} data-treatment={display} aria-hidden="true">
              {STATUS_MARK[node.status]}
            </span>
            <span className="qd-visually-hidden">{treatmentOf(display).label}</span>
          </>
        ) : null}
        {node.effect === undefined ? null : <span className="qd-muted qd-node-gap">{dockText.panels.tree.when(node.effect)}</span>}
        <span>{node.label}</span>
        {node.detail === undefined ? null : <span className="qd-muted qd-node-after">({node.detail})</span>}
        {mark?.times === undefined ? null : (
          <span className="qd-muted qd-node-after" aria-hidden="true">
            {mark.times}
          </span>
        )}
        {mark === undefined ? null : <span className="qd-visually-hidden">{mark.words}</span>}
        {unreached ? (
          <span className="qd-muted qd-node-after" data-testid="qadi-never-resolved">
            {dockText.panels.tree.neverResolved}
          </span>
        ) : null}
        {/* A reason belongs to an evaluation. Rendering one here without a status would be the same claim made quietly. */}
        {showStatus && node.reason !== undefined ? <span className="qd-muted qd-node-after">— {node.reason}</span> : null}
        {showStatus && node.undetermined ? (
          <span className="qd-muted qd-node-after">
            (<span data-undetermined="true">{dockText.panels.tree.undetermined}</span>)
          </span>
        ) : null}
        {node.restrictsFields === undefined ? null : (
          <span className="qd-muted qd-node-after">{dockText.panels.tree.exposing(node.restrictsFields)}</span>
        )}
        {flipped ? <span className="qd-node-after qd-strong">{FLIPPED_WORD}</span> : null}
      </div>
      {node.children.map((child) => (
        <PolicyTree key={child.path} node={child} showStatus={showStatus} depth={depth + 1} flippedPath={flippedPath} coverage={coverage} />
      ))}
    </div>
  );
}
