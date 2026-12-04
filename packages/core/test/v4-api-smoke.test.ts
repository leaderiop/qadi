/**
 * Canary for the Effect v4 APIs this library's design depends on.
 *
 * Effect v4 is beta and renamed a great deal from v3. If a beta bump breaks one
 * of these, the failure should surface here rather than diffused across the
 * whole codebase.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Brand from "effect/Brand";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Hash from "effect/Hash";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as References from "effect/References";
import * as Schema from "effect/Schema";
import * as Tracer from "effect/Tracer";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as WebCrypto from "effect/crypto/WebCrypto";
import * as Hex from "effect/encoding/Hex";
import * as Cookies from "effect/http/Cookies";
import * as AsyncResult from "effect/reactivity/AsyncResult";

// ---------------------------------------------------------------------------
// Services: Context.Service<Self, Shape>()("ns/Id") + standalone Layer const
// ---------------------------------------------------------------------------

interface GreeterShape {
  readonly greet: (name: string) => Effect.Effect<string>;
}

class Greeter extends Context.Service<Greeter, GreeterShape>()("smoke/Greeter") {
  // `use` requires the callback to RETURN an Effect, so it is a one-step method
  // accessor — not a `static current = X.use((x) => x)` identity read. That
  // alchemy idiom only typechecks when the service Shape is itself an Effect.
  static greet = (name: string) => Greeter.use((g) => g.greet(name));
}

const GreeterLive = Layer.effect(
  Greeter,
  Effect.gen(function* () {
    return {
      greet: (name: string) => Effect.succeed(`hello ${name}`),
    };
  }),
);

// ---------------------------------------------------------------------------
// Errors: Data.TaggedError, and the array form of catchTag
// ---------------------------------------------------------------------------

class Boom extends Data.TaggedError("smoke/Boom")<{ readonly why: string }> {}
class Bang extends Data.TaggedError("smoke/Bang")<{ readonly code: number }> {}

// ---------------------------------------------------------------------------
// Recursive tagged-union schema (the Policy ADT shape)
// ---------------------------------------------------------------------------

type Node = Leaf | Branch;

interface Leaf {
  readonly _tag: "Leaf";
  readonly value: number;
}

interface Branch {
  readonly _tag: "Branch";
  readonly children: ReadonlyArray<Node>;
  readonly strategy: "all" | "any";
}

const NodeRef = Schema.suspend((): Schema.Codec<Node> => NodeSchema);

const LeafSchema = Schema.TaggedStruct("Leaf", {
  value: Schema.Number,
});

const BranchSchema = Schema.TaggedStruct("Branch", {
  children: Schema.Array(NodeRef),
  strategy: Schema.Literals(["all", "any"]),
});

const NodeSchema: Schema.Codec<Node> = Schema.Union([LeafSchema, BranchSchema]);

const NodeFromJson = Schema.fromJsonString(NodeSchema);

// ---------------------------------------------------------------------------
// Match.tagsExhaustive over the same two-tag union — the compile-forced-
// exhaustiveness idiom AGENTS.md §5a leans on at 25+ dispatch sites across
// core, devtools and http. Built once at module scope, per §5a's own
// preference (maxwell-brown, MB-02: the canary imported Context/Data/Effect/
// Layer/Schema but never Match, so a silent semantic shift in
// `tagsExhaustive` — an overload change, a variance change, degrading to a
// partial match — would surface as diffuse breakage instead of failing here).
// ---------------------------------------------------------------------------

const describeNode: (self: Node) => string = Match.type<Node>().pipe(
  Match.tagsExhaustive({
    Leaf: (n) => `leaf:${n.value}`,
    Branch: (n) => `branch:${n.strategy}:${n.children.length}`,
  }),
);

// ---------------------------------------------------------------------------
// Brand.nominal + Schema.fromBrand — the branded-identifier idiom
// `Identity.ts`'s `SubjectId`/`ResourceId` are built from (MB-02). A total,
// non-validating brand: the `Brand.Constructor` never fails, and the schema
// wrapping it exists for the trust-boundary decode, not for validation.
// ---------------------------------------------------------------------------

const WIDGET_ID_TAG = "WidgetId" as const;
type WidgetId = string & Brand.Brand<typeof WIDGET_ID_TAG>;
const makeWidgetId = Brand.nominal<WidgetId>();
const WidgetIdSchema = Schema.String.pipe(Schema.fromBrand(WIDGET_ID_TAG, makeWidgetId));

// ---------------------------------------------------------------------------
// Cookies — in effect 4.2 `Cookies.cookies` is a `ReadonlyArray<Cookie>` keyed by
// name, domain and path; the lookup by name on a record is gone, and a cookie is read
// through `Cookies.get` / `Cookies.getValue`. Source, `effect/src/http/Cookies.ts`
// as installed at 4.2.0: the `Cookies` interface (line 62, `cookies` at 64),
// `fromSetCookie` (243), `setCookie` (501, replaces a cookie with the same name,
// domain and path), `get` (634, the one set last) and `getValue` (676). No @qadi
// package reads `effect/http/Cookies` today; this pins the 4.2 shape ahead of the
// Effect UI binding.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// effect/crypto — the runtime-neutral digest and HMAC the subject key will be computed
// with. Both layers run on the `WebCrypto` reference, which defaults to
// `globalThis.crypto`, so no Node built-in is reached. Source, `effect/src/crypto/` as
// installed at 4.2.0: `WebCrypto.WebCrypto` (WebCrypto.ts:37), `Digest.Digest` (Digest.ts:135),
// `Digest.sha256` (:85), `Digest.layerWebCrypto` (:159), `Mac.Mac` (Mac.ts:152),
// `Mac.hmacSha256` (:67), `Mac.key` (:295), `Mac.layerWebCrypto` (:279) and
// `SecureRandom.layerWebCrypto` (SecureRandom.ts:282). The vectors are public: SHA-256 of
// `abc` and of zero bytes, and RFC 4231 test case 2.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// AsyncResult.success(_, { waiting: true }) — the waiting success `outcomeOf`
// (`@qadi/core`'s DecisionOutcome.ts) reads as a re-check rather than a settled
// decision. Source, `effect/src/reactivity/AsyncResult.ts` at 4.2.0: `success` (line 271),
// `isSuccess` (262), `isWaiting` (159), `isInitial` (216).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Hash.string — the synchronous hash the policy reference's `name#hash` will carry,
// compared across server and client, so its values are pinned and not only its
// determinism. Source, `effect/src/Hash.ts` at 4.2.0: `string` (line 449).
// ---------------------------------------------------------------------------

describe("effect v4 API canary", () => {
  it.effect("Context.Service + Layer.effect + Effect.fn", () =>
    Effect.gen(function* () {
      const run = Effect.fn("smoke.run")(function* (name: string) {
        const greeter = yield* Greeter;
        return yield* greeter.greet(name);
      });

      const result = yield* run("world");
      assert.strictEqual(result, "hello world");
    }).pipe(Effect.provide(GreeterLive)));

  it.effect("static method accessor via use", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* Greeter.greet("x"), "hello x");
    }).pipe(Effect.provide(GreeterLive)));

  it.effect("catchTag array form handles a union of tagged errors", () =>
    Effect.gen(function* () {
      const fail = (n: number): Effect.Effect<string, Boom | Bang> =>
        n > 0
          ? Effect.fail(new Boom({ why: "positive" }))
          : Effect.fail(new Bang({ code: n }));

      const recovered = yield* fail(1).pipe(
        Effect.catchTag(["smoke/Boom", "smoke/Bang"], (e) => Effect.succeed(e._tag)),
      );
      assert.strictEqual(recovered, "smoke/Boom");
    }));

  it.effect("recursive union schema round-trips through JSON", () =>
    Effect.gen(function* () {
      const tree: Node = {
        _tag: "Branch",
        strategy: "any",
        children: [
          { _tag: "Leaf", value: 1 },
          { _tag: "Branch", strategy: "all", children: [{ _tag: "Leaf", value: 2 }] },
        ],
      };

      const json = yield* Schema.encodeEffect(NodeFromJson)(tree);
      assert.isString(json);

      const back = yield* Schema.decodeUnknownEffect(NodeFromJson)(json);
      assert.deepStrictEqual(back, tree);
    }));

  it.effect("decoding rejects an unknown tag", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        Schema.decodeUnknownEffect(NodeFromJson)(`{"_tag":"Nope"}`),
      );
      assert.isTrue(result._tag === "Failure");
    }));

  // Pins the `ParseOptions` contract `untrustedDecoder`'s private strict options
  // (UntrustedDecode.ts) depend on: v4's *default* is `onExcessProperty: "ignore"` (Policy.test.ts
  // documents the same fact where the untrusted-decode path actually lives).
  // Left unpinned here, an rc bump that changed excess-property handling would
  // be caught one layer down by the policy suite, not by the canary whose job
  // is to pin v4 API assumptions at the source (xavier-leroy, XL-04).
  it.effect("onExcessProperty default is 'ignore'; 'error' rejects an excess key", () =>
    Effect.gen(function* () {
      const withExcessKey = `{"_tag":"Leaf","value":1,"bogus":true}`;

      const ignored = yield* Schema.decodeUnknownEffect(NodeFromJson)(withExcessKey);
      assert.deepStrictEqual(ignored, { _tag: "Leaf", value: 1 });

      const result = yield* Effect.result(
        Schema.decodeUnknownEffect(NodeFromJson, { onExcessProperty: "error" })(withExcessKey),
      );
      assert.isTrue(result._tag === "Failure");
    }));

  it.effect("Match.tagsExhaustive dispatches both arms of a tagged union", () =>
    Effect.gen(function* () {
      assert.strictEqual(describeNode({ _tag: "Leaf", value: 3 }), "leaf:3");
      assert.strictEqual(
        describeNode({ _tag: "Branch", strategy: "all", children: [] }),
        "branch:all:0",
      );
    }));

  it.effect("Brand.nominal + Schema.fromBrand round-trips a branded identifier", () =>
    Effect.gen(function* () {
      const id = makeWidgetId("widget-1");
      assert.strictEqual(id, "widget-1");

      const decoded = yield* Schema.decodeUnknownEffect(WidgetIdSchema)("widget-2");
      assert.strictEqual(decoded, "widget-2");
    }));
  // `@qadi/testing`'s `isolatedMetrics` (and core's twin of it) relies on exactly this
  // fact: at effect 4.0.0 the registry owns the series and is looked up on every update,
  // so a fresh `MetricRegistry` alone isolates a metric already touched elsewhere. No
  // `CurrentMetricAttributes` override is needed (ARCH-42).
  it.effect("a fresh MetricRegistry isolates a metric already touched in another", () =>
    Effect.gen(function* () {
      const plain = Metric.counter("smoke_isolation_plain_total");
      const tagged = Metric.withAttributes(
        Metric.counter("smoke_isolation_tagged_total"),
        { outcome: "x" },
      );
      yield* Metric.update(plain, 5);
      yield* Metric.update(tagged, 7);
      const readBoth = Effect.all([Metric.value(plain), Metric.value(tagged)]);
      const inFresh = yield* Effect.provideService(
        Effect.gen(function* () {
          const before = yield* readBoth;
          yield* Metric.update(plain, 1);
          yield* Metric.update(tagged, 1);
          return { before, after: yield* readBoth };
        }),
        Metric.MetricRegistry,
        new Map(),
      );
      assert.deepStrictEqual([inFresh.before[0].count, inFresh.before[1].count], [0, 0]);
      assert.deepStrictEqual([inFresh.after[0].count, inFresh.after[1].count], [1, 1]);
      const [ambientPlain, ambientTagged] = yield* readBoth;
      assert.deepStrictEqual([ambientPlain.count, ambientTagged.count], [5, 7]);
    }));

  // The limit of that helper: a write that carries no fiber context (what `@qadi/react`'s
  // hydration counters do) resolves `MetricRegistry` to its default, whatever a test's
  // fiber provides. Such tests assert deltas.
  it.effect("an off-fiber write with an empty context lands in the default registry", () =>
    Effect.gen(function* () {
      const counter = Metric.counter("smoke_offfiber_total");
      const before = (yield* Metric.value(counter)).count;
      const inFresh = yield* Effect.provideService(
        Effect.gen(function* () {
          counter.updateUnsafe(3, Context.empty());
          return (yield* Metric.value(counter)).count;
        }),
        Metric.MetricRegistry,
        new Map(),
      );
      assert.strictEqual(inFresh, 0);
      assert.strictEqual((yield* Metric.value(counter)).count, before + 3);
    }));

  // Three report sites render a caught cause with `String(cause)` and rely on Effect to
  // guard that string form against a value whose inspection throws (ADR-QD-182).
  it.effect("String of a Die or Fail cause never throws for a value whose inspection throws", () =>
    Effect.sync(() => {
      const revocable = Proxy.revocable({}, {});
      revocable.revoke();
      const trap = (): never => {
        throw new Error("trap");
      };
      const hostile: ReadonlyArray<unknown> = [
        new Proxy({}, { get: trap, getPrototypeOf: trap, ownKeys: trap }),
        {
          get message(): string {
            return trap();
          },
          toString: trap,
          [Symbol.toPrimitive]: trap,
        },
        revocable.proxy,
        Symbol("hostile"),
      ];
      for (const value of hostile) {
        for (const cause of [Cause.die(value), Cause.fail(value)]) {
          assert.match(String(cause), /^Cause\(\[(Die|Fail)\(/);
        }
      }
    }));

  // BEH-QD-902 removes tracerLogger at each denial line; this goes red if the default
  // loggers stop copying a line onto the span, or tracerLogger stops being among them.
  it.effect("the default loggers copy a log line onto the current span as an event", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const tracer = Tracer.make({
        span: (options) => {
          const span = new Tracer.NativeSpan(options);
          spans.push(span);
          return span;
        },
      });
      const loggers = yield* Logger.CurrentLoggers;
      assert.isTrue(loggers.has(Logger.tracerLogger));

      yield* Effect.logDebug("line").pipe(
        Effect.annotateLogs({ note: "why" }),
        Effect.withSpan("s"),
        Effect.provideService(Tracer.Tracer, tracer),
        Effect.provideService(References.MinimumLogLevel, "Debug"),
      );

      const events = spans.flatMap((s) => (s instanceof Tracer.NativeSpan ? s.events : []));
      assert.strictEqual(events.length, 1);
      assert.strictEqual(events[0]?.[0], "line");
      assert.strictEqual(events[0]?.[2]["note"], "why");
    }));

  it.effect("Cookies holds a ReadonlyArray keyed by name, domain and path, read by name", () =>
    Effect.sync(() => {
      const jar = Cookies.fromSetCookie([
        "session=one; Path=/",
        "session=two; Path=/admin",
        "theme=dark",
      ]);
      assert.isTrue(Array.isArray(jar.cookies));
      // Same name on another path: both kept.
      assert.strictEqual(jar.cookies.length, 3);
      // `get` and `getValue` answer with the cookie set last.
      assert.strictEqual(Option.getOrUndefined(Cookies.getValue(jar, "session")), "two");
      assert.strictEqual(Option.getOrUndefined(Cookies.getValue(jar, "theme")), "dark");
      assert.isTrue(Option.isSome(Cookies.get(jar, "theme")));
      assert.isTrue(Option.isNone(Cookies.getValue(jar, "absent")));

      // Same name and path: the later one replaces the earlier one.
      const replaced = Cookies.fromSetCookie(["session=one; Path=/", "session=three; Path=/"]);
      assert.strictEqual(replaced.cookies.length, 1);
      assert.strictEqual(Option.getOrUndefined(Cookies.getValue(replaced, "session")), "three");
    }));

  it.effect("effect/crypto Digest runs on the default WebCrypto reference", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* WebCrypto.WebCrypto, globalThis.crypto);
      const digest = yield* Digest.Digest;
      assert.strictEqual(
        yield* digest.digestHex(Digest.sha256, new TextEncoder().encode("abc")),
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      );
      assert.strictEqual(
        yield* digest.digestHex(Digest.sha256, new Uint8Array(0)),
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      );
    }).pipe(Effect.provide(Digest.layerWebCrypto)));

  it.effect(
    "effect/crypto Mac signs and verifies an RFC 4231 HMAC-SHA-256 vector and refuses an empty key",
    () =>
      Effect.gen(function* () {
        const key = yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode("Jefe"));
        const mac = yield* Mac.Mac;
        const data = new TextEncoder().encode("what do ya want for nothing?");
        const tag = yield* mac.sign(key, data);
        assert.strictEqual(
          Hex.encode(tag),
          "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
        );
        assert.isTrue(yield* mac.verify(key, tag, data));
        assert.isFalse(
          yield* mac.verify(key, tag, new TextEncoder().encode("what do ya want for something?")),
        );

        const refused = yield* Effect.flip(Mac.key(Mac.hmacSha256, new Uint8Array(0)));
        assert.strictEqual(refused._tag, "CryptoError");
        assert.strictEqual(refused.reason._tag, "InvalidKey");
      }).pipe(Effect.provide(Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto)))),
  );

  it.effect("AsyncResult.success with waiting: true is a waiting Success", () =>
    Effect.sync(() => {
      const waiting = AsyncResult.success(1, { waiting: true });
      assert.isTrue(AsyncResult.isSuccess(waiting));
      assert.isTrue(AsyncResult.isWaiting(waiting));
      assert.isFalse(AsyncResult.isInitial(waiting));
      assert.strictEqual(waiting.value, 1);
      assert.isFalse(AsyncResult.isWaiting(AsyncResult.success(1)));
    }));

  it.effect("Hash.string is a synchronous code-unit hash with stable values", () =>
    Effect.sync(() => {
      assert.strictEqual(Hash.string("abc"), 193415941);
      assert.strictEqual(Hash.string(""), 5381);
      assert.notStrictEqual(Hash.string("abc"), Hash.string("abd"));
      // The hash reads UTF-16 code units and does not normalise: a caller that wants one
      // hash per text normalises first.
      assert.strictEqual(Hash.string("\u00e9"), 177484);
      assert.strictEqual(Hash.string("e\u0301"), 5868353);
    }));
});
