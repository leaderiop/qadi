/**
 * The one map from a displayable state to how it looks on screen (ADR-QD-242, DVISL-05).
 *
 * Every verdict mark of the island comes from here: the log's verdict tag, the Inspector's, and a policy
 * node's mark. It decides a presentation, so it lives in `src/state/` with the rules the mutation gate
 * holds (INV-QD-478), and it names a tone, never a colour: the stylesheet draws each tone.
 *
 * **Three visually distinct classes, never two.** `ALLOW` is a tint, `DENY` is solid, and `ERROR` is
 * outlined, so the distinction survives a reader who cannot tell the two hues apart. Collapsing ERROR into
 * DENY is the misreading this whole tool exists to prevent: Deny and Error never share a channel
 * (INV-QD-006, ADR-QD-008).
 */
import { dockText } from "@qadi/devtools";
import type { DisplayState } from "@qadi/devtools";

/** The look a state takes: the stylesheet's `qd-verdict--{tone}` and `qd-ink--{tone}` rules. */
export type Tone = "allow" | "deny" | "error" | "none";

/** What a mark shows: the word, and the tone it is drawn in. */
export interface Treatment {
  readonly label: string;
  readonly tone: Tone;
}

/**
 * The muted look of a state that is not an answer.
 *
 * `Pending` and `Rechecking` share it deliberately: neither is an answer, and giving them different
 * weights would suggest one is closer to being one. What separates them is the word, which is on screen.
 */
const nonAnswer = (label: string): Treatment => Object.freeze({ label, tone: "none" });

const TREATMENTS: { readonly [K in DisplayState]: Treatment } = {
  // The four verdict words are the model's, so the terminal prints the ones the dock draws.
  Allow: Object.freeze({ label: dockText.verdicts.Allow, tone: "allow" }),
  Deny: Object.freeze({ label: dockText.verdicts.Deny, tone: "deny" }),
  Error: Object.freeze({ label: dockText.verdicts.Error, tone: "error" }),
  Unknown: nonAnswer(dockText.verdicts.Unknown),
  Pending: nonAnswer("PENDING"),
  Rechecking: nonAnswer("RECHECKING"),
  // Not reached is not refused: the evaluation did not need this branch.
  NotReached: nonAnswer(dockText.nodeStates.NeverResolved),
  // A guard state this build does not know; the panel shows its own name.
  Unrecognised: nonAnswer("UNRECOGNISED"),
};

/** The treatment of `state`: a closed row per state, so a new one is a compile error here. */
export const treatmentOf = (state: DisplayState): Treatment => TREATMENTS[state];
