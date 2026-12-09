/**
 * The Pins tab (ADR-QD-247, DVPOL-01): the model's pins as cards.
 *
 * It paints `pinsView`'s layout of the model's `pins` store and forwards commands: every sentence, count and
 * tone is `state/PinsView.ts`'s, `pinsText`'s or `dockText.pins`', and nothing here counts, ranks, words or
 * filters. Every string reaches the DOM as a text node.
 */
import type { ReactElement } from "react";
import type { DockModel } from "@qadi/devtools";
import { pinsView } from "../../state/PinsView.ts";
import type { PinTone } from "../../state/PinsView.ts";
import { useStore } from "../Store.ts";

/** What the Pins tab is drawn from. */
export interface PinsPanelProps {
  readonly model: DockModel;
}

const TAG_CLASS: Readonly<Record<PinTone, string>> = {
  allow: "qd-verdict qd-verdict--allow",
  deny: "qd-verdict qd-verdict--deny",
  error: "qd-verdict qd-verdict--error",
  none: "qd-verdict qd-verdict--none",
  muted: "qd-tag--muted",
};

export function PinsPanel({ model }: PinsPanelProps): ReactElement {
  const snapshot = useStore(model.pins);
  const layout = pinsView(snapshot, snapshot.mode);
  return (
    <div className="qd-pins" data-testid="qadi-pins">
      <ul className="qd-pins-list">
        {layout.cards.map((card) => (
          <li key={card.id} className="qd-insp-panel qd-pin" data-testid="qadi-pin">
            <div className="qd-strong">{card.label}</div>
            <span className={`qd-tag ${TAG_CLASS[card.tag.tone]}`}>{card.tag.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
