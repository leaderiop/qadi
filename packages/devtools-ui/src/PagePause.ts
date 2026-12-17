/**
 * The island's view of a page pause: what the dock needs of time travel and nothing of the framework
 * that provides it (ADR-QD-246, BEH-QD-992).
 *
 * `latest` is the newest log position of each session the page has recorded, empty before anything was
 * recorded (an entry held before recording started offers no pause). A position is only comparable with the
 * entries of its own session: each root numbers its entries from 1, and a hot remount is a new session, so a
 * row is stamped with every session's position and `pauseAt` paints each root at its own. `pauseAt` answers what
 * could not be shown as it was, and `resume` restores the page. The Effect UI adapter
 * (`effect-ui/TimeTravelLive.ts`) builds one from the layer's service, and a host with no time travel has
 * none, so this module imports `effect/*` only and the dock holds no framework import for it.
 */
import * as Data from "effect/Data";
import type * as Effect from "effect/Effect";

/**
 * What a pause could not show as it was.
 *
 * `unshown` counts the distinct instance paths the painted copy fell back for, showed a feature slot's
 * fallback for, or painted with a blank element mount, so one path named by two of those counts once.
 * `topLayer` is true when the copy shows a dialog or a popover.
 */
export interface PauseReport {
  readonly unshown: number;
  readonly topLayer: boolean;
}

/** The newest log position of each session a page has recorded, by session; a session with no entry has no position. */
export type LogPositions = ReadonlyMap<string, number>;

/** A pause that could not be made, with the reason a root gave; the page is live again, every root it had paused resumed. */
export class PauseFailed extends Data.TaggedError("PauseFailed")<{ readonly reason: string }> {}

/** The page's pause, as the dock drives it. */
export interface PagePause {
  readonly latest: () => LogPositions;
  /** Paints each root at its own session's position in `at`; a root with none in it is painted with nothing recorded. */
  readonly pauseAt: (at: LogPositions) => Effect.Effect<PauseReport, PauseFailed>;
  readonly resume: Effect.Effect<void>;
}
