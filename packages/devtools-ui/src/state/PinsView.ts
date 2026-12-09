/**
 * What the Pins tab shows and when, as a pure function of the model's pin snapshot (ADR-QD-247, DVPOL-01).
 *
 * `PinsPanel` paints a `PinsLayout` and forwards commands: every word is `pinsText`'s or `dockText.pins`',
 * every count is the model's, and whether a block, a part or a control shows is decided here, so none of it
 * depends on rendering the dock to be tested (INV-QD-478).
 */
import * as Match from "effect/Match";
import { pinsText } from "@qadi/devtools";
import type { PinBadge, PinRow, PinStorageMode, PinsSnapshot } from "@qadi/devtools";

/** The look of a state tag: the verdict tones of `VerdictTreatment`, and the muted outline of a pin that was not run. */
export type PinTone = "allow" | "deny" | "error" | "none" | "muted";

/** A state tag: its word and the tone it is drawn in. */
export interface PinTag {
  readonly text: string;
  readonly tone: PinTone;
}

const toneOf: (badge: PinBadge) => PinTone = Match.type<PinBadge>().pipe(
  Match.withReturnType<PinTone>(),
  Match.tagsExhaustive({
    Allowed: () => "allow",
    Denied: () => "deny",
    Failed: () => "error",
    Pending: () => "none",
    Unresolved: () => "muted",
  }),
);

const tagOf = (badge: PinBadge): PinTag => ({ text: pinsText.stateTag(badge), tone: toneOf(badge) });

/** One pin as the list draws it. */
export interface PinCardView {
  readonly id: number;
  readonly label: string;
  readonly tag: PinTag;
}

/** Everything the panel paints. */
export interface PinsLayout {
  readonly cards: ReadonlyArray<PinCardView>;
}

const cardOf = ({ pin, badge }: PinRow): PinCardView => ({ id: pin.id, label: pin.label, tag: tagOf(badge) });

/** The layout of `snapshot`, kept where the page's storage keeps its pins (`mode`). */
export const pinsView = (snapshot: PinsSnapshot, _mode: PinStorageMode): PinsLayout => ({ cards: snapshot.rows.map(cardOf) });
