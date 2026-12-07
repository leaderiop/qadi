/**
 * The log grid's session: the focus key, the rendered window and the key commands, as stores
 * a renderer projects (ADR-QD-242, BEH-QD-942, DVISL-04).
 *
 * The session reads the model's timeline and the log filters, derives the filtered entry keys in
 * timeline order, and applies `Grid.ts`'s pure rules to them. It holds no verdict and no record,
 * only keys and numbers, and it imports neither React nor Effect UI. The renderer creates it in
 * its own scope and reports what the DOM measured (`viewport`, `scrolled`); the session never
 * touches a DOM.
 */
import * as Effect from "effect/Effect";
import { applyFilters, entryKey, makeExternalStore } from "@qadi/devtools";
import type { Filters, ReadableStore, Timeline } from "@qadi/devtools";
import {
  FOLLOWING,
  FollowEvent,
  GridCommand,
  GridFollow,
  followAfter,
  gridKey,
  gridWindow,
  pairPartner,
  survivingNeighbour,
  visibleRows,
} from "./Grid.ts";
import type { GridKeyEvent, GridWindow } from "./Grid.ts";

/** What a renderer reads and commands. */
export interface GridSession {
  /** The roving row, by entry key; `undefined` until a row is focused, and when there is no row. */
  readonly focusKey: ReadableStore<string | undefined>;
  /** Following the newest row, or anchored where the reader put the view; independent of the store's pause. */
  readonly follow: ReadableStore<GridFollow>;
  /** The filtered rows' entry keys in timeline order (oldest first); `aria-rowcount` is its length plus the header. */
  readonly keys: ReadableStore<ReadonlyArray<string>>;
  /** The rows to render, the focused row included. */
  readonly window: ReadableStore<GridWindow>;
  /** Applies a key and answers what it asked for, so the renderer can prevent default and open an inspector; `undefined` when unhandled. */
  readonly key: (event: GridKeyEvent) => GridCommand | undefined;
  /** Focuses a row by key; a key that is not a filtered row is ignored. */
  readonly focusRow: (key: string) => void;
  /** Reports the scroller's offset and height, in px. */
  readonly viewport: (scrollTop: number, viewportHeight: number) => void;
  /** Reports a scroll: at the bottom returns to Following, away from it anchors to the top visible row. */
  readonly scrolled: (atBottom: boolean) => void;
  /** `Jump to latest`: returns to Following. */
  readonly jumpToLatest: () => void;
}

const sameKeys = (a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean =>
  a.length === b.length && a.every((key, index) => key === b[index]);

const sameWindow = (a: GridWindow, b: GridWindow): boolean =>
  a.start === b.start && a.end === b.end && a.extra === b.extra;

/**
 * Builds the session in the caller's scope; closing the scope removes its subscriptions.
 *
 * `timeline` is the shown timeline (paused, the frozen view) and `filter` the log's filters.
 */
export const makeGridSession = Effect.fn("qadi.devtoolsUi.makeGridSession")(function* (
  timeline: ReadableStore<Timeline>,
  filter: ReadableStore<Filters>,
) {
  const keysOf = (): ReadonlyArray<string> =>
    applyFilters(timeline.getSnapshot().entries, filter.getSnapshot()).map(entryKey);

  let keys = keysOf();
  let scrollTop = 0;
  let viewportHeight = 0;
  const focus = makeExternalStore<string | undefined>(undefined);
  const follow = makeExternalStore<GridFollow>(FOLLOWING);
  const keyStore = makeExternalStore<ReadonlyArray<string>>(keys);
  const windowOf = (): GridWindow => {
    const at = focus.getSnapshot();
    return gridWindow({
      scrollTop,
      viewportHeight,
      rowCount: keys.length,
      focusIndex: at === undefined ? undefined : keys.indexOf(at),
    });
  };
  const windowStore = makeExternalStore<GridWindow>(windowOf());
  const refreshWindow = (): void => {
    const next = windowOf();
    if (!sameWindow(windowStore.getSnapshot(), next)) windowStore.set(next);
  };

  const refreshKeys = (): void => {
    const next = keysOf();
    if (sameKeys(keys, next)) return;
    const previous = keys;
    keys = next;
    keyStore.set(next);
    // An entry that left the list hands focus and its anchor to the nearest survivor; nothing of either is left to anchor on an empty list.
    focus.set(survivingNeighbour(focus.getSnapshot(), previous, next));
    const anchor = follow.getSnapshot();
    if (GridFollow.$is("Anchored")(anchor)) {
      const survivor = survivingNeighbour(anchor.key, previous, next);
      follow.set(survivor === undefined ? FOLLOWING : followAfter(anchor, FollowEvent.Focused({ key: survivor })));
    }
    refreshWindow();
  };
  const releases = [timeline.subscribe(refreshKeys), filter.subscribe(refreshKeys)];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));

  const setFocus = (key: string | undefined): void => {
    focus.set(key);
    refreshWindow();
  };

  const focusRow = (key: string): void => {
    if (!keys.includes(key)) return;
    setFocus(key);
    follow.set(followAfter(follow.getSnapshot(), FollowEvent.Focused({ key })));
  };

  const jumpToLatest = (): void => follow.set(followAfter(follow.getSnapshot(), FollowEvent.ReachedLatest()));

  const scrolled = (atBottom: boolean): void => {
    if (atBottom) return jumpToLatest();
    const { first } = visibleRows({ scrollTop, viewportHeight, rowCount: keys.length });
    const top = keys[first];
    if (top !== undefined) follow.set(followAfter(follow.getSnapshot(), FollowEvent.ScrolledAway({ key: top })));
  };

  // Read only when the partner key is pressed: the filtered rows with the evaluation each belongs to.
  const partnerOf = (key: string): string | undefined =>
    pairPartner(
      key,
      applyFilters(timeline.getSnapshot().entries, filter.getSnapshot()).map((entry) => ({ key: entryKey(entry), evaluationId: entry.evaluationId })),
    );

  const key = (event: GridKeyEvent): GridCommand | undefined => {
    const { first, visible } = visibleRows({ scrollTop, viewportHeight, rowCount: keys.length });
    const command = gridKey(event, focus.getSnapshot(), keys, keys.slice(first, first + visible), visible, partnerOf);
    if (command === undefined) return undefined;
    GridCommand.$match(command, {
      Move: ({ key: target }) => focusRow(target),
      // Opening a row leaves focus on it: the focused row for Enter and Space, the partner for the partner key.
      Inspect: ({ key: target }) => focusRow(target),
      Follow: () => focusRow(keys[keys.length - 1] ?? ""),
      // Marking and comparing leave focus where it is: the renderer hands the key to the points session.
      Mark: () => undefined,
      Compare: () => undefined,
    });
    // End and Ctrl+End return to Following whatever they moved focus to.
    if (event.key === "End") jumpToLatest();
    return command;
  };

  const viewport = (top: number, height: number): void => {
    scrollTop = top;
    viewportHeight = height;
    refreshWindow();
  };

  const session: GridSession = {
    focusKey: { subscribe: focus.subscribe, getSnapshot: focus.getSnapshot },
    follow: { subscribe: follow.subscribe, getSnapshot: follow.getSnapshot },
    keys: { subscribe: keyStore.subscribe, getSnapshot: keyStore.getSnapshot },
    window: { subscribe: windowStore.subscribe, getSnapshot: windowStore.getSnapshot },
    key,
    focusRow,
    viewport,
    scrolled,
    jumpToLatest,
  };
  return session;
});
