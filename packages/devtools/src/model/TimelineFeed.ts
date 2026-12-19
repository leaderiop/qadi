/**
 * One timeline read, owned by a scope, behind the one store a host holds.
 *
 * The dock model and the public `useTimeline` hook read a source the same way, so
 * the read lives here once. The store is the feed's for its whole life, and a capacity
 * change is that store's own `resize` (ADR-QD-191); the scope is the read's lifetime,
 * so closing it interrupts the read and, with an SSE source, closes its connection
 * (ADR-QD-137).
 *
 * Exported from the package root (ADR-QD-173): a shell builds it in a scope it owns.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import type { DroppedRecords, StoredRecord } from "@qadi/core";
import { makeConfigure } from "./ConfigurePrologue.ts";
import { ConnectionView, sameConnection, watchConnections } from "./Connection.ts";
import { fromSource, ledgerOf, NO_LEDGER, sameLedger, type DropLedger, type SourceStages } from "./DropLedger.ts";
import { callAll, idleStore, makeExternalStore, sameFields, type ReadableStore } from "./ExternalStore.ts";
import { makeFrameBatchUnsafe } from "./FrameBatch.ts";
import { SourceState, sourceFromRecords, type Source, type SourceConnection } from "./Source.ts";
import { makeStatedRun, type RunPlan } from "./StatedRun.ts";
import { DEFAULT_TIMELINE_CAPACITY, emptyTimeline } from "./Timeline.ts";
import {
  EMPTY_AT_DEFAULT_BOUND,
  makeTimelineStore,
  NO_PAIRED_ROWS,
  runSource,
  type TimelineStore,
} from "./TimelineStore.ts";

/**
 * What a feed reads and how much it keeps.
 *
 * The source is compared by identity when the feed is configured again, so a host memoises
 * it (ADR-QD-192), the capacity by the bound it means: an omitted one is
 * `DEFAULT_TIMELINE_CAPACITY`.
 */
export interface TimelineFeedInputs {
  readonly capacity?: number | undefined;
  /** A new source (or capacity) supersedes the previous read. */
  readonly source?: Source | undefined;
}

/**
 * Where the timeline's read stands, as a closed set of states.
 *
 * A stop must be stated, not left as a timeline that looks current.
 */
export type TimelineStatus = Data.TaggedEnum<{
  /** The read has not stopped: it is running, has ended by itself, or there was nothing to read. */
  Reading: {};
  /**
   * The read's own work ended on anything but success, an interruption it gave itself
   * included. An interruption from outside (a new source, none, a capacity change, the scope
   * closing), a source that ends by itself and a restart never stop it. `reason` is
   * `causeMessage`'s text of the cause: a `Cause.pretty` trace with stack frames and checkout
   * paths whenever one renders, and the one placeholder when the failed value cannot be read,
   * so the feed always states that it stopped. It is for the host's own process and must not
   * cross a trust boundary. The entries it delivered stay.
   */
  Stopped: { readonly reason: string };
}>;

export const TimelineStatus = Data.taggedEnum<TimelineStatus>();

/**
 * One value, so a repeat `set` notifies nothing. Every feed and the pre-build status store
 * show it, so it is frozen, and a host's write to it throws instead of reaching them all.
 */
const READING: TimelineStatus = Object.freeze(TimelineStatus.Reading());

/**
 * Where the read stands, and the one command that reads the current source again.
 *
 * `restart` replays the source's backlog into the same timeline, and the timeline's
 * dedupe keeps each entry single. It does nothing once the feed's scope has closed.
 */
export interface TimelineStatusReadout {
  /**
   * Registers a listener, and returns the function that removes it. Every listener is called,
   * and then what they threw is rethrown out of whatever published: one value as itself,
   * several as one `AggregateError` (ADR-QD-177). A throw on the `Reading` that `restart` or
   * `configure` publishes is rethrown once the new read has started, so the status never says
   * `Reading` with nothing reading (ADR-QD-194). A throw on a publish from the read itself is
   * not rethrown: the status is held, and the throw is lost with the read's fiber.
   */
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => TimelineStatus;
  readonly restart: () => void;
}

export interface TimelineFeed {
  /**
   * The one store for the feed's life, never replaced: a capacity change is its `resize`,
   * which empties it at the new bound.
   * Every listener on its `subscribe` is called, and it runs on every record; what they
   * threw is rethrown out of whatever published, and the rest of that call does not run,
   * except that a capacity change goes on to start the read that refills it, whose throw is
   * rethrown after it (see `configure`).
   */
  readonly timeline: TimelineStore;
  /** Where the read stands. */
  readonly status: TimelineStatusReadout;
  /**
   * Every record the current read has lost, by stage (DVDATA-07).
   *
   * Starts at zero in every stage with each new read (a new source, a capacity change or a
   * restart), and `clear` on the timeline does not reset it, because emptying the view recovers
   * nothing. The source's two stages are carried from its `dropped` reading after each backlog
   * and live chunk, never polled on their own; a source that gives none reads unknown in both.
   */
  readonly drops: ReadableStore<DropLedger>;
  /**
   * What the source is doing: `NoSource` with none configured, `InProcess` for a read with no
   * connections, otherwise `Stream` with the state the source reports, followed as it changes.
   *
   * Reset with each new read, so a new source never shows the old one's last state: a configured
   * source reads `Stream { Connecting }` until its read answers, because only a stream source's
   * read waits.
   */
  readonly connection: ReadableStore<ConnectionView>;
  /**
   * How many live records wait for a frame, or `undefined` when the feed was built with no frame
   * (DVMOD-03). Read when the model's `bounds` recomputes; it publishes nothing of its own.
   */
  readonly pendingCount: () => number | undefined;
  /** The most records the pending batch holds: the capacity of the read in progress, or `undefined` with no frame. */
  readonly pendingBound: () => number | undefined;
  /**
   * Re-reads only when the effective capacity or the source moved: a configure in which
   * no field moved changes nothing. An omitted capacity and `DEFAULT_TIMELINE_CAPACITY`
   * are one bound. A capacity the timeline refuses throws
   * before anything moves and leaves the inputs, the timeline and the read as they were.
   * Does nothing once the feed's scope has closed. A capacity change publishes
   * the emptied timeline and then starts the read that refills it, from the same source or
   * a new one. Its resize and its read both run, whatever a listener throws on either, and
   * what they threw is rethrown after: one value as itself, both as one `AggregateError`,
   * the resize's first (ADR-QD-194, ADR-QD-177).
   */
  readonly configure: (inputs: TimelineFeedInputs) => void;
}

/**
 * What a feed is built with, and cannot be handed again: a scheduler does not change across
 * `configure`.
 *
 * Absent, every chunk the source's live stream yields is folded as it is pulled. With
 * `nextFrame`, live records wait in a batch bounded by the timeline's capacity and are folded
 * once per frame, after this effect completes; a host passes its animation frame wrapped in an
 * Effect (the model reads no timer of its own), and a frame that never completes leaves the
 * batch pending. Backlogs are not paced: a backlog is one fold either way.
 */
export interface TimelineFeedOptions {
  readonly nextFrame?: Effect.Effect<void> | undefined;
}

/**
 * The one normaliser of a timeline feed's inputs.
 *
 * An omitted field and one holding `undefined` become one field, the capacity is
 * compared by the bound it means, and a refused bound throws here, before anything
 * moves. The declared return type makes a new input a compile error until it is
 * listed here (ADR-QD-192).
 */
export const completeTimelineInputs = (
  inputs: TimelineFeedInputs,
): Required<TimelineFeedInputs> & { readonly capacity: number } => ({
  capacity: effectiveCapacity(inputs.capacity),
  source: inputs.source,
});

/** What a feed that gave no source reads: nothing, which ends at once. */
const NO_SOURCE: Source = sourceFromRecords([]);

/**
 * The bound a feed input means.
 *
 * An omitted capacity is `DEFAULT_TIMELINE_CAPACITY` and one the timeline refuses throws
 * `emptyTimeline`'s error, so a caller that checks first moves nothing for a refused
 * bound (ADR-QD-191).
 */
export function effectiveCapacity(capacity: number | undefined): number {
  return emptyTimeline({ capacity: capacity ?? DEFAULT_TIMELINE_CAPACITY }).capacity;
}

/**
 * The store a reader holds on the pass before its feed is built.
 *
 * Inert, so nothing can be fed into a store several components share: `accept`,
 * `acceptMany`, `clear`, `resize` and `setPaused` change nothing, and it is never paused.
 */
export const idleTimeline: TimelineStore = {
  ...idleStore(EMPTY_AT_DEFAULT_BOUND),
  live: idleStore(EMPTY_AT_DEFAULT_BOUND),
  paired: () => NO_PAIRED_ROWS,
  pairCount: () => 0,
  accept: () => {},
  acceptMany: () => {},
  lost: () => 0,
  clear: () => {},
  resize: () => false,
  setPaused: () => {},
  isPaused: () => false,
};

/** What a hook reads on the pass before the feed exists. */
export const idleTimelineStatus: TimelineStatusReadout = {
  ...idleStore(READING),
  restart: () => {},
};

/**
 * Builds the feed bare in the caller's scope; closing it interrupts the read.
 *
 * The feed takes its inputs only through `configure` (ADR-QD-192), so a bare feed holds
 * the default capacity and reads no source until it is handed one. Its options are fixed at
 * construction: with `nextFrame`, each read forks one flusher beside its live stream, which
 * waits for a pending record, then for the frame, then folds the batch in one `acceptMany`.
 * The flusher is part of the read, so a newer read, a restart or the scope closing interrupts
 * it, and a listener that throws on a flush ends the read as it does on any other record.
 */
export const makeTimelineFeed = (options?: TimelineFeedOptions): Effect.Effect<TimelineFeed, never, Scope.Scope> =>
  makeObservedTimelineFeed(options, () => {}, { accept: () => {}, carry: () => {} });

/**
 * The feed, and a call to `moved` whenever something the model's `bounds` counts moves without a
 * publish of any store it listens to: the pending batch emptied by a restart or a flush, and the
 * pair index folded while the view is paused. The dock model passes its `bounds` refresh, which
 * reads plain counts and publishes nothing when they match, so a fold that publishes anyway costs
 * one comparison. `coverage` is handed the records each fold admitted as new slots, just before the fold publishes, so a
 * record is counted once when it arrives and one the ring evicts stays counted, and the ledger of each read that ends
 * (ADR-QD-247, INV-QD-496). Package-private
 * (ADR-QD-099): the public builder passes nothing for either.
 */
export const makeObservedTimelineFeed = Effect.fn("qadi.devtools.makeTimelineFeed")(function* (
  options: TimelineFeedOptions | undefined,
  moved: () => void,
  coverage: {
    readonly accept: (records: ReadonlyArray<StoredRecord>) => void;
    /** Told the ledger of the read that is ending, as the next one begins, so its losses outlive it. */
    readonly carry: (ledger: DropLedger) => void;
  },
): Effect.fn.Return<TimelineFeed, never, Scope.Scope> {
  // Coverage counts what the fold admitted, so a backlog a restart delivers again adds nothing (INV-QD-496).
  const timeline = makeTimelineStore({ admitted: coverage.accept });
  const nextFrame = options?.nextFrame;
  const batch = nextFrame === undefined ? undefined : makeFrameBatchUnsafe(DEFAULT_TIMELINE_CAPACITY);

  const status = makeExternalStore<TimelineStatus>(READING);
  // What the current read has lost: the source's own stages as it last said them, and the model's
  // two counts of this read. The batch's and the store's counts are cumulative, so each read
  // measures against the value it started from.
  const drops = makeExternalStore<DropLedger>(NO_LEDGER);
  let sourceStages: SourceStages = NO_LEDGER;
  let lostToRing = 0;
  let overflowBase = 0;
  const publishDrops = (): void => {
    const next = ledgerOf(sourceStages, lostToRing, (batch?.overflow() ?? 0) - overflowBase);
    if (!sameLedger(drops.getSnapshot(), next)) drops.set(next);
  };
  // What the source is doing; a view equal to the one shown notifies nothing.
  const connection = makeExternalStore<ConnectionView>(ConnectionView.NoSource());
  const publishConnection = (next: ConnectionView): void => {
    if (!sameConnection(connection.getSnapshot(), next)) connection.set(next);
  };
  // One read at a time; a source that went away is replaced by an empty one.
  const reads = yield* makeStatedRun((reason) => status.set(TimelineStatus.Stopped({ reason })));
  const plan = (): RunPlan => ({
    starting: () => {
      // The pending batch belongs to the read that is starting, so what an older read left in it goes first.
      batch?.reset(inputs.held().capacity);
      // The ledger belongs to the read too. The batch's overflow outlives its reset, so the read starts from it.
      sourceStages = NO_LEDGER;
      lostToRing = 0;
      overflowBase = batch?.overflow() ?? 0;
      callAll(
        [
          // The ledger of the read that ends goes to the coverage window before it is reset: the window outlives the read.
          () => coverage.carry(drops.getSnapshot()),
          () => drops.set(NO_LEDGER),
          () => status.set(READING),
          () =>
            publishConnection(
              inputs.held().source === undefined
                ? ConnectionView.NoSource()
                : ConnectionView.Stream({ state: SourceState.Connecting() }),
            ),
          moved,
        ],
        "More than one step of the timeline feed's start threw.",
      );
    },
    engine: ({ current, guard }) => {
      // The timeline folds first, and the ledger follows whatever a listener threw on that publish. A
      // listener may reconfigure from inside that publish (ADR-QD-194): this read is then no longer
      // current and its loss belongs to no ledger, so neither count nor publish reaches the new read's.
      const accept = guard((records: ReadonlyArray<StoredRecord>) => {
        const before = timeline.lost();
        callAll(
          [
            // The store tells `coverage` which records took a slot, just before it publishes, so the one `bounds`
            // recompute the fold's publish causes already reads the new counts and a batch is still one publish of
            // it; what the ring keeps and later evicts does not change what was counted.
            () => timeline.acceptMany(records),
            () => {
              if (current()) lostToRing += timeline.lost() - before;
            },
            () => {
              if (current()) publishDrops();
            },
            // The flush emptied the batch and a paused fold moved the pair index, which no store `bounds` hears of.
            moved,
          ],
          "More than one step of the timeline feed's fold threw.",
        );
      });
      const counted = guard((dropped: DroppedRecords | undefined) => {
        sourceStages = fromSource(dropped);
        publishDrops();
      });
      const configured = inputs.held().source;
      const source = configured ?? NO_SOURCE;
      // With no source configured the empty stand-in states nothing: the view stays `NoSource`.
      const connected =
        configured === undefined
          ? undefined
          : (connections: ReadonlyArray<SourceConnection> | undefined) =>
              watchConnections(connections, guard(publishConnection));
      if (batch === undefined || nextFrame === undefined) {
        return runSource({ acceptMany: accept }, source, { counted, connected });
      }
      const offer = guard((records: ReadonlyArray<StoredRecord>) => {
        batch.offer(records);
        publishDrops();
      });
      // A flusher of a read that was replaced during its frame stops before it takes the new read's records.
      const flusher = Effect.gen(function* () {
        while (current()) {
          yield* batch.ready;
          yield* nextFrame;
          if (!current()) return;
          const records = batch.take();
          yield* Effect.sync(() => accept(records));
        }
      });
      return Effect.all(
        [runSource({ acceptMany: accept }, source, { live: offer, counted, connected }), flusher],
        { concurrency: 2, discard: true },
      ).pipe(
        // A source that fails hands over what it delivered before it did, and the flusher dies with it,
        // so what still waits for a frame is folded here: the entries a read delivered stay (BEH-QD-927).
        // A read that was replaced or closed is not current, and its batch is the next read's.
        Effect.ensuring(
          Effect.sync(() => {
            if (current() && batch.pending() > 0) accept(batch.take());
          }),
        ),
      );
    },
  });
  const restart = () => reads.start(plan());
  // Past the check an input moved, so the read starts again whichever one it was; both
  // steps run whatever a listener throws on either, and `resize` throws only from its
  // publish, after it has resized. Each step reads the held inputs when it runs, so a
  // nested `configure` from a listener decides the capacity and the source.
  const inputs = makeConfigure(
    reads,
    { initial: completeTimelineInputs({}), complete: completeTimelineInputs, same: sameFields },
    () =>
      callAll(
        [() => timeline.resize(inputs.held().capacity), restart],
        "More than one step of the timeline feed's configure threw.",
      ),
  );

  return {
    timeline,
    status: { subscribe: status.subscribe, getSnapshot: status.getSnapshot, restart },
    drops: { subscribe: drops.subscribe, getSnapshot: drops.getSnapshot },
    connection: { subscribe: connection.subscribe, getSnapshot: connection.getSnapshot },
    pendingCount: () => batch?.pending(),
    pendingBound: () => batch?.bound(),
    configure: inputs.configure,
  };
});
