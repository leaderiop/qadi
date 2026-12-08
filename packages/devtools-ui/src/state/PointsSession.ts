/**
 * The two log points a reviewer marks to compare, as view state (BEH-QD-988, DVEXP-05).
 *
 * Point A and point B are entry keys, never row indices: an index moves under a row every time a record
 * arrives, a key does not. The session holds nothing else and writes no sink, cache or timeline, so marking
 * and clearing change what the dock draws and nothing a decision was made from (T-124-42). It imports neither
 * React nor Effect UI; the words a reader hears and the buttons' labels and reasons live here so the renderer
 * writes none of its own (INV-QD-478).
 */
import * as Effect from "effect/Effect";
import { makeExternalStore } from "@qadi/devtools";
import type { ReadableStore } from "@qadi/devtools";

/** The two marked rows by entry key; `undefined` for a point not marked. */
export interface Points {
  readonly a: string | undefined;
  readonly b: string | undefined;
}

/** No point marked: the one value a clear returns to, so clearing nothing is no change to a store. */
export const NO_POINTS: Points = Object.freeze({ a: undefined, b: undefined });

/** What the polite region says of a mark or a refused compare. */
export const announcements = {
  marked: "Point A marked.",
  cleared: "Point A cleared.",
  needsA: "Mark a row as point A first.",
  otherThanA: "Select a row other than point A.",
} as const;

/**
 * The reasons a toolbar button cannot act, short enough to share one line with the buttons: the toolbar says the one
 * that applies once, beside both. The polite region says the longer sentences above when a key is refused.
 */
export const REASONS = {
  noRow: "Select a row first.",
  needsA: "Mark point A first.",
  otherThanA: "Select another row.",
} as const;

/** What a toolbar button says: its label, and the reason it cannot act, or `undefined` when it can. */
export interface PointButton {
  readonly label: string;
  readonly reason: string | undefined;
}

/** Which tag a row carries: `A` wins when one row is both points, which a `Points` value can hold though the session never makes it. */
export const pointTag = (points: Points, key: string): "A" | "B" | undefined => {
  if (points.a === key) return "A";
  return points.b === key ? "B" : undefined;
};

/**
 * What would let the compare button act, in the order a reader meets it: a row, then point A, then a row other than
 * point A; `undefined` when it can act. The mark button needs only a row, so this reason is its too whenever it
 * has none selected.
 */
export const pointsReason = (points: Points, selected: string | undefined): string | undefined =>
  selected === undefined
    ? REASONS.noRow
    : points.a === undefined
      ? REASONS.needsA
      : selected === points.a
        ? REASONS.otherThanA
        : undefined;

/** The mark button for the `selected` row: it clears point A on the row that is point A. */
export const markButton = (points: Points, selected: string | undefined): PointButton => ({
  label: selected !== undefined && selected === points.a ? "Clear point A" : "Mark as point A",
  reason: selected === undefined ? REASONS.noRow : undefined,
});

/**
 * The compare button for the `selected` row, with `pointsReason` as its reason. The `c` key and this button share
 * one rule (`PointsSession.compare`): a row, then point A, then a row other than point A.
 */
export const compareButton = (points: Points, selected: string | undefined): PointButton => ({
  label: "Compare with A",
  reason: pointsReason(points, selected),
});

/** What a renderer reads and commands. */
export interface PointsSession {
  readonly points: ReadableStore<Points>;
  /** Marks `key` as point A, or clears both points when it already is A; marking a new A clears B. Answers what to announce. */
  readonly mark: (key: string) => string;
  /**
   * Sets point B to `key`. With no point A, or with `key` being point A, it changes nothing and answers the sentence
   * to announce, the one the compare button gives as its reason; otherwise `undefined`.
   */
  readonly compare: (key: string) => string | undefined;
  /** Clears both points. */
  readonly clear: () => void;
}

/** Builds the session in the caller's scope; closing the scope leaves no point behind. */
export const makePointsSession = Effect.fn("qadi.devtoolsUi.makePointsSession")(function* () {
  const store = makeExternalStore<Points>(NO_POINTS);
  yield* Effect.addFinalizer(() => Effect.sync(() => store.set(NO_POINTS)));
  const session: PointsSession = {
    points: { subscribe: store.subscribe, getSnapshot: store.getSnapshot },
    mark: (key) => {
      if (store.getSnapshot().a === key) {
        store.set(NO_POINTS);
        return announcements.cleared;
      }
      store.set({ a: key, b: undefined });
      return announcements.marked;
    },
    compare: (key) => {
      const current = store.getSnapshot();
      if (current.a === undefined) return announcements.needsA;
      if (current.a === key) return announcements.otherThanA;
      if (current.b !== key) store.set({ a: current.a, b: key });
      return undefined;
    },
    clear: () => store.set(NO_POINTS),
  };
  return session;
});
