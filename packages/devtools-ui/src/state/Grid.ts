/**
 * The log grid's pure rules: which rows are rendered, which key a keypress moves focus to, and
 * the two numbers a grid's ARIA names carry (ADR-QD-242, BEH-QD-942, DVISL-04).
 *
 * Nothing here imports React or Effect UI, so both renderers project the same decisions and a
 * mutation run can check them without a DOM. Rows are 28 px and fixed, so a window is arithmetic
 * over a scroll offset, never a measurement. Focus is a row's entry key and never its index: an
 * index moves under a focused row every time a record arrives, a key does not.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";

/** A data row's height in px: fixed, so a row's offset is its index times this. */
export const ROW_HEIGHT = 28;

/** The rows rendered beyond each edge of the visible ones. */
export const OVERSCAN = 8;

/** What a window is read from. */
export interface GridWindowInput {
  readonly scrollTop: number;
  readonly viewportHeight: number;
  /** The filtered rows, not the rendered ones. */
  readonly rowCount: number;
  /** The focused row's position in the filtered rows, or `undefined` when nothing has focus. */
  readonly focusIndex: number | undefined;
}

/** The rows to render: `[start, end)`, plus the focused row when it falls outside them. */
export interface GridWindow {
  readonly start: number;
  readonly end: number;
  /** The focus index when it is outside `[start, end)`, so it is rendered too; otherwise `undefined`. */
  readonly extra: number | undefined;
}

/** A measurement from the DOM is untrusted: a negative, `NaN` or infinite value reads as zero. */
const nonNegative = (n: number): number => (Number.isFinite(n) ? Math.max(0, n) : 0);

/**
 * The first visible row and how many rows a screen holds.
 *
 * The first row is clamped so a scroll offset left over from before rows were evicted shows the
 * tail instead of nothing.
 */
export const visibleRows = (input: Pick<GridWindowInput, "scrollTop" | "viewportHeight" | "rowCount">) => {
  const rowCount = Math.floor(nonNegative(input.rowCount));
  const visible = Math.ceil(nonNegative(input.viewportHeight) / ROW_HEIGHT);
  const first = Math.min(Math.floor(nonNegative(input.scrollTop) / ROW_HEIGHT), Math.max(0, rowCount - visible));
  return { rowCount, visible, first };
};

/**
 * The rows to render: `[floor(scrollTop / 28) - OVERSCAN, floor(scrollTop / 28) + visible + OVERSCAN)`
 * clamped to the rows there are, plus the focused row when it is outside them.
 *
 * At most `visible + 2 * OVERSCAN` rows, and one more for the focused row, whatever the number of
 * rows: that bound is what keeps a 5,000-row log inside the spike's 100-element criterion.
 */
export const gridWindow = (input: GridWindowInput): GridWindow => {
  const { rowCount, visible, first } = visibleRows(input);
  const start = Math.max(0, first - OVERSCAN);
  const end = Math.min(rowCount, first + visible + OVERSCAN);
  const { focusIndex } = input;
  const outside = focusIndex !== undefined && focusIndex >= 0 && focusIndex < rowCount && (focusIndex < start || focusIndex >= end);
  return { start, end, extra: outside ? focusIndex : undefined };
};

/**
 * The key that moves focus and selection to the focused row's pair partner, from either end.
 *
 * Plain `p` (for pair): no grid, tab or toggle key uses it, a Ctrl, Alt or Meta chord is never the grid's, and typing in
 * the filter never reaches the grid, so the letter costs a reader nothing.
 */
export const PARTNER_KEY = "p";

/** The key that marks the focused row as point A, or clears A when the row already is it (BEH-QD-988). Plain `m`, on the same terms as {@link PARTNER_KEY}. */
export const MARK_KEY = "m";

/** The key that compares the focused row with point A: it sets point B to the row. Plain `c`, on the same terms as {@link PARTNER_KEY}. */
export const COMPARE_KEY = "c";

/** One filtered row as the pair rule reads it: its entry key and the evaluation it belongs to. */
export interface PairMember {
  readonly key: string;
  readonly evaluationId: string;
}

/**
 * The row after `focus` in its evaluation's rows, wrapping, or `undefined` when `focus` has no partner among `rows`.
 *
 * `rows` are the filtered rows in timeline order, so a partner evicted from the timeline's window, or hidden by a
 * filter, is not among them and the answer is `undefined`. A pair's other half is reached from either end; a family
 * of three is walked round, so each member is reachable.
 */
export const pairPartner = (focus: string, rows: ReadonlyArray<PairMember>): string | undefined => {
  const own = rows.find((row) => row.key === focus);
  if (own === undefined) return undefined;
  const family = rows.filter((row) => row.evaluationId === own.evaluationId);
  const next = family[(family.findIndex((row) => row.key === focus) + 1) % family.length];
  return next === undefined || next.key === focus ? undefined : next.key;
};

/** What a grid key asks for: move focus to a row, open a row, return to the newest row, or mark or compare the focused row. */
export type GridCommand = Data.TaggedEnum<{
  Move: { readonly key: string };
  Inspect: { readonly key: string };
  Follow: {};
  Mark: { readonly key: string };
  Compare: { readonly key: string };
}>;

/** Constructors and guards for {@link GridCommand}. */
export const GridCommand = Data.taggedEnum<GridCommand>();

/** The part of a keyboard event the grid reads. */
export interface GridKeyEvent {
  readonly key: string;
  readonly ctrlKey: boolean;
  /** A chord with Alt or Meta held is the page's or the toggle key's, never the grid's. */
  readonly altKey?: boolean;
  readonly metaKey?: boolean;
}

/**
 * What a key does to a grid, or `undefined` when the grid does not handle it.
 *
 * `keys` are the filtered rows' entry keys in timeline order and `windowKeys` the visible ones.
 * ArrowUp and ArrowDown move one row and stop at the ends; PageUp and PageDown move a screen
 * less one row; Home and End go to the visible list's ends; Ctrl+Home goes to the first filtered
 * row and Ctrl+End answers `Follow`; Enter and Space open the focused row, and {@link PARTNER_KEY} opens its pair
 * partner (`partnerOf` answers the partner of a key, or `undefined`). A key with Ctrl held is handled
 * only for Home and End, so a browser's own Ctrl shortcuts are never swallowed, and a key with Alt or
 * Meta held is not handled at all, so the dock's toggle chord reaches its listener. Focus that is
 * absent or no longer in `keys` reads as the position before the first row.
 */
export const gridKey = (
  event: GridKeyEvent,
  focus: string | undefined,
  keys: ReadonlyArray<string>,
  windowKeys: ReadonlyArray<string>,
  pageSize: number,
  partnerOf: (key: string) => string | undefined = () => undefined,
): GridCommand | undefined => {
  if (keys.length === 0 || event.altKey === true || event.metaKey === true) return undefined;
  const last = keys.length - 1;
  const at = focus === undefined ? -1 : keys.indexOf(focus);
  const step = Math.max(1, pageSize - 1);
  const moveTo = (index: number): GridCommand | undefined => {
    const key = keys[Math.min(last, Math.max(0, index))];
    return key === undefined ? undefined : GridCommand.Move({ key });
  };
  const moveToKey = (key: string | undefined): GridCommand | undefined =>
    key === undefined ? undefined : GridCommand.Move({ key });
  const plain = Match.value(event.key).pipe(
    Match.when("ArrowUp", () => moveTo(at - 1)),
    Match.when("ArrowDown", () => moveTo(at + 1)),
    Match.when("PageUp", () => moveTo(at - step)),
    Match.when("PageDown", () => moveTo(at + step)),
    Match.when("Home", () => moveToKey(windowKeys[0] ?? keys[0])),
    Match.when("End", () => moveToKey(windowKeys[windowKeys.length - 1] ?? keys[last])),
    Match.whenOr("Enter", " ", () => {
      const focused = keys[at];
      return focused === undefined ? undefined : GridCommand.Inspect({ key: focused });
    }),
    Match.when(PARTNER_KEY, () => {
      const focused = keys[at];
      const partner = focused === undefined ? undefined : partnerOf(focused);
      return partner === undefined || !keys.includes(partner) ? undefined : GridCommand.Inspect({ key: partner });
    }),
    Match.when(MARK_KEY, () => {
      const focused = keys[at];
      return focused === undefined ? undefined : GridCommand.Mark({ key: focused });
    }),
    Match.when(COMPARE_KEY, () => {
      const focused = keys[at];
      return focused === undefined ? undefined : GridCommand.Compare({ key: focused });
    }),
    Match.orElse(() => undefined),
  );
  const withCtrl = Match.value(event.key).pipe(
    Match.when("Home", () => moveTo(0)),
    Match.when("End", () => GridCommand.Follow()),
    Match.orElse(() => undefined),
  );
  return event.ctrlKey ? withCtrl : plain;
};

/** A data row's `aria-rowindex`: 1 is the header, so the first data row is 2. */
export const ariaRowIndex = (index: number): number => index + 2;

/** The grid's `aria-rowcount`: the header row plus every filtered row, rendered or not. */
export const ariaRowCount = (filtered: number): number => filtered + 1;

/**
 * Where focus goes when its entry is no longer in the list: the next newer surviving entry, else
 * the next older one, by timeline order (oldest first).
 *
 * A focus that survived stays. When nothing of the previous list survives, or the previous list
 * did not hold the focus, the newest row takes it, since that is where a followed tail sits. An
 * empty list, or no focus, answers no focus.
 */
export const survivingNeighbour = (
  focus: string | undefined,
  previousKeys: ReadonlyArray<string>,
  currentKeys: ReadonlyArray<string>,
): string | undefined => {
  if (focus === undefined || currentKeys.length === 0) return undefined;
  // The common case, on every update: the focus survived. Found by index, so no set of the whole list is built for it.
  if (currentKeys.includes(focus)) return focus;
  const current = new Set(currentKeys);
  const at = previousKeys.indexOf(focus);
  const newer = at < 0 ? undefined : previousKeys.slice(at + 1).find((key) => current.has(key));
  const older = at < 0 ? undefined : previousKeys.slice(0, at).findLast((key) => current.has(key));
  return newer ?? older ?? currentKeys[currentKeys.length - 1];
};

/**
 * Whether the view follows the newest row, or holds a row where the reader put it.
 *
 * Independent of the store's pause (ADR-QD-191): a pause stops accepting records, an anchor
 * stops the view moving, and the two are separate controls.
 */
export type GridFollow = Data.TaggedEnum<{
  Following: {};
  Anchored: { readonly key: string };
}>;

/** Constructors and guards for {@link GridFollow}. */
export const GridFollow = Data.taggedEnum<GridFollow>();

/** The one following value, so returning to Following from Following is no change to a store. */
export const FOLLOWING: GridFollow = Object.freeze(GridFollow.Following());

/** What moves the view between following and anchored. */
export type FollowEvent = Data.TaggedEnum<{
  /** A row took focus. */
  Focused: { readonly key: string };
  /** The reader scrolled away from the bottom; `key` is the top visible row. */
  ScrolledAway: { readonly key: string };
  /** End, Ctrl+End, `Jump to latest` or a scroll to the bottom. */
  ReachedLatest: {};
}>;

/** Constructors and guards for {@link FollowEvent}. */
export const FollowEvent = Data.taggedEnum<FollowEvent>();

const anchoredAt = (state: GridFollow, key: string): GridFollow =>
  GridFollow.$is("Anchored")(state) && state.key === key ? state : GridFollow.Anchored({ key });

/**
 * The follow state after an event: focusing a row or scrolling away anchors, and reaching the
 * latest row returns to Following. The same state comes back when nothing changed.
 */
export const followAfter: (state: GridFollow, event: FollowEvent) => GridFollow = (state, event) =>
  Match.value(event).pipe(
    Match.tagsExhaustive({
      Focused: ({ key }) => anchoredAt(state, key),
      ScrolledAway: ({ key }) => anchoredAt(state, key),
      ReachedLatest: () => (GridFollow.$is("Following")(state) ? state : FOLLOWING),
    }),
  );

/**
 * The scroll offset that shows the last row: the sticky header row is part of the content, so it
 * counts toward the bottom.
 */
export const followOffset = (rowCount: number, viewportHeight: number): number =>
  Math.max(0, (Math.floor(nonNegative(rowCount)) + 1) * ROW_HEIGHT - nonNegative(viewportHeight));

/** Whether a scroller sits at its bottom, to within a pixel. */
export const isAtBottom = (scrollTop: number, viewportHeight: number, rowCount: number): boolean =>
  nonNegative(scrollTop) >= followOffset(rowCount, viewportHeight) - 1;

/**
 * The scroll offset that holds an anchored row where it was after its index moved from `from` to
 * `to`, which is what evicting older rows does to every row behind them.
 */
export const heldScrollTop = (scrollTop: number, from: number, to: number): number =>
  Math.max(0, nonNegative(scrollTop) + (to - from) * ROW_HEIGHT);

/**
 * How many rows are newer than `newest`, the newest row when the view was anchored.
 *
 * All of them when it has been evicted, since none of what is held is older than it.
 */
export const newerThan = (keys: ReadonlyArray<string>, newest: string | undefined): number => {
  const at = newest === undefined ? -1 : keys.lastIndexOf(newest);
  return at < 0 ? keys.length : keys.length - 1 - at;
};

/**
 * The one row that is a tab stop: the focused row, else the newest row while following (where the
 * view sits), else the first row rendered. `undefined` only when there are no rows.
 */
export const tabStopKey = (
  focus: string | undefined,
  follow: GridFollow,
  keys: ReadonlyArray<string>,
  window: Pick<GridWindow, "start">,
): string | undefined => focus ?? (GridFollow.$is("Following")(follow) ? keys[keys.length - 1] : keys[window.start]);
