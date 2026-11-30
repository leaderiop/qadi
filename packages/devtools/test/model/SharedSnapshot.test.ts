/**
 * Pins that a snapshot shared by every store that starts from it is frozen, with every value
 * it holds.
 *
 * The empty timeline at the default bound is where every store built with no capacity
 * starts and what the pre-build timeline store shows. The diagnostics `Off` snapshot is every
 * built feed's first, the `Starting` one is what every feed handed options shows first, and
 * both hold the one unsampled reading, its wiring and its activity. The timeline's reading
 * status and the unwired and pending hydration views are one value each, shown by every feed
 * or panel. `readonly` holds only at compile time, so each row writes to the shared value as a
 * host that does not hold those types would, and requires the write to throw and the next
 * store or feed to show the value as it was.
 */
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { noDiagnostics } from "../../src/model/Diagnostics.ts";
import { DiagnosticsStatus, type DiagnosticsSnapshot, idleDiagnostics, makeDiagnosticsFeed } from "../../src/model/DiagnosticsFeed.ts";
import { DEFAULT_TIMELINE_CAPACITY } from "../../src/model/Timeline.ts";
import { hydrationView, unwiredHydration } from "../../src/model/HydrationView.ts";
import { idleTimeline, idleTimelineStatus, makeTimelineFeed } from "../../src/model/TimelineFeed.ts";
import { makeTimelineStore } from "../../src/model/TimelineStore.ts";

describe("a snapshot shared by every store that starts from it", () => {
  it("a write to the default-bound empty timeline throws, and the next store starts empty at the default bound", () => {
    const held = makeTimelineStore().getSnapshot();

    expect(() => Object.assign(held.entries, [undefined])).toThrow(TypeError);
    expect(() => Object.assign(held, { capacity: 1 })).toThrow(TypeError);

    const next = makeTimelineStore().getSnapshot();
    expect(next.entries).toEqual([]);
    expect(next.capacity).toBe(DEFAULT_TIMELINE_CAPACITY);
    expect(idleTimeline.getSnapshot().entries).toEqual([]);
  });

  it.effect("a write to the diagnostics Starting snapshot throws, and the next feed handed options still starts from it", () =>
    Effect.gen(function* () {
      const held = idleDiagnostics({}).getSnapshot();

      expect(() => Object.assign(held, { status: DiagnosticsStatus.Off() })).toThrow(TypeError);
      expect(() => Object.assign(held.status, { _tag: "Live" })).toThrow(TypeError);
      expect(() => Object.assign(held.reading, { hydration: null })).toThrow(TypeError);
      expect(() => Object.assign(held.reading.activity, [undefined])).toThrow(TypeError);
      expect(() => Object.assign(held.reading.wiring, { _tag: "Failed" })).toThrow(TypeError);

      const feed = yield* makeDiagnosticsFeed();
      const seen: Array<DiagnosticsSnapshot> = [];
      feed.subscribe(() => {
        seen.push(feed.getSnapshot());
      });
      feed.configure({});

      expect(seen[0]?.status._tag).toBe("Starting");
      expect(seen[0]?.reading).toBe(noDiagnostics);
      expect(seen[0]?.reading.activity).toEqual([]);
      expect(seen[0]?.reading.wiring._tag).toBe("NotHanded");
    }),
  );

  it.effect("a write to the diagnostics Off snapshot throws, and the next built feed still starts from it", () =>
    Effect.gen(function* () {
      const held = (yield* makeDiagnosticsFeed()).getSnapshot();

      expect(() => Object.assign(held, { status: DiagnosticsStatus.Starting() })).toThrow(TypeError);
      expect(() => Object.assign(held.status, { _tag: "Live" })).toThrow(TypeError);
      expect(() => Object.assign(held.reading.activity, [undefined])).toThrow(TypeError);

      const next = (yield* makeDiagnosticsFeed()).getSnapshot();
      expect(next).toBe(idleDiagnostics(undefined).getSnapshot());
      expect(next.status._tag).toBe("Off");
      expect(next.reading).toBe(noDiagnostics);
      expect(next.reading.activity).toEqual([]);
    }),
  );

  it.effect("a write to the timeline's reading status or a nullary hydration view throws, and the next reader shows it unchanged", () =>
    Effect.gen(function* () {
      const reading = idleTimelineStatus.getSnapshot();
      const unwired = unwiredHydration.getSnapshot();
      const pending = hydrationView({ hydration: undefined, unsampled: true });

      expect(() => Object.assign(reading, { _tag: "Stopped" })).toThrow(TypeError);
      expect(() => Object.assign(unwired, { _tag: "Pending" })).toThrow(TypeError);
      expect(() => Object.assign(pending, { _tag: "Unwired" })).toThrow(TypeError);

      const feed = yield* makeTimelineFeed();
      expect(feed.status.getSnapshot()).toBe(reading);
      expect(reading._tag).toBe("Reading");
      expect(hydrationView({ hydration: undefined, unsampled: false })).toBe(unwired);
      expect(unwired._tag).toBe("Unwired");
      expect(hydrationView({ hydration: undefined, unsampled: true })).toBe(pending);
      expect(pending._tag).toBe("Pending");
    }),
  );
});
