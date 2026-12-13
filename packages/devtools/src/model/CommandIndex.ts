/**
 * The caused-by join: which recorded Command a decision belongs to, by trace id and by nothing else.
 *
 * A host that records its Commands (an Effect UI page, through `devtoolsTimeTravel`) hands the model a
 * {@link CommandIndex} as plain data, so no `effect/ui` type reaches this package. {@link causedBy} reads a
 * record against it and answers one of three worded states, never a blank and never "no cause": a decision
 * whose trace no recorded Command started is an answer about the recording, not a claim about the decision
 * (INV-QD-516). The join is presentation only and changes no verdict, row or inspector state (INV-QD-478).
 *
 * It joins by the exact trace id of a recorded `CommandStarted` and never by a time window, which would
 * attribute a decision to whatever Command ran nearby (ADR-QD-249, T-127-38).
 */
import * as Data from "effect/Data";

/**
 * The Commands a host has recorded, newest `COMMAND_INDEX_BOUND` of them, keyed by the trace id each started.
 *
 * `coversFrom` is when the index began to speak for decisions, in epoch milliseconds: recording started then, or
 * the oldest Command it still holds does. A record stamped before it may have been caused by a Command the index
 * never saw or has since dropped, so the index cannot say it was not (`NotRecording`). `seq` is the Command's place
 * in the host's log, the order the bound drops by.
 */
export interface CommandIndex {
  readonly coversFrom: number;
  readonly byTrace: ReadonlyMap<
    string,
    { readonly name: string; readonly path: string; readonly seq: number }
  >;
}

/**
 * The most Commands the model holds from a host's index.
 *
 * A long session runs more Commands than a reader can use, and the join answers for the recent decisions the log
 * still shows, so the newest five hundred are kept and `ModelBounds` reports how many are (T-127-114).
 */
export const COMMAND_INDEX_BOUND = 500;

/**
 * What a record's trace says of the Command behind it.
 *
 * `NoCommandRecorded` and `NotRecording` are different facts: the first is a miss inside the span the index
 * covers, the second a record the index cannot speak for because it began after the record, or dropped its
 * oldest entries to make room.
 */
export type CausedBy = Data.TaggedEnum<{
  Command: { readonly name: string; readonly path: string };
  NoCommandRecorded: {};
  NotRecording: {};
}>;

export const CausedBy = Data.taggedEnum<CausedBy>();

/**
 * The Command that caused `record`, or why none is named.
 *
 * Pure. A record with no trace id has nothing to join on and answers `NoCommandRecorded`, whatever the index
 * covers; a trace the index holds answers its Command; an unindexed trace answers `NotRecording` when the record
 * is older than `coversFrom` and `NoCommandRecorded` otherwise.
 */
export const causedBy = (
  record: { readonly at: number; readonly traceId?: string | undefined },
  index: CommandIndex,
): CausedBy => {
  if (record.traceId === undefined || record.traceId === "") return CausedBy.NoCommandRecorded();
  const command = index.byTrace.get(record.traceId);
  if (command !== undefined) return CausedBy.Command({ name: command.name, path: command.path });
  return record.at < index.coversFrom ? CausedBy.NotRecording() : CausedBy.NoCommandRecorded();
};
