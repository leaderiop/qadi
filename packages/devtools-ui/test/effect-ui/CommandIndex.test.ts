/**
 * The recorder's Command index (ADR-QD-249, BEH-QD-1075): `CommandStarted` entries by trace id, held at the newest
 * `COMMAND_INDEX_BOUND`, read by the dock model as `commands`. It is one more log in the recorder's own fanout and
 * changes nothing the memory log keeps.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as TestClock from "effect/testing/TestClock";
import { MessageLog } from "effect/ui";
import { CausedBy, COMMAND_INDEX_BOUND, causedBy } from "@qadi/devtools";
import { devtoolsTimeTravel } from "../../src/effect-ui/TimeTravelLive.ts";
import { DevtoolsTimeTravel } from "../../src/effect-ui/TimeTravelService.ts";
import { Counter } from "./counter.ts";

/** The fields a `CommandStarted` entry for `trace` may vary: its run is `issued.index` = `run`, unique per test. */
interface StartedOptions {
  readonly name?: string;
  readonly path?: string;
  readonly at?: number;
  readonly seq?: number;
  readonly run?: number;
  readonly parentSpanId?: string;
}

/** A `CommandStarted` entry for `trace`, with the fields the index reads and the ones the type needs. */
const started = (trace: string, options: StartedOptions = {}): MessageLog.CommandStarted => ({
  _tag: "CommandStarted",
  seq: options.seq ?? 0,
  at: options.at ?? 0,
  session: "s",
  path: options.path ?? "/Page",
  instance: 1,
  component: Counter,
  name: options.name ?? "test/Do",
  issued: { seq: 0, index: options.run ?? 0 },
  spanId: `span-${trace}`,
  traceId: trace,
  ...(options.parentSpanId === undefined ? {} : { parentSpanId: options.parentSpanId }),
});

/** The `CommandEnded` entry of run `run` under `trace`, at `at`. */
const ended = (trace: string, run: number, at: number): MessageLog.CommandEnded => ({
  _tag: "CommandEnded",
  seq: 0,
  at,
  session: "s",
  path: "/Page",
  instance: 1,
  component: Counter,
  name: "test/Do",
  issued: { seq: 0, index: run },
  spanId: `span-${trace}`,
  traceId: trace,
  silent: false,
});

/** The recorder's log and its Command index, both read from the layer's own context. */
const recorder = Effect.gen(function* () {
  const log = yield* MessageLog.MessageLog;
  const service = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel));
  return { log, commands: service.commands };
});

describe("the recorder's Command index (BEH-QD-1075)", () => {
  it.effect("holds the Command that began each trace, by name and path, in arrival order", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      log.record(started("t1", { name: "test/A", path: "/Page/a" }));
      log.record(started("t2", { name: "test/B", path: "/Page/b" }));
      // A second Command of a trace the index already holds does not replace the one that caused the rest.
      log.record(started("t1", { name: "test/C", path: "/Page/c" }));

      assert.deepStrictEqual([...commands().byTrace], [
        ["t1", { name: "test/A", path: "/Page/a", seq: 0 }],
        ["t2", { name: "test/B", path: "/Page/b", seq: 1 }],
      ]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("numbers the Commands by arrival across sessions, whatever a session numbered its own entries", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      log.record({ ...started("t1"), session: "a", seq: 40 });
      log.record({ ...started("t2"), session: "b", seq: 3 });

      assert.deepStrictEqual([...commands().byTrace.values()].map((command) => command.seq), [0, 1]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("ignores an entry that is not a CommandStarted, and records the memory log as before", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      log.record({ _tag: "Unmounted", seq: 0, at: 1, session: "s", path: "/Page", instance: 1, component: Counter });

      assert.strictEqual(commands().byTrace.size, 0);
      assert.isTrue(log.enabled);
      assert.strictEqual("entries" in log && typeof log.entries === "function" ? log.entries().length : -1, 1);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("covers from when recording began while nothing has been dropped", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(5_000);
      return yield* Effect.gen(function* () {
        const { log, commands } = yield* recorder;
        assert.strictEqual(commands().coversFrom, 5_000);
        log.record(started("t1", { at: 6_000 }));
        assert.strictEqual(commands().coversFrom, 5_000);
      }).pipe(Effect.provide(devtoolsTimeTravel()));
    }),
  );

  it.effect("answers one snapshot until a Command arrives, and a new one after", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      const empty = commands();
      assert.strictEqual(commands(), empty);
      log.record(started("t1"));
      const one = commands();
      assert.notStrictEqual(one, empty);
      assert.strictEqual(one.byTrace.size, 1);
      assert.strictEqual(commands(), one);
      // An ignored entry leaves the snapshot as it was.
      log.record(started("t1", { name: "test/Other" }));
      assert.strictEqual(commands(), one);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("keeps the newest COMMAND_INDEX_BOUND and covers from when the last dropped Command had ended", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      for (let n = 0; n < COMMAND_INDEX_BOUND; n++) {
        log.record(started(`t${String(n)}`, { at: 100 + n, run: n }));
        log.record(ended(`t${String(n)}`, n, 100.5 + n));
      }
      // At the bound nothing has been dropped yet.
      assert.strictEqual(commands().byTrace.size, COMMAND_INDEX_BOUND);
      assert.strictEqual(commands().coversFrom, 0);

      log.record(started(`t${String(COMMAND_INDEX_BOUND)}`, { at: 100 + COMMAND_INDEX_BOUND, run: COMMAND_INDEX_BOUND }));
      const index = commands();
      assert.strictEqual(index.byTrace.size, COMMAND_INDEX_BOUND);
      assert.isFalse(index.byTrace.has("t0"));
      assert.isTrue(index.byTrace.has("t1"));
      assert.isTrue(index.byTrace.has(`t${String(COMMAND_INDEX_BOUND)}`));
      // A decision before the dropped Command ended may be its own.
      assert.strictEqual(index.coversFrom, 100.5);
      assert.strictEqual(index.byTrace.get("t1")?.seq, 1);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("covers nothing while a dropped Command still runs, and from its end once it ends", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      // t0 is a long run: it is still in flight when the bound drops it.
      log.record(started("t0", { at: 100, run: 0 }));
      for (let n = 1; n <= COMMAND_INDEX_BOUND; n++) {
        log.record(started(`t${String(n)}`, { at: 100 + n, run: n }));
        log.record(ended(`t${String(n)}`, n, 100.5 + n));
      }
      assert.isFalse(commands().byTrace.has("t0"));
      // Its decision arrives after every Command the index still holds started: the index cannot speak for it.
      assert.strictEqual(commands().coversFrom, Number.POSITIVE_INFINITY);
      assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t0" }, commands()), CausedBy.NotRecording());

      log.record(ended("t0", 0, 3_000));
      assert.strictEqual(commands().coversFrom, 3_000);
      assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t0" }, commands()), CausedBy.NotRecording());
      assert.deepStrictEqual(causedBy({ at: 3_000, traceId: "t-new" }, commands()), CausedBy.NoCommandRecorded());
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("ends a run on its interruption or on a Failed naming it, and ignores an end no followed run had", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      const base = { seq: 0, session: "s", path: "/Page", instance: 1, component: Counter, name: "test/Do" } as const;
      log.record(started("t0", { at: 100, run: 0 }));
      log.record(started("t1", { at: 101, run: 1 }));
      for (let n = 2; n <= COMMAND_INDEX_BOUND + 1; n++) log.record(started(`t${String(n)}`, { at: 200 + n, run: n }));
      assert.strictEqual(commands().coversFrom, Number.POSITIVE_INFINITY);

      // A run stopped while queued never started, and an instance failure that names no run ends none.
      log.record({ ...base, _tag: "CommandInterrupted", at: 1, issued: { seq: 9, index: 9 }, spanId: undefined, traceId: undefined, reason: "switch" });
      log.record({ ...base, _tag: "Failed", at: 2, props: undefined, in: "view", cause: Cause.empty });
      log.record({ ...base, _tag: "CommandInterrupted", at: 700, issued: { seq: 0, index: 0 }, spanId: "span-t0", traceId: "t0", reason: "unmount" });
      // t1 still runs.
      assert.strictEqual(commands().coversFrom, Number.POSITIVE_INFINITY);

      log.record({ ...base, _tag: "Failed", at: 800, props: undefined, in: "command", cause: Cause.empty, issued: { seq: 0, index: 1 } });
      assert.strictEqual(commands().coversFrom, 800);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("follows a run that continues a held trace, so the trace is in flight until that run ends too", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      log.record(started("t0", { at: 100, run: 0 }));
      log.record(started("t0", { at: 110, run: 1, parentSpanId: "span-t0" }));
      log.record(ended("t0", 0, 120));
      for (let n = 2; n <= COMMAND_INDEX_BOUND + 1; n++) log.record(started(`t${String(n)}`, { at: 200 + n, run: n }));
      assert.isFalse(commands().byTrace.has("t0"));
      assert.strictEqual(commands().coversFrom, Number.POSITIVE_INFINITY);

      log.record(ended("t0", 1, 900));
      // The other held runs never ended, but none of them was dropped.
      assert.strictEqual(commands().coversFrom, 900);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("holds a Command only when it began its trace, never one that continues a trace begun elsewhere", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      // A query's trace, continued by a Command through `Command.withParentSpan`: the Command did not begin it.
      log.record(started("t-query", { name: "test/Later", run: 0, parentSpanId: "span-of-a-query" }));
      log.record(started("t-root", { name: "test/Root", run: 1 }));
      // A Command continuing a root Command's trace keeps the root, the one that caused the rest.
      log.record(started("t-root", { name: "test/Next", run: 2, parentSpanId: "span-t-root" }));

      assert.deepStrictEqual([...commands().byTrace.keys()], ["t-root"]);
      assert.strictEqual(commands().byTrace.get("t-root")?.name, "test/Root");
      assert.deepStrictEqual(causedBy({ at: 1, traceId: "t-query" }, commands()), CausedBy.NoCommandRecorded());
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );
});
