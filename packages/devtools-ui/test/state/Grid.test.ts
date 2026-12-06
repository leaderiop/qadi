import { describe, expect, it } from "vitest";
import {
  FollowEvent,
  GridCommand,
  GridFollow,
  OVERSCAN,
  ROW_HEIGHT,
  ariaRowCount,
  ariaRowIndex,
  followAfter,
  gridKey,
  gridWindow,
  survivingNeighbour,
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

  it("answers nothing for an unhandled key, and for Ctrl with any key but Home and End", () => {
    for (const key of ["a", "Tab", "Escape", " ", "ArrowLeft", "Shift"]) {
      expect(gridKey(press(key), "k10", list, windowKeys, 10)).toBeUndefined();
    }
    for (const key of ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Enter", "a"]) {
      expect(gridKey(press(key, true), "k10", list, windowKeys, 10)).toBeUndefined();
    }
  });

  it("answers nothing for any key over an empty list", () => {
    for (const key of ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", "Enter"]) {
      expect(gridKey(press(key), undefined, [], [], 10)).toBeUndefined();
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
