/**
 * Where the devtools gets its records, and the ways one is wired.
 *
 * Everything downstream of this module reads a `Source` and never a transport,
 * so the timeline, the pairing and the screens are all testable against arrays
 * of records. That mirrors the split `DecisionSink` already made in the other
 * direction: core knows nothing about transports because the port is write-only,
 * and the devtools knows nothing about them because a `Source` is the only shape
 * it consumes.
 *
 * **A record log is two things, read together.** `backlog` is what a process
 * already decided, and `live` is what it decides next. They come from one scoped
 * `read`, not two fields a consumer runs one after the other, so a source that
 * can answer both — a `DecisionLog` — hands them over atomically: nothing made
 * between the two is lost, and nothing is handed over twice. A `DecisionLog` is
 * a `Source` as it is, with no adapter; `sourceFromStream` (`StreamSource.ts`) is the HTTP
 * source, the second implementation of the same seam, fetching the decision stream through the
 * host's `HttpClient`.
 */
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import type * as Filter from "effect/Filter";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import type { DecodeRefusal, DroppedRecords, StoredRecord } from "@qadi/core";
import {
  addDropped,
  DEFAULT_LOG_CAPACITY,
  decodeRefusalAnnotations,
  decodeStoredRecordString,
  GapCount,
  NO_DROPS,
  storedRecordOrder,
  thrownName,
} from "@qadi/core";

/** What one `read` of a source hands its reader. */
export interface SourceRead {
  /**
   * Records made before the reader started watching, when the source can
   * produce them.
   *
   * Optional rather than an empty default, and the distinction carries meaning:
   * absent is "this source cannot answer for the past" — a connection whose
   * prelude did not arrive in time, or a merge of sources none of which could —
   * while an empty array is "it can, and there is nothing". A reader can say
   * "no history available" for the first and "no decisions yet" for the second.
   */
  readonly backlog?: ReadonlyArray<StoredRecord>;
  /** Records made after the backlog was taken. Ends when the read's scope closes. */
  readonly live: Stream.Stream<StoredRecord>;
  /**
   * What this read has lost so far, as `@qadi/core` counted it from cursor `seq` gaps (BEH-QD-911).
   *
   * Absent means a host-built source that counts nothing, which a reader takes as unknown and
   * never as nothing lost; every source this package builds sets it. Carried and combined here,
   * never computed (ADR-QD-237).
   */
  readonly dropped?: Effect.Effect<DroppedRecords> | undefined;
  /**
   * The state of each HTTP connection this read holds, in the order its parts were read (ADR-QD-237).
   *
   * Absent means an in-process source, which has no connection to be in a state of; a merge
   * concatenates its parts' and leaves it absent when no part has one.
   */
  readonly connections?: ReadonlyArray<SourceConnection> | undefined;
}

/**
 * Why a connection that was open is not: the server's non-success status, a transport failure, or a
 * body that ended.
 *
 * Closed, and carrying no error or response text (a status is a number, the rest are tags), so a
 * state can be shown and logged without leaking what a server or a transport said.
 */
export type DisconnectCause = Data.TaggedEnum<{
  Status: { readonly status: number };
  Transport: {};
  Ended: {};
}>;

/** Constructors and guards for {@link DisconnectCause}. */
export const DisconnectCause = Data.taggedEnum<DisconnectCause>();

/**
 * Where one HTTP connection of a source stands. A closed union, so a status strip and an empty
 * state can be a total match over it.
 *
 * `Refused` is terminal: the server answered 401, 403 or another 4xx that is not 408 or 429, or a 2xx
 * whose media type is not `text/event-stream` (a login page a redirect led to), and the source makes
 * no further request. `Disconnected` is retried, after a backoff that
 * `Connecting` follows.
 */
export type SourceState = Data.TaggedEnum<{
  Connecting: {};
  Connected: {};
  Refused: { readonly status: number };
  Disconnected: { readonly cause: DisconnectCause };
}>;

/** Constructors and guards for {@link SourceState}. */
export const SourceState = Data.taggedEnum<SourceState>();

/** One connection's state: the current one, and every change from now on. */
export interface SourceConnection {
  readonly current: Effect.Effect<SourceState>;
  readonly changes: Stream.Stream<SourceState>;
}

/**
 * Where the devtools gets its records: one scoped read of the past and the
 * future together.
 *
 * Scoped, because a live half holds a subscription or a connection, and closing
 * the panel must release it. One read rather than a `backlog` effect beside a
 * `live` stream, because two fields run independently cannot be atomic: a
 * consumer that read the backlog and then subscribed lost whatever happened
 * between (ARCH-11 C9), and one that ran `live` without `backlog` had no way to
 * know.
 */
export interface Source {
  readonly read: Effect.Effect<SourceRead, never, Scope.Scope>;
}

/**
 * A fixed set of records, and nothing live.
 *
 * For tests, for replaying a captured session, and for rendering a snapshot
 * somebody exported. The whole timeline is exercisable without a transport.
 */
export const sourceFromRecords = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

/**
 * The two bounds every source passes to `decodeDecisionStream`, checked at construction.
 *
 * Checked here, at construction, rather than when the stream is first pulled, for the same
 * reason `makeDecisionLog` validates its capacity: a panel that mounts cleanly and then raises a
 * defect from inside a stream the moment someone opens it is the worst place to learn this.
 * `who` names the constructor in the message.
 */
export const checkedReadBounds = (
  who: string,
  options: { readonly capacity?: number | undefined; readonly syncTimeout?: Duration.Input | undefined },
): { readonly capacity: number; readonly syncTimeout: Duration.Input | undefined } => {
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(
      `${who}: capacity must be a positive integer, got ${capacity} — ` +
        "zero is refused because a sliding queue of zero keeps nothing, and a reader of zero " +
        "would silently stream nothing",
    );
  }
  // `NaN` decodes to a zero duration, so the raw number is tested too, and zero stays valid.
  // Absent is core's default.
  const syncTimeout = options.syncTimeout;
  if (syncTimeout !== undefined) {
    const wait = Duration.fromInput(syncTimeout);
    if (
      Option.isNone(wait) ||
      !Duration.isFinite(wait.value) ||
      Duration.isNegative(wait.value) ||
      (typeof syncTimeout === "number" && !Number.isFinite(syncTimeout))
    ) {
      throw new Error(
        `${who}: syncTimeout must be a finite, non-negative duration, got ${String(syncTimeout)} — ` +
          "an infinite wait holds every backlog frame unbounded while a server never sends synced",
      );
    }
  }
  return { capacity, syncTimeout };
};

/**
 * One record frame's data as a record, or `None` after reporting why not: `decodeFrame`'s answer in the
 * shape `decodeDecisionStream`'s `decodeRecord` takes.
 */
export const recordDecoder =
  (onMalformed: ((frame: string, refusal: DecodeRefusal) => void) | undefined) =>
  (data: string): Effect.Effect<Option.Option<StoredRecord>> =>
    Effect.map(decodeFrame(onMalformed)(data), Result.getSuccess);

/** What a source that counts nothing contributes to a merge: no queue drops, an unknown gap. */
const UNCOUNTED: DroppedRecords = { serverQueue: 0, disconnectGap: GapCount.Unknown() };

/**
 * Several sources as one.
 *
 * A dock renders **one** timeline, and the deployment that most needs it has two
 * producers: a server deciding during the render and a browser re-checking after
 * it. Their records share an `evaluationId` — which is what
 * `EvaluateOptions.evaluationId` exists for — so pairing them is the point, and
 * `pairedEntries` can only pair what is in one `Timeline`.
 *
 * Each part is read once, in the merged read's scope, so every part keeps its
 * own atomic handoff between backlog and live.
 *
 * **`backlog` is absent when every input's is absent**, and that is the part
 * worth reading twice. `Source` distinguishes absent — "this sink cannot answer
 * for the past" — from empty — "it can, and there was nothing"
 * ([BEH-QD-203](../../../spec/behaviors/27-devtools-timeline.md)). Merging two
 * live-only sources and answering `[]` would claim a history was checked when
 * none could be.
 *
 * Ordered by `at`, because the reader is one chronological table and two
 * processes interleave — by core's `storedRecordOrder`, the one order a stored
 * record is read in (INV-QD-039), so a merged backlog and the timeline cannot
 * disagree about where an unknown (`NaN`) time goes; `sort` is stable, so two
 * unknowns keep their arrival order. **`dropped` is the parts' counts added** with core's
 * `addDropped`, a part that has none counting as an unknown gap, and **`connections` are the
 * parts' concatenated**, absent when no part has one. **Not** deduplicated: a reconnect
 * re-reads, and the timeline already folds by evaluation id — doing it here as well would be
 * two places to be wrong.
 */
export const mergeSources = (sources: ReadonlyArray<Source>): Source => ({
  read: Effect.map(Effect.forEach(sources, (source) => source.read), (parts) => {
    const backlogs = parts.flatMap((part) => (part.backlog === undefined ? [] : [part.backlog]));
    const live = Stream.mergeAll(
      parts.map((part) => part.live),
      { concurrency: "unbounded" },
    );
    // A part that counts nothing is a part whose losses are unknown, not nil (INV-QD-470).
    const dropped = Effect.map(
      Effect.forEach(parts, (part) => part.dropped ?? Effect.succeed(UNCOUNTED)),
      (counts) => counts.reduce(addDropped, NO_DROPS),
    );
    // Concatenated in part order; absent, not empty, when no part has a connection to state.
    const connections = parts.flatMap((part) => part.connections ?? []);
    return {
      ...(backlogs.length === 0 ? {} : { backlog: backlogs.flat().sort(storedRecordOrder) }),
      live,
      dropped,
      ...(connections.length === 0 ? {} : { connections }),
    };
  }),
});

/**
 * One SSE frame to one stored record, or a reported drop.
 *
 * One call to `@qadi/core`'s `decodeStoredRecordString`, which parses, reads
 * the envelope, guards depth, validates and keeps the producer's label beside
 * the record; this adds only the report.
 *
 * A `FilterEffect` rather than a map: `Result.fail` skips the element, which is
 * exactly "this frame was not a record" without inventing a placeholder row or
 * failing the stream.
 */
const decodeFrame = (
  onMalformed: ((frame: string, refusal: DecodeRefusal) => void) | undefined,
): Filter.FilterEffect<string, StoredRecord, string> =>
(frame) =>
  Result.match(decodeStoredRecordString(frame), {
    onSuccess: (record) => Effect.succeed(Result.succeed(record)),
    onFailure: (error) => malformed(frame, error.refusal, onMalformed),
  });

/**
 * Reports the drop, then filters the frame out.
 *
 * The message is fixed, and the annotations are `@qadi/core`'s tag-only helper
 * plus the frame, so the describer's sentence and the decoder's own message
 * (text a sender chose) stay out of logs and spans (INV-QD-104, ADR-QD-153).
 */
const malformed = (
  frame: string,
  refusal: DecodeRefusal,
  onMalformed: ((frame: string, refusal: DecodeRefusal) => void) | undefined,
): Effect.Effect<Result.Result<never, string>> =>
  Effect.as(
    onMalformed === undefined
      ? Effect.logWarning("qadi/devtools: a frame was not a decision record").pipe(
        Effect.annotateLogs({ ...decodeRefusalAnnotations(refusal), "qadi.frame": frame }),
      )
      : Effect.try({ try: () => onMalformed(frame, refusal), catch: thrownName }).pipe(
        // A callback that throws must not end the stream. Only the thrown value's
        // name or type is logged: its message may carry the sender's text (INV-QD-104).
        Effect.catch((thrown) =>
          Effect.logWarning("qadi/devtools: onMalformed threw").pipe(
            Effect.annotateLogs({ "qadi.thrown": thrown }),
          )
        ),
      ),
    Result.fail(frame),
  );
