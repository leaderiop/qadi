import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as fc from "fast-check";
import { applyFilters, entryKey, ingestAll, makeExternalStore, noFilters } from "@qadi/devtools";
import type { Filters, Timeline } from "@qadi/devtools";
import { describe, it } from "vitest";
import { GridCommand, OVERSCAN, ROW_HEIGHT, gridKey, gridWindow, survivingNeighbour } from "../../src/state/Grid.ts";
import { makeGridSession } from "../../src/state/GridSession.ts";
import { stored, timelineOf } from "../support/timelines.ts";

const measure = fc.double({ min: -1000, max: 400_000, noNaN: false });
const keyName = fc.constantFrom(
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  "Enter",
  " ",
  "p",
  "m",
  "c",
  "Tab",
  "a",
);

describe("the window is bounded (T-122-28, BEH-QD-942, DVISL-04)", () => {
  it("answers at most visible + 2 * OVERSCAN rows, plus the focused one, inside the rows there are", () => {
    fc.assert(
      fc.property(
        measure,
        fc.integer({ min: 0, max: 2000 }),
        fc.integer({ min: 0, max: 6000 }),
        fc.option(fc.integer({ min: -5, max: 6100 }), { nil: undefined }),
        (scrollTop, viewportHeight, rowCount, focusIndex) => {
          const { start, end, extra } = gridWindow({ scrollTop, viewportHeight, rowCount, focusIndex });
          const visible = Math.ceil(viewportHeight / ROW_HEIGHT);
          const rendered = end - start + (extra === undefined ? 0 : 1);
          return start >= 0 && end <= rowCount && end >= start && end - start <= visible + 2 * OVERSCAN && rendered <= visible + 2 * OVERSCAN + 1;
        },
      ),
    );
  });

  it("renders the focused row whenever it is a row: inside the window, or answered as extra", () => {
    fc.assert(
      fc.property(measure, fc.integer({ min: 0, max: 2000 }), fc.integer({ min: 1, max: 6000 }), fc.nat(), (scrollTop, viewportHeight, rowCount, seed) => {
        const focusIndex = seed % rowCount;
        const { start, end, extra } = gridWindow({ scrollTop, viewportHeight, rowCount, focusIndex });
        return (focusIndex >= start && focusIndex < end && extra === undefined) || extra === focusIndex;
      }),
    );
  });
});

/** A list of distinct entry keys, oldest first. */
const keyList = fc.uniqueArray(fc.integer({ min: 0, max: 60 }), { maxLength: 40 }).map((ns) => ns.map((n) => `k${n}`));

describe("focus stays inside the list (DVISL-04 ordering edge)", () => {
  it("a key never answers a key absent from the list, whatever the focus and window", () => {
    fc.assert(
      fc.property(
        keyList,
        fc.option(fc.integer({ min: 0, max: 70 }), { nil: undefined }),
        keyName,
        fc.boolean(),
        fc.integer({ min: 0, max: 50 }),
        (keys, focusN, key, ctrlKey, pageSize) => {
          const focus = focusN === undefined ? undefined : `k${focusN}`;
          const command = gridKey({ key, ctrlKey }, focus, keys, keys.slice(0, pageSize), pageSize);
          return (
            command === undefined ||
            GridCommand.$match(command, {
              Move: ({ key: to }) => keys.includes(to),
              Inspect: ({ key: of }) => keys.includes(of),
              Follow: () => keys.length > 0,
              Mark: ({ key: of }) => keys.includes(of),
              Compare: ({ key: of }) => keys.includes(of),
            })
          );
        },
      ),
    );
  });

  it("a sequence of key commands and evictions over any key list leaves focus in the list, or absent only when the list is empty", () => {
    const step = fc.oneof(
      fc.record({ kind: fc.constant("key" as const), key: keyName, ctrlKey: fc.boolean() }),
      fc.record({ kind: fc.constant("evict" as const), keep: fc.array(fc.boolean(), { maxLength: 40 }), added: fc.integer({ min: 0, max: 3 }) }),
    );
    fc.assert(
      fc.property(keyList, fc.array(step, { maxLength: 30 }), (initial, steps) => {
        let keys = initial;
        let focus: string | undefined = keys[0];
        let next = 1000;
        for (const s of steps) {
          if (s.kind === "key") {
            const command = gridKey(s, focus, keys, keys.slice(0, 10), 10);
            if (command?._tag === "Move") focus = command.key;
            if (command?._tag === "Follow") focus = keys[keys.length - 1];
          } else {
            const survivors = keys.filter((_, i) => s.keep[i] !== false);
            const added = Array.from({ length: s.added }, () => `k${next++}`);
            const current = [...survivors, ...added];
            focus = survivingNeighbour(focus, keys, current);
            keys = current;
          }
          const ok = focus === undefined ? true : keys.includes(focus);
          if (!ok || (keys.length === 0 && focus !== undefined)) return false;
        }
        return true;
      }),
    );
  });
});

describe("the session keeps focus in the filtered list (DVISL-04 ordering edge)", () => {
  const sessionStep = fc.oneof(
    fc.record({ kind: fc.constant("key" as const), key: keyName, ctrlKey: fc.boolean() }),
    fc.record({ kind: fc.constant("ingest" as const), count: fc.integer({ min: 0, max: 6 }) }),
    fc.record({ kind: fc.constant("filter" as const), verdict: fc.constantFrom("Allow" as const, "Deny" as const, undefined) }),
    fc.record({ kind: fc.constant("scroll" as const), top: fc.integer({ min: 0, max: 3000 }), height: fc.integer({ min: 0, max: 700 }) }),
  );

  it("holds after every step of a sequence of keys, arrivals that evict, filter changes and scrolls", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 30 }), fc.array(sessionStep, { maxLength: 25 }), (initial, steps) => {
        const timeline = makeExternalStore<Timeline>(timelineOf(initial, 20));
        const filter = makeExternalStore<Filters>(noFilters);
        const scope = Scope.makeUnsafe();
        const session = Effect.runSync(makeGridSession(timeline, filter).pipe(Scope.provide(scope)));
        let at = 100_000;
        let good = true;
        for (const s of steps) {
          if (s.kind === "key") session.key(s);
          if (s.kind === "ingest") {
            const records = Array.from({ length: s.count }, (_, i) => stored(`n${at}`, at++, i % 2 === 0 ? "deny" : "allow"));
            timeline.set(ingestAll(timeline.getSnapshot(), records));
          }
          if (s.kind === "filter") filter.set({ ...noFilters, verdict: s.verdict });
          if (s.kind === "scroll") session.viewport(s.top, s.height);
          const keys = applyFilters(timeline.getSnapshot().entries, filter.getSnapshot()).map(entryKey);
          const focus = session.focusKey.getSnapshot();
          const window = session.window.getSnapshot();
          const inWindow = focus === undefined || (window.extra === keys.indexOf(focus)) || (keys.indexOf(focus) >= window.start && keys.indexOf(focus) < window.end);
          good = good && (focus === undefined ? true : keys.includes(focus)) && (keys.length > 0 || focus === undefined) && inWindow;
        }
        Effect.runSync(Scope.close(scope, Exit.void));
        return good;
      }),
      { numRuns: 60 },
    );
  });
});
