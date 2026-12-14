import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as TestClock from "effect/testing/TestClock";
import { GapCount } from "@qadi/core";
import { DockExplanation, DropTotal, StoppedFeed, explanationAlert, ingestAll, makeDockModel, makeExternalStore } from "@qadi/devtools";
import type { DropLedger, ReadableStore, Timeline } from "@qadi/devtools";
import { makeAnnouncer, summarise } from "../../src/state/Announcer.ts";
import { orphan, stored, timelineOf } from "../support/timelines.ts";

const ledger = (serverQueue: number, disconnectGap: GapCount = GapCount.Exact({ count: 0 })): DropLedger => ({
  serverQueue: GapCount.Exact({ count: serverQueue }),
  disconnectGap,
  clientRing: GapCount.Exact({ count: 0 }),
  backgrounded: GapCount.Exact({ count: 0 }),
});

/** The model's three stores the announcer reads, each one this test moves. */
const fixture = (initial: Timeline = timelineOf(0, 1000)) => {
  const timeline = makeExternalStore<Timeline>(initial);
  const drops = makeExternalStore<DropLedger>(ledger(0));
  const explanation = makeExternalStore<DockExplanation>(DockExplanation.Showing());
  let at = 10_000;
  const arrive = (verdicts: ReadonlyArray<"allow" | "deny" | "fail">, subjectId = "alice") => {
    timeline.set(
      ingestAll(
        timeline.getSnapshot(),
        verdicts.map((verdict) => stored(`n${at}`, at++, verdict, subjectId)),
      ),
    );
  };
  return { model: { timeline, drops, explanation }, timeline, drops, explanation, arrive };
};

const many = (n: number, verdict: "allow" | "deny" | "fail"): ReadonlyArray<"allow" | "deny" | "fail"> =>
  Array.from({ length: n }, () => verdict);

/** Lets the announcer's fiber run to its first sleep. */
const started = Effect.yieldNow;

describe("summarise (BEH-QD-944, DVISL-04)", () => {
  it("states the total and each non-zero verdict in order", () => {
    assert.strictEqual(summarise({ allowed: 9, denied: 3, failed: 0 }, undefined), "12 new: 9 allowed, 3 denied");
    assert.strictEqual(summarise({ allowed: 1, denied: 2, failed: 3 }, undefined), "6 new: 1 allowed, 2 denied, 3 failed");
  });

  it("omits zero parts and honours one record", () => {
    assert.strictEqual(summarise({ allowed: 0, denied: 1, failed: 0 }, undefined), "1 new: 1 denied");
    assert.strictEqual(summarise({ allowed: 0, denied: 0, failed: 4 }, undefined), "4 new: 4 failed");
  });

  it("is undefined when nothing arrived, drops or not", () => {
    assert.isUndefined(summarise({ allowed: 0, denied: 0, failed: 0 }, undefined));
    assert.isUndefined(summarise({ allowed: 0, denied: 0, failed: 0 }, DropTotal.Exact({ count: 7 })));
  });

  it("appends the drop total's short form: exact, and at least when a gap is unknown", () => {
    const counts = { allowed: 9, denied: 3, failed: 0 };
    assert.strictEqual(summarise(counts, DropTotal.Exact({ count: 5 })), "12 new: 9 allowed, 3 denied; 5 dropped");
    assert.strictEqual(summarise(counts, DropTotal.AtLeast({ count: 12 })), "12 new: 9 allowed, 3 denied; at least 12 dropped");
  });

  it("adds no clause for a total of nothing, exact or unknown", () => {
    const counts = { allowed: 1, denied: 0, failed: 0 };
    assert.strictEqual(summarise(counts, DropTotal.Exact({ count: 0 })), "1 new: 1 allowed");
    assert.strictEqual(summarise(counts, DropTotal.AtLeast({ count: 0 })), "1 new: 1 allowed");
  });

  it("groups thousands in en-US, whatever the host's locale", () => {
    assert.strictEqual(summarise({ allowed: 1200, denied: 0, failed: 0 }, DropTotal.Exact({ count: 1284 })), "1,200 new: 1,200 allowed; 1,284 dropped");
  });
});

describe("the polite region (BEH-QD-944, DVISL-04, T-122-26)", () => {
  it.effect("starts as the empty string in both regions", () =>
    Effect.gen(function* () {
      const { model } = fixture();
      const announcer = yield* makeAnnouncer(model);
      assert.strictEqual(announcer.polite.getSnapshot(), "");
      assert.strictEqual(announcer.alert.getSnapshot(), "");
    }),
  );

  it.effect("five records at t=0 set the text no later than 3 s, and not before", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      arrive(many(5, "allow"));

      yield* TestClock.adjust("2999 millis");
      assert.strictEqual(announcer.polite.getSnapshot(), "");
      yield* TestClock.adjust("1 millis");
      assert.strictEqual(announcer.polite.getSnapshot(), "5 new: 5 allowed");
    }),
  );

  it.effect("three more at 1 s and two at 2 s are one text, not three", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      let changes = 0;
      announcer.polite.subscribe(() => (changes += 1));
      yield* started;
      arrive(many(5, "allow"));
      yield* TestClock.adjust("1 second");
      arrive(many(3, "deny"));
      yield* TestClock.adjust("1 second");
      arrive(many(2, "fail"));
      yield* TestClock.adjust("1 second");

      assert.strictEqual(announcer.polite.getSnapshot(), "10 new: 5 allowed, 3 denied, 2 failed");
      assert.strictEqual(changes, 1);
    }),
  );

  it.effect("changes nothing in a 3 s window with no record, and replaces the text on the next one", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      let changes = 0;
      announcer.polite.subscribe(() => (changes += 1));
      yield* started;
      arrive(many(2, "allow"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 allowed");

      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 allowed");
      assert.strictEqual(changes, 1);

      arrive(many(1, "deny"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "1 new: 1 denied");
      assert.strictEqual(changes, 2);
    }),
  );

  it.effect("empties the region before a sentence equal to the last, so a steady trickle is announced each time", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      const seen: Array<string> = [];
      announcer.polite.subscribe(() => seen.push(announcer.polite.getSnapshot()));
      yield* started;
      arrive(many(1, "allow"));
      yield* TestClock.adjust("3 seconds");
      arrive(many(1, "allow"));
      yield* TestClock.adjust("3 seconds");
      yield* TestClock.adjust("1 second");

      assert.deepStrictEqual(seen, ["1 new: 1 allowed", "", "1 new: 1 allowed"]);
    }),
  );

  it.effect("never changes more than once per 3 s under a flood of records", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      let changes = 0;
      announcer.polite.subscribe(() => (changes += 1));
      yield* started;
      for (let second = 0; second < 30; second += 1) {
        arrive(many(50, second % 2 === 0 ? "allow" : "deny"));
        yield* TestClock.adjust("1 second");
      }

      assert.isAtMost(changes, 10);
      assert.isAtLeast(changes, 9);
    }),
  );

  it.effect("does not announce records already in the timeline when it was built, and ignores a record that has no verdict", () =>
    Effect.gen(function* () {
      const { model, timeline } = fixture(timelineOf(40, 1000));
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      timeline.set(ingestAll(timeline.getSnapshot(), [orphan("o1", 20_000)]));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "");
    }),
  );

  it.effect("counts an entry once, however often the timeline republishes it", () =>
    Effect.gen(function* () {
      const { model, timeline, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      arrive(many(2, "allow"));
      timeline.publish(timeline.getSnapshot());
      timeline.publish(timeline.getSnapshot());
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 allowed");
    }),
  );

  it.effect("counts records that evict others, and an eviction alone is nothing", () =>
    Effect.gen(function* () {
      const { model, timeline } = fixture(timelineOf(5, 5));
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      timeline.set(ingestAll(timeline.getSnapshot(), [stored("late1", 5_000), stored("late2", 5_001, "deny")]));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 1 allowed, 1 denied");
    }),
  );

  it.effect("appends the drops since the last announcement, and says nothing for drops alone", () =>
    Effect.gen(function* () {
      const { model, arrive, drops } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      drops.set(ledger(4));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "");

      arrive(many(2, "allow"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 allowed; 4 dropped");

      // Only what dropped since: 4 before, 6 now.
      drops.set(ledger(6));
      arrive(many(1, "allow"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "1 new: 1 allowed; 2 dropped");
    }),
  );

  it.effect("adds no drop clause for drops that were already announced", () =>
    Effect.gen(function* () {
      const { model, arrive, drops } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      drops.set(ledger(4));
      arrive(many(1, "allow"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "1 new: 1 allowed; 4 dropped");

      arrive(many(2, "deny"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 denied");
    }),
  );

  it.effect("says at least when a gap is unknown, and counts again from zero after the ledger resets", () =>
    Effect.gen(function* () {
      const { model, arrive, drops } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      drops.set(ledger(12, GapCount.Unknown()));
      arrive(many(1, "deny"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "1 new: 1 denied; at least 12 dropped");

      drops.set(ledger(3));
      arrive(many(1, "deny"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "1 new: 1 denied; 3 dropped");
    }),
  );

  it.effect("stops when the scope closes: no tick, and both listeners removed", () =>
    Effect.gen(function* () {
      const { model, timeline, explanation, arrive } = fixture();
      let live = 0;
      const counting = <A>(store: ReadableStore<A>): ReadableStore<A> => ({
        getSnapshot: store.getSnapshot,
        subscribe: (listener) => {
          live += 1;
          const release = store.subscribe(listener);
          return () => {
            live -= 1;
            release();
          };
        },
      });
      const scope = yield* Scope.make();
      const announcer = yield* makeAnnouncer({ ...model, timeline: counting(timeline), explanation: counting(explanation) }).pipe(
        Scope.provide(scope),
      );
      yield* started;
      assert.strictEqual(live, 2);
      yield* Scope.close(scope, Exit.void);
      assert.strictEqual(live, 0);

      arrive(many(3, "allow"));
      yield* TestClock.adjust("10 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "");
    }),
  );
});

describe("over the real dock model (BEH-QD-944, DVISL-04)", () => {
  it.effect("a DockModel is what the announcer reads, and a record it accepts is announced within 3 s", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      model.timeline.acceptMany([stored("a", 1), stored("b", 2, "deny")]);
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 1 allowed, 1 denied");
      assert.strictEqual(announcer.alert.getSnapshot(), "");
    }),
  );
});

describe("the alert region (BEH-QD-958, DVISL-04)", () => {
  it.effect("a refused stream sets the model's sentence once", () =>
    Effect.gen(function* () {
      const { model, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);
      let changes = 0;
      announcer.alert.subscribe(() => (changes += 1));

      explanation.set(DockExplanation.Refused({ status: 403 }));

      assert.strictEqual(announcer.alert.getSnapshot(), "The decision stream refused this viewer (403).");
      assert.strictEqual(changes, 1);
    }),
  );

  it.effect("an equal stop read again, as another object, does not set the alert again", () =>
    Effect.gen(function* () {
      const { model, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);
      let changes = 0;
      announcer.alert.subscribe(() => (changes += 1));

      explanation.set(DockExplanation.Refused({ status: 403 }));
      explanation.set(DockExplanation.Refused({ status: 403 }));
      explanation.publish(explanation.getSnapshot());

      assert.strictEqual(changes, 1);
    }),
  );

  it.effect("a new stop replaces the text: another status, another terminal case", () =>
    Effect.gen(function* () {
      const { model, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);

      explanation.set(DockExplanation.Refused({ status: 403 }));
      explanation.set(DockExplanation.Refused({ status: 401 }));
      assert.strictEqual(announcer.alert.getSnapshot(), "The decision stream asked for a sign-in (401).");

      const stopped = DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: "boom" });
      explanation.set(stopped);
      assert.strictEqual(announcer.alert.getSnapshot(), explanationAlert(stopped));
      assert.strictEqual(
        announcer.alert.getSnapshot(),
        "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.",
      );
    }),
  );

  it.effect("the same stop after the dock left it is a new stop, and announces again", () =>
    Effect.gen(function* () {
      const { model, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);
      let changes = 0;
      announcer.alert.subscribe(() => (changes += 1));

      const stopped = DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: true }), reason: "x" });
      explanation.set(stopped);
      explanation.set(DockExplanation.Showing());
      assert.strictEqual(announcer.alert.getSnapshot(), "");
      explanation.set(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: true }), reason: "x" }));

      assert.strictEqual(announcer.alert.getSnapshot(), explanationAlert(stopped));
      assert.strictEqual(changes, 3);
    }),
  );

  it.effect("a case that never alerts leaves the alert empty", () =>
    Effect.gen(function* () {
      const { model, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);
      for (const next of [
        DockExplanation.Connecting(),
        DockExplanation.NoSource(),
        DockExplanation.Silent({ since: 1 }),
        DockExplanation.Showing(),
      ]) {
        explanation.set(next);
        assert.strictEqual(announcer.alert.getSnapshot(), "");
      }
    }),
  );

  it.effect("a stop already in place when the announcer is built is announced once", () =>
    Effect.gen(function* () {
      const { model, explanation } = fixture();
      explanation.set(DockExplanation.Refused({ status: 500 }));
      const announcer = yield* makeAnnouncer(model);
      assert.strictEqual(announcer.alert.getSnapshot(), "The decision stream was refused (500).");
    }),
  );

  it.effect("a record never produces an alert, and a stop never produces a polite summary", () =>
    Effect.gen(function* () {
      const { model, arrive, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      arrive(many(3, "fail"));
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.alert.getSnapshot(), "");

      explanation.set(DockExplanation.Refused({ status: 403 }));
      yield* TestClock.adjust("6 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "3 new: 3 failed");
    }),
  );
});

describe("no region carries what it must not (T-122-27, BEH-QD-944, BEH-QD-958)", () => {
  it.effect("a subject id in records and a stack in a stop reason reach neither region", () =>
    Effect.gen(function* () {
      const { model, arrive, explanation } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      arrive(many(2, "deny"), "subject-secret-7");
      arrive(many(1, "fail"), "subject-secret-7");
      explanation.set(
        DockExplanation.Stopped({
          feed: StoppedFeed.Timeline(),
          reason: "Error: boom\n    at readResource (/srv/app/resource-secret.ts:12:5)",
        }),
      );
      yield* TestClock.adjust("3 seconds");

      for (const text of [announcer.polite.getSnapshot(), announcer.alert.getSnapshot()]) {
        assert.notInclude(text, "subject-secret-7");
        assert.notInclude(text, "resource-secret");
        assert.notInclude(text, "at readResource");
        assert.notInclude(text, "boom");
      }
      assert.strictEqual(announcer.polite.getSnapshot(), "3 new: 2 denied, 1 failed");
    }),
  );
});

describe("an action result in the polite region (DVEXP-07)", () => {
  it.effect("replaces the text at once, outside the throttle, and leaves the alert alone", () =>
    Effect.gen(function* () {
      const { model } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      announcer.announce("Raw JSON copied.");
      assert.strictEqual(announcer.polite.getSnapshot(), "Raw JSON copied.");
      assert.strictEqual(announcer.alert.getSnapshot(), "");
      announcer.announce("The browser refused the copy.");
      assert.strictEqual(announcer.polite.getSnapshot(), "The browser refused the copy.");
    }),
  );

  it.effect("is replaced in turn by the next record summary, which keeps its own 3 s tick", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      announcer.announce("Raw JSON copied.");
      arrive(many(2, "allow"));
      assert.strictEqual(announcer.polite.getSnapshot(), "Raw JSON copied.");
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 allowed");
    }),
  );

  it.effect("says a sentence equal to the last one again after a beat with the region empty", () =>
    Effect.gen(function* () {
      const { model } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      announcer.announce("Raw JSON copied.");
      announcer.announce("Raw JSON copied.");
      assert.strictEqual(announcer.polite.getSnapshot(), "");
      yield* TestClock.adjust("250 millis");
      assert.strictEqual(announcer.polite.getSnapshot(), "Raw JSON copied.");
    }),
  );

  it.effect("a record summary due during an action's beat follows the action, and is not said over it (ledger L-104)", () =>
    Effect.gen(function* () {
      const { model, arrive } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      yield* TestClock.adjust("2900 millis");
      announcer.announce("Diff finished.");
      announcer.announce("Diff finished.");
      arrive(many(2, "allow"));
      // The tick at 3 s falls inside the beat: the action's sentence is still owed, so the summary waits.
      yield* TestClock.adjust("100 millis");
      assert.strictEqual(announcer.polite.getSnapshot(), "");
      yield* TestClock.adjust("150 millis");
      assert.strictEqual(announcer.polite.getSnapshot(), "Diff finished.");
      yield* TestClock.adjust("3 seconds");
      assert.strictEqual(announcer.polite.getSnapshot(), "2 new: 2 allowed");
    }),
  );

  it.effect("a sentence said during the beat is not overwritten when the beat ends", () =>
    Effect.gen(function* () {
      const { model } = fixture();
      const announcer = yield* makeAnnouncer(model);
      yield* started;
      announcer.announce("Raw JSON copied.");
      announcer.announce("Raw JSON copied.");
      announcer.announce("Point A marked.");
      yield* TestClock.adjust("250 millis");
      assert.strictEqual(announcer.polite.getSnapshot(), "Point A marked.");
    }),
  );
});
