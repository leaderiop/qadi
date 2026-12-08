import { assert, describe, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Scope from "effect/Scope";
import * as TestClock from "effect/testing/TestClock";
import { emptyTimeline, entryKey, ingestAll, makeExternalStore } from "@qadi/devtools";
import type { Timeline } from "@qadi/devtools";
import { PauseFailed } from "../../src/PagePause.ts";
import type { LogPositions, PagePause, PauseReport } from "../../src/PagePause.ts";
import {
  LIVE,
  NOT_RECORDED,
  PageControl,
  PauseState,
  controlOf,
  failedSentence,
  fallbackSentence,
  makePageSession,
  pageTime,
  pausedSentence,
} from "../../src/state/PageSession.ts";
import type { PageSession, Stamp } from "../../src/state/PageSession.ts";
import { stored, timelineOf } from "../support/timelines.ts";

/** The epoch millisecond at which the page's own zone reads 14:03:07.120 on a fixed day. */
const AT_14_03 = DateTime.toEpochMillis(
  DateTime.makeZonedUnsafe(
    { year: 2026, month: 1, day: 15, hour: 14, minute: 3, second: 7, millisecond: 120 },
    { timeZone: DateTime.zoneMakeLocal(), adjustForTimeZone: true },
  ),
);

/** The one session the double's page has recorded, at `seq`, as the page's positions; none when `seq` is `undefined`. */
const positionsOf = (seq: number | undefined): LogPositions => (seq === undefined ? new Map() : new Map([["s", seq]]));

/** A page pause double that records what it was asked, and answers `pause` (a clean report by default). */
const fakePage = (
  options: {
    readonly latest?: number | undefined;
    readonly pause?: (seq: number | undefined) => Effect.Effect<PauseReport, PauseFailed>;
  } = {},
) => {
  const calls: Array<string> = [];
  let latest = options.latest;
  const page: PagePause = {
    latest: () => positionsOf(latest),
    pauseAt: (at) =>
      Effect.sync(() => void calls.push(`pause ${String(at.get("s"))}`)).pipe(
        Effect.andThen(options.pause?.(at.get("s")) ?? Effect.succeed({ unshown: 0, topLayer: false })),
      ),
    resume: Effect.sync(() => void calls.push("resume")),
  };
  return { page, calls, setLatest: (next: number | undefined) => void (latest = next) };
};

/** Lets a command's fiber run: the session forks every pause and resume. */
const flushed = Effect.gen(function* () {
  for (let i = 0; i < 10; i++) yield* Effect.yieldNow;
});

const keysOf = (timeline: Timeline): ReadonlyArray<string> => timeline.entries.map(entryKey);

/** A session over a timeline this test grows, with the polite region's words collected. */
const fixture = (page: PagePause, initial: Timeline = timelineOf(0, 100)) =>
  Effect.gen(function* () {
    const shown = makeExternalStore<Timeline>(initial);
    const live = makeExternalStore<Timeline>(initial);
    // The store's shape: the live timeline moves with every arrival, the shown one only while the Log is not paused.
    const timeline = { subscribe: shown.subscribe, getSnapshot: shown.getSnapshot, live: { subscribe: live.subscribe, getSnapshot: live.getSnapshot } };
    const said: Array<string> = [];
    const session = yield* makePageSession(timeline, page);
    const fold = (store: typeof live, ids: ReadonlyArray<string>): void =>
      store.set(
        ingestAll(
          store.getSnapshot(),
          ids.map((id) => stored(id, 0)),
        ),
      );
    const arrive = (...ids: ReadonlyArray<string>): ReadonlyArray<string> => {
      fold(live, ids);
      fold(shown, ids);
      return keysOf(shown.getSnapshot());
    };
    // Arrivals under a paused Log: the live timeline moves and the shown one stands still.
    const arriveFrozen = (...ids: ReadonlyArray<string>): ReadonlyArray<string> => {
      fold(live, ids);
      return keysOf(live.getSnapshot());
    };
    // The Log resumes: the shown timeline catches up with the live one.
    const resumeLog = (): void => shown.set(live.getSnapshot());
    return { session, timeline, said, announce: (text: string) => void said.push(text), arrive, arriveFrozen, resumeLog };
  });

/** The row the page is paused at, or `undefined` for a page that is not paused. */
const pausedKey = (session: PageSession): string | undefined => {
  const state = session.state.getSnapshot();
  return PauseState.$is("Paused")(state) ? state.entryKey : undefined;
};

const stampOf = (session: PageSession, key: string): Stamp | undefined => session.stamps.getSnapshot().get(key);

describe("pageTime and the sentences (BEH-QD-992, DVEXP-06)", () => {
  it("reads the page's own zone as 24-hour HH:MM:SS.mmm, zero padded", () => {
    assert.strictEqual(pageTime(AT_14_03), "14:03:07.120");
    const early = DateTime.toEpochMillis(
      DateTime.makeZonedUnsafe(
        { year: 2026, month: 1, day: 15, hour: 4, minute: 5, second: 6, millisecond: 7 },
        { timeZone: DateTime.zoneMakeLocal(), adjustForTimeZone: true },
      ),
    );
    assert.strictEqual(pageTime(early), "04:05:06.007");
  });

  it("agrees in number: one component could not be shown as it was, several as they were", () => {
    assert.strictEqual(fallbackSentence(1), "1 component could not be shown as it was");
    assert.strictEqual(fallbackSentence(2), "2 components could not be shown as they were");
    assert.strictEqual(fallbackSentence(1200), "1,200 components could not be shown as they were");
  });

  it("states the unshown count only when there is one, and keeps the first line of a reason", () => {
    assert.strictEqual(pausedSentence(AT_14_03, 0), "Page paused at 14:03:07.120.");
    assert.strictEqual(pausedSentence(AT_14_03, 3), "Page paused at 14:03:07.120; 3 components could not be shown as they were.");
    assert.strictEqual(failedSentence("a root refused\nat somewhere"), "The page could not be paused: a root refused.");
  });
});

describe("controlOf: what the Inspector offers a row", () => {
  const stamp: Stamp = { positions: positionsOf(4), at: 1 };
  const stamps = new Map<string, Stamp>([["a", stamp]]);

  it("offers the pause for a stamped row, and the not-recorded sentence for an unstamped one", () => {
    assert.isTrue(PageControl.$is("Pause")(controlOf(LIVE, stamps, "a")));
    assert.isTrue(PageControl.$is("NotRecorded")(controlOf(LIVE, stamps, "b")));
    assert.include(NOT_RECORDED, "was not recorded for this row");
  });

  it("offers Resume on the paused row only, and a pause to move on every other stamped row", () => {
    const paused = PauseState.Paused({ entryKey: "a", at: 1, unshown: 0 });
    assert.isTrue(PageControl.$is("Resume")(controlOf(paused, stamps, "a")));
    assert.isTrue(PageControl.$is("Pause")(controlOf(paused, new Map([...stamps, ["b", stamp]]), "b")));
  });

  it("marks the pause busy while one is being made, and carries a failure on its own row only", () => {
    const busy = controlOf(PauseState.Pausing({ entryKey: "a" }), stamps, "a");
    assert.deepStrictEqual(busy, PageControl.Pause({ busy: true, failure: undefined }));
    const failed = PauseState.Failed({ entryKey: "a", reason: "boom" });
    assert.deepStrictEqual(controlOf(failed, stamps, "a"), PageControl.Pause({ busy: false, failure: failedSentence("boom") }));
    assert.deepStrictEqual(controlOf(failed, new Map([...stamps, ["b", stamp]]), "b"), PageControl.Pause({ busy: false, failure: undefined }));
  });
});

describe("makePageSession: stamps (BEH-QD-992, ADR-QD-246)", () => {
  it.effect("stamps an entry with the page's log position and the page clock when the dock first holds it", () =>
    Effect.gen(function* () {
      const { page, setLatest } = fakePage({ latest: 7 });
      yield* TestClock.setTime(AT_14_03);
      const { session, arrive } = yield* fixture(page);

      const [first] = arrive("first");
      assert.deepStrictEqual(stampOf(session, first ?? ""), { positions: positionsOf(7), at: AT_14_03 });

      // A later arrival gets its own stamp, and the first keeps the one it had.
      yield* TestClock.adjust("5 seconds");
      setLatest(9);
      const [, second] = arrive("second");
      assert.deepStrictEqual(stampOf(session, first ?? ""), { positions: positionsOf(7), at: AT_14_03 });
      assert.deepStrictEqual(stampOf(session, second ?? ""), { positions: positionsOf(9), at: AT_14_03 + 5000 });
    }).pipe(Effect.scoped),
  );

  it.effect("gives an entry held before the page recorded anything no stamp, and never one afterwards", () =>
    Effect.gen(function* () {
      const { page, setLatest } = fakePage({ latest: undefined });
      const { session, arrive } = yield* fixture(page, timelineOf(1, 100));
      const [early] = keysOf(timelineOf(1, 100));
      assert.isUndefined(stampOf(session, early ?? ""));

      setLatest(3);
      const [, late] = arrive("late");
      assert.isDefined(stampOf(session, late ?? ""));
      // Holding it again after the page has recorded does not stamp it: it was held before recording.
      arrive("later");
      assert.isUndefined(stampOf(session, early ?? ""));
    }).pipe(Effect.scoped),
  );

  it.effect("stamps an entry that arrives under a paused Log when it arrives, not when the Log resumes", () =>
    Effect.gen(function* () {
      const { page, setLatest } = fakePage({ latest: 3 });
      yield* TestClock.setTime(AT_14_03);
      const { session, arrive, arriveFrozen, resumeLog } = yield* fixture(page);
      arrive("shown");

      setLatest(8);
      yield* TestClock.adjust("2 seconds");
      const [, late = ""] = arriveFrozen("late");
      // The page moves on while the Log stays paused, and the Log is then resumed.
      setLatest(20);
      yield* TestClock.adjust("30 seconds");
      resumeLog();

      assert.deepStrictEqual(stampOf(session, late), { positions: positionsOf(8), at: AT_14_03 + 2000 });
    }).pipe(Effect.scoped),
  );

  it.effect("keeps the stamp of a row the paused Log still shows after the live timeline evicted it", () =>
    Effect.gen(function* () {
      const { page } = fakePage({ latest: 1 });
      const { session, arrive, arriveFrozen, resumeLog } = yield* fixture(page, emptyTimeline({ capacity: 2 }));
      const [first = ""] = arrive("a");
      arrive("b");
      // Two more arrivals under the pause push `a` out of the live timeline; the shown one still holds it.
      arriveFrozen("c", "d");
      assert.isDefined(stampOf(session, first));
      resumeLog();
      assert.isUndefined(stampOf(session, first));
    }).pipe(Effect.scoped),
  );

  it.effect("drops the stamp of an entry the timeline evicted, and stamps from the record's own `at` never", () =>
    Effect.gen(function* () {
      const { page } = fakePage({ latest: 1 });
      const { session, arrive } = yield* fixture(page, emptyTimeline({ capacity: 2 }));
      const [first] = arrive("a");
      arrive("b");
      assert.isDefined(stampOf(session, first ?? ""));
      arrive("c");
      assert.isUndefined(stampOf(session, first ?? ""));
      assert.strictEqual(session.stamps.getSnapshot().size, 2);
    }).pipe(Effect.scoped),
  );
});

describe("makePageSession: pausing and resuming", () => {
  it.effect("pauses at the row's stamp, says where, and announces the time", () =>
    Effect.gen(function* () {
      const { page, calls } = fakePage({ latest: 5, pause: () => Effect.succeed({ unshown: 2, topLayer: false }) });
      yield* TestClock.setTime(AT_14_03);
      const { session, said, announce, arrive } = yield* fixture(page);
      const [key = ""] = arrive("a");

      session.pause(key, announce);
      yield* flushed;

      assert.deepStrictEqual(calls, ["pause 5"]);
      assert.deepStrictEqual(session.state.getSnapshot(), PauseState.Paused({ entryKey: key, at: AT_14_03, unshown: 2 }));
      assert.deepStrictEqual(said, ["Page paused at 14:03:07.120; 2 components could not be shown as they were."]);
    }).pipe(Effect.scoped),
  );

  it.effect("asks nothing of the page for a row that has no stamp", () =>
    Effect.gen(function* () {
      const { page, calls } = fakePage({ latest: undefined });
      const { session, said, announce } = yield* fixture(page, timelineOf(1, 100));
      const [key = ""] = keysOf(timelineOf(1, 100));

      session.pause(key, announce);
      yield* flushed;

      assert.deepStrictEqual(calls, []);
      assert.strictEqual(session.state.getSnapshot(), LIVE);
      assert.deepStrictEqual(said, []);
    }).pipe(Effect.scoped),
  );

  it.effect("moves the pause when another row is paused: one pause, at the second row, with no resume between", () =>
    Effect.gen(function* () {
      const { page, calls, setLatest } = fakePage({ latest: 1 });
      const { session, announce, arrive } = yield* fixture(page);
      const [a = ""] = arrive("a");
      setLatest(2);
      const [, b = ""] = arrive("b");

      session.pause(a, announce);
      yield* flushed;
      session.pause(b, announce);
      yield* flushed;

      assert.deepStrictEqual(calls, ["pause 1", "pause 2"]);
      assert.strictEqual(pausedKey(session), b);
    }).pipe(Effect.scoped),
  );

  it.effect("says Pausing while a first pause is being made, and ignores a second request until it lands", () =>
    Effect.gen(function* () {
      const gate = yield* Deferred.make<void>();
      const { page, calls } = fakePage({ latest: 1, pause: () => Deferred.await(gate).pipe(Effect.as({ unshown: 0, topLayer: false })) });
      const { session, announce, arrive } = yield* fixture(page);
      const [key = ""] = arrive("a");

      session.pause(key, announce);
      session.pause(key, announce);
      yield* flushed;

      assert.deepStrictEqual(calls, ["pause 1"]);
      assert.deepStrictEqual(session.state.getSnapshot(), PauseState.Pausing({ entryKey: key }));
      yield* Deferred.succeed(gate, undefined);
      yield* flushed;
      assert.isTrue(PauseState.$is("Paused")(session.state.getSnapshot()));
      assert.deepStrictEqual(calls, ["pause 1"]);
    }).pipe(Effect.scoped),
  );

  it.effect("keeps saying Paused at the old row while the pause moves, so the strip does not flicker", () =>
    Effect.gen(function* () {
      const gate = yield* Deferred.make<void>();
      const { page, calls, setLatest } = fakePage({
        latest: 1,
        pause: (seq) => (seq === 2 ? Deferred.await(gate).pipe(Effect.as({ unshown: 0, topLayer: false })) : Effect.succeed({ unshown: 0, topLayer: false })),
      });
      const { session, announce, arrive } = yield* fixture(page);
      const [a = ""] = arrive("a");
      setLatest(2);
      const [, b = ""] = arrive("b");
      session.pause(a, announce);
      yield* flushed;

      session.pause(b, announce);
      yield* flushed;
      assert.deepStrictEqual(calls, ["pause 1", "pause 2"]);
      assert.strictEqual(pausedKey(session), a);

      yield* Deferred.succeed(gate, undefined);
      yield* flushed;
      assert.strictEqual(pausedKey(session), b);
    }).pipe(Effect.scoped),
  );

  it.effect("says the page could not be paused when the page fails, leaving it live and the pause retryable", () =>
    Effect.gen(function* () {
      const { page, calls } = fakePage({ latest: 3, pause: () => new PauseFailed({ reason: "a root refused\nsecond line" }) });
      const { session, said, announce, arrive } = yield* fixture(page);
      const [key = ""] = arrive("a");

      session.pause(key, announce);
      yield* flushed;

      assert.deepStrictEqual(session.state.getSnapshot(), PauseState.Failed({ entryKey: key, reason: "a root refused\nsecond line" }));
      assert.deepStrictEqual(said, ["The page could not be paused: a root refused."]);
      session.pause(key, announce);
      yield* flushed;
      assert.deepStrictEqual(calls, ["pause 3", "pause 3"]);
    }).pipe(Effect.scoped),
  );

  it.effect("a pause that dies says the page could not be paused, with the cause's first line, and stays retryable", () =>
    Effect.gen(function* () {
      const { page } = fakePage({ latest: 3, pause: () => Effect.die(new Error("the root vanished")) });
      const { session, said, announce, arrive } = yield* fixture(page);
      const [key = ""] = arrive("a");

      session.pause(key, announce);
      yield* flushed;

      const state = session.state.getSnapshot();
      assert.isTrue(PauseState.$is("Failed")(state) && state.reason.includes("the root vanished"));
      assert.isTrue(said.length === 1 && said[0]?.startsWith("The page could not be paused: ") && said[0].includes("the root vanished"));
    }).pipe(Effect.scoped),
  );

  it.effect("resumes the page once and announces it; a live page resumes nothing", () =>
    Effect.gen(function* () {
      const { page, calls } = fakePage({ latest: 1 });
      const { session, said, announce, arrive } = yield* fixture(page);
      const [key = ""] = arrive("a");

      session.resume(announce);
      yield* flushed;
      assert.deepStrictEqual(calls, []);

      session.pause(key, announce);
      yield* flushed;
      session.resume(announce);
      session.resume(announce);
      yield* flushed;

      assert.deepStrictEqual(calls, ["pause 1", "resume"]);
      assert.strictEqual(session.state.getSnapshot(), LIVE);
      assert.deepStrictEqual(said.slice(1), ["Page resumed."]);
    }).pipe(Effect.scoped),
  );

  it.effect("runs a resume asked for during a pause after it, so the page is not left painted behind a live state", () =>
    Effect.gen(function* () {
      const gate = yield* Deferred.make<void>();
      const { page, calls } = fakePage({ latest: 1, pause: () => Deferred.await(gate).pipe(Effect.as({ unshown: 0, topLayer: false })) });
      const { session, announce, arrive } = yield* fixture(page);
      const [key = ""] = arrive("a");

      session.pause(key, announce);
      yield* flushed;
      session.resume(announce);
      yield* flushed;
      assert.deepStrictEqual(calls, ["pause 1"]);

      yield* Deferred.succeed(gate, undefined);
      yield* flushed;
      assert.deepStrictEqual(calls, ["pause 1", "resume"]);
      assert.strictEqual(session.state.getSnapshot(), LIVE);
    }).pipe(Effect.scoped),
  );

  it.effect("resumes a paused page once when its scope closes, and a live one not at all", () =>
    Effect.gen(function* () {
      const paused = fakePage({ latest: 1 });
      const live = fakePage({ latest: 1 });
      const scope = yield* Scope.make();
      const first = yield* fixture(paused.page).pipe(Scope.provide(scope));
      yield* fixture(live.page).pipe(Scope.provide(scope));
      const [key = ""] = first.arrive("a");
      first.session.pause(key, first.announce);
      yield* flushed;

      yield* Scope.close(scope, Exit.void);

      assert.deepStrictEqual(paused.calls, ["pause 1", "resume"]);
      assert.deepStrictEqual(live.calls, []);
    }),
  );

  it.effect("resumes the page when its scope closes while a pause is still being made", () =>
    Effect.gen(function* () {
      const gate = yield* Deferred.make<void>();
      const { page, calls } = fakePage({ latest: 1, pause: () => Deferred.await(gate).pipe(Effect.as({ unshown: 0, topLayer: false })) });
      const scope = yield* Scope.make();
      const { session, announce, arrive } = yield* fixture(page).pipe(Scope.provide(scope));
      const [key = ""] = arrive("a");
      session.pause(key, announce);
      yield* flushed;
      assert.strictEqual(session.state.getSnapshot()._tag, "Pausing");

      const closing = yield* Effect.forkChild(Scope.close(scope, Exit.void));
      yield* flushed;
      yield* Deferred.succeed(gate, undefined);
      yield* Fiber.join(closing);

      assert.strictEqual(calls.filter((call) => call === "resume").length, 1);
    }),
  );

  it.effect("stops reading the timeline once its scope closes", () =>
    Effect.gen(function* () {
      const { page } = fakePage({ latest: 1 });
      const scope = yield* Scope.make();
      const { session, arrive } = yield* fixture(page).pipe(Scope.provide(scope));
      yield* Scope.close(scope, Exit.void);

      arrive("after");

      assert.strictEqual(session.stamps.getSnapshot().size, 0);
    }),
  );
});
