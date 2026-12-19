import { untrustedDecoder, UntrustedRefusal } from "@qadi/core";
import { PinWire } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { INPUT_TEXT_BOUND } from "../Bounds.ts";

/**
 * The refusal of a structured tool input: which parameter, and which of the three ways core's decoder refuses text.
 *
 * It names the parameter the tool itself wrote and a closed reason, and never a fragment of the input, so what an agent wrote
 * cannot come back to it, or to a log, through a refusal (ADR-QD-249, T-127-90). A tool whose parameter is JSON text fails with it,
 * and `ToolRefusal` carries it so every tool shares one failure.
 */
export const InputRefused = Schema.TaggedStruct("InputRefused", {
  field: Schema.String,
  reason: Schema.Literals(["NotJson", "TooDeep", "Malformed"]),
});
export type InputRefused = typeof InputRefused.Type;

/**
 * The parameter schema of a structured input: JSON text of at most {@link INPUT_TEXT_BOUND} characters, and nothing else.
 *
 * A structured parameter is text and never `Schema.Unknown` or a recursive schema, because the server would decode either with
 * no depth guard (INV-QD-305, ADR-QD-143). The handler decodes the text with {@link decodeInput}. A longer text is refused as an
 * invalid parameter before the handler runs.
 */
export const jsonTextParam = (description: string) =>
  Schema.String.check(Schema.isMaxLength(INPUT_TEXT_BOUND)).annotate({ description });

const reasonOf: (refusal: UntrustedRefusal) => InputRefused["reason"] = UntrustedRefusal.$match({
  NotJson: (): InputRefused["reason"] => "NotJson",
  TooDeep: (): InputRefused["reason"] => "TooDeep",
  Malformed: (): InputRefused["reason"] => "Malformed",
});

/**
 * `text` decoded as `schema` through core's `untrustedDecoder`: text parse, depth guard, strict keys, strict decode.
 *
 * The decoder is the one every untrusted seam uses (`UNTRUSTED_DECODE_BUDGET` does not move), with `unknownKeys: "refuse"` so an
 * extra key is `Malformed`. A refusal is {@link InputRefused} for `field`, never the decoder's own message, which quotes input.
 */
export const decodeInput = <S extends Schema.ConstraintDecoder<unknown>>(
  field: string,
  text: string,
  schema: S,
): Effect.Effect<S["Type"], InputRefused> =>
  Effect.fromResult(
    Result.mapError(
      untrustedDecoder(schema, { unknownKeys: "refuse" }).decodeText(text),
      (refusal): InputRefused => ({ _tag: "InputRefused", field, reason: reasonOf(refusal) }),
    ),
  );

/**
 * The fixture rows an agent gives: what each port would answer, and nothing else, in the pin codec's own shapes.
 *
 * `simulate` reads them from its `fixtures` text and `draft_fixtures` from its `rows` text, so the two tools take one definition of
 * a row, shared with the dock's stored pins.
 */
export const FixturesText = Schema.Struct({
  attributes: PinWire.fields.input.fields.attributes,
  relationships: PinWire.fields.input.fields.relationships,
  history: PinWire.fields.input.fields.history,
  signatures: PinWire.fields.input.fields.signatures,
});
export type FixturesText = typeof FixturesText.Type;
