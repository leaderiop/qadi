import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { emptyTimeline, ingestAll, makeExternalStore, noFilters } from "@qadi/devtools";
import type { Filters, Timeline } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { GridFollow, PARTNER_KEY, ROW_HEIGHT, gridWindow } from "../../src/state/Grid.ts";
import { makeGridSession } from "../../src/state/GridSession.ts";
import { keysOf, stored, timelineOf } from "../support/timelines.ts";

const open = (timeline: Timeline, filters: Filters = noFilters) => {
  const timelineStore = makeExternalStore<Timeline>(timeline);
  const filterStore = makeExternalStore<Filters>(filters);
  const scope = Scope.makeUnsafe();
  const session = Effect.runSync(makeGridSession(timelineStore, filterStore).pipe(Scope.provide(scope)));
  return { session, timelineStore, filterStore, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
};

describe("one keypress end to end (ADR-QD-242, DVISL-04)", () => {
  it("ArrowDown moves the focus key from entry 10 to entry 11 of a 50-entry snapshot, and a scroll that excludes it still renders it", () => {
    const keys = keysOf(timelineOf(50));
    const { session, close } = open(timelineOf(50));
    session.focusRow(keys[10] ?? "");

    const command = session.key({ key: "ArrowDown", ctrlKey: false });

    expect(command?._tag).toBe("Move");
    expect(session.focusKey.getSnapshot()).toBe(keys[11]);

    // A 280 px viewport scrolled to the top shows rows 0 to 9; row 11 is beyond them, row 40 is far outside the window.
    session.viewport(ROW_HEIGHT * 30, ROW_HEIGHT * 10);
    const window = session.window.getSnapshot();
    expect(window.extra).toBe(11);
    expect(window).toEqual(
      gridWindow({ scrollTop: ROW_HEIGHT * 30, viewportHeight: ROW_HEIGHT * 10, rowCount: 50, focusIndex: 11 }),
    );
    close();
  });
});

/** The timeline after `count` newer records arrive: a full ring evicts the oldest `count`. */
const arrive = (timeline: Timeline, count: number, from = 1000): Timeline =>
  ingestAll(
    timeline,
    Array.from({ length: count }, (_, i) => stored(`n${from + i}`, from + i)),
  );

describe("eviction (BEH-QD-942, DVISL-04)", () => {
  it("keeps the same focus key when ten entries ahead of the focused row are evicted", () => {
    const full = timelineOf(50, 50);
    const keys = keysOf(full);
    const { session, timelineStore, close } = open(full);
    session.focusRow(keys[20] ?? "");

    timelineStore.set(arrive(full, 10));

    expect(keysOf(timelineStore.getSnapshot()).indexOf(keys[20] ?? "")).toBe(10);
    expect(session.focusKey.getSnapshot()).toBe(keys[20]);
    close();
  });

  it("moves focus to the next newer surviving entry when the focused one is evicted", () => {
    const full = timelineOf(50, 50);
    const keys = keysOf(full);
    const { session, timelineStore, close } = open(full);
    session.focusRow(keys[3] ?? "");

    timelineStore.set(arrive(full, 10));

    expect(session.focusKey.getSnapshot()).toBe(keys[10]);
    close();
  });

  it("moves focus to the next older surviving entry when the focused one has no newer survivor", () => {
    const { session, timelineStore, filterStore, close } = open(timelineOf(10, 10));
    const keys = keysOf(timelineStore.getSnapshot());
    session.focusRow(keys[9] ?? "");

    // Hiding every Deny and Fail row leaves the allows, which still hold the focus; hide the focus by environment instead.
    filterStore.set({ ...noFilters, text: "e8" });

    expect(session.focusKey.getSnapshot()).toBe(keys[8]);
    close();
  });

  it("answers no focus when the list becomes empty, and a first row to focus again once there is one", () => {
    const { session, timelineStore, filterStore, close } = open(timelineOf(5));
    session.focusRow(keysOf(timelineStore.getSnapshot())[2] ?? "");

    filterStore.set({ ...noFilters, text: "no such row" });
    expect(session.focusKey.getSnapshot()).toBeUndefined();
    expect(session.keys.getSnapshot()).toEqual([]);
    expect(session.key({ key: "ArrowDown", ctrlKey: false })).toBeUndefined();

    filterStore.set(noFilters);
    expect(session.key({ key: "ArrowDown", ctrlKey: false })?._tag).toBe("Move");
    expect(session.focusKey.getSnapshot()).toBe(keysOf(timelineStore.getSnapshot())[0]);
    close();
  });

  it("does not notify the focus store when a change leaves the focus where it was", () => {
    const { session, timelineStore, close } = open(timelineOf(10, 20));
    session.focusRow(keysOf(timelineStore.getSnapshot())[4] ?? "");
    let heard = 0;
    session.focusKey.subscribe(() => (heard += 1));

    timelineStore.set(arrive(timelineStore.getSnapshot(), 3));

    expect(heard).toBe(0);
    close();
  });

  it("ignores focusRow for a key that is not a filtered row, and removes its subscriptions when the scope closes", () => {
    const { session, timelineStore, close } = open(timelineOf(5, 20));
    session.focusRow("not a row");
    expect(session.focusKey.getSnapshot()).toBeUndefined();

    close();
    timelineStore.set(arrive(timelineStore.getSnapshot(), 2));
    expect(session.keys.getSnapshot().length).toBe(5);
  });

  it("does not notify the keys or the window when the timeline republishes the rows it had", () => {
    const { session, timelineStore, close } = open(timelineOf(10, 20));
    let heard = 0;
    session.keys.subscribe(() => (heard += 1));
    session.window.subscribe(() => (heard += 1));

    timelineStore.publish(timelineStore.getSnapshot());
    timelineStore.set(ingestAll(timelineStore.getSnapshot(), []));

    expect(heard).toBe(0);
    close();
  });

  it("reads a list that differs in one row, with the same length, as a change", () => {
    const { session, timelineStore, close } = open(timelineOf(5));
    const before = keysOf(timelineStore.getSnapshot());
    const swapped = ingestAll(emptyTimeline({ capacity: 5 }), [
      ...Array.from({ length: 4 }, (_, i) => stored(`e${i}`, i)),
      stored("swapped", 50),
    ]);

    timelineStore.set(swapped);

    expect(session.keys.getSnapshot()).toEqual(keysOf(swapped));
    expect(session.keys.getSnapshot().slice(0, 4)).toEqual(before.slice(0, 4));
    expect(session.keys.getSnapshot()[4]).not.toBe(before[4]);
    close();
  });

  it("recomputes the window when the rows change under it", () => {
    const { session, timelineStore, close } = open(timelineOf(10, 40));
    session.viewport(0, ROW_HEIGHT * 10);
    expect(session.window.getSnapshot()).toMatchObject({ start: 0, end: 10 });

    timelineStore.set(arrive(timelineStore.getSnapshot(), 20));

    expect(session.window.getSnapshot()).toMatchObject({ start: 0, end: 18 });
    close();
  });

  it("notifies the window only when it moved: not for a repeated viewport, nor a focus inside it, but for a focus outside it", () => {
    const { session, timelineStore, close } = open(timelineOf(100));
    const keys = keysOf(timelineStore.getSnapshot());
    session.viewport(0, ROW_HEIGHT * 10);
    let heard = 0;
    session.window.subscribe(() => (heard += 1));

    session.viewport(0, ROW_HEIGHT * 10);
    session.focusRow(keys[3] ?? "");
    expect(heard).toBe(0);

    session.focusRow(keys[60] ?? "");
    expect(heard).toBe(1);
    expect(session.window.getSnapshot().extra).toBe(60);
    session.viewport(ROW_HEIGHT * 5, ROW_HEIGHT * 10);
    expect(heard).toBe(2);
    close();
  });
});

describe("keys through the session (BEH-QD-942, DVISL-04)", () => {
  it("Enter answers Inspect for the focused key and changes no state", () => {
    const { session, timelineStore, close } = open(timelineOf(5));
    const keys = keysOf(timelineStore.getSnapshot());
    session.focusRow(keys[2] ?? "");

    const command = session.key({ key: "Enter", ctrlKey: false });

    expect(command?._tag === "Inspect" && command.key).toBe(keys[2]);
    expect(session.focusKey.getSnapshot()).toBe(keys[2]);
    close();
  });

  it("Space answers Inspect for the focused key, as Enter does", () => {
    const { session, timelineStore, close } = open(timelineOf(5));
    const keys = keysOf(timelineStore.getSnapshot());
    session.focusRow(keys[2] ?? "");

    const command = session.key({ key: " ", ctrlKey: false });

    expect(command?._tag === "Inspect" && command.key).toBe(keys[2]);
    expect(session.focusKey.getSnapshot()).toBe(keys[2]);
    close();
  });

  it("the partner key moves focus to the other half of a pair from either end, and does nothing for a row with no partner", () => {
    const timeline = ingestAll(
      emptyTimeline({ capacity: 20 }),
      [
        stored("ev-7", 100, "allow", "alice", { environment: "Server" }),
        stored("solo", 150, "allow", "alice", { environment: "Server" }),
        stored("ev-7", 200, "allow", "alice", { environment: "Client" }),
      ],
    );
    const keys = keysOf(timeline);
    const { session, close } = open(timeline);

    session.focusRow(keys[0] ?? "");
    const toClient = session.key({ key: PARTNER_KEY, ctrlKey: false });
    expect(toClient?._tag === "Inspect" && toClient.key).toBe(keys[2]);
    expect(session.focusKey.getSnapshot()).toBe(keys[2]);

    const back = session.key({ key: PARTNER_KEY, ctrlKey: false });
    expect(back?._tag === "Inspect" && back.key).toBe(keys[0]);
    expect(session.focusKey.getSnapshot()).toBe(keys[0]);

    session.focusRow(keys[1] ?? "");
    expect(session.key({ key: PARTNER_KEY, ctrlKey: false })).toBeUndefined();
    expect(session.focusKey.getSnapshot()).toBe(keys[1]);
    close();
  });

  it("the partner key does nothing when the filter hides the partner", () => {
    const timeline = ingestAll(emptyTimeline({ capacity: 20 }), [
      stored("ev-7", 100, "allow", "alice", { environment: "Server" }),
      stored("ev-7", 200, "deny", "alice", { environment: "Client" }),
    ]);
    const keys = keysOf(timeline);
    const { session, filterStore, close } = open(timeline);
    filterStore.set({ ...noFilters, verdict: "Allow" });
    session.focusRow(keys[0] ?? "");

    expect(session.key({ key: PARTNER_KEY, ctrlKey: false })).toBeUndefined();
    expect(session.focusKey.getSnapshot()).toBe(keys[0]);
    close();
  });

  it("an unhandled key answers nothing and moves nothing", () => {
    const { session, timelineStore, close } = open(timelineOf(5));
    session.focusRow(keysOf(timelineStore.getSnapshot())[2] ?? "");
    expect(session.key({ key: "q", ctrlKey: false })).toBeUndefined();
    expect(session.focusKey.getSnapshot()).toBe(keysOf(timelineStore.getSnapshot())[2]);
    close();
  });

  it("Home and End go to the visible rows' ends and PageDown moves a screen less one row", () => {
    const { session, timelineStore, close } = open(timelineOf(100));
    const keys = keysOf(timelineStore.getSnapshot());
    session.viewport(ROW_HEIGHT * 40, ROW_HEIGHT * 10);
    session.focusRow(keys[45] ?? "");

    session.key({ key: "Home", ctrlKey: false });
    expect(session.focusKey.getSnapshot()).toBe(keys[40]);
    session.key({ key: "End", ctrlKey: false });
    expect(session.focusKey.getSnapshot()).toBe(keys[49]);
    session.key({ key: "Home", ctrlKey: false });
    session.key({ key: "PageDown", ctrlKey: false });
    expect(session.focusKey.getSnapshot()).toBe(keys[49]);
    close();
  });

  it("Ctrl+Home goes to the first filtered row and Ctrl+End to the last and answers Follow", () => {
    const { session, timelineStore, close } = open(timelineOf(100));
    const keys = keysOf(timelineStore.getSnapshot());
    session.focusRow(keys[50] ?? "");

    session.key({ key: "Home", ctrlKey: true });
    expect(session.focusKey.getSnapshot()).toBe(keys[0]);
    expect(session.key({ key: "End", ctrlKey: true })?._tag).toBe("Follow");
    expect(session.focusKey.getSnapshot()).toBe(keys[99]);
    close();
  });
});

describe("following and anchored (BEH-QD-943, DVISL-04)", () => {
  it("starts Following; focusing a row anchors; End and Ctrl+End return to Following", () => {
    const { session, timelineStore, close } = open(timelineOf(50));
    const keys = keysOf(timelineStore.getSnapshot());
    expect(session.follow.getSnapshot()._tag).toBe("Following");

    session.focusRow(keys[5] ?? "");
    expect(session.follow.getSnapshot()).toEqual(GridFollow.Anchored({ key: keys[5] ?? "" }));

    session.key({ key: "End", ctrlKey: false });
    expect(session.follow.getSnapshot()._tag).toBe("Following");

    session.key({ key: "ArrowUp", ctrlKey: false });
    expect(session.follow.getSnapshot()._tag).toBe("Anchored");
    session.key({ key: "End", ctrlKey: true });
    expect(session.follow.getSnapshot()._tag).toBe("Following");
    close();
  });

  it("a key that moves focus anchors to the new key", () => {
    const { session, timelineStore, close } = open(timelineOf(50));
    const keys = keysOf(timelineStore.getSnapshot());
    session.focusRow(keys[5] ?? "");
    session.key({ key: "ArrowDown", ctrlKey: false });
    expect(session.follow.getSnapshot()).toEqual(GridFollow.Anchored({ key: keys[6] ?? "" }));
    close();
  });

  it("scrolling away anchors to the top visible row, and scrolling to the bottom or jumpToLatest returns to Following", () => {
    const { session, timelineStore, close } = open(timelineOf(100));
    const keys = keysOf(timelineStore.getSnapshot());
    session.viewport(ROW_HEIGHT * 30, ROW_HEIGHT * 10);

    session.scrolled(false);
    expect(session.follow.getSnapshot()).toEqual(GridFollow.Anchored({ key: keys[30] ?? "" }));

    session.scrolled(true);
    expect(session.follow.getSnapshot()._tag).toBe("Following");

    session.scrolled(false);
    session.jumpToLatest();
    expect(session.follow.getSnapshot()._tag).toBe("Following");
    close();
  });

  it("scrolling away over an empty list stays Following", () => {
    const { session, close } = open(timelineOf(0));
    session.scrolled(false);
    expect(session.follow.getSnapshot()._tag).toBe("Following");
    close();
  });

  it("an anchor whose entry is evicted moves to its nearest surviving neighbour, and to Following when nothing is left", () => {
    const full = timelineOf(50, 50);
    const keys = keysOf(full);
    const { session, timelineStore, filterStore, close } = open(full);
    session.focusRow(keys[3] ?? "");

    timelineStore.set(arrive(full, 10));
    expect(session.follow.getSnapshot()).toEqual(GridFollow.Anchored({ key: keys[10] ?? "" }));

    filterStore.set({ ...noFilters, text: "no such row" });
    expect(session.follow.getSnapshot()._tag).toBe("Following");
    close();
  });

  it("is independent of the store's pause: a frozen timeline view changes nothing about the anchor", () => {
    const { session, timelineStore, close } = open(timelineOf(20));
    const keys = keysOf(timelineStore.getSnapshot());
    session.focusRow(keys[5] ?? "");
    const anchored = session.follow.getSnapshot();

    // A paused store keeps handing the frozen view: the same snapshot, republished.
    timelineStore.publish(timelineStore.getSnapshot());

    expect(session.follow.getSnapshot()).toBe(anchored);
    close();
  });
});
