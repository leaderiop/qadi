/**
 * Pins that each feed's pre-build snapshot is the built feed's own value, by reference.
 *
 * A reader holds a pre-build readout on the pass before its feed exists and the feed's own
 * store after, and `useSyncExternalStore` compares the two snapshots by identity. A second
 * value equal to the first is still a change to that comparison, so each row reads the
 * built feed's snapshot and the readout's and requires the same reference. The last row
 * pins the same rule one level down: a recompute that keeps a nullary hydration view keeps
 * the very value, so a derived store over it tells no listener.
 */
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type { DiagnosticsSnapshot } from "../../src/model/DiagnosticsFeed.ts";
import { idleDiagnostics, makeDiagnosticsFeed } from "../../src/model/DiagnosticsFeed.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { makeDerivedStore, makeExternalStore } from "../../src/model/ExternalStore.ts";
import { hydrationView } from "../../src/model/HydrationView.ts";
import { idleTimeline, idleTimelineStatus, makeTimelineFeed } from "../../src/model/TimelineFeed.ts";

describe("the pre-build snapshot", () => {
  it.effect("a bare diagnostics feed shows the snapshot the readout without options shows", () =>
    Effect.gen(function* () {
      const feed = yield* makeDiagnosticsFeed();
      expect(feed.getSnapshot()).toBe(idleDiagnostics(undefined).getSnapshot());
    }),
  );

  it.effect("a feed handed options shows first the very snapshot the readout with options shows", () =>
    Effect.gen(function* () {
      const feed = yield* makeDiagnosticsFeed();
      const seen: Array<DiagnosticsSnapshot> = [];
      feed.subscribe(() => {
        seen.push(feed.getSnapshot());
      });

      feed.configure({});

      expect(seen[0]).toBe(idleDiagnostics({}).getSnapshot());
    }),
  );

  it.effect("a bare timeline feed's status shows the snapshot the pre-build status shows", () =>
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed();
      expect(feed.status.getSnapshot()).toBe(idleTimelineStatus.getSnapshot());
    }),
  );

  it.effect("a bare timeline feed's store shows the very snapshot the pre-build store shows", () =>
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed();
      expect(feed.timeline.getSnapshot()).toBe(idleTimeline.getSnapshot());
    }),
  );

  it.effect("a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      expect(model.hydration.getSnapshot()).toBe(hydrationView({ hydration: undefined, unsampled: false }));
    }),
  );

  it.effect("a recompute that keeps the hydration view unwired keeps the very snapshot and notifies no listener", () =>
    Effect.gen(function* () {
      const parent = makeExternalStore(0);
      const store = yield* makeDerivedStore({
        parents: [parent],
        key: () => ({ hydration: undefined, unsampled: false, tick: parent.getSnapshot() }),
        compute: hydrationView,
      });
      const before = store.getSnapshot();
      const heard: Array<number> = [];
      store.subscribe(() => {
        heard.push(parent.getSnapshot());
      });

      parent.set(1);

      expect(store.getSnapshot()).toBe(before);
      expect(heard.length).toBe(0);
    }),
  );
});
