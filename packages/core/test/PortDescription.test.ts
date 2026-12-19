/**
 * The generic derivations (`PortDerivation.ts`) and doubles (`PortDoubles.ts`),
 * pinned against a test-local port rather than one of the five real ones — so
 * what this file proves is the machinery itself, independent of any real
 * port's description. `PortConformance.test.ts` runs the same derivations over
 * every member of the registry.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Predicate from "effect/Predicate";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Ref from "effect/Ref";
import * as Result from "effect/Result";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import type * as Tracer from "effect/Tracer";
import * as FastCheck from "fast-check";
import { attributeResolverPort } from "../src/AttributeResolver.ts";
import { makeSubject } from "../src/AuthSubject.ts";
import { CustomPredicate, customPredicatePort } from "../src/CustomPredicate.ts";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import type { PortDescription } from "../src/PortDescription.ts";
import { describeKeyRefusal, PortReply } from "../src/PortDescription.ts";
import { canonicalKey } from "../src/PortKey.ts";
import {
  boundedPort,
  nonePort,
  retryingPort,
  timingOutPort,
  wrapPort,
} from "../src/PortDerivation.ts";
import { recordingPort, replyTable, scriptedPort } from "../src/PortDoubles.ts";
import { sharedQuestionFields, sharedQuestionKeys, spanStruct } from "../src/PortSpanEncode.ts";
import { portRetriesTotal, portTimeoutsTotal } from "../src/PortMetrics.ts";
import { portWire } from "../src/PortWireEncode.ts";
import type { ResourceId } from "../src/Identity.ts";
import { makeResourceId, makeSubjectId, SubjectIdSchema } from "../src/Identity.ts";
import type { ArgsOf, PortTypes } from "../src/Ports.ts";
import { relationshipResolverPort } from "../src/RelationshipResolver.ts";
import { signatureHistoryPort } from "../src/SignatureHistory.ts";
import {
  attributesOf,
  collectingTracer,
  forkAllAndSettle,
  hostile,
  hostileError,
  isolatedMetrics,
} from "./helpers.ts";

class ProbeError extends Data.TaggedError("ProbeError")<{
  readonly what: string;
  readonly cause: unknown;
}> {}

interface ProbeShape {
  readonly name?: string | undefined;
  readonly ask: (who: string, what: string) => Effect.Effect<number | undefined, ProbeError>;
}

class ProbePort extends Context.Service<ProbePort, ProbeShape>()("qadi/test/ProbePort") {
  static readonly ask = (who: string, what: string) => ProbePort.use((p) => p.ask(who, what));
}

const probeSpan = {
  question: spanStruct({ ...sharedQuestionFields }, { ...sharedQuestionKeys }),
  answer: spanStruct({ resolved: Schema.optionalKey(Schema.Boolean) }, { resolved: "qadi.resolved" }),
  pose: ([who]: [who: string, what: string]) => ({ subjectId: who }),
  disclose: (value: number | undefined) => ({ resolved: value !== undefined }),
};

/**
 * Borrows `"AttributeResolver"` as its port name, so the metric words it
 * updates are real ones; nothing else about it is the attribute port's.
 */
const probePort: PortDescription<
  "AttributeResolver",
  ProbePort,
  ProbeShape,
  [who: string, what: string],
  number | undefined,
  ProbeError,
  [who: string, what: string],
  typeof probeSpan
> = {
  port: "AttributeResolver",
  method: "ask",
  span: "qadi.attribute",
  attributes: probeSpan,
  wire: portWire({
    question: Schema.Struct({ subjectId: SubjectIdSchema, what: Schema.String }),
    answer: Schema.Struct({ n: Schema.optionalKey(Schema.Number) }),
    toQuestion: ([who, what]: [who: string, what: string]) =>
      Result.succeed({ subjectId: makeSubjectId(who), what }),
    fromQuestion: (question, subject): [who: string, what: string] => [subject.id, question.what],
    toAnswer: (n: number | undefined) => Result.succeed(n === undefined ? {} : { n }),
    fromAnswer: (wire) => wire.n,
  }),
  // The probe reads no policy leaf, so it asks nothing.
  asks: {},
  serving: {
    allowlist: "required",
    asked: ([, what]) => what,
    admitted: (declaration) => declaration.attributes,
    declare: ({ names }) => ({ AttributeResolver: { attributes: names } }),
  },
  service: ProbePort,
  invoke: (shape) => (who, what) => shape.ask(who, what),
  make: (name, call) => ({ name, ask: call }),
  failure: ([, what], cause) => new ProbeError({ what, cause }),
  defect: ([, what], cause) => new ProbeError({ what, cause: Cause.squash(cause) }),
  key: ([who, what]) => canonicalKey([who, what]),
  none: { name: "ProbeNone", answer: undefined },
  fixture: () => named(undefined, 0),
};

const named = (name: string | undefined, answer: number): Layer.Layer<ProbePort> =>
  Layer.succeed(ProbePort, { name, ask: () => Effect.succeed(answer) });

/** Fails `failures` times, then answers 7; counts every invocation of `ask`. */
const flaky = (failures: number, invoked: Ref.Ref<number>): Layer.Layer<ProbePort> =>
  Layer.succeed(ProbePort, {
    name: "flaky",
    ask: (_who, what) =>
      Ref.updateAndGet(invoked, (n) => n + 1).pipe(
        Effect.flatMap((n) =>
          n <= failures ? Effect.fail(new ProbeError({ what, cause: "flaky" })) : Effect.succeed(7),
        ),
      ),
  });

const nameOf = (layer: Layer.Layer<ProbePort, unknown>) =>
  Effect.map(Effect.provide(ProbePort.use(Effect.succeed), layer), (p) => p.name);

describe("nonePort", () => {
  it.effect("answers the description's none answer under its name", () =>
    Effect.gen(function* () {
      const layer = nonePort(probePort);
      assert.strictEqual(yield* nameOf(layer), "ProbeNone");
      assert.isUndefined(yield* ProbePort.ask("alice", "x").pipe(Effect.provide(layer)));
    }));
});

describe("wrapPort", () => {
  it.effect("names the wrapper around its inner, and an unnamed inner as ?", () =>
    Effect.gen(function* () {
      const around = (call: (who: string, what: string) => Effect.Effect<number | undefined, ProbeError>) =>
        (who: string, what: string) => Effect.map(call(who, what), (n) => (n ?? 0) + 1);
      assert.strictEqual(yield* nameOf(wrapPort(probePort, named("base", 1), "x", around)), "base (x)");
      assert.strictEqual(yield* nameOf(wrapPort(probePort, named(undefined, 1), "x", around)), "? (x)");
      assert.strictEqual(
        yield* ProbePort.ask("a", "b").pipe(Effect.provide(wrapPort(probePort, named("base", 1), "x", around))),
        2,
      );
    }));
});

describe("retryingPort", () => {
  it.effect("retries until the schedule outlasts the failures, counting attempts", () =>
    Effect.gen(function* () {
      const invoked = yield* Ref.make(0);
      const spans: Array<Tracer.Span> = [];
      const layer = retryingPort(probePort)(Schedule.recurs(5))(flaky(2, invoked));

      const answer = yield* Effect.withSpan("caller")(
        ProbePort.ask("alice", "x").pipe(Effect.provide(layer)),
      ).pipe(Effect.provide(collectingTracer(spans)));

      assert.strictEqual(answer, 7);
      assert.strictEqual(yield* Ref.get(invoked), 3);
      assert.deepStrictEqual(attributesOf(spans, "caller"), { "qadi.attempts": 3 });
      const retries = yield* Metric.value(portRetriesTotal);
      assert.strictEqual(retries.occurrences.get("AttributeResolver"), 2);
      assert.strictEqual(yield* nameOf(layer), "flaky (retrying)");
    }).pipe(isolatedMetrics));

  it.effect("surfaces the port's own error once the schedule is exhausted", () =>
    Effect.gen(function* () {
      const invoked = yield* Ref.make(0);
      const spans: Array<Tracer.Span> = [];
      const layer = retryingPort(probePort)(Schedule.recurs(2))(flaky(999, invoked));

      const result = yield* Effect.withSpan("caller")(
        Effect.result(ProbePort.ask("alice", "x").pipe(Effect.provide(layer))),
      ).pipe(Effect.provide(collectingTracer(spans)));

      assert.isTrue(Result.isFailure(result));
      if (!Result.isFailure(result)) return;
      assert.deepStrictEqual(result.failure, new ProbeError({ what: "x", cause: "flaky" }));
      assert.strictEqual(yield* Ref.get(invoked), 3);
      assert.deepStrictEqual(attributesOf(spans, "caller"), { "qadi.attempts": 3 });
      const retries = yield* Metric.value(portRetriesTotal);
      assert.strictEqual(retries.occurrences.get("AttributeResolver"), 3);
    }).pipe(isolatedMetrics));

  it.effect("re-invokes the method on every attempt, so a script is consulted per attempt", () =>
    Effect.gen(function* () {
      let attempt = 0;
      const double = scriptedPort(probePort, () => {
        attempt += 1;
        return attempt < 3 ? PortReply.fail("down") : PortReply.answer(9);
      });
      const answer = yield* ProbePort.ask("alice", "x").pipe(
        Effect.provide(retryingPort(probePort)(Schedule.recurs(5))(double.layer)),
      );
      assert.strictEqual(answer, 9);
      assert.strictEqual(double.calls.length, 3);
    }));
});

describe("boundedPort", () => {
  it.effect("never runs more than `permits` calls at once", () =>
    Effect.gen(function* () {
      const inFlight = yield* Ref.make(0);
      const peak = yield* Ref.make(0);
      const gate = yield* Latch.make();
      const blocking = Layer.succeed(ProbePort, {
        name: "blocking",
        ask: () =>
          Effect.gen(function* () {
            const current = yield* Ref.updateAndGet(inFlight, (n) => n + 1);
            yield* Ref.update(peak, (max) => Math.max(max, current));
            yield* gate.await;
            yield* Ref.update(inFlight, (n) => n - 1);
            return 1;
          }),
      });
      const layer = boundedPort(probePort)(2)(blocking);

      const results = yield* Effect.gen(function* () {
        const fibers = yield* forkAllAndSettle(
          Array.from({ length: 5 }, (_, i) => ProbePort.ask(`u${i}`, "x")),
        );
        assert.strictEqual(yield* Ref.get(inFlight), 2);
        yield* gate.open;
        return yield* Effect.forEach(fibers, (f) => Effect.result(Fiber.join(f)));
      }).pipe(Effect.provide(layer));

      for (const result of results) assert.isTrue(Result.isSuccess(result));
      assert.strictEqual(yield* Ref.get(peak), 2);
      assert.strictEqual(yield* nameOf(layer), "blocking (bounded 2)");
    }));

  it.effect("fails construction with InvalidBoundedPermits for a count that is not a positive integer", () =>
    Effect.gen(function* () {
      for (const permits of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
        const result = yield* Effect.result(
          ProbePort.ask("a", "x").pipe(Effect.provide(boundedPort(probePort)(permits)(named("n", 1)))),
        );
        assert.isTrue(Result.isFailure(result), `permits ${permits} should fail`);
        if (!Result.isFailure(result)) continue;
        assert.strictEqual(result.failure._tag, "InvalidBoundedPermits");
      }
      assert.strictEqual(
        yield* ProbePort.ask("a", "x").pipe(Effect.provide(boundedPort(probePort)(1)(named("n", 4)))),
        4,
      );
    }));
});

describe("timingOutPort", () => {
  it.effect("fails with the port's own error, the exact deadline message, and counts it", () =>
    Effect.gen(function* () {
      const layer = timingOutPort(probePort)("1 second")(
        Layer.succeed(ProbePort, { name: "hung", ask: () => Effect.never }),
      );
      const fiber = yield* Effect.forkChild(
        Effect.result(ProbePort.ask("alice", "x").pipe(Effect.provide(layer))),
      );
      yield* TestClock.adjust("1 second");
      const result = yield* Fiber.join(fiber);

      assert.isTrue(Result.isFailure(result));
      if (!Result.isFailure(result)) return;
      assert.strictEqual(result.failure._tag, "ProbeError");
      assert.strictEqual(result.failure.what, "x");
      assert.instanceOf(result.failure.cause, Error);
      if (!(result.failure.cause instanceof Error)) return;
      assert.strictEqual(
        result.failure.cause.message,
        "AttributeResolver.ask did not settle within the configured deadline",
      );
      const timeouts = yield* Metric.value(portTimeoutsTotal);
      assert.strictEqual(timeouts.occurrences.get("AttributeResolver"), 1);
      assert.strictEqual(yield* nameOf(layer), "hung (timing out)");
    }).pipe(isolatedMetrics));

  it.effect("passes an answer and the port's own failure through when they settle in time", () =>
    Effect.gen(function* () {
      assert.strictEqual(
        yield* ProbePort.ask("a", "x").pipe(
          Effect.provide(timingOutPort(probePort)("1 second")(named("n", 3))),
        ),
        3,
      );
      const failing = scriptedPort(probePort, () => PortReply.fail("down"));
      const result = yield* Effect.result(
        ProbePort.ask("a", "x").pipe(
          Effect.provide(timingOutPort(probePort)("1 second")(failing.layer)),
        ),
      );
      assert.isTrue(Result.isFailure(result));
      if (!Result.isFailure(result)) return;
      assert.deepStrictEqual(result.failure, new ProbeError({ what: "x", cause: "down" }));
      const timeouts = yield* Metric.value(portTimeoutsTotal);
      assert.strictEqual(timeouts.occurrences.get("AttributeResolver"), 0);
    }).pipe(isolatedMetrics));
});

describe("scriptedPort", () => {
  it.effect("answers, fails, dies, throws and falls through, logging every request in order", () =>
    Effect.gen(function* () {
      const double = scriptedPort(probePort, (_who, what) => {
        if (what === "answer") return PortReply.answer(5);
        if (what === "fail") return PortReply.fail("down");
        if (what === "die") return PortReply.die("dead");
        if (what === "throw") return PortReply.throw(new Error("thrown"));
        return undefined;
      });
      const ask = (what: string) =>
        Effect.exit(ProbePort.ask("alice", what).pipe(Effect.provide(double.layer)));

      assert.deepStrictEqual(yield* ask("answer"), Exit.succeed(5));
      assert.deepStrictEqual(
        yield* ask("fail"),
        Exit.fail(new ProbeError({ what: "fail", cause: "down" })),
      );
      const died = yield* ask("die");
      assert.isTrue(Exit.isFailure(died) && Cause.hasDies(died.cause));
      assert.isTrue(Exit.isFailure(died) && Cause.squash(died.cause) === "dead");
      const thrown = yield* ask("throw");
      assert.isTrue(Exit.isFailure(thrown) && Cause.hasDies(thrown.cause));
      assert.deepStrictEqual(yield* ask("other"), Exit.succeed(undefined));

      assert.deepStrictEqual(double.calls, [
        ["alice", "answer"],
        ["alice", "fail"],
        ["alice", "die"],
        ["alice", "throw"],
        ["alice", "other"],
      ]);
      assert.strictEqual(yield* nameOf(double.layer), "scripted AttributeResolver");
    }));

  it("throws synchronously from the method body on a Throw reply", () => {
    const double = scriptedPort(probePort, () => PortReply.throw(new Error("thrown")), "custom");
    const shape = Effect.runSync(Effect.provide(ProbePort.use(Effect.succeed), double.layer));
    assert.strictEqual(shape.name, "custom");
    assert.throws(() => shape.ask("a", "b"), "thrown");
  });
});

describe("replyTable", () => {
  it.effect("replies by the description's key and falls through otherwise", () =>
    Effect.gen(function* () {
      const double = scriptedPort(
        probePort,
        replyTable(probePort, [
          [["alice", "level"], PortReply.answer(3)],
          [["alice", "boom"], PortReply.fail("down")],
        ]),
      );
      const ask = (who: string, what: string) =>
        Effect.exit(ProbePort.ask(who, what).pipe(Effect.provide(double.layer)));
      assert.deepStrictEqual(yield* ask("alice", "level"), Exit.succeed(3));
      assert.deepStrictEqual(
        yield* ask("alice", "boom"),
        Exit.fail(new ProbeError({ what: "boom", cause: "down" })),
      );
      // Same attribute, another subject: a different key, so the default.
      assert.deepStrictEqual(yield* ask("bob", "level"), Exit.succeed(undefined));
    }));

  it.effect("fails a request with no key with the port's own error, and never answers it from an entry", () =>
    Effect.gen(function* () {
      const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
      const params = () => true;
      const refused = customPredicatePort.key(["isOwner", alice, undefined, params]);
      assert.isTrue(Result.isFailure(refused));
      if (Result.isSuccess(refused)) return;
      // The entry is built from the very request that is asked: a table that
      // keyed it anyway would answer `true`, and an unkeyed request would
      // otherwise fall through to the `false` default, which `not(...)` grants.
      const double = scriptedPort(
        customPredicatePort,
        replyTable(customPredicatePort, [[["isOwner", alice, undefined, params], PortReply.answer(true)]]),
      );
      const error = yield* Effect.flip(
        CustomPredicate.evaluate("isOwner", alice, undefined, params).pipe(Effect.provide(double.layer)),
      );
      assert.strictEqual(error._tag, "CustomPredicateError");
      assert.strictEqual(error.name, "isOwner");
      assert.strictEqual(error.reason, describeKeyRefusal(refused.failure));
    }));

  it.effect("answers a delayed entry through the table once its duration has passed (ADR-QD-246)", () =>
    Effect.gen(function* () {
      const double = scriptedPort(
        probePort,
        replyTable(probePort, [[["alice", "level"], PortReply.after(Duration.millis(1), PortReply.answer(3))]]),
      );
      const reading = yield* Effect.forkChild(ProbePort.ask("alice", "level").pipe(Effect.provide(double.layer)), {
        startImmediately: true,
      });
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      assert.strictEqual(yield* Fiber.join(reading), 3);
    }));
});

describe("PortReply.after's inner reply (ADR-QD-246)", () => {
  it("takes an Answer, a Fail or a Die, and refuses a Throw or another After", () => {
    const wait = Duration.millis(1);
    // Positive twins: the same calls with the inner reply an immediate one.
    assert.strictEqual(PortReply.after(wait, PortReply.answer(true))._tag, "After");
    assert.strictEqual(PortReply.after(wait, PortReply.fail("x"))._tag, "After");
    assert.strictEqual(PortReply.after(wait, PortReply.die("x"))._tag, "After");
    // @ts-expect-error a Throw is synchronous, so it has no time to be delayed by
    PortReply.after(wait, PortReply.throw("x"));
    // @ts-expect-error an After does not nest
    PortReply.after(wait, PortReply.after(wait, PortReply.answer(true)));
  });
});

describe("recordingPort", () => {
  it.effect("passes success, typed failure and defect through unchanged, and reports each exit", () =>
    Effect.gen(function* () {
      const inner = scriptedPort(probePort, (_who, what) => {
        if (what === "fail") return PortReply.fail("down");
        if (what === "die") return PortReply.die("dead");
        return PortReply.answer(1);
      });
      const seen: Array<readonly [string, Exit.Exit<number | undefined, ProbeError>]> = [];
      const recording = recordingPort(probePort, inner.layer, ([, what], exit) => {
        seen.push([what, exit]);
      });
      const ask = (what: string) =>
        Effect.exit(ProbePort.ask("alice", what).pipe(Effect.provide(recording.layer)));

      const ok = yield* ask("ok");
      const failed = yield* ask("fail");
      const died = yield* ask("die");

      assert.deepStrictEqual(ok, Exit.succeed(1));
      assert.deepStrictEqual(failed, Exit.fail(new ProbeError({ what: "fail", cause: "down" })));
      assert.isTrue(Exit.isFailure(died) && Cause.hasDies(died.cause));
      assert.deepStrictEqual(
        seen.map(([what]) => what),
        ["ok", "fail", "die"],
      );
      assert.deepStrictEqual(seen[0]?.[1], ok);
      assert.deepStrictEqual(seen[1]?.[1], failed);
      assert.deepStrictEqual(recording.calls, [
        ["alice", "ok"],
        ["alice", "fail"],
        ["alice", "die"],
      ]);
      assert.strictEqual(yield* nameOf(recording.layer), "scripted AttributeResolver (recording)");
    }));

  it.effect("observes nothing by default and still records", () =>
    Effect.gen(function* () {
      const recording = recordingPort(probePort, named("base", 2));
      assert.strictEqual(
        yield* ProbePort.ask("a", "b").pipe(Effect.provide(recording.layer)),
        2,
      );
      assert.deepStrictEqual(recording.calls, [["a", "b"]]);
    }));
});

/** The four ports whose key and defect are derived, written out (ARCH-69, ADR-QD-133). */
type DerivedPort = "AttributeResolver" | "DecisionHistory" | "RelationshipResolver" | "SignatureHistory";

const subjectIds = FastCheck.string({ minLength: 1, maxLength: 6 }).map(makeSubjectId);
const resourceIds = FastCheck.string({ minLength: 1, maxLength: 6 }).map(makeResourceId);
const optionalResourceIds = FastCheck.option(resourceIds, { nil: undefined });
const words = FastCheck.string({ maxLength: 8 });
const optionalWords = FastCheck.option(words, { nil: undefined });

/**
 * One arbitrary per derived port. `meaning` and `signerRole` are optional
 * *keys* on `SignatureQuery`, so each is generated absent, `undefined` or a
 * string. Absent and `undefined` are different requests to `Equal` but one wire
 * question, so they share a key; a string is a different question and does not.
 */
const ARBITRARIES: { readonly [K in DerivedPort]: FastCheck.Arbitrary<ArgsOf<PortTypes[K]>> } = {
  AttributeResolver: FastCheck.tuple(subjectIds, words),
  DecisionHistory: FastCheck.tuple(
    FastCheck.record({ subjectId: subjectIds, event: words, resourceId: optionalResourceIds }),
  ),
  RelationshipResolver: FastCheck.tuple(
    FastCheck.record({
      subjectId: subjectIds,
      relation: words,
      resourceId: resourceIds,
      depth: FastCheck.option(FastCheck.integer({ min: 0, max: 64 }), { nil: undefined }),
    }),
  ),
  SignatureHistory: FastCheck.tuple(
    FastCheck.record(
      {
        subjectId: subjectIds,
        resourceId: optionalResourceIds,
        meaning: optionalWords,
        signerRole: optionalWords,
      },
      { requiredKeys: ["subjectId", "resourceId"] },
    ),
  ),
};

interface DerivedLike<Args extends ReadonlyArray<unknown>> {
  readonly wire: {
    readonly encodeQuestion: (args: Args) => Result.Result<unknown, string>;
  };
  readonly key: (args: Args) => Result.Result<string, unknown>;
  readonly failure: (args: Args, cause: unknown) => unknown;
  readonly defect: (args: Args, cause: Cause.Cause<unknown>) => unknown;
}

/** An error's tag and own enumerable fields, for a field-for-field comparison. */
const fieldsOf = (error: unknown): ReadonlyArray<readonly [string, unknown]> => [
  ["_tag", Predicate.hasProperty(error, "_tag") ? error._tag : undefined],
  ...Object.entries(Predicate.isObject(error) ? error : {}),
];

const lawOf = <Args extends ReadonlyArray<unknown>>(
  name: DerivedPort,
  d: DerivedLike<Args>,
  arbitrary: FastCheck.Arbitrary<Args>,
): void => {
  it(`${name}: its key is canonicalKey of the wire question it encodes (the schema encode adds nothing)`, () => {
    FastCheck.assert(
      FastCheck.property(arbitrary, (args) => {
        const question = Result.getOrThrow(d.wire.encodeQuestion(args));
        const expected = Result.getOrThrow(canonicalKey(JSON.parse(JSON.stringify(question))));
        assert.strictEqual(Result.getOrThrow(d.key(args)), expected);
      }),
      { numRuns: 200 },
    );
  });

  it(`${name}: a defect is the failure of the squashed cause`, () => {
    const boom = new Error("boom");
    FastCheck.assert(
      FastCheck.property(arbitrary, (args) => {
        assert.deepStrictEqual(
          fieldsOf(d.defect(args, Cause.die(boom))),
          fieldsOf(d.failure(args, boom)),
        );
      }),
      { numRuns: 200 },
    );
  });
};

describe("a derived port's key is its wire question's key, and its defect is its failure (ARCH-69)", () => {
  const LAWS: { readonly [K in DerivedPort]: () => void } = {
    AttributeResolver: () => lawOf("AttributeResolver", attributeResolverPort, ARBITRARIES.AttributeResolver),
    DecisionHistory: () => lawOf("DecisionHistory", decisionHistoryPort, ARBITRARIES.DecisionHistory),
    RelationshipResolver: () =>
      lawOf("RelationshipResolver", relationshipResolverPort, ARBITRARIES.RelationshipResolver),
    SignatureHistory: () => lawOf("SignatureHistory", signatureHistoryPort, ARBITRARIES.SignatureHistory),
  };
  for (const law of Object.values(LAWS)) law();

  it("each derived port's key is its hand-written question's key, whatever toQuestion lists", () => {
    const subjectId = makeSubjectId("alice");
    const resourceId = makeResourceId("doc-1");
    const oracle = (key: Result.Result<string, unknown>, question: unknown) =>
      assert.strictEqual(Result.getOrThrow(key), Result.getOrThrow(canonicalKey(question)));
    oracle(attributeResolverPort.key([subjectId, "dept"]), { subjectId: "alice", attribute: "dept" });
    oracle(decisionHistoryPort.key([{ subjectId, event: "login", resourceId }]), {
      subjectId: "alice",
      event: "login",
      resourceId: "doc-1",
    });
    oracle(relationshipResolverPort.key([{ subjectId, relation: "owner", resourceId, depth: 2 }]), {
      subjectId: "alice",
      relation: "owner",
      resourceId: "doc-1",
      depth: 2,
    });
    oracle(
      signatureHistoryPort.key([{ subjectId, resourceId, meaning: "approve", signerRole: "lead" }]),
      { subjectId: "alice", resourceId: "doc-1", meaning: "approve", signerRole: "lead" },
    );
  });

  it("an absent optional member and one stated undefined are one question, so they share a key", () => {
    const subjectId = makeSubjectId("alice");
    const key = (query: Parameters<typeof signatureHistoryPort.key>[0][0]) =>
      Result.getOrThrow(signatureHistoryPort.key([query]));
    assert.strictEqual(
      key({ subjectId, resourceId: undefined }),
      key({ subjectId, resourceId: undefined, meaning: undefined }),
    );
    assert.notStrictEqual(
      key({ subjectId, resourceId: undefined }),
      key({ subjectId, resourceId: undefined, meaning: "approve" }),
    );
  });

  it("a request whose member throws when read is refused, never thrown", () => {
    const hostile = {
      subjectId: makeSubjectId("alice"),
      relation: "owner",
      depth: undefined,
      get resourceId(): ResourceId {
        throw new Error("boom");
      },
    };
    const refused = relationshipResolverPort.key([hostile]);
    assert.isTrue(Result.isFailure(refused));
    assert.deepStrictEqual(Result.isFailure(refused) ? refused.failure : undefined, {
      _tag: "Unreadable",
      path: [],
      message: "boom",
    });
  });

  it("a request whose member throws a value whose toString and message cannot be read is refused with the placeholder", () => {
    for (const thrown of [hostile, hostileError]) {
      const request = {
        subjectId: makeSubjectId("alice"),
        relation: "owner",
        depth: undefined,
        get resourceId(): ResourceId {
          throw thrown;
        },
      };
      const refused = relationshipResolverPort.key([request]);
      assert.isTrue(Result.isFailure(refused));
      assert.deepStrictEqual(Result.isFailure(refused) ? refused.failure : undefined, {
        _tag: "Unreadable",
        path: [],
        message: "a value that could not be described",
      });
    }
  });

  it("CustomPredicate states its own key: it covers the subject's roles, permissions and attributes, which its wire question does not carry", () => {
    const asEditor = makeSubject({ id: "alice", roles: ["editor"], permissions: [], attributes: {} });
    const asViewer = makeSubject({ id: "alice", roles: ["viewer"], permissions: [], attributes: {} });
    const ask = (subject: typeof asEditor): [string, typeof asEditor, undefined, undefined] => [
      "isOwner",
      subject,
      undefined,
      undefined,
    ];
    assert.deepStrictEqual(
      customPredicatePort.wire.encodeQuestion(ask(asEditor)),
      customPredicatePort.wire.encodeQuestion(ask(asViewer)),
    );
    assert.notStrictEqual(
      Result.getOrThrow(customPredicatePort.key(ask(asEditor))),
      Result.getOrThrow(customPredicatePort.key(ask(asViewer))),
    );
  });
});

/** A wire whose two conversions throw `thrown`, over the probe port's question and answer shapes. */
const throwingWire = (thrown: unknown) =>
  portWire({
    question: Schema.Struct({ subjectId: SubjectIdSchema, what: Schema.String }),
    answer: Schema.Struct({ n: Schema.optionalKey(Schema.Number) }),
    toQuestion: (_args: [who: string]) => {
      throw thrown;
    },
    fromQuestion: (_question, subject): [who: string] => [subject.id],
    toAnswer: (_answer: number) => {
      throw thrown;
    },
    fromAnswer: (wire) => wire.n ?? 0,
  });

describe("a port wire refuses a conversion that throws, never throws itself", () => {
  it("a wire whose conversion throws a value whose toString and message cannot be read refuses the question and the answer with the placeholder", () => {
    for (const thrown of [hostile, hostileError]) {
      const wire = throwingWire(thrown);
      const question = wire.encodeQuestion(["alice"]);
      const answer = wire.encodeAnswer(1);
      assert.isTrue(Result.isFailure(question));
      assert.isTrue(Result.isFailure(answer));
      assert.strictEqual(Result.isFailure(question) ? question.failure : undefined, "a value that could not be described");
      assert.strictEqual(Result.isFailure(answer) ? answer.failure : undefined, "a value that could not be described");
    }
  });

  it("a wire whose conversion throws an Error refuses with its message, without its name", () => {
    const wire = throwingWire(new Error("boom"));
    const question = wire.encodeQuestion(["alice"]);
    const answer = wire.encodeAnswer(1);
    assert.isTrue(Result.isFailure(question));
    assert.isTrue(Result.isFailure(answer));
    assert.strictEqual(Result.isFailure(question) ? question.failure : undefined, "boom");
    assert.strictEqual(Result.isFailure(answer) ? answer.failure : undefined, "boom");
  });
});

describe("a port wire built from a spec decodes what it is given", () => {
  const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });

  it("reads a question into its subject and the request it asks for, and an answer into its value", () => {
    const wire = throwingWire(new Error("unused"));
    const question = wire.decodeQuestion({ subjectId: "alice", what: "level" });
    assert.isTrue(Result.isSuccess(question));
    if (Result.isSuccess(question)) {
      assert.strictEqual(question.success.subjectId, "alice");
      assert.deepStrictEqual(question.success.args(alice), ["alice"]);
    }
    assert.strictEqual(Result.getOrUndefined(wire.decodeAnswer({ n: 3 })), 3);
    assert.strictEqual(Result.getOrUndefined(wire.decodeAnswer({})), 0);
  });

  it("refuses a question and an answer of another shape with the schema's sentence, naming the member", () => {
    const wire = throwingWire(new Error("unused"));
    const question = wire.decodeQuestion({ subjectId: "alice" });
    const answer = wire.decodeAnswer({ n: "three" });
    assert.isTrue(Result.isFailure(question));
    assert.isTrue(Result.isFailure(answer));
    assert.strictEqual(Result.isFailure(question) ? question.failure : undefined, "Missing key\n  at [\"what\"]");
    assert.strictEqual(Result.isFailure(answer) ? answer.failure : undefined, "Expected number\n  at [\"n\"]");
  });
});
