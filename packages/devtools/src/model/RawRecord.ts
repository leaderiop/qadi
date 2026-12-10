/**
 * The raw JSON a reviewer copies from a timeline entry or a sandbox lane entry, and the sentence that says what was erased.
 *
 * `rawRecordJson` takes a `TimelineEntry` or a `SandboxLaneEntry` and nothing else. A timeline's records reached it through
 * a sink delivery, which projected each by the sink's own redaction (ADR-QD-235), so what is held is
 * already what that audience may see and this module applies no redaction of its own: a second
 * projection would make the copy differ from what the sink received, and a value that did not pass
 * through the one delivery (a question, a simulation outcome) has no business here (INV-QD-487). A lane entry's
 * record reached the lane through the sandbox's own sink the same way (its redaction is the identity, because its
 * audience is the viewer who armed the sandbox), and its text names where it came from (ADR-QD-248, BEH-QD-1035).
 *
 * The text is core's `encodeSinkRecordString`, the encoding the sink's own wire uses, and not a
 * rendering of the held object: the held object's key order and class fields are not the wire's.
 * It is computed when asked, so the timeline keeps one copy of a record and not two (ADR-QD-246).
 */
import * as Data from "effect/Data";
import * as HashMap from "effect/HashMap";
import * as Result from "effect/Result";
import { encodeSinkRecordString } from "@qadi/core";
import type { DecisionRecord } from "@qadi/core";
import { faultsText } from "./FaultsText.ts";
import type { SandboxLaneEntry, SandboxOrigin } from "./SandboxLane.ts";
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

const byName = ([a]: readonly [string, unknown], [b]: readonly [string, unknown]): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * What a lane entry's origin says in the copied text: the subject's phrase, each armed fault and each hold in name order, when the
 * sandbox was activated and who activated it. The viewer's phrases and the closed tags, never a value of the record.
 */
const originText = (origin: SandboxOrigin): string =>
  JSON.stringify({
    subject: origin.subjectPhrase,
    faults: HashMap.toEntries(origin.faults)
      .sort(byName)
      .map(([port, fault]) => ({ port, phrase: faultsText.phrase(port, fault) })),
    holds: HashMap.toEntries(origin.holds)
      .sort(byName)
      .map(([question, hold]) => ({ question, hold: hold._tag })),
    activatedAt: origin.activatedAt,
    operator: origin.operator,
  });

/**
 * The entry's record as the sink's canonical JSON text.
 *
 * A decision entry encodes its decision record, and an orphan its obligation record: each entry
 * holds exactly one record, so the text is one line of JSON. A lane entry's text is one object of two keys,
 * `sandbox` (where the record was decided) and `record` (the same canonical text a timeline entry would give,
 * embedded as it is), so a copied lane record says it came from the sandbox.
 */
export const rawRecordJson = (entry: TimelineEntry | SandboxLaneEntry): RawRecordJson => {
  const held = "origin" in entry ? entry.entry : entry;
  const encoded = encodeSinkRecordString(held._tag === "TimelineDecision" ? held.decision : held.obligations);
  if (Result.isFailure(encoded)) return RawRecordJson.NotEncodable({ reason: encoded.failure.refusal._tag });
  return RawRecordJson.Encoded({
    text: "origin" in entry ? `{"sandbox":${originText(entry.origin)},"record":${encoded.success}}` : encoded.success,
  });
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
