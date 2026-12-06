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
import { GridCommand, gridKey, gridWindow, visibleRows } from "./Grid.ts";
import type { GridKeyEvent, GridWindow } from "./Grid.ts";

/** What a renderer reads and commands. */
export interface GridSession {
  /** The roving row, by entry key; `undefined` until a row is focused, and when there is no row. */
  readonly focusKey: ReadableStore<string | undefined>;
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
    keys = next;
    keyStore.set(next);
    refreshWindow();
  };
  const releases = [timeline.subscribe(refreshKeys), filter.subscribe(refreshKeys)];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));

  const setFocus = (key: string | undefined): void => {
    focus.set(key);
    refreshWindow();
  };

  const focusRow = (key: string): void => {
    if (keys.includes(key)) setFocus(key);
  };

  const key = (event: GridKeyEvent): GridCommand | undefined => {
    const { first, visible } = visibleRows({ scrollTop, viewportHeight, rowCount: keys.length });
    const command = gridKey(event, focus.getSnapshot(), keys, keys.slice(first, first + visible), visible);
    if (command === undefined) return undefined;
    GridCommand.$match(command, {
      Move: ({ key: target }) => focusRow(target),
      Inspect: () => undefined,
      Follow: () => focusRow(keys[keys.length - 1] ?? ""),
    });
    return command;
  };

  const viewport = (top: number, height: number): void => {
    scrollTop = top;
    viewportHeight = height;
    refreshWindow();
  };

  const session: GridSession = {
    focusKey: { subscribe: focus.subscribe, getSnapshot: focus.getSnapshot },
    keys: { subscribe: keyStore.subscribe, getSnapshot: keyStore.getSnapshot },
    window: { subscribe: windowStore.subscribe, getSnapshot: windowStore.getSnapshot },
    key,
    focusRow,
    viewport,
  };
  return session;
});
