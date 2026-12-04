// @vitest-environment happy-dom
/**
 * The hydration half of the `effect/ui` drift canary.
 *
 * These are the only tests that may import `effect/ui/html` and `effect/ui/html/testing`
 * (ADR-QD-230, BEH-QD-889), because a server render is adopted only through them: `Query.Cache`'s
 * hydrate is internal and `effect/ui/testing` has no hydration. The binding itself never imports them.
 *
 * It runs against a bare `Query.Service`, before the binding's code exists, and pins the facts about
 * Effect that the startup re-check of BEH-QD-895 stands on: the fetch-free window of an adopted entry,
 * the public edge that marks adoption, what a by-query `invalidate()` on that edge reaches, and what an
 * entry first watched later reads while it refetches. The outcome table of BEH-QD-891 names these
 * tests.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { Command, MessageLog, Mount, Query, type Renderer, Subscription, UiSchema } from "effect/ui";
// `effect/ui/html` and `effect/ui/html/testing` are namespace-imported: the by-name exemption of
// `[no-named-effect-submodule-import]` covers `effect/ui` and `effect/ui/testing` only.
import * as EffectHtml from "effect/ui/html";
import * as EffectHtmlTesting from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";

class Probe extends Query.Service<Probe>()("hydration/Probe", {
  args: { key: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

// The answer takes 10 ms of test time, as a real decision fetch does: an entry then reads `waiting`
// while it refetches, which a fetcher settling in the tick that starts it would skip.
const FETCH = "10 millis";
const ProbeLayer = Probe.toLayer(({ key }) => Effect.sleep(FETCH).pipe(Effect.as(`value:${key}`)));

const Message = UiSchema.TaggedEnum({ Edged: {}, Hid: {}, Showed: {}, Flipped: {} });

/** The edge as an `init` Command: the by-query invalidation, at once. */
class Edge extends Command.Service<Edge>()("hydration/Edge", { args: {}, success: Message }) {}

const EdgeLayer = Edge.toLayer(() => Probe.invalidate().pipe(Effect.as(Message.Edged())));

/**
 * The same edge, held for a second of test time, so a test can stage state at the moment the edge
 * runs. The window closes at adoption whatever the delay, so only the staging differs.
 */
class DelayedEdge extends Command.Service<DelayedEdge>()("hydration/DelayedEdge", { args: {}, success: Message }) {}

const DelayedEdgeLayer = DelayedEdge.toLayer(() =>
  Effect.sleep("1 second").pipe(Effect.andThen(Probe.invalidate()), Effect.as(Message.Edged())),
);

/** The edge as an element's `onMount`: it runs while the window is still open. */
const OnMountEdge = Mount.make("OnMountEdge", {}, () => Probe.invalidate().pipe(Effect.as(1)));

const Row = EffectHtml.Html.component({
  name: "Row",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Number,
  message: Schema.Never,
  queries: { probe: { query: Probe, args: ({ props }) => ({ key: props.id }) } },
}).make({
  init: () => 0,
  update: ($) => $.model,
  // The row's text is what a frame reads: the entry's tag, and `+w` while it is waiting.
  view: (h) => h.el("li").children(`${h.props.id}=${h.queries.probe._tag}${h.queries.probe.waiting ? "+w" : ""}`),
});

const EdgeKind = Schema.Literals(["none", "command", "delayed", "subscription", "mount"]);

/**
 * Four rows the server renders (keys a to d), which `Hid` hides row d of and `Showed` brings back, and
 * `Flipped` adds a fifth that reads key a again. `edge` picks which public edge runs the invalidation.
 */
const Page = EffectHtml.Html.component({
  name: "Page",
  props: Schema.Struct({ edge: EdgeKind }),
  model: Schema.Struct({ edges: Schema.Number, hidden: Schema.Boolean, late: Schema.Boolean }),
  message: Message,
}).make({
  init: ($) => {
    const first = $.set({ edges: 0, hidden: false, late: false });
    return $.props.edge === "command"
      ? first.run(Edge.make({}))
      : $.props.edge === "delayed"
        ? first.run(DelayedEdge.make({}))
        : first;
  },
  update: {
    Edged: ($) => $.evolve({ edges: (n) => n + 1 }),
    Hid: ($) => $.evolve({ hidden: true }),
    Showed: ($) => $.evolve({ hidden: false }),
    Flipped: ($) => $.evolve({ late: true }),
  },
  subscriptions: ({ props }) =>
    props.edge === "subscription"
      ? [Subscription.make("edge", Stream.fromEffect(Probe.invalidate().pipe(Effect.as(Message.Edged()))))]
      : [],
  view: (h, model) => {
    const list = h.el("ul");
    return (
      h.props.edge === "mount" ? list.onMount(OnMountEdge().pipe(Mount.map(() => Message.Edged()))) : list
    ).children(
      Row(h, { key: "a", props: { id: "a" } }),
      Row(h, { key: "b", props: { id: "b" } }),
      Row(h, { key: "c", props: { id: "c" } }),
      !model.hidden && Row(h, { key: "d", props: { id: "d" } }),
      model.late && Row(h, { key: "late", props: { id: "a" } }),
    );
  },
});

const provided = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.scoped,
    Effect.provide(
      Layer.mergeAll(ProbeLayer, EdgeLayer, DelayedEdgeLayer).pipe(Layer.provideMerge(TestHost.layer())),
    ),
  );

/** The `logKey` a fetch of `Probe` at `key` carries. */
const keyed = (key: string): string => JSON.stringify({ key });

describe("hydrating a server render of a page with a bare query", () => {
  it.effect("an adopted query entry causes no client fetch inside the fetch-free window", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "none" });
        yield* TestHost.settle;
        const serverFetches = result.serverLog.filter((entry) => entry._tag === "FetchStarted");
        assert.strictEqual(serverFetches.length, 4);
        assert.strictEqual(result.root.fetches().length, 0);
        assert.include(result.html, "a=Success");
        assert.include(result.adopted, "/Page");
        assert.include(result.adopted, "/Page/Row[d]");
      }),
    ),
  );
});

describe("the public edge that marks adoption on the client", () => {
  /** The `seq` of the last entry saying an instance adopted the server's Model. */
  const lastAdoptedSeq = (log: ReadonlyArray<{ readonly _tag: string; readonly seq: number; readonly adopted?: boolean }>) =>
    Math.max(...log.filter((entry) => entry._tag === "Mounted" && entry.adopted === true).map((entry) => entry.seq));

  it.effect("an init Command starts once, after every hydrated instance adopted, with the window closed", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "command" });
        yield* TestHost.settle;
        const started = result.log.filter((entry) => entry._tag === "CommandStarted");
        assert.strictEqual(started.length, 1);
        assert.isAbove(started[0]?.seq ?? 0, lastAdoptedSeq(result.log));
        assert.deepStrictEqual(result.commands, [{ path: "/Page", name: "hydration/Edge", index: 0 }]);
        // `ssr` fails on a stored fetch inside the window, so the invalidation's fetches left it closed.
        const fetches = result.root.fetches();
        assert.strictEqual(fetches.length, 4);
        assert.isTrue(fetches.every((fetch) => !fetch.inWindow));
      }),
    ),
  );

  it.effect("a Subscription started on mount starts after every hydrated instance adopted, with the window closed", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "subscription" });
        yield* TestHost.settle;
        const started = result.log.filter((entry) => entry._tag === "SubscriptionStarted");
        assert.strictEqual(started.length, 1);
        assert.isAbove(started[0]?.seq ?? 0, lastAdoptedSeq(result.log));
        const fetches = result.root.fetches();
        assert.strictEqual(fetches.length, 4);
        assert.isTrue(fetches.every((fetch) => !fetch.inWindow));
      }),
    ),
  );

  it.effect("an element's onMount runs inside the window, so an invalidation there is refused as a window fetch", () =>
    provided(
      Effect.gen(function* () {
        const refused = yield* Effect.flip(EffectHtmlTesting.Ssr.ssr(Page, { edge: "mount" }));
        assert.include(refused.problems, `hydration/Probe ${keyed("a")}: fetched inside the fetch-free window (invalidation)`);
      }),
    ),
  );
});

/** Lets the fetches in flight finish. */
const settleFetches = Effect.gen(function* () {
  yield* TestClock.adjust(FETCH);
  yield* TestHost.settle;
});

describe("a by-query invalidation on the adoption edge", () => {
  it.effect("refetches each watched hydrated entry once, and each reads Success with waiting meanwhile", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "command" });
        yield* TestHost.settle;
        assert.deepStrictEqual(
          result.root.fetches().map((fetch) => [fetch.logKey, fetch.trigger, fetch.stored]),
          ["a", "b", "c", "d"].map((key) => [keyed(key), "invalidation", true]),
        );
        const waiting = result.root.frames();
        assert.strictEqual(waiting.length, 2);
        assert.strictEqual(waiting[0], "a=Successb=Successc=Successd=Success");
        assert.strictEqual(waiting[1], "a=Success+wb=Success+wc=Success+wd=Success+w");
        yield* settleFetches;
        assert.strictEqual(result.root.fetches().length, 4);
        const frames = result.root.frames();
        assert.notInclude(frames[frames.length - 1] ?? "", "+w");
      }),
    ),
  );

  it.effect("reaches an entry first watched later: its first watch refetches", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "delayed" });
        // Row d is unwatched when the edge runs: the invalidation has no watcher to refetch for.
        result.root.send(Message.Hid());
        yield* TestHost.settle;
        yield* TestClock.adjust("1 second");
        yield* TestHost.settle;
        assert.deepStrictEqual(
          result.root.fetches().map((fetch) => fetch.logKey),
          ["a", "b", "c"].map(keyed),
        );
        yield* settleFetches;
        result.root.send(Message.Showed());
        yield* TestHost.settle;
        const later = result.root.fetches().filter((fetch) => fetch.logKey === keyed("d"));
        assert.strictEqual(later.length, 1);
        assert.strictEqual(later[0]?.trigger, "watch");
        assert.isFalse(later[0]?.inWindow ?? true);
      }),
    ),
  );

  it.effect("without it, an entry first watched later reads its seed and is not refetched", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "none" });
        result.root.send(Message.Hid());
        yield* TestHost.settle;
        result.root.send(Message.Showed());
        yield* TestHost.settle;
        yield* settleFetches;
        assert.strictEqual(result.root.fetches().length, 0);
        const frames = result.root.frames();
        assert.strictEqual(frames[frames.length - 1], "a=Successb=Successc=Successd=Success");
      }),
    ),
  );

  it.effect("makes an entry first watched later read Success with waiting while it refetches, never Initial", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "delayed" });
        result.root.send(Message.Hid());
        yield* TestHost.settle;
        yield* TestClock.adjust("1 second");
        yield* TestHost.settle;
        yield* settleFetches;
        const before = result.root.frames().length;
        result.root.send(Message.Showed());
        yield* TestHost.settle;
        yield* settleFetches;
        const frames = result.root.frames().slice(before);
        // The first frame holding row d already reads the seed as waiting: no frame shows it settled first.
        assert.deepStrictEqual(frames, [
          "a=Successb=Successc=Successd=Success+w",
          "a=Successb=Successc=Successd=Success",
        ]);
        assert.isTrue(result.root.frames().every((frame) => !frame.includes("=Initial")));
      }),
    ),
  );

  it.effect("reaches a gate mounted between adoption and the edge, which reads the seed until then", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, { edge: "delayed" });
        const before = result.root.frames().length;
        result.root.send(Message.Flipped());
        yield* TestHost.settle;
        yield* TestClock.adjust("1 second");
        yield* TestHost.settle;
        yield* settleFetches;
        // The late row reads key a's seed, unflagged, in the one frame before the edge, and no fetch
        // started for it. The edge's invalidation then reaches it: it reads waiting with the others, and
        // the entries settle in turn after that.
        const frames = result.root.frames().slice(before);
        assert.strictEqual(frames[0], "a=Successb=Successc=Successd=Successa=Success");
        assert.strictEqual(frames[1], "a=Success+wb=Success+wc=Success+wd=Success+wa=Success+w");
        assert.strictEqual(frames[frames.length - 1], "a=Successb=Successc=Successd=Successa=Success");
        assert.isTrue(frames.every((frame) => !frame.includes("=Initial")));
        assert.deepStrictEqual(
          result.root.fetches().map((fetch) => fetch.logKey),
          ["a", "b", "c", "d"].map(keyed),
        );
      }),
    ),
  );
});

/** A second query, standing for any other query of a page: the binding's own is `QadiDecision`. */
class Other extends Query.Service<Other>()("hydration/Other", {
  args: { n: Schema.Number },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

const OtherLayer = Other.toLayer(({ n }) => Effect.sleep(FETCH).pipe(Effect.as(`other:${n}`)));

const OtherRow = EffectHtml.Html.component({
  name: "OtherRow",
  model: Schema.Number,
  message: Schema.Never,
  queries: { other: { query: Other, args: () => ({ n: 1 }) } },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) => h.el("li").children(`other=${h.queries.other._tag}${h.queries.other.waiting ? "+w" : ""}`),
});

/** A model with a counter the state can carry a value of, so an adopted value differs from `init`'s. */
const Counted = EffectHtml.Html.component({
  name: "Counted",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 5,
  update: ($) => $.model,
  view: (h, model) => h.el("li").children(`counted=${model}`),
});

const StrictPage = EffectHtml.Html.component({
  name: "StrictPage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("ul").children(
      Row(h, { key: "a", props: { id: "a" } }),
      OtherRow(h, { key: "other", props: {} }),
      Counted(h, { key: "counted", props: {} }),
    ),
});

/**
 * Renders `StrictPage` on a server, lets `alter` rewrite the state, and hydrates a client from the
 * result over the server's markup, on the real clock (the client mount runs its own scheduler). It
 * returns each problem the client's cache reported, the client's log and its markup once the fetches
 * had time to finish.
 */
const hydrateAltered = (alter: (state: Renderer.State) => Renderer.State) =>
  Effect.gen(function* () {
    const server = yield* EffectHtml.HtmlServer.renderToHtml(StrictPage, {});
    const page = `<!doctype html><html><head></head><body><div id="app">${server.html}</div></body></html>`;
    const container = new DOMParser().parseFromString(page, "text/html").getElementById("app");
    if (container === null) return yield* Effect.die("the server markup has no app element");
    const log = MessageLog.makeMemory({ size: Infinity });
    const problems: Array<Query.Problem.Any> = [];
    const root = yield* EffectHtml.HtmlHydrate.hydrateEffect(StrictPage, {}, container, alter(server.state)).pipe(
      Effect.provideService(MessageLog.MessageLog, log),
      Effect.provideService(Query.Problems, (problem) => {
        problems.push(problem);
      }),
    );
    yield* root.adopted;
    yield* Effect.sleep("100 millis");
    return { server, problems, entries: log.entries(), text: container.textContent ?? "" };
  }).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(ProbeLayer, OtherLayer)));

const PROBE_ENTRY = [["{\"key\":\"a\"}", 0, "value:a", 1]];
const withQuery = (other: unknown) => (state: Renderer.State): Renderer.State => ({
  ...state,
  "~query": { "hydration/Probe": PROBE_ENTRY, "hydration/Other": other },
});

/** The paths of the instances the client built fresh, and the queries it fetched. */
const summarise = (entries: ReadonlyArray<MessageLog.Entry>) => ({
  fresh: entries.flatMap((entry) => (entry._tag === "Mounted" && !entry.adopted ? [entry.path] : [])),
  fetched: entries.flatMap((entry) => (entry._tag === "FetchStarted" ? [entry.query] : [])),
});

describe("hydrating a page whose state was altered", () => {
  it.live("an untouched state is adopted whole: no problem, no fresh instance, no fetch", () =>
    Effect.gen(function* () {
      const seen = yield* hydrateAltered((state) => state);
      assert.deepStrictEqual(seen.problems, []);
      assert.deepStrictEqual(summarise(seen.entries), { fresh: [], fetched: [] });
      assert.strictEqual(seen.text, "a=Successother=Successcounted=5");
    }),
  );

  it.live("a ~query entry of another query whose args do not decode is skipped as HydrationDecodeFailed", () =>
    Effect.gen(function* () {
      const seen = yield* hydrateAltered(withQuery([["{\"n\":\"x\"}", 0, "other:1", 1]]));
      assert.deepStrictEqual(
        seen.problems.map((problem) => [problem._tag, problem instanceof Query.HydrationDecodeFailed ? problem.part : undefined]),
        [["HydrationDecodeFailed", "args"]],
      );
      // The entry is cold: its reader is built fresh and fetches. The page's other query is untouched.
      assert.deepStrictEqual(summarise(seen.entries), {
        fresh: ["/StrictPage/OtherRow[other]"],
        fetched: ["hydration/Other"],
      });
    }),
  );

  it.live("a ~query entry of another query whose value does not decode is skipped as HydrationDecodeFailed", () =>
    Effect.gen(function* () {
      const seen = yield* hydrateAltered(withQuery([["{\"n\":1}", 0, 123, 1]]));
      assert.deepStrictEqual(
        seen.problems.map((problem) => [problem._tag, problem instanceof Query.HydrationDecodeFailed ? problem.part : undefined]),
        [["HydrationDecodeFailed", "value"]],
      );
      assert.deepStrictEqual(summarise(seen.entries), {
        fresh: ["/StrictPage/OtherRow[other]"],
        fetched: ["hydration/Other"],
      });
    }),
  );

  it.live("a ~query value that is not the Dehydrated tuple shape is reported HydrationMalformed and ignored whole", () =>
    Effect.gen(function* () {
      for (const other of [[["{\"n\":1}", 9, "other:1", 1]], "nope"]) {
        const seen = yield* hydrateAltered(withQuery(other));
        assert.deepStrictEqual(seen.problems.map((problem) => problem._tag), ["HydrationMalformed"]);
        // Nothing throws, and the whole ~query is dropped: the page's other, valid entry is cold too,
        // so its reader is built fresh and fetches.
        assert.deepStrictEqual(summarise(seen.entries), {
          fresh: ["/StrictPage/Row[a]", "/StrictPage/OtherRow[other]"],
          fetched: ["hydration/Probe", "hydration/Other"],
        });
        assert.strictEqual(seen.text, "a=Successother=Successcounted=5");
      }
    }),
  );

  it.live("an instance path whose state does not decode is built fresh: its init runs", () =>
    Effect.gen(function* () {
      const bad = yield* hydrateAltered((state) => ({ ...state, "/StrictPage/Counted[counted]": "x" }));
      assert.deepStrictEqual(bad.problems, []);
      assert.deepStrictEqual(summarise(bad.entries), { fresh: ["/StrictPage/Counted[counted]"], fetched: [] });
      assert.strictEqual(bad.text, "a=Successother=Successcounted=5");
      // The control: a state that decodes is adopted over `init`'s value (`init` returns 5).
      const good = yield* hydrateAltered((state) => ({ ...state, "/StrictPage/Counted[counted]": 7 }));
      assert.deepStrictEqual(summarise(good.entries), { fresh: [], fetched: [] });
      assert.strictEqual(good.text, "a=Successother=Successcounted=7");
    }),
  );
});
