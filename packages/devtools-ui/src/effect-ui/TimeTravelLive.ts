/**
 * The real time-travel layer: a bounded message log, a registry of the page's roots and the service that
 * pauses them (ADR-QD-246, BEH-QD-991, BEH-QD-992, INV-QD-489).
 *
 * Resolved by `#timeTravel` under `development` only. The layer provides `MessageLog` (a ring buffer of the
 * last `size` entries, 1,000 by default, composed with the Command index below), `BrowserHost.Controllables` (every root a host mounts registers
 * here) and `DevtoolsTimeTravel`, whose `pauseAt(positions)` paints each registered root, at its own session's position, from the log through
 * `Controllable.pause`: Effect UI's frozen copy, which runs no Command, query, fetch, subscription or element
 * mount, so a paused page decides nothing. A host that keeps a log of its own composes this layer with
 * `MessageLog.fanout`.
 *
 * The same recorder keeps the page's Command index (ADR-QD-249, BEH-QD-1074): the Command that began each trace, by
 * trace id, held at the newest `COMMAND_INDEX_BOUND`, which the dock model reads as `commands` to join a decision to the
 * Command that caused it. It is one log among the recorder's, not a second recorder, and it only reads entries.
 */
import { COMMAND_INDEX_BOUND } from "@qadi/devtools";
import type { CommandIndex } from "@qadi/devtools";
import * as Cause from "effect/Cause";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import { MessageLog } from "effect/ui";
import * as UiHtml from "effect/ui/html";
import { PauseFailed } from "../PagePause.ts";
import type { LogPositions, PagePause, PauseReport } from "../PagePause.ts";
import { recordedAt } from "./Recorded.ts";
import { DevtoolsTimeTravel, TIME_TRAVEL_LOG_SIZE } from "./TimeTravelService.ts";
import type { TimeTravelOptions } from "./TimeTravelService.ts";

type Controllable = UiHtml.BrowserHost.Controllable;

/** The distinct instance paths one painted root could not show as they were. */
const unshownPaths = (painted: UiHtml.BrowserHost.Painted): number =>
  new Set([...painted.fellBack, ...painted.fallbacks, ...painted.skipped]).size;

/** A Command run's own key: the session, and the step and place in it that issued the run. */
const runOf = (entry: { readonly session: string; readonly issued: MessageLog.Issued }): string =>
  `${entry.session}\u0000${String(entry.issued.seq)}\u0000${String(entry.issued.index)}`;

/**
 * The Commands a page started, as a log: the Command that began each trace, newest `COMMAND_INDEX_BOUND` kept.
 *
 * A Command is held only when it is its trace's root (its `CommandStarted` has no `parentSpanId`). One that continues an
 * earlier trace through `Command.withParentSpan` did not begin it, so a decision made in that trace before it ran is not
 * named for it; a trace no recorded Command began reads `none recorded`. A trace that runs a second Command keeps the first.
 *
 * `seq` is the order the log saw them in, one count across every session, because a session numbers its own entries and
 * the bound drops the oldest across all of them. `coversFrom` is when recording began until the bound drops a Command.
 * After that a decision may belong to a dropped Command until that Command's last run under its trace has ended, so
 * `coversFrom` is out of reach while a dropped trace still runs, and then the latest time a dropped trace's last run ended.
 * Runs are followed only under a trace held or dropped while running, from `CommandStarted` to their one end entry
 * (`CommandEnded`, `CommandInterrupted` or a `Failed` naming the run), so what is followed is the runs in flight.
 */
const makeCommandIndexLog = (startedAt: number): { readonly log: MessageLog.MessageLog; readonly index: () => CommandIndex } => {
  const held = new Map<string, { readonly name: string; readonly path: string; readonly seq: number; readonly at: number }>();
  // Each followed run's trace, the runs in flight under each followed trace, and when a held trace's last run ended.
  const runs = new Map<string, string>();
  const inFlight = new Map<string, number>();
  const endedAt = new Map<string, number>();
  // Traces dropped from `held` while a run under them had not ended.
  const droppedRunning = new Set<string>();
  let seen = 0;
  let dropped = false;
  // The latest end of a dropped trace's last run: no decision after it can be a dropped Command's.
  let droppedUntil = startedAt;
  let snapshot: CommandIndex | undefined = undefined;

  const follow = (entry: MessageLog.CommandStarted) => {
    runs.set(runOf(entry), entry.traceId);
    inFlight.set(entry.traceId, (inFlight.get(entry.traceId) ?? 0) + 1);
  };
  const end = (run: string, at: number) => {
    const trace = runs.get(run);
    if (trace === undefined) return;
    runs.delete(run);
    const left = (inFlight.get(trace) ?? 1) - 1;
    if (left > 0) {
      inFlight.set(trace, left);
      return;
    }
    inFlight.delete(trace);
    if (droppedRunning.delete(trace)) {
      droppedUntil = Math.max(droppedUntil, at);
      snapshot = undefined;
    } else if (held.has(trace)) endedAt.set(trace, at);
  };
  const dropOldest = () => {
    // A Map iterates in insertion order, so its first entry is the oldest Command held.
    const oldest = held.entries().next().value;
    if (oldest === undefined) return;
    const [trace, command] = oldest;
    held.delete(trace);
    if (inFlight.has(trace)) droppedRunning.add(trace);
    else droppedUntil = Math.max(droppedUntil, endedAt.get(trace) ?? command.at);
    endedAt.delete(trace);
    dropped = true;
  };

  return {
    log: {
      enabled: true,
      record: (entry) => {
        if (entry._tag === "CommandEnded" || entry._tag === "CommandInterrupted") return end(runOf(entry), entry.at);
        if (entry._tag === "Failed") return entry.issued === undefined ? undefined : end(runOf({ session: entry.session, issued: entry.issued }), entry.at);
        if (entry._tag !== "CommandStarted") return;
        if (held.has(entry.traceId) || droppedRunning.has(entry.traceId)) return follow(entry);
        // A Command that continues a trace begun elsewhere did not cause the decisions made in it before it ran.
        if (entry.parentSpanId !== undefined) return;
        held.set(entry.traceId, { name: entry.name, path: entry.path, seq: seen++, at: entry.at });
        follow(entry);
        if (held.size > COMMAND_INDEX_BOUND) dropOldest();
        snapshot = undefined;
      },
    },
    index: () => {
      if (snapshot === undefined) {
        snapshot = {
          coversFrom: droppedRunning.size > 0 ? Number.POSITIVE_INFINITY : dropped ? droppedUntil : startedAt,
          byTrace: new Map([...held].map(([trace, { name, path, seq }]) => [trace, { name, path, seq }])),
        };
      }
      return snapshot;
    },
  };
};

/** One page's recorder: the log it provides, the roots registered with it, the pause over both and the Command index. */
const makePage = (
  size: number,
  startedAt: number,
): {
  readonly log: MessageLog.Memory;
  readonly controllables: UiHtml.BrowserHost.Controllables;
  readonly page: PagePause;
  readonly commands: () => CommandIndex;
} => {
  const log = MessageLog.makeMemory({ size });
  const commandLog = makeCommandIndexLog(startedAt);
  const roots = new Set<Controllable>();
  let paused: ReadonlyArray<Controllable> = [];

  const controllables: UiHtml.BrowserHost.Controllables = {
    register: (root) => {
      roots.add(root);
      return () => {
        roots.delete(root);
        paused = paused.filter((p) => p !== root);
      };
    },
  };

  const resume: Effect.Effect<void> = Effect.suspend(() => {
    const held = paused;
    paused = [];
    return Effect.forEach(held, (root) => root.resume, { discard: true });
  });

  const pauseAt = Effect.fn("qadi.devtools.timeTravel.pauseAt")(function* (at: LogPositions) {
    const entries = log.entries();
    const held = paused;
    const done: Array<Controllable> = [];
    let unshown = 0;
    let topLayer = false;
    for (const root of roots) {
      // A session numbers its own entries, so a root reads only its own session's entries, up to its own position.
      // A session the stamp does not know (born after it) paints with nothing recorded: the honest outcome.
      const seq = at.get(root.session);
      const own = entries.filter((entry) => entry.session === root.session);
      const exit = yield* Effect.exit(root.pause(seq === undefined ? () => undefined : recordedAt(own, seq)));
      if (Exit.isFailure(exit)) {
        // A failed pause leaves the page live: the roots this call repainted and the ones a move found paused (not
        // yet reached, or the failing one itself) are all resumed, so none is left painted with nothing to resume it.
        yield* Effect.forEach(new Set([...done, ...held]), (p) => p.resume, { discard: true });
        paused = [];
        return yield* new PauseFailed({ reason: Cause.pretty(exit.cause) });
      }
      done.push(root);
      unshown += unshownPaths(exit.value);
      topLayer = topLayer || exit.value.topLayer;
    }
    paused = done;
    const report: PauseReport = { unshown, topLayer };
    return report;
  });

  const latest = (): LogPositions => {
    const newest = new Map<string, number>();
    for (const entry of log.entries()) newest.set(entry.session, entry.seq);
    return newest;
  };

  return {
    // Still a memory log to a reader of `entries`: what the page records goes to both logs.
    log: { ...MessageLog.fanoutAll([log, commandLog.log]), entries: log.entries },
    controllables,
    page: { latest, pauseAt, resume },
    commands: commandLog.index,
  };
};

/** The layer that records a page's log and offers its pause: `MessageLog`, `Controllables` and `DevtoolsTimeTravel`. */
export const devtoolsTimeTravel = (options?: TimeTravelOptions): Layer.Layer<never> =>
  Layer.effectContext(
    Effect.gen(function* () {
      const { log, controllables, page, commands } = makePage(options?.size ?? TIME_TRAVEL_LOG_SIZE, yield* Clock.currentTimeMillis);
      return Context.make(MessageLog.MessageLog, log).pipe(
        Context.add(UiHtml.BrowserHost.Controllables, controllables),
        Context.add(DevtoolsTimeTravel, { page, commands }),
      );
    }),
  );
