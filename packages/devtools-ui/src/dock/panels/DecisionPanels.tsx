/**
 * The two pieces of a decision that more than one screen renders (ADR-QD-242, DVISL-05).
 *
 * Both exist here rather than in the Inspector because the simulator shows the same facts about a decision
 * it just made, and the field panel in particular encodes an invariant: rendering it twice would be two
 * chances to get INV-QD-004 wrong, and only one of them would be under the test that pins it. The
 * sentences around them are deliberately not shared: what an inspector can say about a duty ("the gate
 * reported this") and what a simulator can say ("nothing ran") are different facts.
 */
import type { ReactElement } from "react";
import type { Obligation } from "@qadi/core";
import { dockText } from "@qadi/devtools";

/**
 * `undefined` is the top of the field lattice and means every field.
 *
 * Rendering it as an empty list would understate a full grant into a grant of nothing, which is the one
 * direction of error a reviewer acts on.
 */
export function FieldsPanel({ fields }: { readonly fields: ReadonlyArray<string> | undefined }): ReactElement {
  return (
    <section className="qd-insp-panel" data-testid="qadi-fields">
      <div className="qd-insp-heading">{dockText.panels.decision.visibleFields}</div>
      {fields === undefined ? (
        <span data-testid="qadi-fields-all">{dockText.panels.decision.everyField}</span>
      ) : fields.length === 0 ? (
        <span data-testid="qadi-fields-none">{dockText.panels.decision.noFields}</span>
      ) : (
        <span data-testid="qadi-fields-some">{fields.join(", ")}</span>
      )}
    </section>
  );
}

/**
 * The duties themselves, with no claim about whether any was met.
 *
 * `advisory` versus `binding` is the distinction worth showing: an undischarged binding duty turns an
 * allow into a refusal at the enforcement boundary, and an advisory one does not.
 */
export function ObligationList({ duties }: { readonly duties: ReadonlyArray<Obligation> }): ReactElement {
  return (
    <>
      {duties.map((duty) => (
        <div key={duty.id}>
          <span>{duty.id}</span>
          <span className="qd-muted qd-duty-kind">{duty.advisory ? dockText.panels.decision.advisory : dockText.panels.decision.binding}</span>
        </div>
      ))}
    </>
  );
}
