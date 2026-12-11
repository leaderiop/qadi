import * as Schema from "effect/Schema";
import { UNTRUSTED_ID_BOUND, UNTRUSTED_LABEL_BOUND, UNTRUSTED_REASON_BOUND } from "../Bounds.ts";
import { capCodePoints, escapeControls } from "../Escape.ts";

/** The pair of sequences that fence an {@link Untrusted} field's text. */
export const UNTRUSTED_FENCE = { open: "⟦untrusted⟧", close: "⟦/untrusted⟧" } as const;

/**
 * Text written by whoever made a request, fenced so an agent reads it as data.
 *
 * `text` is the escaped, capped content between {@link UNTRUSTED_FENCE}; `truncated` says it was cut and `length` is
 * the original's exact count of code points (D-28).
 */
export const Untrusted = Schema.TaggedStruct("Untrusted", {
  text: Schema.String,
  truncated: Schema.Boolean,
  length: Schema.Int,
});
export type Untrusted = typeof Untrusted.Type;

/** The kinds of record text an {@link Untrusted} carries, each with its own cap. */
export type UntrustedField = "id" | "reason" | "label";

const FIELD_BOUNDS: Record<UntrustedField, number> = {
  id: UNTRUSTED_ID_BOUND,
  reason: UNTRUSTED_REASON_BOUND,
  label: UNTRUSTED_LABEL_BOUND,
};

/** The text with every fence sequence removed, repeatedly, so removing one cannot leave two pieces that make another. */
const withoutFences = (text: string): string => {
  let rest = text;
  for (;;) {
    const next = rest.split(UNTRUSTED_FENCE.open).join("").split(UNTRUSTED_FENCE.close).join("");
    if (next === rest) return rest;
    rest = next;
  }
};

/**
 * Record text as a fenced, escaped, capped {@link Untrusted} field.
 *
 * The fence sequences come out of the content first, to a fixpoint, so content cannot close its own fence; then the
 * rest is escaped by `escapeControls`, the one escape `terminalSafe` uses too, and capped at the field's bound.
 */
export const untrusted = (text: string, field: UntrustedField): Untrusted => {
  const capped = capCodePoints(escapeControls(withoutFences(text)), FIELD_BOUNDS[field]);
  return {
    _tag: "Untrusted",
    text: `${UNTRUSTED_FENCE.open}${capped.text}${UNTRUSTED_FENCE.close}`,
    truncated: capped.truncated,
    length: Array.from(text).length,
  };
};
