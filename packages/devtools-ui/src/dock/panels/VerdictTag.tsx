/**
 * The verdict badge and the environment badge (ADR-QD-242, DVISL-05).
 *
 * A verdict's word and tone come from `state/VerdictTreatment.ts`, which says why Allow, Deny and Error are
 * three visually distinct classes, never two; the stylesheet draws each tone.
 */
import type { ReactElement } from "react";
import { displayOfVerdict } from "@qadi/devtools";
import type { Verdict } from "@qadi/devtools";
import { treatmentOf } from "../../state/VerdictTreatment.ts";

/** A verdict as a badge, naming the state it was drawn from. */
export function VerdictTag({ verdict }: { readonly verdict: Verdict }): ReactElement {
  const state = displayOfVerdict(verdict);
  const treatment = treatmentOf(state);
  return (
    <span className={`qd-tag qd-verdict qd-verdict--${treatment.tone}`} data-verdict={verdict} data-treatment={state}>
      {treatment.label}
    </span>
  );
}

/**
 * Where a decision was made.
 *
 * Rendered from whatever string the sink stamped, with no fixed Server/Client vocabulary: a deployment
 * naming its processes `"eu-west"` and `"us-east"` gets those words, because nothing branches on this value
 * and an unfamiliar one should degrade to an unfamiliar badge rather than to a wrong answer.
 */
export function EnvironmentTag({ environment }: { readonly environment: string }): ReactElement {
  return (
    <span className="qd-tag qd-muted" data-environment={environment}>
      {environment}
    </span>
  );
}
