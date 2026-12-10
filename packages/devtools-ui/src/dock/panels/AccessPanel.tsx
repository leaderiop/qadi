/**
 * The Access tab (ADR-QD-248, BEH-QD-1022).
 *
 * It paints `accessLayout`'s card of the model's `matrix` store and forwards nothing yet: with no policy to ask about, the
 * only thing it draws is the empty card, whose three parts are `matrixText.empty`'s. Every string reaches the DOM as a text
 * node and no word is written here, which the `dock-panel-words` house rule holds.
 */
import type { ReactElement } from "react";
import type { DockModel } from "@qadi/devtools";
import { accessLayout } from "../../state/AccessView.ts";
import { useStore } from "../Store.ts";

/** What the Access tab is drawn from. */
export interface AccessPanelProps {
  readonly model: DockModel;
}

export function AccessPanel({ model }: AccessPanelProps): ReactElement {
  const layout = accessLayout(useStore(model.matrix));
  return (
    <div className="qd-access" data-testid="qadi-access">
      {layout.empty === undefined ? null : (
        <section className="qd-card qd-card--empty" data-testid="qadi-access-empty">
          <div className="qd-card-title">{layout.empty.title}</div>
          <p className="qd-card-body">{layout.empty.body}</p>
          <p className="qd-card-fix">{layout.empty.fix}</p>
        </section>
      )}
    </div>
  );
}
