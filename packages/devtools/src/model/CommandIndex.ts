/**
 * The caused-by join: which recorded Command a decision belongs to, by trace id and by nothing else.
 *
 * A host that records its Commands (an Effect UI page, through `devtoolsTimeTravel`) hands the model a
 * {@link CommandIndex} as plain data, so no `effect/ui` type reaches this package. {@link causedBy} reads a
 * record against it and answers one of four worded states, never a blank and never "no cause": a decision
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
 * oldest entries to make room. `Untraced` is a fact about the record and not the index: it carries no trace id,
 * as every record made under core's native tracer does (ADR-QD-234), so nothing can be joined to it and the
 * index was never asked.
 */
export type CausedBy = Data.TaggedEnum<{
  Command: { readonly name: string; readonly path: string };
  NoCommandRecorded: {};
  NotRecording: {};
  Untraced: {};
}>;

export const CausedBy = Data.taggedEnum<CausedBy>();

/**
 * The Command that caused `record`, or why none is named.
 *
 * Pure. A record with no trace id has nothing to join on and answers `Untraced`, whatever the index covers; a
 * trace the index holds answers its Command; an unindexed trace answers `NotRecording` when the record is not at or
 * after `coversFrom` (older, or of unknown time) and `NoCommandRecorded` otherwise.
 *
 * The record's `at` is the clock of the process that decided and `coversFrom` the page's, so the boundary is exact
 * only where the two share a clock, as a development server and its page on one machine do; a skew between two
 * machines moves the boundary by that skew, and BEH-QD-1074 states it as the join's limit.
 */
export const causedBy = (
  record: { readonly at: number; readonly traceId?: string | undefined },
  index: CommandIndex,
): CausedBy => {
  if (record.traceId === undefined || record.traceId === "") return CausedBy.Untraced();
  const command = index.byTrace.get(record.traceId);
  if (command !== undefined) return CausedBy.Command({ name: command.name, path: command.path });
  // A stamp that is not a number (an unknown time) is not shown to be inside the span the index covers. Both sides are
  // epoch milliseconds of a wall clock, one clock on one machine; the doc above states the limit across two.
  return record.at >= index.coversFrom ? CausedBy.NoCommandRecorded() : CausedBy.NotRecording();
};

/**
 * `index` held at its newest {@link COMMAND_INDEX_BOUND} Commands by `seq`, the index itself when it is within the bound.
 *
 * A host bounds its own index and moves `coversFrom` when it drops one, because only it knows when a dropped Command ran.
 * The model cannot date what it drops, so past the bound it keeps the newest and moves `coversFrom` out of reach: the
 * held index then names the Commands it keeps and answers `NotRecording` for every other trace, which says the index
 * cannot speak for it, where leaving `coversFrom` as it was would read a dropped Command's decision as `none recorded`.
 */
export const newestCommands = (index: CommandIndex): CommandIndex => {
  if (index.byTrace.size <= COMMAND_INDEX_BOUND) return index;
  const newest = [...index.byTrace].sort(([, a], [, b]) => b.seq - a.seq).slice(0, COMMAND_INDEX_BOUND);
  return { coversFrom: Number.POSITIVE_INFINITY, byTrace: new Map(newest) };
};
