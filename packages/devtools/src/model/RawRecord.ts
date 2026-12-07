/**
 * The raw JSON a reviewer copies from a timeline entry, and the sentence that says what was erased.
 *
 * Stub for the failing-test commit: the encoding follows in the next one.
 */
import * as Data from "effect/Data";
import type { TimelineEntry } from "./Timeline.ts";

/** What copying an entry's raw record answers: the text, or why there is none. */
export type RawRecordJson = Data.TaggedEnum<{
  Encoded: { readonly text: string };
  NotEncodable: { readonly reason: string };
}>;

export const RawRecordJson = Data.taggedEnum<RawRecordJson>();

export const rawRecordJson = (_entry: TimelineEntry): RawRecordJson =>
  RawRecordJson.NotEncodable({ reason: "not implemented" });
