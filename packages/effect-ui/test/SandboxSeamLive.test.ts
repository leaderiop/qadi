/**
 * What the live sandbox seam answers at its edges (ADR-QD-248, BEH-QD-1033, BEH-QD-1034): why a key was not minted, what a
 * closed seam refuses, when a held question is asked again, what the host's own answers are kept for, and which seam a
 * registry's registration leaves behind.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  AttributeResolver,
  EvaluationServicesNone,
  GatePolicy,
  PortReply,
  SubjectKey,
  definePolicies,
  attributeResolverPort,
  gateKeyOf,
  gte,
  hasAttribute,
  hasRole,
  makeGateRegistry,
  makeSubject,
  scriptedPort,
} from "@qadi/core";
import type { SeededDecision } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Supervisor from "effect/Supervisor";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component } from "effect/ui";
import type { Query } from "effect/ui";
import { TestHost, TestQuery } from "effect/ui/testing";
import { vi } from "vitest";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { QadiDecision } from "../src/DecisionQuery.ts";
import type { DecisionArgs } from "../src/DecisionQuery.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import type { DecisionAsk, DecisionEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { SandboxKeyUnavailable, SandboxOverrides } from "../src/SandboxSeam.ts";
import { sandboxSeamLayer, sandboxSeamOf } from "../src/SandboxSeamLive.ts";
import { currentSubjectState, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { catalog, stateOf } from "./fixtures/Policies.ts";

const carol = makeSubject({ id: "carol", roles: ["editor"] });
const dave = makeSubject({ id: "dave" });

/** A local evaluation that records the key of each entry the host's own evaluation is asked. */
const counting = (asked: Array<string>): DecisionEvaluation<Scope.Scope> =>
  Effect.map(localEvaluation(EvaluationServicesNone), (evaluate) => (ask) => {
    asked.push(ask.state.key);
    return evaluate(ask);
  });

/** The binding's layer over a local evaluation, for a page whose real subject is `state`, with `extra` beneath it. */
const hostOver = (
  state: SubjectState,
  gates: ReturnType<typeof makeGateRegistry>,
  asked: Array<string> = [],
  extra: Layer.Layer<never> = Layer.empty,
  policies: typeof catalog | typeof gatedCatalog = catalog,
) =>
  decisionLayer(policies, { role: "client", evaluate: counting(asked), gates }).pipe(
    Layer.provideMerge(extra),
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

const seamOf = (gates: ReturnType<typeof makeGateRegistry>) =>
  Effect.sync(() => {
    const seam = sandboxSeamOf(gates);
    if (seam === undefined) throw new Error("no sandbox seam is registered for the registry");
    return seam;
  });

/** The typed refusal an effect failed with, or `undefined`. */
const refusalOf = <E, A>(exit: Exit.Exit<A, E>): E | undefined =>
  Exit.isFailure(exit) ? Option.getOrUndefined(Cause.findErrorOption(exit.cause)) : undefined;

const gatedCatalog = definePolicies({ gated: hasAttribute("clearance", gte(1)) });
const gatedKey = Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: gatedCatalog.ref("gated") }), undefined));
const gatedPage = Component.define({ name: "LiveGatedPage", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Can(h, {
      props: { policy: gatedCatalog.ref("gated") },
      view: ({ render }) =>
        h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "…" }) ?? ""),
    }),
});
/** An attribute resolver that counts its reads and answers 5 at once, until `hold` says a read waits for `gate`. */
const resolver = (reads: { count: number }, hold: (count: number) => Deferred.Deferred<void> | undefined = () => undefined) =>
  Layer.succeed(AttributeResolver, {
    resolve: () =>
      Effect.suspend(() => {
        reads.count += 1;
        const gate = hold(reads.count);
        return gate === undefined ? Effect.succeed(5) : Deferred.await(gate).pipe(Effect.as(5));
      }),
  });

const askAgain = Effect.gen(function* () {
  yield* TestHost.settle;
  yield* TestClock.adjust("20 millis");
  yield* TestHost.settle;
});

describe("why a sandbox key is not minted", () => {
  it.effect("a key the HMAC refuses to sign with is KeyNotMinted, and a subject past the key's bound is SubjectRefused", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const seen = yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        const sign = vi.spyOn(globalThis.crypto.subtle, "sign").mockRejectedValue(new DOMException("the key cannot sign", "InvalidAccessError"));
        const unsigned = yield* Effect.exit(seam.enter({ layer: EvaluationServicesNone, subject: carol })).pipe(
          Effect.ensuring(Effect.sync(() => sign.mockRestore())),
        );
        // The wire carries it, and the key's walk refuses it: 140000 entries are past the 262144-unit bound a key is held to.
        const crowded = Object.fromEntries(Array.from({ length: 140000 }, (_, index) => [`k${index}`, 1]));
        const past = makeSubject({ id: "erin", attributes: { crowded } });
        const refused = yield* Effect.exit(seam.enter({ layer: EvaluationServicesNone, subject: past }));
        return { unsigned: refusalOf(unsigned), refused: refusalOf(refused), active: seam.active() };
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates)));
      assert.instanceOf(seen.unsigned, SandboxKeyUnavailable);
      assert.strictEqual(seen.unsigned?.reason, "KeyNotMinted");
      assert.instanceOf(seen.refused, SandboxKeyUnavailable);
      assert.strictEqual(seen.refused?.reason, "SubjectRefused");
      assert.isFalse(seen.active);
    }),
  );
});

describe("a seam whose layer has closed", () => {
  it.effect("refuses an enter before it asks for any key bytes or looks at the subject", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const requested = { count: 0 };
      const base = SecureRandom.make((size) => new Uint8Array(size).fill(7));
      const counted = {
        ...base,
        randomBytes: (size: number) => Effect.sync(() => void (requested.count += 1)).pipe(Effect.andThen(base.randomBytes(size))),
      };
      const outer = Layer.mergeAll(
        AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] }),
        TestHost.layer(),
        Layer.succeed(SecureRandom.SecureRandom, counted),
      );
      const layerScope = yield* Scope.make();
      yield* Layer.buildWithScope(
        decisionLayer(catalog, { role: "client", evaluate: counting([]), gates }).pipe(Layer.provide(outer)),
        layerScope,
      );
      const seam = yield* seamOf(gates);
      yield* Scope.close(layerScope, Exit.void);
      // An unencodable subject is refused for the seam being closed, not for what it holds.
      const unencodable = makeSubject({ id: "erin", attributes: { reach: () => 1 } });
      const exit = yield* Effect.exit(seam.enter({ layer: EvaluationServicesNone, subject: unencodable }));
      assert.strictEqual(refusalOf(exit)?.reason, "NoBinding");
      assert.strictEqual(requested.count, 0);
    }).pipe(Effect.scoped),
  );
});

describe("which seam a registry's registration leaves behind", () => {
  it.effect("a second layer over the registry replaces the first's seam, and the first closing leaves the second's", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const outer = Layer.mergeAll(AtomRegistry.layer, TestHost.layer());
      const first = yield* Scope.make();
      const second = yield* Scope.make();
      const build = (scope: Scope.Closeable) => Layer.buildWithScope(sandboxSeamLayer(gates).pipe(Layer.provide(outer)), scope);
      yield* build(first);
      const firstSeam = sandboxSeamOf(gates);
      yield* build(second);
      const secondSeam = sandboxSeamOf(gates);
      assert.isDefined(firstSeam);
      assert.isDefined(secondSeam);
      assert.notStrictEqual(secondSeam, firstSeam);
      yield* Scope.close(first, Exit.void);
      assert.strictEqual(sandboxSeamOf(gates), secondSeam);
      yield* Scope.close(second, Exit.void);
      assert.isUndefined(sandboxSeamOf(gates));
    }),
  );
});

describe("a question held under the sandbox is asked again only once it holds an answer", () => {
  it.effect("an unanswered first ask is left alone", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const reads = { count: 0 };
      const never = Deferred.makeUnsafe<void>();
      yield* Effect.gen(function* () {
        yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, resolver(reads, () => never)), subject: carol });
        yield* TestHost.settle;
        assert.strictEqual(reads.count, 1);
        seam.reask(gatedKey);
        seam.reask(gatedKey);
        yield* askAgain;
        assert.strictEqual(reads.count, 1);
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates, [], Layer.empty, gatedCatalog)));
    }),
  );

  it.effect("a re-check still running is left alone, and a settled one is asked again", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const reads = { count: 0 };
      const second = Deferred.makeUnsafe<void>();
      yield* Effect.gen(function* () {
        yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({
          layer: Layer.merge(EvaluationServicesNone, resolver(reads, (count) => (count === 2 ? second : undefined))),
          subject: carol,
        });
        yield* TestHost.settle;
        assert.strictEqual(reads.count, 1);
        seam.reask(gatedKey);
        yield* askAgain;
        assert.strictEqual(reads.count, 2);
        // The second ask is held: the entry is being re-checked, and a further re-ask would restart it.
        seam.reask(gatedKey);
        seam.reask(gatedKey);
        yield* askAgain;
        assert.strictEqual(reads.count, 2);
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates, [], Layer.empty, gatedCatalog)));
    }),
  );

  it.effect("a failed answer being re-checked is left alone as well, and the failure is asked again once it settles", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      // The first read fails, the second is held for an hour, and every later one answers.
      const turn = { count: 0 };
      const flaky = scriptedPort(attributeResolverPort, () => {
        turn.count += 1;
        return turn.count === 1
          ? PortReply.fail("down")
          : turn.count === 2
            ? PortReply.after(Duration.hours(1), PortReply.answer(5))
            : PortReply.answer(5);
      });
      yield* Effect.gen(function* () {
        yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, flaky.layer), subject: carol });
        yield* TestHost.settle;
        assert.strictEqual(flaky.calls.length, 1);
        // A failure is an answer: the re-ask lands, and the failure is then being re-checked.
        seam.reask(gatedKey);
        yield* askAgain;
        assert.strictEqual(flaky.calls.length, 2);
        seam.reask(gatedKey);
        seam.reask(gatedKey);
        yield* askAgain;
        assert.strictEqual(flaky.calls.length, 2);
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates, [], Layer.empty, gatedCatalog)));
    }),
  );

  it.effect("only the entries decided under the override now set are asked again, never one an earlier override decided", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const reads = { count: 0 };
      const layer = Layer.merge(EvaluationServicesNone, resolver(reads));
      const started = { count: 0 };
      const counter: Supervisor.Supervisor = {
        onStart: () => void (started.count += 1),
        onEnd: () => {},
        onBlock: () => {},
        onUnblock: () => {},
      };
      yield* Effect.gen(function* () {
        yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        /** How many fibers asking again once starts, and how many reads it ends in. */
        const reaskOnce = Effect.gen(function* () {
          const readsBefore = reads.count;
          const before = started.count;
          seam.reask(gatedKey);
          const forked = started.count - before;
          yield* askAgain;
          return { forked, reads: reads.count - readsBefore };
        });
        yield* seam.enter({ layer, subject: carol });
        yield* TestHost.settle;
        const one = yield* reaskOnce;
        yield* seam.enter({ layer, subject: carol });
        yield* TestHost.settle;
        const two = yield* reaskOnce;
        assert.isAbove(one.forked, 0);
        assert.deepStrictEqual(two, one, "the second override asks one entry again, as the first did");
        assert.strictEqual(one.reads, 1);
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates, [], Layer.empty, gatedCatalog)), Effect.withSupervisor(counter));
    }),
  );
});

describe("the page's real subject being cleared", () => {
  it.effect("ends the override, as a change to another subject does", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      yield* Effect.gen(function* () {
        const registry = yield* AtomRegistry.AtomRegistry;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        assert.isTrue(seam.active());
        const [subject] = subjectInitialValue(real);
        if (!Atom.isWritable(subject)) return yield* Effect.die("the subject atom is writable");
        registry.set(subject, undefined);
        assert.isFalse(seam.active());
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates)));
    }),
  );
});

describe("asking again about a key nothing asked", () => {
  it.effect("starts no fiber, so nothing dies in the background", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const died = { count: 0 };
      const watcher: Supervisor.Supervisor = {
        onStart: () => {},
        onEnd: (fiber) => {
          const exit = fiber.pollUnsafe();
          if (exit !== undefined && Exit.isFailure(exit) && Cause.hasDies(exit.cause)) died.count += 1;
        },
        onBlock: () => {},
        onUnblock: () => {},
      };
      yield* Effect.gen(function* () {
        yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, resolver({ count: 0 })), subject: carol });
        yield* TestHost.settle;
        seam.reask("a key nothing asked");
        yield* askAgain;
        assert.strictEqual(died.count, 0);
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates, [], Layer.empty, gatedCatalog)), Effect.withSupervisor(watcher));
    }),
  );
});

describe("the entries the host answered, kept for the sandbox", () => {
  /** The seam's own override service over a registry of its own, and a query context to ask entries through. */
  const direct = (gates: ReturnType<typeof makeGateRegistry>, asked: Array<string> = []) =>
    Layer.unwrap(
      Effect.map(stateOf(dave), (real) =>
        Layer.mergeAll(
          decisionLayer(catalog, { role: "client", evaluate: counting(asked), gates: makeGateRegistry() }),
          TestQuery.layer(),
          sandboxSeamLayer(gates),
        ).pipe(
          Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] })),
          Layer.provideMerge(TestHost.layer()),
        ),
      ),
    );

  /** What the host's own evaluation answers for `subject`, and the context an entry is asked through. */
  const answers = Effect.gen(function* () {
    const evaluate = yield* localEvaluation(EvaluationServicesNone);
    const answerFor = (subject: typeof carol, args: DecisionArgs): Effect.Effect<SeededDecision> =>
      Effect.gen(function* () {
        const state = yield* stateOf(subject);
        const ask: DecisionAsk = { args, policy: hasRole("editor"), state, includeTrace: false };
        return yield* evaluate(ask).pipe(Effect.orDie);
      });
    const context = yield* Effect.context<Query.Cache | QadiDecision>();
    const overrides = Option.getOrThrow(yield* Effect.serviceOption(SandboxOverrides));
    return { answerFor, context, overrides };
  });

  const argsFor = (subject: string, name: "readDoc" | "adminOnly"): DecisionArgs => ({
    subject: Schema.decodeSync(SubjectKey)(`${subject}#${"A".repeat(43)}`),
    policy: catalog.ref(name),
  });

  it.effect("answers what the host last answered for the args of the subject it answered, and nothing else", () =>
    Effect.gen(function* () {
      const { answerFor, context, overrides } = yield* answers;
      const real = argsFor("real", "readDoc");
      const other = argsFor("real", "adminOnly");
      const stranger = argsFor("stranger", "readDoc");
      const first = yield* answerFor(carol, real);
      const second = yield* answerFor(dave, other);
      overrides.remember(real, context, first);
      assert.strictEqual(overrides.hostAnswer(real), first);
      // A question of the same subject that the host never answered has no answer, and is not an error.
      assert.isUndefined(overrides.hostAnswer(other));
      overrides.remember(other, context, second);
      assert.strictEqual(overrides.hostAnswer(real), first, "a second entry of the same subject keeps the first");
      assert.strictEqual(overrides.hostAnswer(other), second);
      assert.isUndefined(overrides.hostAnswer(stranger));
    }).pipe(Effect.scoped, Effect.provide(direct(makeGateRegistry()))),
  );

  it.effect("forgets everything it kept for a subject once the host answers for another", () =>
    Effect.gen(function* () {
      const { answerFor, context, overrides } = yield* answers;
      const before = argsFor("before", "readDoc");
      const after = argsFor("after", "readDoc");
      const later = argsFor("after", "adminOnly");
      overrides.remember(before, context, yield* answerFor(carol, before));
      overrides.remember(after, context, yield* answerFor(dave, after));
      assert.isUndefined(overrides.hostAnswer(before), "the earlier subject's answer is not the later subject's");
      overrides.remember(before, context, yield* answerFor(carol, before));
      overrides.remember(later, context, yield* answerFor(dave, later));
      assert.isUndefined(overrides.hostAnswer(after), "a subject that came and went leaves no entry behind");
      assert.isDefined(overrides.hostAnswer(later));
      assert.isUndefined(overrides.hostAnswer(before));
    }).pipe(Effect.scoped, Effect.provide(direct(makeGateRegistry()))),
  );

  const trackedGates = makeGateRegistry();
  it.effect("a question tracked after its override ended is not asked again, and asking about it throws nothing", () =>
    Effect.gen(function* () {
      const { context, overrides } = yield* answers;
      const seam = yield* seamOf(trackedGates);
      const args = argsFor("tracked", "readDoc");
      // A fetch already running when its override ended may still tell the seam it decided under it.
      overrides.track(args, context);
      assert.isFalse(seam.active());
      seam.reask(Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: args.policy }), undefined)));
      seam.reask("a key nothing asked");
    }).pipe(Effect.scoped, Effect.provide(direct(trackedGates))),
  );

  const keptGates = makeGateRegistry();
  const keptAsked: Array<string> = [];
  it.effect("an entry the cache holds is kept for the sandbox, and one it does not hold is not asked for", () =>
    Effect.gen(function* () {
      const { answerFor, context, overrides } = yield* answers;
      const seam = yield* seamOf(keptGates);
      const state = yield* currentSubjectState;
      const subject = state === undefined ? yield* Effect.die("no subject") : state.key;
      const held: DecisionArgs = { subject, policy: catalog.ref("readDoc") };
      const dropped: DecisionArgs = { subject, policy: catalog.ref("adminOnly") };
      // One entry has been fetched into the cache, as the host's own evaluation would have; the other has not.
      yield* QadiDecision.get(held).pipe(Effect.ignore);
      const fetched = (yield* TestQuery.fetches).length;
      overrides.remember(held, context, yield* answerFor(carol, held));
      overrides.remember(dropped, context, yield* answerFor(carol, dropped));
      yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
      yield* askAgain;
      assert.strictEqual((yield* TestQuery.fetches).length, fetched, "keeping one entry fetches nothing, and the dropped one is not asked for");
    }).pipe(Effect.scoped, Effect.provide(direct(keptGates, keptAsked))),
  );
});
