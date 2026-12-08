/**
 * The island's view of a page pause: what the dock needs of time travel and nothing of the framework
 * that provides it (ADR-QD-246, BEH-QD-992).
 *
 * `latest` is the newest log position the page has recorded, `undefined` before anything was recorded
 * (an entry held before recording started offers no pause). `pauseAt` paints the page as it was at a
 * position and answers what could not be shown as it was; `resume` restores it. The Effect UI adapter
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

/** A pause that could not be made, with the reason a root gave; every root already paused was resumed. */
export class PauseFailed extends Data.TaggedError("PauseFailed")<{ readonly reason: string }> {}

/** The page's pause, as the dock drives it. */
export interface PagePause {
  readonly latest: () => number | undefined;
  readonly pauseAt: (seq: number) => Effect.Effect<PauseReport, PauseFailed>;
  readonly resume: Effect.Effect<void>;
}
