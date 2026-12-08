/**
 * The page's pause as view state: which log rows can pause the page, whether it is paused, and the words
 * around it (BEH-QD-992, DVEXP-06, ADR-QD-246).
 *
 * The session stamps each entry the dock first holds with the page's log position and the page clock's time,
 * pauses the page at a stamp through the `PagePause` it is handed, and resumes it on every way out of the dock:
 * its own Resume, a collapse (the renderer calls `resume`), a subject change and an unmount (the run's scope
 * closing). A stamp is never a record's own `at`: a server record's clock is not the page's. The session holds
 * nothing a decision was made from (T-124-45) and imports neither React nor Effect UI; the words and the control
 * each row gets live here so the renderer writes none of its own (INV-QD-478).
 */
import * as Clock from "effect/Clock";
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Semaphore from "effect/Semaphore";
import { entryKey, makeExternalStore } from "@qadi/devtools";
import type { ReadableStore, TimelineStore } from "@qadi/devtools";
import { PauseFailed } from "../PagePause.ts";
import type { LogPositions, PagePause } from "../PagePause.ts";
import { formatCount, plural } from "./Words.ts";

/** Where the page is: live, being paused, paused at a row's arrival time, or unable to be paused at a row. */
export type PauseState = Data.TaggedEnum<{
  Live: {};
  Pausing: { readonly entryKey: string };
  Paused: { readonly entryKey: string; readonly at: number; readonly unshown: number };
  Failed: { readonly entryKey: string; readonly reason: string };
}>;

/** Constructors and guards for {@link PauseState}. */
export const PauseState = Data.taggedEnum<PauseState>();

/** The one live value, so resuming a live page is no change to a store. */
export const LIVE: PauseState = Object.freeze(PauseState.Live());

/**
 * What the dock first held an entry at: the page's log position in every session it had recorded, and the page
 * clock's time in milliseconds. A position is comparable only within its own session, so a stamp holds one per
 * session and a pause paints each root at its own.
 */
export interface Stamp {
  readonly positions: LogPositions;
  readonly at: number;
}

/** The entries that can pause the page, by entry key. */
export type Stamps = ReadonlyMap<string, Stamp>;

const NO_STAMPS: Stamps = new Map();

/** A store that never changes, for a dock with no page to pause: its readers hold hooks they cannot skip. */
const constant = <A>(value: A): ReadableStore<A> => ({ subscribe: () => () => undefined, getSnapshot: () => value });

/** What a dock with no page pause reads in place of a session's stores. */
export const NO_PAGE: { readonly state: ReadableStore<PauseState>; readonly stamps: ReadableStore<Stamps> } = {
  state: constant(LIVE),
  stamps: constant(NO_STAMPS),
};

/** The Inspector's button label, and the strip's. */
export const PAUSE_LABEL = "Pause page here";
export const RESUME_LABEL = "Resume page";

/** Said in place of the button for a row whose page state was not kept. */
export const NOT_RECORDED =
  "The page's state was not recorded for this row: it arrived before recording started, or its state was dropped to make room.";

/** The lens toggle's reason while the page is paused: the painted copy has no gate to outline. */
export const LENS_PAUSED = "The page is paused. Resume it to use the lens.";

/** What the polite region says when the page resumes. */
export const RESUMED = "Page resumed.";

const two = (n: number): string => String(n).padStart(2, "0");

/**
 * A time as the page's own zone reads it, 24-hour `HH:MM:SS.mmm`.
 *
 * The zone is the runtime's local one, so the time agrees with the page's clock and not with a record's `at`.
 */
export const pageTime = (millis: number): string => {
  const parts = DateTime.toParts(DateTime.setZone(DateTime.makeUnsafe(millis), DateTime.zoneMakeLocal()));
  return `${two(parts.hour)}:${two(parts.minute)}:${two(parts.second)}.${String(parts.millisecond).padStart(3, "0")}`;
};

/** `{n} components could not be shown as they were`, `1 component could not be shown as it was` for one. */
export const fallbackSentence = (unshown: number): string =>
  `${formatCount(unshown)} ${plural(unshown, "component could", "components could")} not be shown as ${plural(unshown, "it", "they")} ${plural(unshown, "was", "were")}`;

/** What the polite region says when the page pauses at `at`: the unshown clause follows when any component fell back. */
export const pausedSentence = (at: number, unshown: number): string =>
  `Page paused at ${pageTime(at)}${unshown > 0 ? `; ${fallbackSentence(unshown)}` : ""}.`;

/** The first line of a reason, which can carry a whole cause. */
const firstLine = (reason: string): string => reason.split("\n", 1)[0]?.trim() ?? "";

/** What sits under the Inspector's button, and in the polite region, when the page could not be paused. */
export const failedSentence = (reason: string): string => `The page could not be paused: ${firstLine(reason)}.`;

/** What the Inspector shows in its actions row for one row. */
export type PageControl = Data.TaggedEnum<{
  /** The page can be paused at this row; `busy` while a pause is being made, `failure` after one that failed here. */
  Pause: { readonly busy: boolean; readonly failure: string | undefined };
  /** The page is paused at this row. */
  Resume: {};
  /** The row has no stamp: nothing to pause at. */
  NotRecorded: {};
}>;

/** Constructors and guards for {@link PageControl}. */
export const PageControl = Data.taggedEnum<PageControl>();

/** The control the row `key` gets: Resume on the paused row, the not-recorded sentence for an unstamped one, else Pause. */
export const controlOf = (state: PauseState, stamps: Stamps, key: string): PageControl => {
  if (PauseState.$is("Paused")(state) && state.entryKey === key) return PageControl.Resume();
  if (!stamps.has(key)) return PageControl.NotRecorded();
  return PageControl.Pause({
    busy: PauseState.$is("Pausing")(state),
    failure: PauseState.$is("Failed")(state) && state.entryKey === key ? failedSentence(state.reason) : undefined,
  });
};

/** What a renderer reads and commands. */
export interface PageSession {
  readonly state: ReadableStore<PauseState>;
  readonly stamps: ReadableStore<Stamps>;
  /**
   * Pauses the page at the row `key`'s stamp; a row with no stamp, or a pause already being made, changes nothing.
   * Pausing while paused moves the pause; a pause that fails, a move included, leaves the page live (the `PagePause`
   * contract), which is what `Failed` says. `announce` is told the result.
   */
  readonly pause: (key: string, announce: (text: string) => void) => void;
  /** Resumes a paused page (or one being paused); a live page changes nothing. `announce` is told `Page resumed.` */
  readonly resume: (announce?: (text: string) => void) => void;
}

/**
 * Builds the session in the caller's scope; closing the scope resumes a paused page, once.
 *
 * Stamps follow the timeline and are taken at arrival: an entry first held while the page had recorded nothing
 * has none, one that arrives while the Log is paused is stamped then and not when the Log resumes, and one that
 * leaves both the live and the shown timeline loses its stamp. Pause and resume are serialised, so a resume asked
 * for during a pause runs after it and the page is never left painted behind a state that says it is live.
 */
export const makePageSession = Effect.fn("qadi.devtoolsUi.makePageSession")(function* (
  timeline: Pick<TimelineStore, "getSnapshot" | "live" | "subscribe">,
  page: PagePause,
) {
  const clock = yield* Clock.Clock;
  const run = Effect.runForkWith(yield* Effect.context());
  const turn = yield* Semaphore.make(1);
  const state = makeExternalStore<PauseState>(LIVE);
  const stamps = makeExternalStore<Stamps>(NO_STAMPS);
  // Every entry the dock holds, stamped or not: an entry first held before recording stays unstamped.
  let held = new Map<string, Stamp | undefined>();
  let pausing = false;
  let resuming = false;

  const sync = (): void => {
    const now = clock.currentTimeMillisUnsafe();
    // Read lazily: the log is scanned only when an entry arrived, not on every publish.
    let positions: LogPositions | undefined;
    const fresh = (): Stamp | undefined => {
      positions ??= page.latest();
      return positions.size === 0 ? undefined : { positions, at: now };
    };
    const next = new Map<string, Stamp | undefined>();
    const stamped = new Map<string, Stamp>();
    // The live timeline is read first and is where a stamp is taken: an entry that arrives under a paused Log is
    // stamped now, not when the Log resumes. The shown timeline keeps its entries stamped while it still shows them.
    for (const source of [timeline.live.getSnapshot(), timeline.getSnapshot()]) {
      for (const entry of source.entries) {
        const key = entryKey(entry);
        if (next.has(key)) continue;
        const stamp = held.has(key) ? held.get(key) : fresh();
        next.set(key, stamp);
        if (stamp !== undefined) stamped.set(key, stamp);
      }
    }
    held = next;
    const before = stamps.getSnapshot();
    if (stamped.size !== before.size || [...stamped].some(([key, stamp]) => before.get(key) !== stamp)) stamps.set(stamped);
  };
  sync();
  const releases = [timeline.live.subscribe(sync), timeline.subscribe(sync)];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));
  yield* Effect.addFinalizer(() =>
    pausing || PauseState.$is("Paused")(state.getSnapshot())
      ? turn.withPermits(1)(page.resume).pipe(Effect.andThen(Effect.sync(() => state.set(LIVE))))
      : Effect.void,
  );

  const session: PageSession = {
    state: { subscribe: state.subscribe, getSnapshot: state.getSnapshot },
    stamps: { subscribe: stamps.subscribe, getSnapshot: stamps.getSnapshot },
    pause: (key, announce) => {
      const stamp = stamps.getSnapshot().get(key);
      if (stamp === undefined || pausing) return;
      pausing = true;
      // A pause that moves one keeps saying `Paused` until it lands, so the strip does not flicker.
      if (!PauseState.$is("Paused")(state.getSnapshot())) state.set(PauseState.Pausing({ entryKey: key }));
      run(
        turn.withPermits(1)(page.pauseAt(stamp.positions)).pipe(
          Effect.matchCause({
            onSuccess: ({ unshown }) => {
              state.set(PauseState.Paused({ entryKey: key, at: stamp.at, unshown }));
              announce(pausedSentence(stamp.at, unshown));
            },
            onFailure: (cause) => {
              const failure = Cause.squash(cause);
              const reason = failure instanceof PauseFailed ? failure.reason : Cause.pretty(cause);
              state.set(PauseState.Failed({ entryKey: key, reason }));
              announce(failedSentence(reason));
            },
          }),
          Effect.ensuring(Effect.sync(() => void (pausing = false))),
        ),
      );
    },
    resume: (announce) => {
      if (resuming || !(pausing || PauseState.$is("Paused")(state.getSnapshot()))) return;
      resuming = true;
      run(
        turn.withPermits(1)(page.resume).pipe(
          Effect.andThen(
            Effect.sync(() => {
              state.set(LIVE);
              announce?.(RESUMED);
            }),
          ),
          Effect.ensuring(Effect.sync(() => void (resuming = false))),
        ),
      );
    },
  };
  return session;
});
