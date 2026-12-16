/**
 * The dock's two live regions as stores: one throttled polite summary and one alert (ADR-QD-242,
 * BEH-QD-944, BEH-QD-958, DVISL-04).
 *
 * The polite text changes at most once per 3 s, however fast records arrive, and says nothing
 * while none did: a record never produces an announcement of its own. The alert is the model's
 * own sentence for a terminal event (`explanationAlert`), set once per stop by the model's stop
 * ledger rule. A user's action result (a copy) replaces the polite text at once, outside the throttle,
 * and the next record summary replaces it in turn; a summary due while an action's sentence waits out its beat waits for the
 * tick after, so it never takes that sentence's place. Both texts are counts or the model's fixed sentences: no subject id, resource,
 * path or cause text from a record or a stop reason ever reaches either store. Time is `Clock`
 * and `Schedule`, so the throttle is exact under `TestClock`.
 */
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as Schedule from "effect/Schedule";
import {
  DropTotal,
  announcesStop,
  dockText,
  dropTotal,
  entryKey,
  explanationAlert,
  makeExternalStore,
  noStops,
  recordStop,
  verdictOf,
} from "@qadi/devtools";
import type { DockExplanation, DropLedger, ReadableStore, StopLedger, Timeline, Verdict } from "@qadi/devtools";
import { formatCount } from "./Words.ts";

/** The polite summary changes at most once per this long. */
export const POLITE_INTERVAL = "3 seconds";

/** How long the polite region stays empty before it says a sentence equal to the last one again. */
const REANNOUNCE_GAP = "250 millis";

/** Verdicts since the last announcement; a record with no verdict (an orphaned obligation) is not counted. */
export interface VerdictCounts {
  readonly allowed: number;
  readonly denied: number;
  readonly failed: number;
}

const NO_COUNTS: VerdictCounts = Object.freeze({ allowed: 0, denied: 0, failed: 0 });

const count = formatCount;

// The pill keeps its own table (`droppedOf`); see it for the one place the two differ.
const droppedSentence: (total: DropTotal) => string | undefined = Match.type<DropTotal>().pipe(
  Match.tagsExhaustive({
    Exact: ({ count: n }) => (n === 0 ? undefined : dockText.views.drops.exact(count(n))),
    AtLeast: ({ count: n }) => (n === 0 ? undefined : dockText.views.drops.atLeast(count(n))),
  }),
);

/**
 * The polite sentence for the records that arrived since the last one: `{n} new: {a} allowed,
 * {d} denied, {f} failed`, a part left out when it is zero, then `; {m} dropped` (`; at least {m}
 * dropped` when a gap is unknown) after a drop. `undefined` when no record arrived, drops or not.
 *
 * An unknown gap that has not grown the known count (`AtLeast { 0 }`) adds no clause: the UI
 * contract states no words for it, and a made-up clause could not be told from a copy decision.
 */
export const summarise = (counts: VerdictCounts, drops: DropTotal | undefined): string | undefined => {
  const total = counts.allowed + counts.denied + counts.failed;
  if (total === 0) return undefined;
  const parts = [
    counts.allowed === 0 ? undefined : dockText.views.announcer.allowed(count(counts.allowed)),
    counts.denied === 0 ? undefined : dockText.views.announcer.denied(count(counts.denied)),
    counts.failed === 0 ? undefined : dockText.views.announcer.failed(count(counts.failed)),
  ].filter((part) => part !== undefined);
  const dropped = drops === undefined ? undefined : droppedSentence(drops);
  return dockText.views.announcer.summary(count(total), parts, dropped);
};

/** Which count a verdict adds to: a closed row per verdict, so a new verdict is a compile error here. */
const BUCKET: { readonly [V in Verdict]: keyof VerdictCounts | undefined } = {
  Allow: "allowed",
  Deny: "denied",
  Error: "failed",
  Unknown: undefined,
};

/** What dropped since `baseline`: a ledger that reset (a new read) counts again from zero. */
const dropsSince = (baseline: DropTotal, now: DropTotal): DropTotal => {
  const grown = now.count >= baseline.count ? now.count - baseline.count : now.count;
  return DropTotal.$is("Exact")(now) ? DropTotal.Exact({ count: grown }) : DropTotal.AtLeast({ count: grown });
};

/** The two regions' texts. Both start as the empty string, so they are present and empty from mount, and each change replaces the text. */
export interface Announcer {
  /** `role="status"`, `aria-live="polite"`: the throttled summary. */
  readonly polite: ReadableStore<string>;
  /** `role="alert"`: one sentence per terminal event, once per stop; empty while nothing has stopped. */
  readonly alert: ReadableStore<string>;
  /**
   * Says what a user's action did, in the polite region, at once and unthrottled; the next record summary replaces it.
   *
   * Never the alert, and never a second region: a result the user asked for must not wait for the 3 s tick.
   */
  readonly announce: (text: string) => void;
}

/** What the announcer reads of the model: three read halves, so a `DockModel` fits and a test moves each store itself. */
export interface AnnouncerModel {
  readonly timeline: ReadableStore<Timeline>;
  readonly drops: ReadableStore<DropLedger>;
  readonly explanation: ReadableStore<DockExplanation>;
}

/**
 * Builds the announcer in the caller's scope: one fiber that ticks every 3 s, and the listeners
 * it removes when the scope closes.
 *
 * Records already in the timeline at construction are not announced; only ones that arrive after.
 * A stop is the same stop for as long as the explanation holds an equal value, because the model
 * recomputes the explanation for reasons that do not change which stop it names (a count moved);
 * the ledger rule is the model's `announcesStop` and `recordStop`, over that stable identity.
 * Leaving a stop (a restart) empties the alert, so the same stop again is a change a screen
 * reader announces.
 */
export const makeAnnouncer = Effect.fn("qadi.devtoolsUi.makeAnnouncer")(function* (model: AnnouncerModel) {
  const polite = makeExternalStore("");
  const alert = makeExternalStore("");

  let seen = new Set(model.timeline.getSnapshot().entries.map(entryKey));
  let counts = NO_COUNTS;
  let baseline = dropTotal(model.drops.getSnapshot());

  const onTimeline = (): void => {
    const added = { allowed: 0, denied: 0, failed: 0 };
    const next = new Set<string>();
    for (const entry of model.timeline.getSnapshot().entries) {
      const key = entryKey(entry);
      next.add(key);
      const bucket = seen.has(key) ? undefined : BUCKET[verdictOf(entry)];
      if (bucket !== undefined) added[bucket] += 1;
    }
    seen = next;
    counts = {
      allowed: counts.allowed + added.allowed,
      denied: counts.denied + added.denied,
      failed: counts.failed + added.failed,
    };
  };

  let ledger: StopLedger<DockExplanation> = noStops;
  let stop: DockExplanation | undefined;
  const onExplanation = (): void => {
    const explanation = model.explanation.getSnapshot();
    const sentence = explanationAlert(explanation);
    if (sentence === undefined) {
      stop = undefined;
      alert.set("");
      return;
    }
    const same = stop !== undefined && Equal.equals(stop, explanation);
    stop = same ? stop : explanation;
    if (stop !== undefined && announcesStop(ledger, stop)) {
      ledger = recordStop(ledger, stop);
      // Published, not set: a new stop notifies even when its sentence equals the last one, which is what lets a screen reader announce it again.
      alert.publish(sentence);
    }
  };

  // A region whose text is unchanged is not announced again, so a sentence equal to the last one is
  // set after the region was emptied, a beat apart. Each write takes a number, so a sentence said during
  // that beat is not overwritten when it ends.
  let latest = 0;
  // The action sentences waiting out their beat: a record summary due meanwhile waits for the next tick, so it follows the
  // action and is not said over it (ledger L-104).
  let beats = 0;
  const say = Effect.fn("qadi.devtoolsUi.say")(function* (text: string) {
    latest += 1;
    const mine = latest;
    if (polite.getSnapshot() === text) {
      polite.set("");
      yield* Effect.sleep(REANNOUNCE_GAP);
    }
    if (latest === mine) polite.set(text);
  });

  const tick = Effect.gen(function* () {
    if (beats > 0) return;
    const now = dropTotal(model.drops.getSnapshot());
    const text = summarise(counts, dropsSince(baseline, now));
    if (text === undefined) return;
    counts = NO_COUNTS;
    baseline = now;
    yield* say(text);
  });
  // The services the announcer runs under, so an action's beat apart follows the same clock as the tick.
  const run = Effect.runForkWith(yield* Effect.context());

  const releases = [model.timeline.subscribe(onTimeline), model.explanation.subscribe(onExplanation)];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));
  onExplanation();
  yield* Effect.forkScoped(Effect.repeat(tick, Schedule.spaced(POLITE_INTERVAL)));

  const announcer: Announcer = {
    polite: { subscribe: polite.subscribe, getSnapshot: polite.getSnapshot },
    alert: { subscribe: alert.subscribe, getSnapshot: alert.getSnapshot },
    announce: (text) => {
      if (polite.getSnapshot() === text) {
        beats += 1;
        run(say(text).pipe(Effect.ensuring(Effect.sync(() => (beats -= 1)))));
      }
      else {
        latest += 1;
        polite.set(text);
      }
    },
  };
  return announcer;
});
