/**
 * The raw JSON a reviewer copies from a timeline entry, and the sentence that says what was erased.
 *
 * `rawRecordJson` takes a `TimelineEntry` and nothing else. A timeline's records reached it through
 * a sink delivery, which projected each by the sink's own redaction (ADR-QD-235), so what is held is
 * already what that audience may see and this module applies no redaction of its own: a second
 * projection would make the copy differ from what the sink received, and a value that did not pass
 * through the one delivery (a question, a simulation outcome) has no business here (INV-QD-487).
 *
 * The text is core's `encodeSinkRecordString`, the encoding the sink's own wire uses, and not a
 * rendering of the held object: the held object's key order and class fields are not the wire's.
 * It is computed when asked, so the timeline keeps one copy of a record and not two (ADR-QD-246).
 */
import * as Data from "effect/Data";
import * as Result from "effect/Result";
import { encodeSinkRecordString } from "@qadi/core";
import type { DecisionRecord } from "@qadi/core";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * What copying an entry's raw record answers: the text, or why there is none.
 *
 * `NotEncodable` carries the refusal's tag and nothing of the record, so a refusal can be shown
 * and logged without the content the encoder could not represent.
 */
export type RawRecordJson = Data.TaggedEnum<{
  Encoded: { readonly text: string };
  NotEncodable: { readonly reason: string };
}>;

export const RawRecordJson = Data.taggedEnum<RawRecordJson>();

/**
 * The entry's record as the sink's canonical JSON text.
 *
 * A decision entry encodes its decision record, and an orphan its obligation record: each entry
 * holds exactly one record, so the text is one line of JSON.
 */
export const rawRecordJson = (entry: TimelineEntry): RawRecordJson => {
  const encoded = encodeSinkRecordString(entry._tag === "TimelineDecision" ? entry.decision : entry.obligations);
  return Result.isSuccess(encoded)
    ? RawRecordJson.Encoded({ text: encoded.success })
    : RawRecordJson.NotEncodable({ reason: encoded.failure.refusal._tag });
};

/** `n` and its noun, singular at one. */
const counted = (n: number, noun: string): string => `${String(n)} ${noun}${n === 1 ? "" : "s"}`;

/**
 * What a record's redaction took out of it, as one sentence, or `undefined` when it recorded
 * nothing erased.
 *
 * Every class `erased` names, in the order the log grid states them: the whole record, the resource
 * id, resource fields, text values, then the paths where text was erased. A class counted zero is
 * not listed. Distinct from `erasedInputOf` (`Replay.ts`), which says only what changes a replay's
 * input.
 */
export const erasedText = (erased: DecisionRecord["erased"]): string | undefined => {
  if (erased === undefined) return undefined;
  const parts = [
    ...(erased.total === true ? ["the whole record"] : []),
    ...(erased.resourceId === undefined || erased.resourceId === 0 ? [] : ["the resource id"]),
    ...(erased.resourceFields === undefined || erased.resourceFields === 0
      ? []
      : [counted(erased.resourceFields, "resource field")]),
    ...(erased.text === undefined || erased.text === 0 ? [] : [counted(erased.text, "text value")]),
  ];
  const where = erased.paths === undefined || erased.paths.length === 0 ? "" : ` at ${erased.paths.join(", ")}`;
  const body = `${parts.join(", ")}${where}`.trimStart();
  return body === "" ? undefined : `erased by this record's redaction: ${body}`;
};
