/**
 * Pins that a snapshot shared by every store that starts from it is frozen.
 *
 * The empty timeline at the default bound is where every store built with no capacity
 * starts and what the pre-build timeline store shows, and the diagnostics `Starting`
 * snapshot is what every feed handed options shows first. `readonly` holds only at compile
 * time, so each row writes to the snapshot as a host that does not hold those types would,
 * and requires the write to throw and the next store or feed to show the snapshot as it was.
 */
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { noDiagnostics } from "../../src/model/Diagnostics.ts";
import { DiagnosticsStatus, type DiagnosticsSnapshot, idleDiagnostics, makeDiagnosticsFeed } from "../../src/model/DiagnosticsFeed.ts";
import { DEFAULT_TIMELINE_CAPACITY } from "../../src/model/Timeline.ts";
import { idleTimeline } from "../../src/model/TimelineFeed.ts";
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

      const feed = yield* makeDiagnosticsFeed();
      const seen: Array<DiagnosticsSnapshot> = [];
      feed.subscribe(() => {
        seen.push(feed.getSnapshot());
      });
      feed.configure({});

      expect(seen[0]?.status._tag).toBe("Starting");
      expect(seen[0]?.reading).toBe(noDiagnostics);
    }),
  );
});
