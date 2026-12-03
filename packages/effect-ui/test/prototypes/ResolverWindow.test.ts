/**
 * Prototype for BEH-QD-891's "one resolver window per page" row: when a page mounts one `queryMany`
 * of 150 keys and two single entries in one render pass, do all their fetchers' requests reach one
 * grouped resolver built with a 5 millisecond window and a batch size of 100?
 *
 * It runs against a bare `Query.Service` and a bare grouped resolver, before the binding's code
 * exists. It is deleted when the batcher's own test pins the outcome through the real layer.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Request from "effect/Request";
import * as RequestResolver from "effect/RequestResolver";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import { Component, Query, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";

class Ask extends Request.Class<{ readonly group: string; readonly row: number }, number> {}

interface Observed {
  readonly starts: Ref.Ref<ReadonlyArray<number>>;
  readonly batches: Ref.Ref<ReadonlyArray<{ readonly size: number; readonly at: number }>>;
}

class Log extends Context.Service<Log, Observed>()("prototype/Log") {}

class Prototype extends Query.Service<Prototype>()("prototype/Prototype", {
  args: { subject: Schema.String, row: Schema.Number },
  success: Schema.Number,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

const PrototypeLayer = Prototype.toLayer(
  Effect.gen(function* () {
    const log = yield* Log;
    const resolver = RequestResolver.makeGrouped<Ask, string>({
      key: (entry) => entry.request.group,
      resolver: (entries) =>
        Effect.gen(function* () {
          const at = yield* Clock.currentTimeMillis;
          yield* Ref.update(log.batches, (all) => [...all, { size: entries.length, at }]);
          for (const entry of entries) entry.completeUnsafe(Exit.succeed(entry.request.row));
        }),
    }).pipe(RequestResolver.setDelay("5 millis"), RequestResolver.batchN(100));
    return ({ subject, row }) =>
      Effect.gen(function* () {
        const at = yield* Clock.currentTimeMillis;
        yield* Ref.update(log.starts, (all) => [...all, at]);
        return yield* Effect.request(new Ask({ group: subject, row }), resolver);
      });
  }),
);

const Message = UiSchema.TaggedEnum({ Noop: {} });

const rows = (count: number) => Array.from({ length: count }, (_, row) => ({ subject: "s", row }));

const render = {
  init: () => 0,
  update: ($: { readonly model: number }) => $.model,
};

/** One `queryMany` over `count` keys and two single entries, all asking one subject. */
const page = (count: number) =>
  Component.define({
    name: "ResolverWindowPage",
    model: Schema.Number,
    message: Message,
    queries: {
      many: { queryMany: Prototype, args: () => rows(count) },
      first: { query: Prototype, args: () => ({ subject: "s", row: 1000 }) },
      second: { query: Prototype, args: () => ({ subject: "s", row: 1001 }) },
    },
  }).make({ ...render, view: (h, model) => h.el("ul").children(String(model)) });

/** An `queryMany` of no keys and nothing else. */
const emptyPage = Component.define({
  name: "ResolverWindowEmptyPage",
  model: Schema.Number,
  message: Message,
  queries: { many: { queryMany: Prototype, args: () => rows(0) } },
}).make({ ...render, view: (h, model) => h.el("ul").children(String(model)) });

const withLog = Layer.effect(
  Log,
  Effect.all({
    starts: Ref.make<ReadonlyArray<number>>([]),
    batches: Ref.make<ReadonlyArray<{ readonly size: number; readonly at: number }>>([]),
  }),
);

/**
 * Mounts `component` on a test host, settles, passes the 5 millisecond window and settles again, and
 * reads what the tree's cache started (`root.fetches()`, whose entries carry the host clock's `at`)
 * and what the resolver ran. `TestQuery.fetches` reads a standalone cache and stays empty under a
 * mount, which owns its own.
 */
const observe = <R>(
  mounted: Effect.Effect<{ readonly fetches: () => ReadonlyArray<{ readonly at: number }> }, never, R>,
) =>
  Effect.gen(function* () {
    const log = yield* Log;
    const root = yield* mounted;
    yield* TestHost.settle;
    const batchesAfterRender = (yield* Ref.get(log.batches)).length;
    yield* TestClock.adjust("5 millis");
    yield* TestHost.settle;
    const fetchedAt = root.fetches().map((fetch) => fetch.at);
    return {
      fetchCount: fetchedAt.length,
      spread: fetchedAt.length === 0 ? 0 : Math.max(...fetchedAt) - Math.min(...fetchedAt),
      fetcherCalls: (yield* Ref.get(log.starts)).length,
      batchesAfterRender,
      batchSizes: (yield* Ref.get(log.batches)).map((batch) => batch.size),
    };
  }).pipe(
    Effect.scoped,
    Effect.provide(Layer.mergeAll(PrototypeLayer).pipe(Layer.provideMerge(withLog), Layer.provideMerge(TestHost.layer()))),
  );

describe("one resolver window per page", () => {
  it.effect("152 fetches start in one render pass", () =>
    Effect.gen(function* () {
      const seen = yield* observe(TestHost.mount(page(150), {}));
      assert.strictEqual(seen.fetchCount, 152);
      assert.strictEqual(seen.fetcherCalls, 152);
      // Recorded: every fetch starts at the same host clock time, so the spread is zero milliseconds.
      assert.strictEqual(seen.spread, 0);
    }),
  );

  it.effect("they reach the grouped resolver as N batches of at most 100", () =>
    Effect.gen(function* () {
      const seen = yield* observe(TestHost.mount(page(150), {}));
      // Recorded: two batches, 100 and 52. The first ran when the hundredth request arrived, before the
      // window elapsed; the remaining 52 waited the 5 millisecond window.
      assert.deepStrictEqual(seen.batchSizes, [100, 52]);
      assert.strictEqual(seen.batchesAfterRender, 1);
    }),
  );

  it.effect("an empty queryMany issues no fetch and no batch", () =>
    Effect.gen(function* () {
      const seen = yield* observe(TestHost.mount(emptyPage, {}));
      assert.strictEqual(seen.fetchCount, 0);
      assert.deepStrictEqual(seen.batchSizes, []);
    }),
  );
});
