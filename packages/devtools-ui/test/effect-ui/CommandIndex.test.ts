/**
 * The recorder's Command index (ADR-QD-249, BEH-QD-1075): `CommandStarted` entries by trace id, held at the newest
 * `COMMAND_INDEX_BOUND`, read by the dock model as `commands`. It is one more log in the recorder's own fanout and
 * changes nothing the memory log keeps.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as TestClock from "effect/testing/TestClock";
import { MessageLog } from "effect/ui";
import { COMMAND_INDEX_BOUND } from "@qadi/devtools";
import { devtoolsTimeTravel } from "../../src/effect-ui/TimeTravelLive.ts";
import { DevtoolsTimeTravel } from "../../src/effect-ui/TimeTravelService.ts";
import { Counter } from "./counter.ts";

/** A `CommandStarted` entry for `trace`, with the fields the index reads and the ones the type needs. */
const started = (trace: string, options: { readonly name?: string; readonly path?: string; readonly at?: number; readonly seq?: number } = {}): MessageLog.CommandStarted => ({
  _tag: "CommandStarted",
  seq: options.seq ?? 0,
  at: options.at ?? 0,
  session: "s",
  path: options.path ?? "/Page",
  instance: 1,
  component: Counter,
  name: options.name ?? "test/Do",
  issued: { seq: 0, index: 0 },
  spanId: `span-${trace}`,
  traceId: trace,
});

/** The recorder's log and its Command index, both read from the layer's own context. */
const recorder = Effect.gen(function* () {
  const log = yield* MessageLog.MessageLog;
  const service = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel));
  return { log, commands: service.commands };
});

describe("the recorder's Command index (BEH-QD-1075)", () => {
  it.effect("holds the first Command of each trace, by name and path, in arrival order", () =>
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

  it.effect("keeps the newest COMMAND_INDEX_BOUND and covers from the oldest it still holds once it drops one", () =>
    Effect.gen(function* () {
      const { log, commands } = yield* recorder;
      for (let n = 0; n < COMMAND_INDEX_BOUND; n++) log.record(started(`t${String(n)}`, { at: 100 + n }));
      // At the bound nothing has been dropped yet.
      assert.strictEqual(commands().byTrace.size, COMMAND_INDEX_BOUND);
      assert.strictEqual(commands().coversFrom, 0);

      log.record(started(`t${String(COMMAND_INDEX_BOUND)}`, { at: 100 + COMMAND_INDEX_BOUND }));
      const index = commands();
      assert.strictEqual(index.byTrace.size, COMMAND_INDEX_BOUND);
      assert.isFalse(index.byTrace.has("t0"));
      assert.isTrue(index.byTrace.has("t1"));
      assert.isTrue(index.byTrace.has(`t${String(COMMAND_INDEX_BOUND)}`));
      // A decision older than the oldest Command held may belong to the one that was dropped.
      assert.strictEqual(index.coversFrom, 101);
      assert.strictEqual(index.byTrace.get("t1")?.seq, 1);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );
});
