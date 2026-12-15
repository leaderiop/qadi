import { describe, expect, it } from "vitest";
import {
  COMPARE_KEY,
  FollowEvent,
  GridCommand,
  GridFollow,
  MARK_KEY,
  OVERSCAN,
  PARTNER_KEY,
  ROW_HEIGHT,
  ariaRowCount,
  ariaRowIndex,
  followAfter,
  followOffset,
  gridKey,
  gridWindow,
  heldScrollTop,
  isAtBottom,
  newerThan,
  pairPartner,
  survivingNeighbour,
  tabStopKey,
} from "../../src/state/Grid.ts";

const keys = (n: number): ReadonlyArray<string> => Array.from({ length: n }, (_, i) => `k${i}`);
const press = (key: string, ctrlKey = false) => ({ key, ctrlKey });

describe("gridWindow: the rows rendered (BEH-QD-942, DVISL-04)", () => {
  it("renders from the first row to the visible rows plus the overscan at the top", () => {
    // 280 px holds 10 rows.
    expect(gridWindow({ scrollTop: 0, viewportHeight: 280, rowCount: 5000, focusIndex: undefined })).toEqual({
      start: 0,
      end: 10 + OVERSCAN,
      extra: undefined,
    });
  });

  it("starts the window OVERSCAN rows before the first visible row and ends it OVERSCAN rows after the last", () => {
    const window = gridWindow({ scrollTop: ROW_HEIGHT * 100 + 5, viewportHeight: 280, rowCount: 5000, focusIndex: undefined });
    expect(window).toEqual({ start: 100 - OVERSCAN, end: 100 + 10 + OVERSCAN, extra: undefined });
  });

  it("rounds a partly visible last row up and clamps to the rows there are", () => {
    expect(gridWindow({ scrollTop: 0, viewportHeight: 281, rowCount: 5, focusIndex: undefined })).toEqual({
      start: 0,
      end: 5,
      extra: undefined,
    });
  });

  it("shows the tail for a scroll offset left over from before rows were evicted", () => {
    const window = gridWindow({ scrollTop: ROW_HEIGHT * 9000, viewportHeight: 280, rowCount: 40, focusIndex: undefined });
    expect(window.end).toBe(40);
    expect(window.start).toBe(40 - 10 - OVERSCAN);
  });

  it("answers the focus index as extra when it is outside the window, so the focused row is rendered too", () => {
    const base = { scrollTop: ROW_HEIGHT * 100, viewportHeight: 280, rowCount: 5000 };
    expect(gridWindow({ ...base, focusIndex: 3 }).extra).toBe(3);
    expect(gridWindow({ ...base, focusIndex: 4000 }).extra).toBe(4000);
  });

  it("answers no extra when the focus is inside the window, at either edge, or absent", () => {
    const base = { scrollTop: ROW_HEIGHT * 100, viewportHeight: 280, rowCount: 5000 };
    const { start, end } = gridWindow({ ...base, focusIndex: undefined });
    expect(gridWindow({ ...base, focusIndex: undefined }).extra).toBeUndefined();
    expect(gridWindow({ ...base, focusIndex: start }).extra).toBeUndefined();
    expect(gridWindow({ ...base, focusIndex: end - 1 }).extra).toBe(undefined);
    expect(gridWindow({ ...base, focusIndex: end }).extra).toBe(end);
    expect(gridWindow({ ...base, focusIndex: start - 1 }).extra).toBe(start - 1);
  });

  it("answers no extra for a focus index that is not a row", () => {
    const base = { scrollTop: 0, viewportHeight: 280, rowCount: 50 };
    expect(gridWindow({ ...base, focusIndex: -1 }).extra).toBeUndefined();
    expect(gridWindow({ ...base, focusIndex: 50 }).extra).toBeUndefined();
  });

  it("reads a negative, NaN or infinite measurement as zero, and an empty list as an empty window", () => {
    expect(gridWindow({ scrollTop: -40, viewportHeight: Number.NaN, rowCount: 20, focusIndex: undefined })).toEqual({
      start: 0,
      end: OVERSCAN,
      extra: undefined,
    });
    expect(gridWindow({ scrollTop: Number.POSITIVE_INFINITY, viewportHeight: 280, rowCount: 0, focusIndex: 0 })).toEqual({
      start: 0,
      end: 0,
      extra: undefined,
    });
  });
});

describe("gridKey: every key (BEH-QD-942, DVISL-04)", () => {
  const list = keys(100);
  const windowKeys = list.slice(40, 50);

  it("ArrowUp and ArrowDown move one row", () => {
    expect(gridKey(press("ArrowDown"), "k10", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k11" }));
    expect(gridKey(press("ArrowUp"), "k10", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k9" }));
  });

  it("ArrowUp at the first row and ArrowDown at the last stay put", () => {
    expect(gridKey(press("ArrowUp"), "k0", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k0" }));
    expect(gridKey(press("ArrowDown"), "k99", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k99" }));
  });

  it("PageDown and PageUp move a window less one row, and stop at the ends", () => {
    expect(gridKey(press("PageDown"), "k10", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k19" }));
    expect(gridKey(press("PageUp"), "k20", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k11" }));
    expect(gridKey(press("PageDown"), "k95", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k99" }));
    expect(gridKey(press("PageUp"), "k3", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k0" }));
  });

  it("moves at least one row for a page of one row or none", () => {
    expect(gridKey(press("PageDown"), "k10", list, windowKeys, 1)).toEqual(GridCommand.Move({ key: "k11" }));
    expect(gridKey(press("PageDown"), "k10", list, windowKeys, 0)).toEqual(GridCommand.Move({ key: "k11" }));
  });

  it("Home and End go to the first and last row of the window's list", () => {
    expect(gridKey(press("Home"), "k10", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k40" }));
    expect(gridKey(press("End"), "k10", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k49" }));
  });

  it("Home and End fall back to the whole list when no window has been measured", () => {
    expect(gridKey(press("Home"), "k10", list, [], 0)).toEqual(GridCommand.Move({ key: "k0" }));
    expect(gridKey(press("End"), "k10", list, [], 0)).toEqual(GridCommand.Move({ key: "k99" }));
  });

  it("Ctrl+Home goes to the first filtered row and Ctrl+End answers Follow", () => {
    expect(gridKey(press("Home", true), "k50", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k0" }));
    expect(gridKey(press("End", true), "k50", list, windowKeys, 10)).toEqual(GridCommand.Follow());
  });

  it("Enter answers Inspect for the focused key, and nothing when no row has focus", () => {
    expect(gridKey(press("Enter"), "k10", list, windowKeys, 10)).toEqual(GridCommand.Inspect({ key: "k10" }));
    expect(gridKey(press("Enter"), "k0", list, windowKeys, 10)).toEqual(GridCommand.Inspect({ key: "k0" }));
    expect(gridKey(press("Enter"), undefined, list, windowKeys, 10)).toBeUndefined();
    expect(gridKey(press("Enter"), "gone", list, windowKeys, 10)).toBeUndefined();
  });

  it("Space answers Inspect for the focused key exactly as Enter does, and nothing when no row has focus", () => {
    expect(gridKey(press(" "), "k10", list, windowKeys, 10)).toEqual(GridCommand.Inspect({ key: "k10" }));
    expect(gridKey(press(" "), undefined, list, windowKeys, 10)).toBeUndefined();
    expect(gridKey(press(" "), "gone", list, windowKeys, 10)).toBeUndefined();
  });

  it("the partner key answers Inspect for the focused row's partner, and nothing for a row with none or a focus not in the list", () => {
    const partners: Record<string, string | undefined> = { k10: "k60", k60: "k10", k20: "gone" };
    const partnerOf = (key: string) => partners[key];

    expect(gridKey(press(PARTNER_KEY), "k10", list, windowKeys, 10, partnerOf)).toEqual(GridCommand.Inspect({ key: "k60" }));
    expect(gridKey(press(PARTNER_KEY), "k60", list, windowKeys, 10, partnerOf)).toEqual(GridCommand.Inspect({ key: "k10" }));
    expect(gridKey(press(PARTNER_KEY), "k11", list, windowKeys, 10, partnerOf)).toBeUndefined();
    expect(gridKey(press(PARTNER_KEY), "k20", list, windowKeys, 10, partnerOf)).toBeUndefined();
    expect(gridKey(press(PARTNER_KEY), undefined, list, windowKeys, 10, partnerOf)).toBeUndefined();
    expect(gridKey(press(PARTNER_KEY), "k10", list, windowKeys, 10)).toBeUndefined();
  });

  it("the mark and compare keys answer Mark and Compare for the focused row, and nothing without one", () => {
    expect(gridKey(press(MARK_KEY), "k10", list, windowKeys, 10)).toEqual(GridCommand.Mark({ key: "k10" }));
    expect(gridKey(press(COMPARE_KEY), "k10", list, windowKeys, 10)).toEqual(GridCommand.Compare({ key: "k10" }));
    for (const key of [MARK_KEY, COMPARE_KEY]) {
      expect(gridKey(press(key), undefined, list, windowKeys, 10)).toBeUndefined();
      expect(gridKey(press(key), "gone", list, windowKeys, 10)).toBeUndefined();
      expect(gridKey(press(key), "k10", [], [], 10)).toBeUndefined();
    }
  });

  it("a mark or compare key with Ctrl, Alt or Meta held is never the grid's", () => {
    for (const key of [MARK_KEY, COMPARE_KEY]) {
      expect(gridKey({ key, ctrlKey: true }, "k10", list, windowKeys, 10)).toBeUndefined();
      expect(gridKey({ key, ctrlKey: false, altKey: true }, "k10", list, windowKeys, 10)).toBeUndefined();
      expect(gridKey({ key, ctrlKey: false, metaKey: true }, "k10", list, windowKeys, 10)).toBeUndefined();
    }
  });

  it("answers nothing for an unhandled key, and for Ctrl with any key but Home and End", () => {
    for (const key of ["a", "Tab", "Escape", "ArrowLeft", "Shift", "P", "M", "C"]) {
      expect(gridKey(press(key), "k10", list, windowKeys, 10)).toBeUndefined();
    }
    for (const key of ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Enter", " ", "p", "a", "m", "c"]) {
      expect(gridKey(press(key, true), "k10", list, windowKeys, 10, () => "k11")).toBeUndefined();
    }
  });

  it("answers nothing for any key over an empty list", () => {
    for (const key of ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", "Enter", " ", "p"]) {
      expect(gridKey(press(key), undefined, [], [], 10, () => "k1")).toBeUndefined();
    }
    expect(gridKey(press("End", true), undefined, [], [], 10)).toBeUndefined();
  });

  it("reads absent or evicted focus as the position before the first row", () => {
    expect(gridKey(press("ArrowDown"), undefined, list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k0" }));
    expect(gridKey(press("ArrowUp"), "gone", list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k0" }));
    expect(gridKey(press("PageDown"), undefined, list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k8" }));
    expect(gridKey(press("End"), undefined, list, windowKeys, 10)).toEqual(GridCommand.Move({ key: "k49" }));
  });
});

describe("the grid's ARIA numbers (BEH-QD-942, DVISL-04)", () => {
  it("aria-rowcount is the header row plus the filtered count", () => {
    expect(ariaRowCount(0)).toBe(1);
    expect(ariaRowCount(1)).toBe(2);
    expect(ariaRowCount(5000)).toBe(5001);
  });

  it("a data row's aria-rowindex is its filtered position plus 2", () => {
    expect(ariaRowIndex(0)).toBe(2);
    expect(ariaRowIndex(4999)).toBe(5001);
  });
});

describe("survivingNeighbour: where focus goes when its entry is evicted (BEH-QD-942, DVISL-04)", () => {
  const before = keys(10);

  it("keeps a focus that survived, wherever the other entries went", () => {
    expect(survivingNeighbour("k5", before, before.slice(3))).toBe("k5");
  });

  it("answers a focus that survived without building a set of the whole list (128-25 profile)", () => {
    // Iterating the list is what a set of it costs; a surviving focus is found by index, and the list is never iterated.
    const current = before.slice(3);
    Object.defineProperty(current, Symbol.iterator, {
      value: () => {
        throw new Error("iterated the whole list");
      },
    });
    expect(survivingNeighbour("k5", before, current)).toBe("k5");
  });

  it("moves to the next newer surviving entry", () => {
    expect(survivingNeighbour("k5", before, ["k0", "k1", "k2", "k3", "k4", "k7", "k8"])).toBe("k7");
  });

  it("moves to the next older surviving entry when no newer one survives", () => {
    // A row that arrived since is newer than the focus but is not a survivor, so it is not the neighbour.
    expect(survivingNeighbour("k5", before, ["k0", "k1", "k3", "k4", "z"])).toBe("k4");
    expect(survivingNeighbour("k9", before, ["k0", "k1"])).toBe("k1");
  });

  it("answers the newest row when nothing of the previous list survives", () => {
    expect(survivingNeighbour("k5", before, ["x", "y", "z"])).toBe("z");
  });

  it("answers the newest row for a focus the previous list did not hold", () => {
    expect(survivingNeighbour("stale", before, ["x", "y"])).toBe("y");
  });

  it("answers the newest row for a focus the previous list did not hold, even when others of it survive", () => {
    expect(survivingNeighbour("stale", ["a", "b"], ["a", "b", "c"])).toBe("c");
  });

  it("answers no focus for no focus, and for an empty list", () => {
    expect(survivingNeighbour(undefined, before, before)).toBeUndefined();
    expect(survivingNeighbour("k5", before, [])).toBeUndefined();
  });
});

describe("followAfter: following and anchored (BEH-QD-943, DVISL-04)", () => {
  it("starts from Following, and focusing a row anchors to its key", () => {
    expect(followAfter(GridFollow.Following(), FollowEvent.Focused({ key: "k7" }))).toEqual(GridFollow.Anchored({ key: "k7" }));
  });

  it("scrolling away anchors to the top visible row's key, replacing an earlier anchor", () => {
    expect(followAfter(GridFollow.Anchored({ key: "k1" }), FollowEvent.ScrolledAway({ key: "k4" }))).toEqual(
      GridFollow.Anchored({ key: "k4" }),
    );
    expect(followAfter(GridFollow.Following(), FollowEvent.ScrolledAway({ key: "k4" }))).toEqual(GridFollow.Anchored({ key: "k4" }));
  });

  it("reaching the latest row returns to Following from either state", () => {
    expect(followAfter(GridFollow.Anchored({ key: "k1" }), FollowEvent.ReachedLatest())).toEqual(GridFollow.Following());
    expect(followAfter(GridFollow.Following(), FollowEvent.ReachedLatest())).toEqual(GridFollow.Following());
  });

  it("returns the same value when nothing changes, so a store holding it does not notify", () => {
    const following = GridFollow.Following();
    const anchored = GridFollow.Anchored({ key: "k1" });
    expect(followAfter(following, FollowEvent.ReachedLatest())).toBe(following);
    expect(followAfter(anchored, FollowEvent.Focused({ key: "k1" }))).toBe(anchored);
    expect(followAfter(anchored, FollowEvent.ScrolledAway({ key: "k1" }))).toBe(anchored);
  });
});

describe("the log's scroll arithmetic (DVISL-04)", () => {
  it("follows to the offset that shows the last row under the sticky header, and is at the bottom there and not a row above it", () => {
    // 5,000 rows and a header are 5,001 * 28 px of content; a 320 px viewport ends 320 px above its bottom.
    expect(followOffset(5000, 320)).toBe(5001 * ROW_HEIGHT - 320);
    expect(isAtBottom(followOffset(5000, 320), 320, 5000)).toBe(true);
    expect(isAtBottom(followOffset(5000, 320) - ROW_HEIGHT, 320, 5000)).toBe(false);
  });

  it("is at the bottom of content shorter than its viewport, and reads a bad measurement as zero", () => {
    expect(followOffset(3, 320)).toBe(0);
    expect(isAtBottom(0, 320, 3)).toBe(true);
    // Both read as zero: the header row alone is 28 px of content above a viewport of none.
    expect(followOffset(Number.NaN, Number.NaN)).toBe(ROW_HEIGHT);
  });

  it("moves an anchored row's scroll offset by the rows it moved, and never below zero", () => {
    expect(heldScrollTop(1000, 40, 30)).toBe(1000 - 10 * ROW_HEIGHT);
    expect(heldScrollTop(100, 40, 0)).toBe(0);
  });

  it("counts the rows newer than the newest one at anchoring, and every row once it is evicted", () => {
    expect(newerThan(["a", "b", "c", "d"], "b")).toBe(2);
    expect(newerThan(["a", "b"], "b")).toBe(0);
    expect(newerThan(["c", "d"], "b")).toBe(2);
    expect(newerThan(["c", "d"], undefined)).toBe(2);
  });

  it("makes the focused row the tab stop, else the newest while following, else the first row rendered", () => {
    const anchored = GridFollow.Anchored({ key: "b" });

    expect(tabStopKey("b", GridFollow.Following(), ["a", "b", "c"], { start: 0 })).toBe("b");
    expect(tabStopKey(undefined, GridFollow.Following(), ["a", "b", "c"], { start: 0 })).toBe("c");
    expect(tabStopKey(undefined, anchored, ["a", "b", "c"], { start: 1 })).toBe("b");
    expect(tabStopKey(undefined, GridFollow.Following(), [], { start: 0 })).toBeUndefined();
  });

  it("leaves a key with Alt or Meta held to the page", () => {
    const list = ["a", "b", "c"];

    expect(gridKey({ key: "ArrowDown", ctrlKey: false, altKey: true }, "a", list, list, 3)).toBeUndefined();
    expect(gridKey({ key: "ArrowDown", ctrlKey: false, metaKey: true }, "a", list, list, 3)).toBeUndefined();
    expect(gridKey({ key: "ArrowDown", ctrlKey: false, altKey: false, metaKey: false }, "a", list, list, 3)?._tag).toBe("Move");
    expect(gridKey({ key: PARTNER_KEY, ctrlKey: false, altKey: true }, "a", list, list, 3, () => "b")).toBeUndefined();
    expect(gridKey({ key: PARTNER_KEY, ctrlKey: false, metaKey: true }, "a", list, list, 3, () => "b")).toBeUndefined();
    expect(gridKey({ key: " ", ctrlKey: false, altKey: true }, "a", list, list, 3)).toBeUndefined();
  });
});

describe("pairPartner: the other row of a focused row's pair (DVISL-04)", () => {
  const row = (key: string, evaluationId: string) => ({ key, evaluationId });

  it("answers the other half from either end", () => {
    const rows = [row("a", "e1"), row("x", "e2"), row("b", "e1")];

    expect(pairPartner("a", rows)).toBe("b");
    expect(pairPartner("b", rows)).toBe("a");
  });

  it("answers nothing for a row with no partner among the rows, a focus that is not a row, and no rows", () => {
    expect(pairPartner("x", [row("a", "e1"), row("x", "e2")])).toBeUndefined();
    expect(pairPartner("gone", [row("a", "e1"), row("b", "e1")])).toBeUndefined();
    expect(pairPartner("a", [])).toBeUndefined();
  });

  it("walks a family of three round in timeline order, so every member is reached", () => {
    const rows = [row("a", "e"), row("b", "e"), row("c", "e")];

    expect([pairPartner("a", rows), pairPartner("b", rows), pairPartner("c", rows)]).toEqual(["b", "c", "a"]);
  });
});
