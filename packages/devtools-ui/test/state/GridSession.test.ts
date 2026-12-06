import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { makeExternalStore, noFilters } from "@qadi/devtools";
import type { Filters, Timeline } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { ROW_HEIGHT, gridWindow } from "../../src/state/Grid.ts";
import { makeGridSession } from "../../src/state/GridSession.ts";
import { keysOf, timelineOf } from "../support/timelines.ts";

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
