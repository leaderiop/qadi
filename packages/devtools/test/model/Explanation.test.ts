/**
 * Why the dock shows what it shows (DVISL-06, BEH-QD-947, ADR-QD-242).
 *
 * The cases and their precedence are pinned on the pure `explanationOf`, one input per condition and
 * every pair of conditions; the window, the join and the notifications are driven through the real
 * model, where a stream source is a state ref the test moves and `TestClock` moves time.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import * as TestClock from "effect/testing/TestClock";
import { ConnectionView } from "../../src/model/Connection.ts";
import { DiagnosticsStatus } from "../../src/model/DiagnosticsFeed.ts";
import { WiringRead } from "../../src/model/Diagnostics.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import {
  DockExplanation,
  explanationAlert,
  explanationFix,
  explanationOf,
  explanationText,
  deliveredSpansOf,
  ForeignBaseline,
  newestCallAt,
  isConnected,
  makeSilenceWindow,
  SILENCE_WINDOW_MILLIS,
  StoppedFeed,
  type ExplanationInput,
  type ProcessReading,
} from "../../src/model/Explanation.ts";
import type { PortCall, PortCallLog } from "../../src/model/PortCalls.ts";
import { DisconnectCause, SourceState, sourceFromRecords, type Source } from "../../src/model/Source.ts";
import { TimelineStatus } from "../../src/model/TimelineFeed.ts";
import type { WiringReport } from "../../src/model/Wiring.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { Decided, DecisionRecord, StoredRecord, makeSubjectId } from "@qadi/core";
import { allow, decisionRecord, guard, obligationRecord, readPolicy, settleTurns } from "../helpers.ts";

/** A stream source whose one connection is the ref, and whose live half ends only when `live` does. */
const streamSource = (
  state: SubscriptionRef.SubscriptionRef<SourceState>,
  live: Stream.Stream<never> = Stream.never,
  backlog: ReadonlyArray<ReturnType<typeof decisionRecord>> = [],
): Source => ({
  read: Effect.succeed({
    backlog,
    live,
    connections: [{ current: SubscriptionRef.get(state), changes: SubscriptionRef.changes(state) }],
  }),
});

/** A wiring report whose `DecisionSink` row says `present`, beside the one port a page always has. */
const wiringWithSink = (present: boolean): WiringRead =>
  WiringRead.Read({
    report: {
      ports: [
        { port: "AttributeResolver", name: undefined, required: true, present: true, defaulted: false, consequence: "" },
        { port: "DecisionSink", name: undefined, required: false, present, defaulted: undefined, consequence: "" },
      ],
      cache: { present: false, size: undefined },
    } satisfies WiringReport,
  });

/** One port call that started at `at` under `parentSpanId`. */
const callAt = (at: number, parentSpanId: string | undefined, index = 0): PortCall => ({
  _tag: "AttributeResolver",
  span: "qadi.attribute",
  traceId: "trace-1",
  spanId: `call-${index}`,
  parentSpanId,
  interpreter: undefined,
  at,
  durationMillis: 1,
  subjectId: "alice",
  attribute: "tier",
  resolved: true,
});

const logOf = (...calls: ReadonlyArray<PortCall>): PortCallLog => ({ calls, dropped: 0, capacity: 200 });

const NOWHERE: ProcessReading = { environment: "server", wiring: WiringRead.NotHanded(), portCalls: undefined };

const NOT_WAITING = { connectedAt: undefined, silentSince: undefined, baseline: ForeignBaseline.NotTaken() };

/** A stream connected, no record, no stop, nothing read elsewhere: the input every case departs from. */
const base: ExplanationInput = {
  connection: ConnectionView.Stream({ state: SourceState.Connected() }),
  recordCount: 0,
  delivered: () => new Set(),
  timelineStatus: TimelineStatus.Reading(),
  diagnosticsStatus: DiagnosticsStatus.Live(),
  inProcess: { environment: "browser", wiring: WiringRead.NotHanded(), portCalls: undefined },
  elsewhere: undefined,
  guardCount: 0,
  baseline: ForeignBaseline.NotTaken(),
  silentSince: undefined,
};

const elsewhere = (input: ExplanationInput, patch: Partial<ProcessReading>): ProcessReading => ({
  ...(input.elsewhere ?? NOWHERE),
  ...patch,
});

/** What makes each case true, one transform each, so a pair of them is a pair of conditions holding together. */
const conditions: ReadonlyArray<readonly [DockExplanation["_tag"], (input: ExplanationInput) => ExplanationInput]> = [
  ["NoSource", (i) => ({ ...i, connection: ConnectionView.NoSource() })],
  ["Refused", (i) => ({ ...i, connection: ConnectionView.Stream({ state: SourceState.Refused({ status: 403 }) }) })],
  ["Stopped", (i) => ({ ...i, timelineStatus: TimelineStatus.Stopped({ reason: "stopped" }) })],
  [
    "Reconnecting",
    (i) => ({
      ...i,
      connection: ConnectionView.Stream({ state: SourceState.Disconnected({ cause: DisconnectCause.Ended() }) }),
    }),
  ],
  ["Connecting", (i) => ({ ...i, connection: ConnectionView.Stream({ state: SourceState.Connecting() }) })],
  ["SinkAbsent", (i) => ({ ...i, elsewhere: elsewhere(i, { wiring: wiringWithSink(false) }) })],
  [
    "ForeignLog",
    (i) => ({
      ...i,
      baseline: ForeignBaseline.Taken({ newestAt: 1_000 }),
      elsewhere: elsewhere(i, { portCalls: logOf(callAt(2_000, "parent-a"), callAt(2_001, "parent-b", 1)) }),
    }),
  ],
  ["Silent", (i) => ({ ...i, silentSince: 1_000 })],
];

/** The transform that makes `tag` true. */
const conditionOf = (tag: DockExplanation["_tag"]): ((input: ExplanationInput) => ExplanationInput) => {
  const found = conditions.find(([name]) => name === tag);
  if (found === undefined) return assert.fail(`no condition for ${tag}`);
  return found[1];
};

const tagOf = (input: ExplanationInput): DockExplanation["_tag"] => explanationOf(input)._tag;

describe("the explanation's precedence (DVISL-06)", () => {
  for (const [tag, make] of conditions) {
    it(`${tag} alone: its own condition on the base input reads ${tag}`, () => {
      assert.strictEqual(tagOf(make(base)), tag);
    });
  }

  it("nothing wrong and no record yet reads Showing", () => {
    assert.strictEqual(tagOf(base), "Showing");
  });

  // Every pair of cases whose conditions hold together: the earlier one in the list wins.
  for (const [high, makeHigh] of conditions) {
    for (const [low, makeLow] of conditions) {
      if (conditions.findIndex(([tag]) => tag === high) >= conditions.findIndex(([tag]) => tag === low)) continue;
      it(`${high} outranks ${low} when both hold`, () => {
        assert.strictEqual(tagOf(makeHigh(makeLow(base))), high);
      });
    }
  }

  it("the timeline's stop is stated before the diagnostics'", () => {
    const both = {
      ...base,
      timelineStatus: TimelineStatus.Stopped({ reason: "timeline" }),
      diagnosticsStatus: DiagnosticsStatus.Stopped({ reason: "diagnostics", sampled: true }),
    };
    assert.deepStrictEqual(explanationOf(both), DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: "timeline" }));
  });

  it("a stopped diagnostics poll alone is a Stopped explanation that keeps its sampled flag and reason", () => {
    const stopped = explanationOf({
      ...base,
      diagnosticsStatus: DiagnosticsStatus.Stopped({ reason: "poll died", sampled: false }),
    });
    assert.strictEqual(stopped._tag, "Stopped");
    if (stopped._tag === "Stopped") {
      assert.deepStrictEqual(stopped.feed, StoppedFeed.Diagnostics({ sampled: false }));
      assert.strictEqual(stopped.reason, "poll died");
    }
  });

  it("a refusal carries its status, and the stream keeps its other states apart", () => {
    const refused = (status: number) =>
      explanationOf({ ...base, connection: ConnectionView.Stream({ state: SourceState.Refused({ status }) }) });
    assert.deepStrictEqual(refused(403), DockExplanation.Refused({ status: 403 }));
    assert.deepStrictEqual(refused(404), DockExplanation.Refused({ status: 404 }));
  });

  it("records present keep Refused, Stopped, Reconnecting and Connecting, and Reconnecting counts what is kept", () => {
    for (const tag of ["Refused", "Stopped", "Connecting"] as const) {
      assert.strictEqual(tagOf({ ...conditionOf(tag)(base), recordCount: 5 }), tag);
    }
    assert.deepStrictEqual(
      explanationOf({ ...conditionOf("Reconnecting")(base), recordCount: 5 }),
      DockExplanation.Reconnecting({ cause: DisconnectCause.Ended(), kept: 5 }),
    );
  });

  it("records present turn SinkAbsent, ForeignLog and Silent into Showing", () => {
    for (const tag of ["SinkAbsent", "ForeignLog", "Silent"] as const) {
      assert.strictEqual(tagOf({ ...conditionOf(tag)(base), recordCount: 1 }), "Showing");
    }
  });

  it("a source with no connection to state, a record log in this process, counts as connected", () => {
    const inProcess = { ...base, connection: ConnectionView.InProcess() };
    assert.strictEqual(tagOf({ ...inProcess, silentSince: 7 }), "Silent");
    assert.strictEqual(tagOf({ ...inProcess, recordCount: 2, silentSince: 7 }), "Showing");
  });
});

describe("SinkAbsent reads the process the source reads (DVISL-06)", () => {
  it("a stream reads the reading taken elsewhere, named by its environment, with the guard count", () => {
    const input = {
      ...base,
      guardCount: 3,
      elsewhere: { environment: "edge", wiring: wiringWithSink(false), portCalls: undefined },
    };
    assert.deepStrictEqual(explanationOf(input), DockExplanation.SinkAbsent({ environment: "edge", guards: 3 }));
  });

  it("a stream does not blame this page's own missing sink", () => {
    const input = { ...base, inProcess: { ...base.inProcess, wiring: wiringWithSink(false) } };
    assert.strictEqual(tagOf(input), "Showing");
  });

  it("a record log in this process reads this page's wiring, named by the page's environment", () => {
    const input = {
      ...base,
      connection: ConnectionView.InProcess(),
      inProcess: { environment: "browser", wiring: wiringWithSink(false), portCalls: undefined },
    };
    assert.deepStrictEqual(explanationOf(input), DockExplanation.SinkAbsent({ environment: "browser", guards: 0 }));
  });

  it("a record log in this process does not read the reading taken elsewhere", () => {
    const input = {
      ...base,
      connection: ConnectionView.InProcess(),
      elsewhere: { environment: "server", wiring: wiringWithSink(false), portCalls: undefined },
    };
    assert.strictEqual(tagOf(input), "Showing");
  });

  it("only the DecisionSink row decides: another port that is absent beside a present sink is not an absent sink", () => {
    const wiring = WiringRead.Read({
      report: {
        ports: [
          { port: "AttributeResolver", name: undefined, required: true, present: false, defaulted: undefined, consequence: "" },
          { port: "DecisionSink", name: undefined, required: false, present: true, defaulted: undefined, consequence: "" },
        ],
        cache: { present: false, size: undefined },
      },
    });
    assert.strictEqual(tagOf({ ...base, elsewhere: { ...NOWHERE, wiring } }), "Showing");
  });

  it("a sink that is present, a report with no sink row, a failed build and an unread layer are not absent", () => {
    const quiet = (wiring: WiringRead) => tagOf({ ...base, elsewhere: { ...NOWHERE, wiring } });
    assert.strictEqual(quiet(wiringWithSink(true)), "Showing");
    assert.strictEqual(
      quiet(WiringRead.Read({ report: { ports: [], cache: { present: false, size: undefined } } })),
      "Showing",
    );
    assert.strictEqual(quiet(WiringRead.Failed({ reason: "layer failed" })), "Showing");
    assert.strictEqual(quiet(WiringRead.NotHanded()), "Showing");
  });
});

describe("ForeignLog joins port calls to delivered records by parent span (DVISL-06)", () => {
  const foreign = (calls: ReadonlyArray<PortCall>, patch: Partial<ExplanationInput> = {}): DockExplanation =>
    explanationOf({
      ...base,
      baseline: ForeignBaseline.Taken({ newestAt: 1_000 }),
      elsewhere: { environment: "server", wiring: wiringWithSink(true), portCalls: logOf(...calls) },
      ...patch,
    });

  it("three calls newer than the baseline that no record accounts for read ForeignLog with calls 3", () => {
    const explanation = foreign([callAt(2_000, "p1"), callAt(2_001, "p2", 1), callAt(2_002, "p3", 2)]);
    assert.deepStrictEqual(explanation, DockExplanation.ForeignLog({ environment: "server", calls: 3 }));
  });

  it("a call whose parent span a delivered record carries is joined, so it is not counted", () => {
    const explanation = foreign([callAt(2_000, "joined"), callAt(2_001, "lost", 1)], {
      delivered: () => new Set(["joined"]),
    });
    assert.deepStrictEqual(explanation, DockExplanation.ForeignLog({ environment: "server", calls: 1 }));
  });

  it("every call joined to a delivered record leaves nothing foreign", () => {
    assert.strictEqual(
      foreign([callAt(2_000, "a"), callAt(2_001, "b", 1)], { delivered: () => new Set(["a", "b"]) })._tag,
      "Showing",
    );
  });

  it("calls at or below the baseline never count, and the first one above it does", () => {
    assert.strictEqual(foreign([callAt(999, "old"), callAt(1_000, "edge", 1)])._tag, "Showing");
    assert.deepStrictEqual(
      foreign([callAt(999, "old"), callAt(1_000, "edge", 1), callAt(1_001, "new", 2)]),
      DockExplanation.ForeignLog({ environment: "server", calls: 1 }),
    );
  });

  it("a baseline of a reading that held no calls counts every call", () => {
    const explanation = foreign([callAt(0, "first")], { baseline: ForeignBaseline.Taken({ newestAt: undefined }) });
    assert.deepStrictEqual(explanation, DockExplanation.ForeignLog({ environment: "server", calls: 1 }));
  });

  it("the page's clock is not read: a baseline and calls hours away from any local time classify the same", () => {
    const hoursAhead = 3 * 3_600_000;
    assert.strictEqual(foreign([callAt(hoursAhead, "old")], { baseline: ForeignBaseline.Taken({ newestAt: hoursAhead }) })._tag, "Showing");
    assert.deepStrictEqual(
      foreign([callAt(hoursAhead + 1, "new")], { baseline: ForeignBaseline.Taken({ newestAt: hoursAhead }) }),
      DockExplanation.ForeignLog({ environment: "server", calls: 1 }),
    );
  });

  it("a call with no parent span was not made by an evaluation, so it is not counted", () => {
    assert.strictEqual(foreign([callAt(2_000, undefined)])._tag, "Showing");
  });

  it("a page whose reading holds no port calls (cache hits only) never reads foreign", () => {
    assert.strictEqual(foreign([])._tag, "Showing");
    assert.strictEqual(tagOf({ ...base, baseline: ForeignBaseline.Taken({ newestAt: 1_000 }), elsewhere: { ...NOWHERE, portCalls: undefined } }), "Showing");
  });

  it("no baseline taken yet means nothing counts as newer than it", () => {
    assert.strictEqual(foreign([callAt(2_000, "p1")], { baseline: ForeignBaseline.NotTaken() })._tag, "Showing");
  });

  it("only another process's calls count, never the ones this page sampled", () => {
    const input = {
      ...base,
      baseline: ForeignBaseline.Taken({ newestAt: 1_000 }),
      inProcess: { environment: "browser", wiring: WiringRead.NotHanded(), portCalls: logOf(callAt(2_000, "p1")) },
    };
    assert.strictEqual(tagOf(input), "Showing");
  });

  it("the reading's own environment names it", () => {
    const explanation = explanationOf({
      ...base,
      baseline: ForeignBaseline.Taken({ newestAt: 0 }),
      elsewhere: { environment: "edge", wiring: wiringWithSink(true), portCalls: logOf(callAt(5, "p1")) },
    });
    assert.deepStrictEqual(explanation, DockExplanation.ForeignLog({ environment: "edge", calls: 1 }));
  });
});

describe("the dock model's explanation (DVISL-06)", () => {
  // The tracer: one refused stream, from its state ref through the connection store to the public explanation.
  it.effect("a stream refused 403 reads Refused 403, whose title says so and whose body says the dock will not retry", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      const refusal = Stream.fromEffect(SubscriptionRef.set(state, SourceState.Refused({ status: 403 }))).pipe(Stream.drain);

      model.configure({ source: streamSource(state, refusal) });
      yield* settleTurns;

      const explanation = model.explanation.getSnapshot();
      assert.strictEqual(explanation._tag, "Refused");
      assert.strictEqual(explanationText(explanation)?.title, "The decision stream refused this viewer (403).");
      assert.include(explanationText(explanation)?.body, "will not retry");
      assert.include(explanationFix(explanation), "grant the devtools permission");
    }),
  );
});

/** The tag of the model's explanation now. */
const shown = (model: { readonly explanation: { readonly getSnapshot: () => DockExplanation } }) =>
  model.explanation.getSnapshot()._tag;

describe("the silence window is exact under TestClock (DVISL-06)", () => {
  it.effect("a record log connected with no record is Silent at 30,000 ms and not at 29,999, since the connection time", () =>
    Effect.gen(function* () {
      yield* TestClock.adjust("5 seconds");
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([]) });
      yield* settleTurns;
      assert.strictEqual(shown(model), "Showing");

      yield* TestClock.adjust(`${SILENCE_WINDOW_MILLIS - 1} millis`);
      assert.strictEqual(shown(model), "Showing");

      yield* TestClock.adjust("1 millis");
      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.Silent({ since: 5_000 }));
    }),
  );

  it.effect("a record arriving before the window ends keeps it from ever reading Silent", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([]) });
      yield* settleTurns;
      yield* TestClock.adjust("20 seconds");

      model.timeline.accept(decisionRecord());
      yield* settleTurns;
      yield* TestClock.adjust("60 seconds");

      assert.strictEqual(shown(model), "Showing");
    }),
  );

  it.effect("a record turns Silent into Showing", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([]) });
      yield* settleTurns;
      yield* TestClock.adjust("30 seconds");
      assert.strictEqual(shown(model), "Silent");

      model.timeline.accept(decisionRecord());

      assert.strictEqual(shown(model), "Showing");
    }),
  );

  it.effect("clearing the log starts a new wait from the clear, not from the connection", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([decisionRecord()]) });
      yield* settleTurns;
      yield* TestClock.adjust("10 seconds");
      assert.strictEqual(shown(model), "Showing");

      model.timeline.clear();
      yield* settleTurns;
      yield* TestClock.adjust("29999 millis");
      assert.strictEqual(shown(model), "Showing");
      yield* TestClock.adjust("1 millis");

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.Silent({ since: 10_000 }));
    }),
  );

  it.effect("a reconnect starts the wait again from the new connection", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(state) });
      yield* settleTurns;
      yield* TestClock.adjust("10 seconds");

      yield* SubscriptionRef.set(state, SourceState.Disconnected({ cause: DisconnectCause.Ended() }));
      yield* settleTurns;
      assert.strictEqual(shown(model), "Reconnecting");
      yield* TestClock.adjust("10 seconds");
      yield* SubscriptionRef.set(state, SourceState.Connected());
      yield* settleTurns;
      yield* TestClock.adjust("29999 millis");
      assert.strictEqual(shown(model), "Showing");
      yield* TestClock.adjust("1 millis");

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.Silent({ since: 20_000 }));
    }),
  );

  it.effect("a stream that is still connecting is never Silent, however long it takes", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: { read: Effect.never } });
      yield* settleTurns;
      yield* TestClock.adjust("5 minutes");

      assert.strictEqual(shown(model), "Connecting");
    }),
  );

  it.effect("closing the model's scope ends the wait, so the window never fires after it", () =>
    Effect.gen(function* () {
      const scope = Scope.makeUnsafe();
      const model = yield* makeDockModel().pipe(Scope.provide(scope));
      model.configure({ source: sourceFromRecords([]) });
      yield* settleTurns;

      yield* Scope.close(scope, Exit.void);
      yield* TestClock.adjust("60 seconds");

      assert.strictEqual(shown(model), "Showing");
    }),
  );
});

describe("the model reads the wiring, the guards and the other process's calls (DVISL-06)", () => {
  it.effect("no source reads NoSource, and a source that has not answered reads Connecting", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({});
      yield* settleTurns;
      assert.strictEqual(shown(model), "NoSource");

      model.configure({ source: { read: Effect.never } });
      yield* settleTurns;
      assert.strictEqual(shown(model), "Connecting");
    }),
  );

  it.effect("a connected stream whose supplied reading has no sink reads SinkAbsent for the server, with the registry's guards", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const registry = makeGateRegistryDouble([guard("g1", readPolicy), guard("g2", readPolicy)]);
      const model = yield* makeDockModel();
      model.configure({
        source: streamSource(state),
        gates: registry.registry,
        reading: { wiring: wiringWithSink(false) },
      });
      yield* settleTurns;

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.SinkAbsent({ environment: "server", guards: 2 }));
    }),
  );

  it.effect("a guard mounting after the explanation was read changes the guard count it carries", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const registry = makeGateRegistryDouble([]);
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(state), gates: registry.registry, reading: { wiring: wiringWithSink(false) } });
      yield* settleTurns;
      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.SinkAbsent({ environment: "server", guards: 0 }));

      registry.add(guard("g1", readPolicy));
      yield* settleTurns;

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.SinkAbsent({ environment: "server", guards: 1 }));
    }),
  );

  it.effect("port calls already in the reading when it is handed over never read foreign, and newer ones do, as soon as the reading is handed over", () =>
    Effect.gen(function* () {
      yield* TestClock.adjust("1 seconds");
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const source = streamSource(state);
      const model = yield* makeDockModel();
      model.configure({
        source,
        reading: { wiring: wiringWithSink(true), portCalls: logOf(callAt(500, "early")) },
      });
      yield* settleTurns;
      assert.strictEqual(shown(model), "Showing");

      model.configure({
        source,
        reading: {
          wiring: wiringWithSink(true),
          portCalls: logOf(callAt(500, "early"), callAt(1_500, "p1", 1), callAt(1_600, "p2", 2)),
        },
      });

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "server", calls: 2 }));
    }),
  );

  // The port calls' `at` is the other process's clock, so the rule compares calls with each other and never with this page's.
  for (const [skew, pageNow, callBase] of [
    ["a server clock hours ahead of the page", "1 seconds", 10_800_000],
    ["a server clock hours behind the page", "5 hours", 0],
  ] as const) {
    it.effect(`${skew}: calls already in the reading when it is handed over are not foreign, and calls above them are`, () =>
      Effect.gen(function* () {
        yield* TestClock.adjust(pageNow);
        const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
        const source = streamSource(state);
        const model = yield* makeDockModel();
        model.configure({
          source,
          reading: { wiring: wiringWithSink(true), portCalls: logOf(callAt(callBase + 500, "early")) },
        });
        yield* settleTurns;
        assert.strictEqual(shown(model), "Showing");

        model.configure({
          source,
          reading: {
            wiring: wiringWithSink(true),
            portCalls: logOf(callAt(callBase + 500, "early"), callAt(callBase + 1_500, "p1", 1), callAt(callBase + 1_600, "p2", 2)),
          },
        });

        assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "server", calls: 2 }));
      }),
    );
  }

  it.effect("a reading first handed over after the connection opened takes its baseline then, and a later reading keeps it", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const source = streamSource(state);
      const model = yield* makeDockModel();
      model.configure({ source });
      yield* settleTurns;
      assert.strictEqual(shown(model), "Showing");

      model.configure({ source, reading: { wiring: wiringWithSink(true), portCalls: logOf(callAt(500, "early")) } });
      assert.strictEqual(shown(model), "Showing");

      model.configure({
        source,
        reading: { wiring: wiringWithSink(true), portCalls: logOf(callAt(500, "early"), callAt(900, "p1", 1)) },
      });
      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "server", calls: 1 }));

      model.configure({
        source,
        reading: {
          wiring: wiringWithSink(true),
          portCalls: logOf(callAt(500, "early"), callAt(900, "p1", 1), callAt(1_200, "p2", 2)),
        },
      });
      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "server", calls: 2 }));
    }),
  );

  it.effect("a reading handed over with no calls counts every call that comes after it", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const source = streamSource(state);
      const model = yield* makeDockModel();
      model.configure({ source, reading: { wiring: wiringWithSink(true), portCalls: logOf() } });
      yield* settleTurns;
      assert.strictEqual(shown(model), "Showing");

      model.configure({ source, reading: { wiring: wiringWithSink(true), portCalls: logOf(callAt(1, "p1")) } });

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "server", calls: 1 }));
    }),
  );

  it.effect("a page that made no port calls (cache hits only) is Silent after the window, never foreign", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      model.configure({
        source: streamSource(state),
        reading: { wiring: wiringWithSink(true), portCalls: logOf() },
      });
      yield* settleTurns;
      assert.strictEqual(shown(model), "Showing");

      yield* TestClock.adjust(`${SILENCE_WINDOW_MILLIS} millis`);

      assert.strictEqual(shown(model), "Silent");
    }),
  );

  it.effect("a record that leaves the explanation as it was notifies no explanation listener", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Refused({ status: 403 }));
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(state) });
      yield* settleTurns;
      const heard = { calls: 0 };
      model.explanation.subscribe(() => {
        heard.calls += 1;
      });

      model.timeline.accept(decisionRecord({ evaluationId: "a" }));
      model.timeline.accept(decisionRecord({ evaluationId: "b" }));

      assert.strictEqual(shown(model), "Refused");
      assert.strictEqual(heard.calls, 0);
    }),
  );

  it.effect("a refused stream with records says Refused, and no word of it holds a subject or a resource from the records", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Refused({ status: 403 }));
      const model = yield* makeDockModel();
      const planted = decisionRecord({ subjectId: "subject-secret-9", resource: { id: "resource-secret-7" } });
      model.configure({ source: streamSource(state, Stream.never, [planted]) });
      yield* settleTurns;

      const explanation = model.explanation.getSnapshot();
      assert.strictEqual(explanation._tag, "Refused");
      const words = [
        explanationText(explanation)?.title,
        explanationText(explanation)?.body,
        explanationFix(explanation),
        explanationAlert(explanation),
      ].join(" ");
      assert.notInclude(words, "subject-secret-9");
      assert.notInclude(words, "resource-secret-7");
    }),
  );

  it.effect("a reconnect with records kept says how many, and holds no field of them", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Disconnected({ cause: DisconnectCause.Status({ status: 503 }) }));
      const model = yield* makeDockModel();
      const planted = decisionRecord({ subjectId: "subject-secret-9", resource: { id: "resource-secret-7" } });
      model.configure({ source: streamSource(state, Stream.never, [planted]) });
      yield* settleTurns;

      const explanation = model.explanation.getSnapshot();
      assert.deepStrictEqual(explanation, DockExplanation.Reconnecting({ cause: DisconnectCause.Status({ status: 503 }), kept: 1 }));
      const words = `${explanationText(explanation)?.body} ${explanationFix(explanation)}`;
      assert.include(words, "keeps the 1 record it already has");
      assert.notInclude(words, "subject-secret-9");
      assert.notInclude(words, "resource-secret-7");
    }),
  );

  it.effect("a source whose read dies is a stopped timeline: the reason travels in the case and in no word", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: { read: Effect.die(new Error("kaboom at /secret/path.ts")) } });
      yield* settleTurns;

      const explanation = model.explanation.getSnapshot();
      assert.strictEqual(explanation._tag, "Stopped");
      if (explanation._tag === "Stopped") {
        assert.deepStrictEqual(explanation.feed, StoppedFeed.Timeline());
        assert.include(explanation.reason, "kaboom");
      }
      const words = [
        explanationText(explanation)?.title,
        explanationText(explanation)?.body,
        explanationFix(explanation),
        explanationAlert(explanation),
      ].join(" ");
      assert.notInclude(words, "kaboom");
    }),
  );
});

describe("what the model hands the explanation (DVISL-06)", () => {
  it("only a source with something to deliver from is connected", () => {
    assert.isFalse(isConnected(ConnectionView.NoSource()));
    assert.isTrue(isConnected(ConnectionView.InProcess()));
    assert.isTrue(isConnected(ConnectionView.Stream({ state: SourceState.Connected() })));
    assert.isFalse(isConnected(ConnectionView.Stream({ state: SourceState.Connecting() })));
    assert.isFalse(isConnected(ConnectionView.Stream({ state: SourceState.Refused({ status: 403 }) })));
    assert.isFalse(isConnected(ConnectionView.Stream({ state: SourceState.Disconnected({ cause: DisconnectCause.Ended() }) })));
  });

  it.effect("the delivered spans are the span ids of the decisions the log holds, and nothing for an orphan or a decision with none", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const withSpan = (evaluationId: string, spanId: string | undefined) =>
        new StoredRecord({
          environment: "Server",
          record: new DecisionRecord({
            evaluationId,
            at: 1_000,
            subjectId: makeSubjectId("alice"),
            policy: readPolicy,
            outcome: new Decided({ decision: allow({ evaluationId }) }),
            ...(spanId === undefined ? {} : { spanId }),
          }),
        });
      model.timeline.accept(withSpan("a", "span-a"));
      model.timeline.accept(withSpan("b", undefined));
      model.timeline.accept(obligationRecord({ evaluationId: "orphan" }));

      assert.deepStrictEqual([...deliveredSpansOf(model.timeline.getSnapshot().entries)], ["span-a"]);
    }),
  );

  it.effect("a publish that changes nothing about the wait does not restart it", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([]) });
      yield* settleTurns;
      yield* TestClock.adjust("20 seconds");

      model.timeline.setPaused(true);
      yield* settleTurns;
      yield* TestClock.adjust("10 seconds");

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.Silent({ since: 0 }));
    }),
  );
});

describe("the silence window on its own (DVISL-06)", () => {
  it.effect("it holds nothing until told to expect a record, then the clock reading, then the same time once 30 s have run out", () =>
    Effect.gen(function* () {
      const window = yield* makeSilenceWindow();
      assert.deepStrictEqual(window.state.getSnapshot(), NOT_WAITING);

      yield* TestClock.adjust("5 seconds");
      window.expectRecord(true);
      yield* settleTurns;
      assert.deepStrictEqual(window.state.getSnapshot(), { connectedAt: 5_000, silentSince: undefined, baseline: ForeignBaseline.NotTaken() });

      yield* TestClock.adjust(`${SILENCE_WINDOW_MILLIS} millis`);
      assert.deepStrictEqual(window.state.getSnapshot(), { connectedAt: 5_000, silentSince: 5_000, baseline: ForeignBaseline.NotTaken() });
    }),
  );

  it.effect("told to stop expecting, it forgets the time and its sleep never fires", () =>
    Effect.gen(function* () {
      const window = yield* makeSilenceWindow();
      window.expectRecord(true);
      yield* settleTurns;
      yield* TestClock.adjust("10 seconds");

      window.expectRecord(false);
      assert.deepStrictEqual(window.state.getSnapshot(), NOT_WAITING);
      yield* TestClock.adjust("60 seconds");

      assert.deepStrictEqual(window.state.getSnapshot(), NOT_WAITING);
    }),
  );

  it.effect("told the same thing twice, it does not start the wait again", () =>
    Effect.gen(function* () {
      const window = yield* makeSilenceWindow();
      window.expectRecord(true);
      yield* settleTurns;
      yield* TestClock.adjust("20 seconds");

      window.expectRecord(true);
      yield* settleTurns;
      yield* TestClock.adjust("10 seconds");

      assert.deepStrictEqual(window.state.getSnapshot(), { connectedAt: 0, silentSince: 0, baseline: ForeignBaseline.NotTaken() });
    }),
  );

  it.effect("the first hand-over of a wait fixes the baseline and a later one, or one outside a wait, changes nothing", () =>
    Effect.gen(function* () {
      const window = yield* makeSilenceWindow();
      window.handOver(7);
      assert.deepStrictEqual(window.state.getSnapshot(), NOT_WAITING);

      window.expectRecord(true);
      window.handOver(500);
      yield* settleTurns;
      window.handOver(900);
      assert.deepStrictEqual(window.state.getSnapshot(), { connectedAt: 0, silentSince: undefined, baseline: ForeignBaseline.Taken({ newestAt: 500 }) });

      window.expectRecord(false);
      window.expectRecord(true);
      window.handOver(undefined);
      yield* settleTurns;
      assert.deepStrictEqual(window.state.getSnapshot(), { connectedAt: 0, silentSince: undefined, baseline: ForeignBaseline.Taken({ newestAt: undefined }) });
    }),
  );

  it("the newest call of a log is the largest `at`, whatever the order, and none for no log or an empty one", () => {
    assert.strictEqual(newestCallAt(logOf(callAt(5, "a"), callAt(9, "b", 1), callAt(7, "c", 2))), 9);
    assert.strictEqual(newestCallAt(logOf()), undefined);
    assert.strictEqual(newestCallAt(undefined), undefined);
  });
});

describe("the foreign-log baseline is keyed by the log's epoch (ADR-QD-245, DVPRE-02)", () => {
  /** A reading whose server states `epoch`, or none, holding `calls`. */
  const readingAt = (epoch: number | undefined, ...calls: ReadonlyArray<PortCall>) => ({
    wiring: wiringWithSink(true),
    portCalls: logOf(...calls),
    ...(epoch === undefined ? {} : { log: { environment: "Server", epoch } }),
  });

  it.effect("calls of another epoch never count, and the baseline is retaken at the new one", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const source = streamSource(state);
      const model = yield* makeDockModel();
      model.configure({ source });
      yield* settleTurns;

      model.configure({ source, reading: readingAt(1, callAt(500, "early")) });
      assert.strictEqual(shown(model), "Showing");

      model.configure({ source, reading: readingAt(2, callAt(500, "early"), callAt(900, "p1", 1)) });
      assert.strictEqual(shown(model), "Showing");

      model.configure({ source, reading: readingAt(2, callAt(500, "early"), callAt(900, "p1", 1), callAt(1_200, "p2", 2)) });
      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "Server", calls: 1 }));
    }),
  );

  it.effect("with no epoch on any reading the rule is the unkeyed one", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const source = streamSource(state);
      const model = yield* makeDockModel();
      model.configure({ source });
      yield* settleTurns;

      model.configure({ source, reading: readingAt(undefined, callAt(500, "early")) });
      model.configure({ source, reading: readingAt(undefined, callAt(500, "early"), callAt(900, "p1", 1)) });

      assert.deepStrictEqual(model.explanation.getSnapshot(), DockExplanation.ForeignLog({ environment: "server", calls: 1 }));
    }),
  );

  it.effect("a reading that states no epoch, or the same one, keeps the baseline", () =>
    Effect.gen(function* () {
      const window = yield* makeSilenceWindow();
      window.expectRecord(true);
      window.handOver(10, 1);
      yield* settleTurns;
      window.handOver(20, undefined);
      window.handOver(30, 1);
      assert.deepStrictEqual(window.state.getSnapshot().baseline, ForeignBaseline.Taken({ newestAt: 10, epoch: 1 }));

      window.handOver(40, 2);
      assert.deepStrictEqual(window.state.getSnapshot().baseline, ForeignBaseline.Taken({ newestAt: 40, epoch: 2 }));
    }),
  );
});
