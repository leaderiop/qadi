/**
 * One conformance suite, run over every port in the registry (ARCH-10,
 * INV-QD-095): each port's named default, its three exported wrappers, its
 * scripted and recording doubles must agree with its description. The defect
 * constructor of the four derived ports is `PortDescription.test.ts`'s law;
 * `CustomPredicate`'s own is pinned below.
 *
 * `CASES` is a mapped type over `PortName`, so a port added to the registry
 * without a case here is a compile error rather than a port the suite silently
 * skips. This replaced the per-port copies of the wrapper tests that used to
 * live in `AttributeResolver.test.ts`, `RelationshipResolver.test.ts`,
 * `CustomPredicate.test.ts` and `Ports.test.ts` — which covered three ports'
 * retrying and bounded wrappers, two ports' timing-out wrappers, and only one
 * port's attempt annotation.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Predicate from "effect/Predicate";
import * as Record from "effect/Record";
import * as Ref from "effect/Ref";
import * as Result from "effect/Result";
import * as Schedule from "effect/Schedule";
import * as TestClock from "effect/testing/TestClock";
import type * as Tracer from "effect/Tracer";
import {
  AttributeResolverNone,
  attributeResolverBounded,
  attributeResolverPort,
  attributeResolverRetrying,
  attributeResolverTimingOut,
} from "../src/AttributeResolver.ts";
import { makeSubject } from "../src/AuthSubject.ts";
import {
  CustomPredicateNone,
  customPredicateBounded,
  customPredicatePort,
  customPredicateRetrying,
  customPredicateTimingOut,
} from "../src/CustomPredicate.ts";
import {
  DecisionHistoryUnknown,
  decisionHistoryBounded,
  decisionHistoryPort,
  decisionHistoryRetrying,
  decisionHistoryTimingOut,
} from "../src/DecisionHistory.ts";
import { InvalidBoundedPermits } from "../src/Errors.ts";
import { makeResourceId, makeSubjectId } from "../src/Identity.ts";
import type { KeyRefusal, PortDescription, PortShape } from "../src/PortDescription.ts";
import { describeKeyRefusal, PortReply } from "../src/PortDescription.ts";
import { nonePort } from "../src/PortDerivation.ts";
import { recordingPort, replyTable, scriptedPort } from "../src/PortDoubles.ts";
import { PORT_KEY_BOUND } from "../src/PortKey.ts";
import { portRetriesTotal, portTimeoutsTotal } from "../src/PortMetrics.ts";
import type { PortName } from "../src/PortName.ts";
import type { ArgsOf, PortTypes } from "../src/Ports.ts";
import {
  RelationshipResolverNever,
  relationshipResolverBounded,
  relationshipResolverPort,
  relationshipResolverRetrying,
  relationshipResolverTimingOut,
} from "../src/RelationshipResolver.ts";
import {
  SignatureHistoryNone,
  signatureHistoryBounded,
  signatureHistoryPort,
  signatureHistoryRetrying,
  signatureHistoryTimingOut,
} from "../src/SignatureHistory.ts";
import {
  attributesOf,
  collectingTracer,
  forkAllAndSettle,
  hostile,
  hostileError,
  isolatedMetrics,
} from "./helpers.ts";

/** What the suite needs to know about one port beyond its description. */
interface PortCase<
  N extends PortName,
  Self,
  Shape extends PortShape,
  Args extends ReadonlyArray<unknown>,
  A,
  E,
  P extends ReadonlyArray<unknown>,
> {
  readonly description: PortDescription<N, Self, Shape, Args, A, E, P>;
  /** A representative request. */
  readonly args: Args;
  /** A non-default answer to it. */
  readonly answer: A;
  /** The exported named default and the three exported wrappers. */
  readonly none: Layer.Layer<Self>;
  readonly retrying: (
    schedule: Schedule.Schedule<unknown, E>,
  ) => (layer: Layer.Layer<Self>) => Layer.Layer<Self>;
  readonly bounded: (
    permits: number,
  ) => (layer: Layer.Layer<Self>) => Layer.Layer<Self, InvalidBoundedPermits>;
  readonly timingOut: (duration: Duration.Input) => (layer: Layer.Layer<Self>) => Layer.Layer<Self>;
}

type CaseOf<D> =
  D extends PortDescription<
    infer N extends PortName,
    infer Self,
    infer Shape extends PortShape,
    infer Args extends ReadonlyArray<unknown>,
    infer A,
    infer E,
    infer P extends ReadonlyArray<unknown>
  >
    ? PortCase<N, Self, Shape, Args, A, E, P>
    : never;

interface CaseVisitor {
  <
    N extends PortName,
    Self,
    Shape extends PortShape,
    Args extends ReadonlyArray<unknown>,
    A,
    E,
    P extends ReadonlyArray<unknown>,
  >(
    c: PortCase<N, Self, Shape, Args, A, E, P>,
  ): void;
}

const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
const aliceId = makeSubjectId("alice");
const doc = makeResourceId("doc-1");

const CASES: { readonly [K in PortName]: CaseOf<PortTypes[K]> } = {
  AttributeResolver: {
    description: attributeResolverPort,
    args: [aliceId, "level"],
    answer: 5,
    none: AttributeResolverNone,
    retrying: attributeResolverRetrying,
    bounded: attributeResolverBounded,
    timingOut: attributeResolverTimingOut,
  },
  DecisionHistory: {
    description: decisionHistoryPort,
    args: [{ subjectId: aliceId, event: "approved", resourceId: doc }],
    answer: "Acted",
    none: DecisionHistoryUnknown,
    retrying: decisionHistoryRetrying,
    bounded: decisionHistoryBounded,
    timingOut: decisionHistoryTimingOut,
  },
  RelationshipResolver: {
    description: relationshipResolverPort,
    args: [{ subjectId: aliceId, relation: "owner", resourceId: doc, depth: undefined }],
    answer: "Related",
    none: RelationshipResolverNever,
    retrying: relationshipResolverRetrying,
    bounded: relationshipResolverBounded,
    timingOut: relationshipResolverTimingOut,
  },
  CustomPredicate: {
    description: customPredicatePort,
    args: ["isOwner", alice, { id: "doc-1" }, { strict: true }],
    answer: true,
    none: CustomPredicateNone,
    retrying: customPredicateRetrying,
    bounded: customPredicateBounded,
    timingOut: customPredicateTimingOut,
  },
  SignatureHistory: {
    description: signatureHistoryPort,
    args: [{ subjectId: aliceId, resourceId: doc, meaning: "approved", signerRole: "manager" }],
    answer: [{ signerId: aliceId, meaning: "approved", signedAt: 0 }],
    none: SignatureHistoryNone,
    retrying: signatureHistoryRetrying,
    bounded: signatureHistoryBounded,
    timingOut: signatureHistoryTimingOut,
  },
};

/** One run per port; a mapped type, so a missing port is a compile error here too. */
const RUN: { readonly [K in PortName]: (f: CaseVisitor) => void } = {
  AttributeResolver: (f) => f(CASES.AttributeResolver),
  DecisionHistory: (f) => f(CASES.DecisionHistory),
  RelationshipResolver: (f) => f(CASES.RelationshipResolver),
  CustomPredicate: (f) => f(CASES.CustomPredicate),
  SignatureHistory: (f) => f(CASES.SignatureHistory),
};

/**
 * An error's identifying fields, with an `Error` cause reduced to its message
 * — so two errors built from equal but distinct `Error`s compare equal.
 */
const fieldsOf = (error: unknown): ReadonlyArray<readonly [string, unknown]> => [
  ["_tag", Predicate.hasProperty(error, "_tag") ? error._tag : undefined],
  ...Object.entries(Predicate.isObject(error) ? error : {}).map(
    ([key, value]): readonly [string, unknown] => [
      key,
      value instanceof Error ? value.message : value,
    ],
  ),
];

const conform: CaseVisitor = (c) => {
  const d = c.description;
  const ask = Effect.flatMap(d.service, (shape) => d.invoke(shape)(...c.args));
  const nameOf = Effect.map(d.service, (shape) => shape.name);
  /** A hand-made implementation of this port, named `name`. */
  const layerOf = (name: string, call: Parameters<typeof d.make>[1]) =>
    Layer.succeed(d.service, d.make(name, call));
  /** The same, with no name at all. */
  const unnamed = (call: Parameters<typeof d.make>[1]) =>
    Layer.succeed(d.service, { ...d.make("x", call), name: undefined });
  const deadline = `${d.port}.${d.method} did not settle within the configured deadline`;

  describe(d.port, () => {
    describe("default (INV-QD-007, ADR-QD-040)", () => {
      it.effect("the exported default is named and answers as the description says", () =>
        Effect.gen(function* () {
          assert.strictEqual(yield* nameOf.pipe(Effect.provide(c.none)), d.none.name);
          assert.deepStrictEqual(yield* ask.pipe(Effect.provide(c.none)), d.none.answer);
          assert.deepStrictEqual(
            yield* ask.pipe(Effect.provide(nonePort(d))),
            yield* ask.pipe(Effect.provide(c.none)),
          );
        }));

      it("a shared default answer cannot be changed by a caller", () => {
        const answer = d.none.answer;
        if (Array.isArray(answer)) assert.isTrue(Object.isFrozen(answer));
      });
    });

    describe("retrying", () => {
      it.effect("retries until it answers, annotating every attempt and counting failures", () =>
        Effect.gen(function* () {
          let attempt = 0;
          const double = scriptedPort(d, () => {
            attempt += 1;
            return attempt < 3 ? PortReply.fail("flaky") : PortReply.answer(c.answer);
          });
          const spans: Array<Tracer.Span> = [];
          const answer = yield* Effect.withSpan("caller")(
            ask.pipe(Effect.provide(c.retrying(Schedule.recurs(5))(double.layer))),
          ).pipe(Effect.provide(collectingTracer(spans)));

          assert.deepStrictEqual(answer, c.answer);
          assert.strictEqual(double.calls.length, 3);
          assert.deepStrictEqual(attributesOf(spans, "caller"), { "qadi.attempts": 3 });
          const retries = yield* Metric.value(portRetriesTotal);
          assert.strictEqual(retries.occurrences.get(d.port), 2);
        }).pipe(isolatedMetrics));

      it.effect("surfaces the port's own error instance once the schedule is exhausted", () =>
        Effect.gen(function* () {
          const original = d.failure(c.args, "down");
          const invoked = yield* Ref.make(0);
          const failing = layerOf("failing", () =>
            Effect.flatMap(Ref.update(invoked, (n) => n + 1), () => Effect.fail(original)),
          );
          const spans: Array<Tracer.Span> = [];
          const result = yield* Effect.withSpan("caller")(
            Effect.result(ask.pipe(Effect.provide(c.retrying(Schedule.recurs(2))(failing)))),
          ).pipe(Effect.provide(collectingTracer(spans)));

          assert.isTrue(Result.isFailure(result));
          if (!Result.isFailure(result)) return;
          assert.strictEqual(result.failure, original);
          assert.strictEqual(yield* Ref.get(invoked), 3);
          assert.deepStrictEqual(attributesOf(spans, "caller"), { "qadi.attempts": 3 });
          const retries = yield* Metric.value(portRetriesTotal);
          assert.strictEqual(retries.occurrences.get(d.port), 3);
        }).pipe(isolatedMetrics));
    });

    describe("bounded", () => {
      it.effect("never runs more than `permits` calls at once", () =>
        Effect.gen(function* () {
          const inFlight = yield* Ref.make(0);
          const peak = yield* Ref.make(0);
          const gate = yield* Latch.make();
          const blocking = layerOf("blocking", () =>
            Effect.gen(function* () {
              const current = yield* Ref.updateAndGet(inFlight, (n) => n + 1);
              yield* Ref.update(peak, (max) => Math.max(max, current));
              yield* gate.await;
              yield* Ref.update(inFlight, (n) => n - 1);
              return c.answer;
            }),
          );
          const results = yield* Effect.gen(function* () {
            const fibers = yield* forkAllAndSettle(Array.from({ length: 5 }, () => ask));
            assert.strictEqual(yield* Ref.get(inFlight), 2);
            yield* gate.open;
            return yield* Effect.forEach(fibers, (f) => Effect.result(Fiber.join(f)));
          }).pipe(Effect.provide(c.bounded(2)(blocking)));

          for (const result of results) assert.isTrue(Result.isSuccess(result));
          assert.strictEqual(yield* Ref.get(peak), 2);
          assert.strictEqual(yield* Ref.get(inFlight), 0);
        }));

      it.effect("passes the port's own failure through unchanged", () =>
        Effect.gen(function* () {
          const original = d.failure(c.args, "down");
          const result = yield* Effect.result(
            ask.pipe(Effect.provide(c.bounded(1)(layerOf("failing", () => Effect.fail(original))))),
          );
          assert.isTrue(Result.isFailure(result));
          if (!Result.isFailure(result)) return;
          assert.strictEqual(result.failure, original);
        }));

      it.effect("rejects a permit count that is not a positive integer, and accepts one", () =>
        Effect.gen(function* () {
          for (const permits of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
            const result = yield* Effect.result(ask.pipe(Effect.provide(c.bounded(permits)(c.none))));
            assert.isTrue(Result.isFailure(result), `permits ${permits}`);
            if (!Result.isFailure(result)) continue;
            assert.instanceOf(result.failure, InvalidBoundedPermits);
          }
          assert.deepStrictEqual(
            yield* ask.pipe(Effect.provide(c.bounded(1)(c.none))),
            d.none.answer,
          );
        }));
    });

    describe("timing out", () => {
      it.effect("turns a call that never settles into the port's own error, and counts it", () =>
        Effect.gen(function* () {
          const fiber = yield* Effect.forkChild(
            Effect.result(ask.pipe(Effect.provide(c.timingOut("1 second")(layerOf("hung", () => Effect.never))))),
          );
          yield* TestClock.adjust("1 second");
          const result = yield* Fiber.join(fiber);

          assert.isTrue(Result.isFailure(result));
          if (!Result.isFailure(result)) return;
          assert.deepStrictEqual(
            fieldsOf(result.failure),
            fieldsOf(d.failure(c.args, new Error(deadline))),
          );
          const timeouts = yield* Metric.value(portTimeoutsTotal);
          assert.strictEqual(timeouts.occurrences.get(d.port), 1);
        }).pipe(isolatedMetrics));

      it.effect("passes an answer and the port's own failure through when they settle in time", () =>
        Effect.gen(function* () {
          const answering = layerOf("answering", () => Effect.succeed(c.answer));
          assert.deepStrictEqual(
            yield* ask.pipe(Effect.provide(c.timingOut("1 second")(answering))),
            c.answer,
          );
          const original = d.failure(c.args, "down");
          const result = yield* Effect.result(
            ask.pipe(Effect.provide(c.timingOut("1 second")(layerOf("failing", () => Effect.fail(original))))),
          );
          assert.isTrue(Result.isFailure(result));
          if (!Result.isFailure(result)) return;
          assert.strictEqual(result.failure, original);
        }));
    });

    describe("names (BEH-QD-196)", () => {
      it.effect("each wrapper composes its name onto the one it wraps", () =>
        Effect.gen(function* () {
          const name = (layer: Layer.Layer<typeof d.service.Identifier, unknown>) =>
            nameOf.pipe(Effect.provide(layer));
          assert.strictEqual(yield* name(c.retrying(Schedule.recurs(1))(c.none)), `${d.none.name} (retrying)`);
          assert.strictEqual(yield* name(c.bounded(2)(c.none)), `${d.none.name} (bounded 2)`);
          assert.strictEqual(yield* name(c.timingOut("1 second")(c.none)), `${d.none.name} (timing out)`);
          const inner = unnamed(() => Effect.succeed(c.answer));
          assert.strictEqual(yield* name(c.retrying(Schedule.recurs(1))(inner)), "? (retrying)");
          assert.strictEqual(yield* name(c.bounded(3)(inner)), "? (bounded 3)");
          assert.strictEqual(yield* name(c.timingOut("1 second")(inner)), "? (timing out)");
        }));
    });

    describe("scripted double", () => {
      it.effect("answers, fails, dies and throws per request, falls through, and logs in order", () =>
        Effect.gen(function* () {
          const replies = [
            PortReply.answer(c.answer),
            PortReply.fail("down"),
            PortReply.die("dead"),
            PortReply.throw("thrown"),
            undefined,
          ];
          let next = 0;
          const double = scriptedPort(d, () => replies[next++]);
          const exits = yield* Effect.forEach(replies, () =>
            Effect.exit(ask.pipe(Effect.provide(double.layer))),
          );

          assert.deepStrictEqual(exits[0], Exit.succeed(c.answer));
          assert.deepStrictEqual(exits[1], Exit.fail(d.failure(c.args, "down")));
          for (const exit of [exits[2], exits[3]]) {
            assert.isTrue(exit !== undefined && Exit.isFailure(exit) && Cause.hasDies(exit.cause));
          }
          assert.deepStrictEqual(exits[4], Exit.succeed(d.none.answer));
          assert.deepStrictEqual(double.calls, replies.map(() => c.args));
          assert.strictEqual(yield* nameOf.pipe(Effect.provide(double.layer)), `scripted ${d.port}`);
        }));

      it.effect("a reply table answers by the description's key", () =>
        Effect.gen(function* () {
          const double = scriptedPort(d, replyTable(d, [[c.args, PortReply.answer(c.answer)]]));
          assert.deepStrictEqual(yield* ask.pipe(Effect.provide(double.layer)), c.answer);
        }));
    });

    describe("recording decorator", () => {
      it.effect("passes the inner exit through and reports it", () =>
        Effect.gen(function* () {
          const failing = scriptedPort(d, () => PortReply.fail("down"));
          const seen: Array<Exit.Exit<unknown, unknown>> = [];
          const recording = recordingPort(d, failing.layer, (_args, exit) => {
            seen.push(exit);
          });
          const exit = yield* Effect.exit(ask.pipe(Effect.provide(recording.layer)));
          assert.deepStrictEqual(exit, Exit.fail(d.failure(c.args, "down")));
          assert.deepStrictEqual(seen, [exit]);
          assert.deepStrictEqual(recording.calls, [c.args]);
        }));
    });

    describe("wire (ADR-QD-107)", () => {
      /** Through JSON text, the way a transport carries it. */
      const overTheWire = (json: unknown): unknown => JSON.parse(JSON.stringify(json));
      const subject = c.args.length === 4 ? alice : makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });

      it("a question round-trips through JSON text, about the session subject", () => {
        const encoded = d.wire.encodeQuestion(c.args);
        if (Result.isFailure(encoded)) return assert.fail(encoded.failure);
        const decoded = d.wire.decodeQuestion(overTheWire(encoded.success));
        if (Result.isFailure(decoded)) return assert.fail(decoded.failure);
        assert.strictEqual(decoded.success.subjectId, aliceId);
        assert.deepStrictEqual(decoded.success.args(subject), c.args);
      });

      it("an answer round-trips through JSON text, the fail-closed answer included", () => {
        for (const answer of [c.answer, d.none.answer]) {
          const encoded = d.wire.encodeAnswer(answer);
          if (Result.isFailure(encoded)) return assert.fail(encoded.failure);
          const decoded = d.wire.decodeAnswer(overTheWire(encoded.success));
          if (Result.isFailure(decoded)) return assert.fail(decoded.failure);
          assert.deepStrictEqual(decoded.success, answer);
        }
      });

      it("a malformed question is refused, never thrown", () => {
        let deep: unknown = {};
        for (let i = 0; i < 200; i += 1) deep = { next: deep };
        for (const input of [{}, null, undefined, 7, "q", [], deep, { subjectId: 5 }]) {
          assert.isTrue(Result.isFailure(d.wire.decodeQuestion(input)));
        }
      });

      it("a question with a field no port asks is refused", () => {
        const encoded = d.wire.encodeQuestion(c.args);
        if (Result.isFailure(encoded)) return assert.fail(encoded.failure);
        const widened = { ...Object(encoded.success), isAdmin: true };
        assert.isTrue(Result.isFailure(d.wire.decodeQuestion(widened)));
      });

      it("a malformed answer is refused, never thrown", () => {
        for (const input of [undefined, null, 7, "maybe", { value: 1, extra: 1 }]) {
          assert.isTrue(
            Result.isFailure(d.wire.decodeAnswer(input)),
            `${d.port} accepted ${JSON.stringify(input)} when decoding an answer`,
          );
        }
      });

      it("the span question of a request names the subject", () => {
        assert.strictEqual(d.attributes.pose(c.args)["subjectId"], aliceId);
      });
    });
  });
};

for (const run of Record.values(RUN)) run(conform);

/** A request key's text, asserting the port could key the request. */
const keyText = (key: Result.Result<string, KeyRefusal>): string => {
  if (Result.isFailure(key)) return assert.fail(`refused: ${describeKeyRefusal(key.failure)}`);
  return key.success;
};

/**
 * The one request key that is pinned exactly: `CustomPredicate` states its own,
 * over the whole subject (`CustomPredicate.ts`). The other four ports' keys are
 * their wire question's, and the exact text of each is the law's
 * (`PortDescription.test.ts`, ARCH-69). The law itself is `PortKey.test.ts`'s.
 */
describe("request keys", () => {
  it("are canonicalKey over the question each port is asked", () => {
    assert.strictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, { id: "doc-1" }, { strict: true }])),
      '[s"alice",s"isOwner",{"strict":t},{"id":s"doc-1"},{"attributes":{},"permissions":S{},"roles":S{}}]',
    );
  });
});

// `JSON.parse` stands for a JavaScript caller the types cannot stop, and a key is refused, never thrown.
describe("a custom request key that cannot read its subject refuses", () => {
  const THREW = "the custom request key threw instead of refusing";
  const keyOf = (
    subject: unknown,
  ): { readonly thrown: unknown; readonly key: Result.Result<string, KeyRefusal> | undefined } => {
    const untyped = JSON.parse('["isOwner", null, null, null]');
    untyped[1] = subject;
    try {
      return { thrown: undefined, key: customPredicatePort.key(untyped) };
    } catch (error) {
      return { thrown: error, key: undefined };
    }
  };
  const refusalOf = (got: ReturnType<typeof keyOf>) => {
    assert.isUndefined(got.thrown, THREW);
    if (got.key === undefined || Result.isSuccess(got.key)) return assert.fail("the request was keyed");
    return got.key.failure;
  };

  it("a subject whose id getter throws is Unreadable at the request root, never a throw", () => {
    const subject = Object.defineProperty(JSON.parse("{}"), "id", {
      get: () => {
        throw new Error("id getter boom");
      },
    });
    const refusal = refusalOf(keyOf(subject));
    if (refusal._tag !== "Unreadable") return assert.fail(`refused as ${refusal._tag}`);
    assert.deepStrictEqual(refusal.path, []);
    assert.strictEqual(refusal.message, "id getter boom");
  });

  it("a null subject from an untyped caller is Unreadable at the request root, never a throw", () => {
    const refusal = refusalOf(keyOf(JSON.parse("null")));
    if (refusal._tag !== "Unreadable") return assert.fail(`refused as ${refusal._tag}`);
    assert.deepStrictEqual(refusal.path, []);
  });
});

/**
 * `CustomPredicateError` has no `cause` field, so a failure's cause is
 * rendered into `reason` — and the rendering must be total, or a failure
 * would turn into a defect while being described.
 */
describe("request keys tell apart the questions a capture must not confuse", () => {
  const bob = makeSubject({ id: "bob", roles: [], permissions: [], attributes: {} });
  const bobId = makeSubjectId("bob");
  const other = makeResourceId("doc-2");

  it("the subject is part of every port's key", () => {
    // The axis a what-if sweep varies: a capture taken for alice must not
    // answer a question asked about bob (INV-QD-043).
    assert.notStrictEqual(
      keyText(attributeResolverPort.key([aliceId, "clearance"])),
      keyText(attributeResolverPort.key([bobId, "clearance"])),
    );
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, undefined])),
      keyText(customPredicatePort.key(["isOwner", bob, undefined, undefined])),
    );
  });

  it("a relationship is keyed by relation and resource together, never relation alone", () => {
    const ask = (resourceId: typeof doc) =>
      keyText(relationshipResolverPort.key([
        { subjectId: aliceId, relation: "owner", resourceId, depth: undefined },
      ]));
    assert.notStrictEqual(ask(doc), ask(other));
  });

  it("a relationship is keyed by depth too", () => {
    const ask = (depth: number | undefined) =>
      keyText(relationshipResolverPort.key([
        { subjectId: aliceId, relation: "owner", resourceId: doc, depth },
      ]));
    // A traversing resolver must honour `depth` (RelationshipResolver.ts), so
    // depth 1 and depth 3 are different questions with different answers.
    assert.notStrictEqual(ask(1), ask(3));
    assert.notStrictEqual(ask(1), ask(undefined));
    assert.notStrictEqual(ask(3), ask(undefined));
  });

  it("a custom predicate is keyed by its resource", () => {
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, { id: "doc-1" }, undefined])),
      keyText(customPredicatePort.key(["isOwner", alice, { id: "doc-2" }, undefined])),
    );
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, undefined])),
      keyText(customPredicatePort.key(["isOwner", alice, { id: "doc-1" }, undefined])),
    );
  });

  it("a custom predicate is keyed by the whole subject, not its id", () => {
    const editor = makeSubject({ id: "alice", roles: ["editor"], permissions: [], attributes: {} });
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, undefined])),
      keyText(customPredicatePort.key(["isOwner", editor, undefined, undefined])),
    );
    const withAttr = makeSubject({ id: "alice", attributes: { dept: "eng" } });
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, undefined])),
      keyText(customPredicatePort.key(["isOwner", withAttr, undefined, undefined])),
    );
    const granted = makeSubject({ id: "alice", permissions: ["doc:read"] });
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, undefined])),
      keyText(customPredicatePort.key(["isOwner", granted, undefined, undefined])),
    );
  });

  it("a subject equal up to Set insertion order and object key order has the same key", () => {
    const ab = makeSubject({ id: "alice", roles: ["a", "b"], attributes: { x: 1, y: 2 } });
    const ba = makeSubject({ id: "alice", roles: ["b", "a"], attributes: { y: 2, x: 1 } });
    assert.strictEqual(
      keyText(customPredicatePort.key(["isOwner", ab, undefined, undefined])),
      keyText(customPredicatePort.key(["isOwner", ba, undefined, undefined])),
    );
  });

  it("an anywhere-history question is keyed apart from a resource-scoped one", () => {
    assert.notStrictEqual(
      keyText(decisionHistoryPort.key([{ subjectId: aliceId, event: "raised", resourceId: doc }])),
      keyText(decisionHistoryPort.key([{ subjectId: aliceId, event: "raised", resourceId: undefined }])),
    );
  });

  it("a custom predicate is keyed by its name and its params", () => {
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, undefined])),
      keyText(customPredicatePort.key(["isEditor", alice, undefined, undefined])),
    );
    assert.notStrictEqual(
      keyText(customPredicatePort.key(["isOwner", alice, undefined, "doc-1"])),
      keyText(customPredicatePort.key(["isOwner", alice, undefined, "doc-2"])),
    );
  });
});

/**
 * Every argument a port receives reaches its key (ADR-QD-094). Per port, `base`
 * is a representative request and `variants` are requests that differ from
 * `base` in exactly one field. That the key is `Equal.equals` (an equal request
 * built in another order keys alike) is `PortKey.test.ts`'s law, tested once
 * there. `LAWS` is a mapped type over `PortName`, so a port added to the
 * registry without a row is a compile error.
 */
describe("every argument reaches the key", () => {
  interface Law<Args extends ReadonlyArray<unknown>> {
    readonly description: { readonly key: (args: Args) => Result.Result<string, KeyRefusal> };
    readonly base: Args;
    readonly variants: ReadonlyArray<readonly [field: string, args: Args]>;
  }
  const bobId = makeSubjectId("bob");
  const other = makeResourceId("doc-2");
  const rich = (roles: ReadonlyArray<string>) =>
    makeSubject({ id: "alice", roles, permissions: ["p:read"], attributes: { dept: "eng", n: 1 } });

  const LAWS: { readonly [K in PortName]: Law<ArgsOf<PortTypes[K]>> } = {
    AttributeResolver: {
      description: attributeResolverPort,
      base: [aliceId, "level"],
      variants: [
        ["subjectId", [bobId, "level"]],
        ["attribute", [aliceId, "clearance"]],
      ],
    },
    DecisionHistory: {
      description: decisionHistoryPort,
      base: [{ subjectId: aliceId, event: "approved", resourceId: doc }],
      variants: [
        ["subjectId", [{ subjectId: bobId, event: "approved", resourceId: doc }]],
        ["event", [{ subjectId: aliceId, event: "raised", resourceId: doc }]],
        ["resourceId", [{ subjectId: aliceId, event: "approved", resourceId: other }]],
        ["resourceId absent", [{ subjectId: aliceId, event: "approved", resourceId: undefined }]],
      ],
    },
    RelationshipResolver: {
      description: relationshipResolverPort,
      base: [{ subjectId: aliceId, relation: "owner", resourceId: doc, depth: 3 }],
      variants: [
        ["subjectId", [{ subjectId: bobId, relation: "owner", resourceId: doc, depth: 3 }]],
        ["relation", [{ subjectId: aliceId, relation: "editor", resourceId: doc, depth: 3 }]],
        ["resourceId", [{ subjectId: aliceId, relation: "owner", resourceId: other, depth: 3 }]],
        ["depth", [{ subjectId: aliceId, relation: "owner", resourceId: doc, depth: 1 }]],
        ["depth absent", [{ subjectId: aliceId, relation: "owner", resourceId: doc, depth: undefined }]],
      ],
    },
    CustomPredicate: {
      description: customPredicatePort,
      base: ["isOwner", rich(["a", "b"]), { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }],
      variants: [
        ["name", ["isEditor", rich(["a", "b"]), { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }]],
        ["subject.id", ["isOwner", makeSubject({ id: "bob", roles: ["a", "b"], permissions: ["p:read"], attributes: { dept: "eng", n: 1 } }), { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }]],
        ["subject.roles", ["isOwner", rich(["a"]), { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }]],
        ["subject.permissions", ["isOwner", makeSubject({ id: "alice", roles: ["a", "b"], permissions: [], attributes: { dept: "eng", n: 1 } }), { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }]],
        ["subject.attributes", ["isOwner", makeSubject({ id: "alice", roles: ["a", "b"], permissions: ["p:read"], attributes: { dept: "ops", n: 1 } }), { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }]],
        ["resource", ["isOwner", rich(["a", "b"]), { id: "doc-2", tags: ["x"] }, { strict: true, n: 1 }]],
        ["resource absent", ["isOwner", rich(["a", "b"]), undefined, { strict: true, n: 1 }]],
        ["params", ["isOwner", rich(["a", "b"]), { id: "doc-1", tags: ["x"] }, { strict: false, n: 1 }]],
      ],
    },
    SignatureHistory: {
      description: signatureHistoryPort,
      base: [{ subjectId: aliceId, resourceId: doc, meaning: "approved", signerRole: "manager" }],
      variants: [
        ["subjectId", [{ subjectId: bobId, resourceId: doc, meaning: "approved", signerRole: "manager" }]],
        ["resourceId", [{ subjectId: aliceId, resourceId: other, meaning: "approved", signerRole: "manager" }]],
        [
          "resourceId absent",
          [{ subjectId: aliceId, resourceId: undefined, meaning: "approved", signerRole: "manager" }],
        ],
        ["meaning", [{ subjectId: aliceId, resourceId: doc, meaning: "reviewed", signerRole: "manager" }]],
        ["meaning absent", [{ subjectId: aliceId, resourceId: doc, signerRole: "manager" }]],
        ["signerRole", [{ subjectId: aliceId, resourceId: doc, meaning: "approved", signerRole: "director" }]],
        ["signerRole absent", [{ subjectId: aliceId, resourceId: doc, meaning: "approved" }]],
      ],
    },
  };

  const check = <Args extends ReadonlyArray<unknown>>(law: Law<Args>) => {
    for (const [field, args] of law.variants) {
      assert.notStrictEqual(
        keyText(law.description.key(law.base)),
        keyText(law.description.key(args)),
        `a request differing only in ${field} must key differently`,
      );
    }
  };

  it("holds for every port in the registry", () => {
    check(LAWS.AttributeResolver);
    check(LAWS.DecisionHistory);
    check(LAWS.RelationshipResolver);
    check(LAWS.CustomPredicate);
    check(LAWS.SignatureHistory);
  });

  it("a custom predicate's params tell apart what JSON merged: undefined and null, a Date and its ISO string", () => {
    const ask = (params: unknown) => keyText(customPredicatePort.key(["isOwner", alice, undefined, params]));
    assert.notStrictEqual(ask(undefined), ask(null));
    assert.notStrictEqual(ask(new Date(0)), ask("1970-01-01T00:00:00.000Z"));
  });

  // The four other ports take only strings, branded ids and a number, so no
  // request outside the key's domain can be built from their types; only
  // CustomPredicate's params and resource can carry one.
  it("a custom-predicate request carrying a value outside the key's domain is refused, not thrown", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    assert.isTrue(Result.isFailure(customPredicatePort.key(["isOwner", alice, circular, undefined])));
    assert.isTrue(Result.isFailure(customPredicatePort.key(["isOwner", alice, undefined, () => true])));
  });
});

/**
 * Every argument position of every port refuses a request too large to key,
 * and a double asked one fails with the port's typed error rather than a
 * default answer (a default under `not(...)` grants). `POSITIONS` is a mapped
 * type over `PortName`, so a port added to the registry without its positions
 * is a compile error. A value too large for a request is built by writing a
 * string of `PORT_KEY_BOUND` code units into an untyped copy of the arguments,
 * so no argument type is widened and no cast is written.
 */
describe("every registered port refuses a request too large to key", () => {
  interface Positions<Args extends ReadonlyArray<unknown>> {
    readonly description: { readonly key: (args: Args) => Result.Result<string, KeyRefusal> };
    readonly base: Args;
    readonly positions: ReadonlyArray<ReadonlyArray<string | number>>;
  }
  const huge = "x".repeat(PORT_KEY_BOUND);
  const bob = makeSubjectId("bob");
  const rich = makeSubject({ id: "alice", roles: ["a", "b"], permissions: ["p:read"], attributes: { dept: "eng" } });

  const withHuge = <Args extends ReadonlyArray<unknown>>(
    base: Args,
    at: ReadonlyArray<string | number>,
  ): Args => {
    const copy: Args = JSON.parse(JSON.stringify(base));
    let node: unknown = copy;
    for (const key of at.slice(0, -1)) node = Predicate.isObjectOrArray(node) ? Reflect.get(node, key) : undefined;
    const last = at[at.length - 1];
    const written = last !== undefined && Predicate.isObjectOrArray(node) && Reflect.set(node, last, huge);
    if (!written) return assert.fail(`no value at ${at.join(".")} to replace`);
    return copy;
  };

  const POSITIONS: { readonly [K in PortName]: Positions<ArgsOf<PortTypes[K]>> } = {
    AttributeResolver: {
      description: attributeResolverPort,
      base: [aliceId, "level"],
      positions: [[0], [1]],
    },
    DecisionHistory: {
      description: decisionHistoryPort,
      base: [{ subjectId: aliceId, event: "approved", resourceId: doc }],
      positions: [[0, "subjectId"], [0, "event"], [0, "resourceId"]],
    },
    RelationshipResolver: {
      description: relationshipResolverPort,
      base: [{ subjectId: bob, relation: "owner", resourceId: doc, depth: 3 }],
      positions: [[0, "subjectId"], [0, "relation"], [0, "resourceId"], [0, "depth"]],
    },
    CustomPredicate: {
      description: customPredicatePort,
      base: ["isOwner", rich, { id: "doc-1", tags: ["x"] }, { strict: true, n: 1 }],
      positions: [[0], [1, "id"], [1, "roles"], [1, "permissions"], [1, "attributes"], [2], [3]],
    },
    SignatureHistory: {
      description: signatureHistoryPort,
      base: [{ subjectId: aliceId, resourceId: doc, meaning: "approved", signerRole: "manager" }],
      positions: [[0, "subjectId"], [0, "resourceId"], [0, "meaning"], [0, "signerRole"]],
    },
  };

  const check = <Args extends ReadonlyArray<unknown>>(name: string, p: Positions<Args>) => {
    assert.isAbove(p.positions.length, 0, `${name} lists no argument position`);
    for (const at of p.positions) {
      const refused = p.description.key(withHuge(p.base, at));
      const where = `${name} at ${at.join(".")}`;
      if (Result.isSuccess(refused)) return assert.fail(`${where} was keyed`);
      assert.strictEqual(refused.failure._tag, "TooLarge", where);
      if (refused.failure._tag === "TooLarge") assert.strictEqual(refused.failure.limit, PORT_KEY_BOUND, where);
    }
  };

  it("every argument position of every registered port refuses a value too large to key", () => {
    check("AttributeResolver", POSITIONS.AttributeResolver);
    check("DecisionHistory", POSITIONS.DecisionHistory);
    check("RelationshipResolver", POSITIONS.RelationshipResolver);
    check("CustomPredicate", POSITIONS.CustomPredicate);
    check("SignatureHistory", POSITIONS.SignatureHistory);
  });

  const doubleFails: CaseVisitor = (c) => {
    const d = c.description;
    const at = POSITIONS[d.port].positions.at(0);
    it.effect(`a tabled or scripted double fails a request too large to key with the port's typed error (${d.port})`, () =>
      Effect.gen(function* () {
        if (at === undefined) return assert.fail(`${d.port} lists no argument position`);
        const request = withHuge(c.args, at);
        const refused = d.key(request);
        if (Result.isSuccess(refused)) return assert.fail(`${d.port} keyed an over-bound request`);
        const sentence = describeKeyRefusal(refused.failure);
        assert.include(sentence, "too large to key within 262144 code units");

        const double = scriptedPort(d, replyTable(d, [[c.args, PortReply.answer(c.answer)]]));
        const error = yield* Effect.flip(
          Effect.flatMap(d.service, (shape) => d.invoke(shape)(...request)).pipe(Effect.provide(double.layer)),
        );
        assert.deepStrictEqual(error, d.failure(request, sentence));
        // The sentence is the error's `cause`, or its `reason` for the custom predicate's.
        const texts = Predicate.isObject(error) ? [Reflect.get(error, "cause"), Reflect.get(error, "reason")] : [];
        assert.isTrue(texts.some((text) => Predicate.isString(text) && text.includes(sentence)));
      }));
  };
  for (const run of Record.values(RUN)) run(doubleFails);
});

describe("customPredicatePort's failure reason", () => {
  const reasonFor = (cause: unknown) =>
    customPredicatePort.failure(["isOwner", alice, undefined, undefined], cause).reason;

  it("is a string as given, an Error's message, or anything else's String rendering", () => {
    assert.strictEqual(reasonFor("down"), "down");
    assert.strictEqual(reasonFor(new Error("slow")), "slow");
    assert.strictEqual(reasonFor(42), "42");
  });

  it("is the placeholder for a cause whose toString and message cannot be read, never a throw", () => {
    for (const thrown of [hostile, hostileError]) {
      assert.strictEqual(reasonFor(thrown), "a value that could not be described");
    }
  });

  it("a defect is rendered with Cause.pretty and names the same predicate", () => {
    const args: [string, typeof alice, undefined, undefined] = ["isOwner", alice, undefined, undefined];
    const cause = Cause.die(new Error("boom"));
    const defect = customPredicatePort.defect(args, cause);
    assert.strictEqual(defect.reason, Cause.pretty(cause));
    assert.strictEqual(defect.name, customPredicatePort.failure(args, new Error("boom")).name);
  });

  it("a defect whose value cannot be rendered by Cause.pretty is the placeholder, under the same predicate", () => {
    const args: [string, typeof alice, undefined, undefined] = ["isOwner", alice, undefined, undefined];
    for (const thrown of [hostile, hostileError]) {
      const defect = customPredicatePort.defect(args, Cause.die(thrown));
      assert.strictEqual(defect.reason, "a value that could not be described");
      assert.strictEqual(defect.name, "isOwner");
    }
  });
});
