/**
 * One row per variation of a what-if sweep, and what each one changed (ADR-QD-242, DVISL-05).
 *
 * The table is read in two directions and the grouping is what makes both possible. A reviewer holding an
 * **allow** reads the weakenings, asking which of these grants is load-bearing; a reviewer holding a
 * **denial** reads the strengthenings, asking what would fix it.
 *
 * **A row that changed nothing is still a row.** It is the answer to "was it this?", no, and dropping it
 * would leave the reader unable to tell a grant that did not matter from one the sweep never tried. The
 * footnotes exist for the same reason: a capped pair sweep looks like every pair, and a requirement with no
 * buildable remedy looks like a requirement already met. The components decide nothing: which rows are
 * shown is the one filter below, and every other sentence is today's or the model's.
 */
import * as Match from "effect/Match";
import { useState } from "react";
import type { ReactElement } from "react";
import { describeTracePath, isChanged, verdictOfOutcome } from "@qadi/devtools";
import type { Comparison, SimulationEdit, WhatIfReport, WhatIfRow } from "@qadi/devtools";
import type { TraceDifference, VerdictChanged } from "@qadi/core";
import { VerdictTag } from "./VerdictTag.tsx";

/** What a sweep is drawn from. */
export interface WhatIfTableProps {
  readonly report: WhatIfReport;
}

const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

/** The kinds of difference, one phrase each, closed over the difference tags. */
const WORDING: { readonly [Tag in TraceDifference["_tag"]]: string } = {
  VerdictChanged: "verdicts",
  ReasonChanged: "reasons",
  UndeterminedChanged: "whether the answer could be established",
  // A node's own identity, not its outcome: a rename or a different kind of node at the same position.
  PolicyTagChanged: "the kind of check",
  LabelChanged: "a label",
  FieldsChanged: "visible fields",
  ObligationsChanged: "obligations",
  // A composite that short-circuited at a different point genuinely has fewer children on one side.
  ChildCountChanged: "the path taken",
};

/** Which way an edit moves the subject's standing, as one character and its tooltip. */
const DIRECTIONS: { readonly [D in SimulationEdit["direction"]]: { readonly mark: string; readonly title: string } } = {
  Weaken: { mark: "−", title: "takes something away" },
  Strengthen: { mark: "+", title: "supplies something the policy asks for" },
  Mixed: { mark: "±", title: "both at once" },
};

function Direction({ edit }: { readonly edit: SimulationEdit }): ReactElement {
  const { mark, title } = DIRECTIONS[edit.direction];
  return (
    <span className="qd-muted qd-direction" title={title}>
      {mark}
    </span>
  );
}

function Flipped({ flipped }: { readonly flipped: VerdictChanged }): ReactElement {
  return (
    <span data-testid="qadi-whatif-flipped">
      {`${flipped.policyTag} at ${describeTracePath(flipped.path)} ${flipped.before ? "allowed" : "denied"} → ${flipped.after ? "allowed" : "denied"}`}
      {flipped.label === undefined ? null : ` (${flipped.label})`}
      {" · "}
    </span>
  );
}

/** What a comparison found, in one line; the turned node leads, because which node is what the diff is for. */
const changedOf: (comparison: Comparison) => ReactElement = Match.type<Comparison>().pipe(
  Match.tagsExhaustive({
    // Never worded like a denial: this edit did not show the subject would be refused, it showed nothing could be decided.
    BecameError: ({ error }) => (
      <span className="qd-ink--error" data-testid="qadi-whatif-error">
        {`broke the evaluation — ${error._tag}, so nothing was decided`}
      </span>
    ),
    Recovered: () => <span>decided, where the unedited input could not</span>,
    StillFailed: ({ same, before, after }) => (
      <span>{same ? `still ${after._tag}` : `a different failure: ${before._tag} then, ${after._tag} now`}</span>
    ),
    Compared: ({ differences, flipped }) =>
      differences.length === 0 ? (
        <span data-testid="qadi-whatif-nochange">no change</span>
      ) : (
        <span>
          {flipped === undefined ? null : <Flipped flipped={flipped} />}
          {/* Fields and obligations are named even when the verdict held: a narrowed grant changes what the caller may do. */}
          <span data-testid="qadi-whatif-kinds">{[...new Set(differences.map((one) => WORDING[one._tag]))].join(", ")}</span>
        </span>
      ),
  }),
);

function Row({ row, baseline }: { readonly row: WhatIfRow; readonly baseline: string }): ReactElement {
  const verdict = verdictOfOutcome(row.outcome);
  const changed = isChanged(row.comparison);
  return (
    <tr className={changed ? "qd-whatif-row qd-whatif-row--changed" : "qd-whatif-row"} data-testid="qadi-whatif-row" data-changed={changed}>
      <td>
        <Direction edit={row.edit} />
        {row.edit.label}
      </td>
      <td>
        <VerdictTag verdict={verdict} />
        {verdict === baseline ? null : <span className="qd-muted qd-small">{` was ${baseline}`}</span>}
      </td>
      <td className="qd-muted qd-wrap">{changedOf(row.comparison)}</td>
    </tr>
  );
}

function Footnotes({ report }: { readonly report: WhatIfReport }): ReactElement {
  return (
    <>
      {report.omittedPairs === 0 ? null : (
        <p className="qd-muted qd-small qd-wrap" data-testid="qadi-whatif-omitted">
          {`${String(report.omittedPairs)} further ${plural(report.omittedPairs, "pair was", "pairs were")} not tried — the pair count grows quadratically, so the sweep is bounded.`}
        </p>
      )}
      {report.skipped.length === 0 ? null : (
        <div data-testid="qadi-whatif-skipped">
          <div className="qd-insp-heading">no remedy could be built for</div>
          {report.skipped.map((one) => (
            <div key={one.requirement} className="qd-muted qd-small qd-wrap">
              {`${one.requirement} — ${one.reason}`}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** The sweep as a table, with the filter that keeps only the rows that changed something. */
export function WhatIfTable({ report }: WhatIfTableProps): ReactElement {
  const [onlyChanged, setOnlyChanged] = useState(false);
  const rows = onlyChanged ? report.rows.filter((row) => isChanged(row.comparison)) : report.rows;
  const baseline = verdictOfOutcome(report.baseline);
  return (
    <section className="qd-insp-panel" data-testid="qadi-whatif">
      <div className="qd-sim-row">
        <div className="qd-insp-heading">what if</div>
        <button
          className={onlyChanged ? "qd-button qd-button--on" : "qd-button"}
          type="button"
          aria-pressed={onlyChanged}
          data-testid="qadi-whatif-only-changed"
          onClick={() => setOnlyChanged(!onlyChanged)}
        >
          only what changed
        </button>
        <span className="qd-muted qd-small" data-testid="qadi-whatif-count">
          {`${String(report.rows.length)} ${plural(report.rows.length, "variation", "variations")} of ${String(report.evaluations)} ${plural(report.evaluations, "evaluation", "evaluations")}`}
        </span>
      </div>

      {report.rows.length === 0 ? (
        // Said in words: an empty table reads like a sweep that found nothing, which is a different fact from a sweep with nothing to try.
        <p className="qd-muted" data-testid="qadi-whatif-empty">
          Nothing to vary. This subject holds no grant to drop, and the policy names nothing that could be supplied.
        </p>
      ) : (
        <table className="qd-table">
          <thead>
            <tr>
              <th>edit</th>
              <th>verdict</th>
              <th>what changed</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <Row key={row.edit.label} row={row} baseline={baseline} />
            ))}
          </tbody>
        </table>
      )}

      <Footnotes report={report} />
    </section>
  );
}
