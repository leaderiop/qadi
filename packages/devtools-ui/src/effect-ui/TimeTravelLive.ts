/**
 * The real time-travel layer: a bounded message log, a registry of the page's roots and the service that
 * pauses them (ADR-QD-246, BEH-QD-991, BEH-QD-992, INV-QD-489).
 *
 * Resolved by `#timeTravel` under `development` only. The layer provides `MessageLog` (a ring buffer of the
 * last `size` entries, 1,000 by default), `BrowserHost.Controllables` (every root a host mounts registers
 * here) and `DevtoolsTimeTravel`, whose `pauseAt(positions)` paints each registered root, at its own session's position, from the log through
 * `Controllable.pause`: Effect UI's frozen copy, which runs no Command, query, fetch, subscription or element
 * mount, so a paused page decides nothing. A host that keeps a log of its own composes this layer with
 * `MessageLog.fanout`.
 */
import * as Cause from "effect/Cause";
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

/** One page's recorder: the log, the roots registered with it and the pause over both. */
const makePage = (size: number): readonly [MessageLog.Memory, UiHtml.BrowserHost.Controllables, PagePause] => {
  const log = MessageLog.makeMemory({ size });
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

  return [log, controllables, { latest, pauseAt, resume }];
};

/** The layer that records a page's log and offers its pause: `MessageLog`, `Controllables` and `DevtoolsTimeTravel`. */
export const devtoolsTimeTravel = (options?: TimeTravelOptions): Layer.Layer<never> =>
  Layer.effectContext(
    Effect.sync(() => {
      const [log, controllables, page] = makePage(options?.size ?? TIME_TRAVEL_LOG_SIZE);
      return Context.make(MessageLog.MessageLog, log).pipe(
        Context.add(UiHtml.BrowserHost.Controllables, controllables),
        Context.add(DevtoolsTimeTravel, { page }),
      );
    }),
  );
