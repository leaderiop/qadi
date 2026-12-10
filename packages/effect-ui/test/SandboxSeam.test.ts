/**
 * The decision layer's sandbox seam end to end (ADR-QD-248, BEH-QD-1033): `sandboxSeamOf(gates)` enters an
 * override, every gate renders the sealed local verdict, the decisions route is asked nothing, and leaving shows the
 * page as it was.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  AttributeResolver,
  DECISIONS_ROUTE_PATH,
  PortReply,
  EvaluationServicesNone,
  GatePolicy,
  definePolicies,
  gateKeyOf,
  gte,
  attributeResolverPort,
  hasAttribute,
  makeGateRegistry,
  makeSubject,
  scriptedPort,
} from "@qadi/core";
import type { GateRegistry } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Fiber from "effect/Fiber";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Supervisor from "effect/Supervisor";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as TestClock from "effect/testing/TestClock";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, UiSchema } from "effect/ui";
import { TestHost, TestQuery } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation, remoteEvaluation } from "../src/Evaluation.ts";
import type { DecisionEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { sandboxSeamOf } from "../src/SandboxReach.ts";
import { SandboxKeyUnavailable, SandboxOverrides } from "../src/SandboxSeam.ts";
import { build as liveBuild, sandboxSeamLayer } from "../src/SandboxSeamLive.ts";
import { SetSubject, currentSubjectState, realSubjectState, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { clientFor, serve } from "./fixtures/CountingRoute.ts";
import type { Handler } from "./fixtures/CountingRoute.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

/** A page placing one `Can` for `readDoc`, which says what it renders. */
const page = Component.define({ name: "SandboxPage", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Can(h, {
      props: { policy: catalog.ref("readDoc") },
      view: ({ render }) =>
        h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "…" }) ?? ""),
    }),
});

/** The binding's layer answering remotely, with `gates`, over a registry whose real subject is `state`. */
const remoteHost = (state: SubjectState, handler: Handler, sent: Array<string>, gates = makeGateRegistry()) =>
  Layer.mergeAll(
    decisionLayer(catalog, {
      role: "client",
      evaluate: remoteEvaluation({ url: `http://srv.test${DECISIONS_ROUTE_PATH}` }),
      gates,
    }),
    TestQuery.layer(),
  ).pipe(
    Layer.provideMerge(clientFor(handler, "bob-token", sent)),
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

/** Lets the remote batch's window pass and the page settle. */
const settleRemote = Effect.gen(function* () {
  yield* TestHost.settle;
  yield* TestClock.adjust("5 millis");
  yield* TestHost.settle;
});

describe("the decision layer's sandbox seam", () => {
  it.effect("a Can renders the override's sealed verdict, the decisions route is asked nothing, and leaving restores the page", () =>
    serve((handler) =>
      Effect.gen(function* () {
        const gates = makeGateRegistry();
        const state = yield* stateOf(bob);
        const sent: Array<string> = [];
        const seen = yield* Effect.gen(function* () {
          const root = yield* TestHost.mount(page, {});
          yield* settleRemote;
          const live = root.text();
          const requests = sent.length;
          const seam = sandboxSeamOf(gates);
          assert.isDefined(seam);
          yield* seam?.enter({ layer: EvaluationServicesNone, subject: alice }) ?? Effect.void;
          yield* settleRemote;
          const sandboxed = root.text();
          seam?.leave();
          yield* settleRemote;
          return { live, requests, sandboxed, left: root.text(), after: sent.length };
        }).pipe(Effect.scoped, Effect.provide(remoteHost(state, handler, sent, gates)));
        // The real subject, bob, holds no role: one request, and a denial. The sandbox's subject, alice, holds
        // editor: allowed with no further request. Leaving shows bob's denial again, asked of no one.
        assert.deepStrictEqual(seen, { live: "denied", requests: 1, sandboxed: "allowed", left: "denied", after: 1 });
      }),
    ),
  );
});

/** A subject that holds the editor role, and one that holds none: the sandbox's and the page's. */
const carol = makeSubject({ id: "carol", roles: ["editor"] });
const dave = makeSubject({ id: "dave" });

/** A local evaluation that records the key of each entry the host's own evaluation is asked. */
const counting = (asked: Array<string>): DecisionEvaluation<Scope.Scope> =>
  Effect.map(localEvaluation(EvaluationServicesNone), (evaluate) => (ask) => {
    asked.push(ask.state.key);
    return evaluate(ask);
  });

/**
 * The binding's layer over a local evaluation, and the registry, for a page whose real subject is `state`.
 *
 * `extra` is provided beneath the decision layer, so a service it provides is in the context the seam reads.
 */
const localHost = (
  state: SubjectState,
  gates: GateRegistry,
  asked: Array<string> = [],
  extra: Layer.Layer<never> = Layer.empty,
) =>
  decisionLayer(catalog, { role: "client", evaluate: counting(asked), gates }).pipe(
    Layer.provideMerge(extra),
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

/** The seam of `gates`, or a failed assertion. */
const seamOf = (gates: GateRegistry) =>
  Effect.sync(() => {
    const seam = sandboxSeamOf(gates);
    if (seam === undefined) throw new Error("no sandbox seam is registered for the registry");
    return seam;
  });

/** What a page's `Switched` message does: the session moves to another subject, as `SetSubject` writes it. */
const Moves = UiSchema.TaggedEnum({ Switched: {} });

/** A page placing one `Can` for `readDoc`, whose own message switches the session's subject to `next`. */
const switchingPage = (next: NonNullable<SubjectState>) =>
  Component.define({ name: "SwitchingPage", model: Schema.Number, message: Moves }).make({
    init: () => 0,
    update: { Switched: ($) => $.run(SetSubject.make(next)) },
    view: (h) =>
      Can(h, {
        props: { policy: catalog.ref("readDoc") },
        view: ({ render }) =>
          h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "…" }) ?? ""),
      }),
  });

describe("the sandbox key", () => {
  it.effect("is minted per activation: two entries of one subject differ, and neither is the real subject's key", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(carol);
      const keys = yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        const first = (yield* currentSubjectState)?.key;
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        const second = (yield* currentSubjectState)?.key;
        return { first, second };
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates)));
      assert.isDefined(keys.first);
      assert.isDefined(keys.second);
      assert.notStrictEqual(keys.first, keys.second);
      assert.notStrictEqual(keys.first, real.key);
      assert.notStrictEqual(keys.second, real.key);
    }),
  );

  it.effect("owns answers every key an enter minted in the layer's life, the active one and earlier ones, and no other key (WR-B-02)", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(carol);
      yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        assert.isFalse(seam.owns(real.key));
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        const first = (yield* currentSubjectState)?.key;
        assert.isDefined(first);
        assert.isTrue(seam.owns(first ?? ""));
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        const second = (yield* currentSubjectState)?.key;
        assert.notStrictEqual(first, second);
        assert.isTrue(seam.owns(first ?? ""), "an earlier key is still its own");
        assert.isTrue(seam.owns(second ?? ""));
        seam.leave();
        assert.isTrue(seam.owns(first ?? ""), "a key stays its own after the sandbox ends");
        assert.isTrue(seam.owns(second ?? ""));
        assert.isFalse(seam.owns(real.key));
        assert.isFalse(seam.owns("someone-else"));
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates)));
    }),
  );

  it.effect("a key that cannot be minted fails the entry with SandboxKeyUnavailable and sets no override", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      // One double dies where SecureRandom is meant not to, and one answers an empty key, which Mac refuses.
      const doubles = [
        SecureRandom.make(() => {
          throw new Error("no entropy");
        }),
        SecureRandom.make(() => new Uint8Array(0)),
      ];
      for (const double of doubles) {
        const seen = yield* Effect.gen(function* () {
          const seam = yield* seamOf(gates);
          const exit = yield* Effect.exit(seam.enter({ layer: EvaluationServicesNone, subject: carol }));
          return { exit, active: seam.active(), key: (yield* currentSubjectState)?.key };
        }).pipe(
          Effect.scoped,
          Effect.provide(localHost(real, gates, [], Layer.succeed(SecureRandom.SecureRandom, double))),
        );
        assert.isTrue(Exit.isFailure(seen.exit));
        const failure = Exit.isFailure(seen.exit) ? Option.getOrUndefined(Cause.findErrorOption(seen.exit.cause)) : undefined;
        assert.instanceOf(failure, SandboxKeyUnavailable);
        assert.strictEqual(failure?.reason, "KeyNotMinted");
        assert.isFalse(seen.active);
        assert.strictEqual(seen.key, real.key);
      }
    }),
  );
});

describe("a sandbox session never touches the session", () => {
  it.effect("SetSubject is never dispatched, the real subject state is the same object after, and the host asks nothing for the sandbox", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const asked: Array<string> = [];
      const dispatched: Array<string> = [];
      const recorded = SetSubject.toLayer((args) => Effect.sync(() => void dispatched.push(args.key)));
      const seen = yield* Effect.gen(function* () {
        const registry = yield* AtomRegistry.AtomRegistry;
        const root = yield* TestHost.mount(switchingPage(real), {});
        yield* TestHost.settle;
        const before = realSubjectState(registry);
        const asksBefore = asked.length;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        yield* TestHost.settle;
        const sandboxed = root.text();
        seam.leave();
        yield* TestHost.settle;
        return {
          sandboxed,
          left: root.text(),
          sameState: realSubjectState(registry) === before,
          asksDuring: asked.length - asksBefore,
        };
      }).pipe(Effect.scoped, Effect.provide(Layer.merge(localHost(real, gates, asked), recorded)));
      assert.deepStrictEqual(seen, { sandboxed: "allowed", left: "denied", sameState: true, asksDuring: 0 });
      assert.deepStrictEqual(dispatched, []);
    }),
  );
});

describe("every end of a sandbox restores the real subject", () => {
  it.effect("leave() restores the registry's real key, and the page reads its own verdict again with nothing asked", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const asked: Array<string> = [];
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(switchingPage(real), {});
        yield* TestHost.settle;
        const asksBefore = asked.length;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        yield* TestHost.settle;
        const during = (yield* currentSubjectState)?.key;
        seam.leave();
        yield* TestHost.settle;
        return {
          during,
          after: (yield* currentSubjectState)?.key,
          text: root.text(),
          active: seam.active(),
          asksSince: asked.slice(asksBefore),
        };
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates, asked)));
      assert.notStrictEqual(seen.during, real.key);
      assert.strictEqual(seen.after, real.key);
      assert.strictEqual(seen.text, "denied");
      assert.isFalse(seen.active);
      // The host's evaluation was asked nothing since: the sandbox's entry went to the override's own evaluator, and
      // the real entry was read again, not asked.
      assert.deepStrictEqual(seen.asksSince, []);
    }),
  );

  it.effect("a SetSubject of another subject ends the override, and the page shows the new real subject's verdict", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const next = yield* stateOf(bob);
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(switchingPage(next), {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        yield* TestHost.settle;
        const sandboxed = root.text();
        let ended = 0;
        const stop = seam.subscribe(() => {
          if (!seam.active()) ended += 1;
        });
        root.send(Moves.Switched());
        yield* TestHost.settle;
        stop();
        return { sandboxed, active: seam.active(), ended, key: (yield* currentSubjectState)?.key, text: root.text() };
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates)));
      assert.strictEqual(seen.sandboxed, "allowed");
      assert.isFalse(seen.active);
      assert.strictEqual(seen.ended, 1);
      assert.strictEqual(seen.key, next.key);
      assert.strictEqual(seen.text, "denied");
    }),
  );

  it.effect("the decision layer's scope closing ends the override and withdraws the seam", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const outer = Layer.mergeAll(
        AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] }),
        TestHost.layer(),
      );
      const context = yield* Layer.build(outer);
      const registry = Context.get(context, AtomRegistry.AtomRegistry);
      const layerScope = yield* Scope.make();
      yield* Layer.buildWithScope(
        decisionLayer(catalog, { role: "client", evaluate: counting([]), gates }).pipe(Layer.provide(outer)),
        layerScope,
      );
      const seam = yield* seamOf(gates);
      yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
      assert.isTrue(seam.active());
      const during = realSubjectState(registry);
      yield* Scope.close(layerScope, Exit.void);
      assert.isFalse(seam.active());
      assert.isUndefined(sandboxSeamOf(gates));
      assert.strictEqual(realSubjectState(registry), during);
      const effective = yield* currentSubjectState.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry));
      assert.strictEqual(effective?.key, real.key);
    }).pipe(Effect.scoped),
  );
});

describe("yourself", () => {
  it.effect("is the shared subject when it holds the full subject, and the stated reason when it does not", () =>
    Effect.gen(function* () {
      const full = yield* stateOf(carol);
      const keyOnly: NonNullable<SubjectState> = { key: full.key, subject: Option.none() };
      const readIn = (state: SubjectState) => {
        const gates = makeGateRegistry();
        return Effect.gen(function* () {
          const seam = yield* seamOf(gates);
          return seam.yourself();
        }).pipe(Effect.scoped, Effect.provide(localHost(state, gates)));
      };
      const whole = yield* readIn(full);
      assert.isTrue(Result.isSuccess(whole) && whole.success.id === carol.id);
      assert.deepStrictEqual(yield* readIn(keyOnly), Result.fail("KeyOnly"));
      assert.deepStrictEqual(yield* readIn(undefined), Result.fail("SubjectUnknown"));
    }),
  );
});

/** A catalog whose one policy reads an attribute the subject lacks, so every evaluation reaches the attribute port. */
const gatedCatalog = definePolicies({ gated: hasAttribute("clearance", gte(1)) });
const gatedPage = Component.define({ name: "GatedPage", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Can(h, {
      props: { policy: gatedCatalog.ref("gated") },
      view: ({ render }) =>
        h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "…" }) ?? ""),
    }),
});
const gatedKey = Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: gatedCatalog.ref("gated") }), undefined));

/** The layer an entry is handed: every attribute read is one more `reads`, and answers 5. */
const countingAttributes = (reads: { count: number }): Layer.Layer<AttributeResolver> =>
  Layer.succeed(AttributeResolver, { resolve: () => Effect.sync(() => ((reads.count += 1), 5)) });

const hostOver = (state: SubjectState, gates: GateRegistry, asked: Array<string> = []) =>
  decisionLayer(gatedCatalog, { role: "client", evaluate: counting(asked), gates }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

describe("a question asked again under the sandbox", () => {
  it.effect("is asked again once for the key that was asked, and never for a key nothing asked or an override that ended", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const reads = { count: 0 };
      const asked: Array<string> = [];
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, countingAttributes(reads)), subject: carol });
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "allowed");
        assert.strictEqual(reads.count, 1);

        seam.reask("a key nothing asked");
        yield* TestHost.settle;
        yield* TestClock.adjust("20 millis");
        yield* TestHost.settle;
        assert.strictEqual(reads.count, 1);

        seam.reask(gatedKey);
        yield* TestHost.settle;
        yield* TestClock.adjust("20 millis");
        yield* TestHost.settle;
        assert.strictEqual(reads.count, 2);
        assert.strictEqual(root.text(), "allowed");

        seam.leave();
        yield* TestHost.settle;
        const hostAsks = asked.length;
        seam.reask(gatedKey);
        yield* TestHost.settle;
        yield* TestClock.adjust("20 millis");
        yield* TestHost.settle;
        assert.strictEqual(reads.count, 2);
        assert.strictEqual(asked.length, hostAsks);
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates, asked)));
    }),
  );
});

describe("a question asked again under the sandbox, when it is held", () => {
  it.effect("a failed first answer is an answer: the re-ask lands, as it does in the React binding", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const down = scriptedPort(attributeResolverPort, () => PortReply.fail("down"));
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, down.layer), subject: carol });
        yield* TestHost.settle;
        assert.strictEqual(down.calls.length, 1);
        // The poll this replaced waited for a decision, and a failure is none: the hold never took effect.
        seam.reask(gatedKey);
        yield* TestHost.settle;
        yield* TestClock.adjust("20 millis");
        yield* TestHost.settle;
        assert.strictEqual(down.calls.length, 2);
        assert.strictEqual(root.text(), "denied");
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates)));
    }),
  );

  it.effect("waits in the override's scope: a leave interrupts every fiber a re-ask forked, and a question never answered leaves none", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const live = new Set<Fiber.Fiber<unknown, unknown>>();
      const tracker: Supervisor.Supervisor = {
        onStart: (fiber) => void live.add(fiber),
        onEnd: (fiber) => void live.delete(fiber),
        onBlock: () => {},
        onUnblock: () => {},
      };
      const never = Layer.succeed(AttributeResolver, { resolve: () => Effect.never });
      yield* Effect.gen(function* () {
        yield* TestHost.mount(gatedPage, {});
        yield* TestHost.settle;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, never), subject: carol });
        yield* TestHost.settle;
        const before = new Set(live);
        seam.reask(gatedKey);
        seam.reask(gatedKey);
        yield* TestHost.settle;
        const waiting = [...live].filter((fiber) => !before.has(fiber));
        assert.isAbove(waiting.length, 0, "the unanswered question holds a waiting fiber");
        seam.leave();
        yield* TestHost.settle;
        assert.deepStrictEqual(
          waiting.filter((fiber) => live.has(fiber)),
          [],
          "no fiber the re-ask forked outlives the override",
        );
      }).pipe(Effect.scoped, Effect.provide(hostOver(real, gates)), Effect.withSupervisor(tracker));
    }),
  );
});

describe("a sandbox that outlasts the query's idle time", () => {
  it.effect("asks the host nothing after the leave, whatever the sandbox's duration, and shows the page's own verdict at once", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const asked: Array<string> = [];
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(switchingPage(real), {});
        yield* TestHost.settle;
        const asksBefore = asked.length;
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        yield* TestHost.settle;
        const sandboxed = root.text();
        // Past the query's idle time (1 minute) and its refetch interval (5 minutes), with nothing but the sandbox's key asking.
        yield* TestClock.adjust("20 minutes");
        yield* TestHost.settle;
        const during = asked.length - asksBefore;
        seam.leave();
        yield* TestHost.settle;
        yield* TestClock.adjust("1 second");
        yield* TestHost.settle;
        return { asksBefore, sandboxed, during, left: root.text(), after: asked.length - asksBefore };
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates, asked)));
      assert.deepStrictEqual(seen, { asksBefore: 1, sandboxed: "allowed", during: 0, left: "denied", after: 0 });
    }),
  );
});

describe("a seam whose decision layer has closed", () => {
  /** The decision layer built in a scope of its own, over a registry whose real subject is `real`, with `extra` beneath it. */
  const closable = (real: NonNullable<SubjectState>, gates: GateRegistry, extra: Layer.Layer<never> = Layer.empty) =>
    Effect.gen(function* () {
      const outer = Layer.mergeAll(
        AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] }),
        TestHost.layer(),
        extra,
      );
      const context = yield* Layer.build(outer);
      const registry = Context.get(context, AtomRegistry.AtomRegistry);
      const layerScope = yield* Scope.make();
      yield* Layer.buildWithScope(
        decisionLayer(catalog, { role: "client", evaluate: counting([]), gates }).pipe(Layer.provide(outer)),
        layerScope,
      );
      return { registry, layerScope, seam: yield* seamOf(gates) };
    });

  it.effect("refuses an enter, with a typed refusal, and sets nothing", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const { registry, layerScope, seam } = yield* closable(real, gates);
      yield* Scope.close(layerScope, Exit.void);
      const exit = yield* Effect.exit(seam.enter({ layer: EvaluationServicesNone, subject: carol }));
      const failure = Exit.isFailure(exit) ? Option.getOrUndefined(Cause.findErrorOption(exit.cause)) : undefined;
      assert.instanceOf(failure, SandboxKeyUnavailable);
      assert.strictEqual(failure?.reason, "NoBinding");
      assert.isFalse(seam.active());
      const effective = yield* currentSubjectState.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry));
      assert.strictEqual(effective?.key, real.key);
    }).pipe(Effect.scoped),
  );

  it.effect("discards an enter whose key was still being minted when the layer closed, and builds nothing for it", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const gate = yield* Deferred.make<void>();
      const base = SecureRandom.make((size) => new Uint8Array(size).fill(7));
      const slow = { ...base, randomBytes: (size: number) => Deferred.await(gate).pipe(Effect.andThen(base.randomBytes(size))) };
      const built = { count: 0 };
      const counted = Layer.effectDiscard(Effect.sync(() => void (built.count += 1)));
      const { registry, layerScope, seam } = yield* closable(real, gates, Layer.succeed(SecureRandom.SecureRandom, slow));
      const entering = yield* Effect.forkChild(
        Effect.exit(seam.enter({ layer: Layer.merge(EvaluationServicesNone, counted), subject: carol })),
      );
      yield* Effect.yieldNow;
      yield* Scope.close(layerScope, Exit.void);
      yield* Deferred.succeed(gate, undefined);
      const exit = yield* Fiber.join(entering);
      const failure = Exit.isFailure(exit) ? Option.getOrUndefined(Cause.findErrorOption(exit.cause)) : undefined;
      assert.strictEqual(failure?.reason, "NoBinding");
      assert.isFalse(seam.active());
      assert.strictEqual(built.count, 0);
      const effective = yield* currentSubjectState.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry));
      assert.strictEqual(effective?.key, real.key);
    }).pipe(Effect.scoped),
  );

  it.effect("an enter that ends before the swap closes the scope its evaluator layer was built in", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const gate = yield* Deferred.make<void>();
      const closed = { count: 0 };
      // Built in the scope the enter made: it registers its finalizer, then holds the build open until released.
      const reached = yield* Deferred.make<void>();
      const holding = Layer.effectDiscard(
        Effect.addFinalizer(() => Effect.sync(() => void (closed.count += 1))).pipe(
          Effect.andThen(Deferred.succeed(reached, undefined)),
          Effect.andThen(Deferred.await(gate)),
        ),
      );
      const { layerScope, seam } = yield* closable(real, gates);
      const entering = yield* Effect.forkChild(
        Effect.exit(seam.enter({ layer: Layer.merge(EvaluationServicesNone, holding), subject: carol })),
      );
      yield* Deferred.await(reached);
      yield* Scope.close(layerScope, Exit.void);
      assert.strictEqual(closed.count, 0);
      yield* Deferred.succeed(gate, undefined);
      yield* Fiber.join(entering);
      assert.strictEqual(closed.count, 1);
      assert.isFalse(seam.active());
    }).pipe(Effect.scoped),
  );
});

describe("what ends an override, and who is told", () => {
  /** An entry layer whose scope holds a finalizer that finishes a second later, counted once it has. */
  const slowToClose = (closed: { count: number }): Layer.Layer<never> =>
    Layer.effectDiscard(
      Effect.addFinalizer(() => Effect.sleep("1 second").pipe(Effect.andThen(Effect.sync(() => void (closed.count += 1))))),
    );

  it.effect("closes the scope of an override a leave or another entry replaced, even when a finalizer takes time", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const closed = { count: 0 };
      yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, slowToClose(closed)), subject: carol });
        seam.leave();
        yield* TestClock.adjust("2 seconds");
        assert.strictEqual(closed.count, 1);

        yield* seam.enter({ layer: Layer.merge(EvaluationServicesNone, slowToClose(closed)), subject: carol });
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        yield* TestClock.adjust("2 seconds");
        assert.strictEqual(closed.count, 2);
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates)));
    }),
  );

  it.effect("tells a listener of each change of the override and no one when there was none, and a listener removed hears nothing", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        let heard = 0;
        const off = seam.subscribe(() => {
          heard += 1;
        });
        seam.leave();
        assert.strictEqual(heard, 0);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        assert.strictEqual(heard, 1);
        off();
        seam.leave();
        assert.strictEqual(heard, 1);
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates)));
    }),
  );

  it.effect("a change of the real subject tells no one while no sandbox is set, and a new object under the same key ends nothing", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const again = yield* stateOf(dave);
      const other = yield* stateOf(bob);
      yield* Effect.gen(function* () {
        const switchTo = (state: NonNullable<SubjectState>) =>
          Effect.gen(function* () {
            const root = yield* TestHost.mount(switchingPage(state), {});
            yield* TestHost.settle;
            root.send(Moves.Switched());
            yield* TestHost.settle;
          });
        const seam = yield* seamOf(gates);
        let heard = 0;
        seam.subscribe(() => {
          heard += 1;
        });
        yield* switchTo(other);
        assert.strictEqual(heard, 0);
        yield* switchTo(real);

        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        assert.strictEqual(heard, 1);
        yield* switchTo(again);
        assert.strictEqual(heard, 1);
        assert.isTrue(seam.active());
        yield* switchTo(other);
        assert.strictEqual(heard, 2);
        assert.isFalse(seam.active());
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates)));
    }),
  );

  it.effect("closing the decision layer tells no one when no override was set", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const outer = Layer.mergeAll(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] }), TestHost.layer());
      const layerScope = yield* Scope.make();
      yield* Layer.buildWithScope(
        decisionLayer(catalog, { role: "client", evaluate: counting([]), gates }).pipe(Layer.provide(outer)),
        layerScope,
      );
      const seam = yield* seamOf(gates);
      let heard = 0;
      seam.subscribe(() => {
        heard += 1;
      });
      yield* Scope.close(layerScope, Exit.void);
      assert.strictEqual(heard, 0);
      assert.isUndefined(sandboxSeamOf(gates));
    }).pipe(Effect.scoped),
  );
});

describe("the key an entry is minted under", () => {
  it.effect("is made from the bytes of the SecureRandom the layer was given", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const constant = SecureRandom.make((size) => new Uint8Array(size).fill(7));
      const keys = yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        const first = (yield* currentSubjectState)?.key;
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        return [first, (yield* currentSubjectState)?.key];
      }).pipe(Effect.scoped, Effect.provide(localHost(real, gates, [], Layer.succeed(SecureRandom.SecureRandom, constant))));
      assert.isDefined(keys[0]);
      assert.strictEqual(keys[0], keys[1]);
    }),
  );

  it.effect("fails with SubjectRefused for a subject that cannot be encoded, and enters with no real subject at all", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const unencodable = makeSubject({ id: "erin", attributes: { reach: () => 1 } });
      const seen = yield* Effect.gen(function* () {
        const seam = yield* seamOf(gates);
        const refused = yield* Effect.exit(seam.enter({ layer: EvaluationServicesNone, subject: unencodable }));
        const failure = Exit.isFailure(refused) ? Option.getOrUndefined(Cause.findErrorOption(refused.cause)) : undefined;
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        return { reason: failure?.reason, active: seam.active(), key: (yield* currentSubjectState)?.key };
      }).pipe(Effect.scoped, Effect.provide(localHost(undefined, gates)));
      assert.strictEqual(seen.reason, "SubjectRefused");
      assert.isTrue(seen.active);
      assert.isDefined(seen.key);
    }),
  );
});

describe("the live seam's marker", () => {
  it.effect("is carried on the override service the live layer provides, and names this binding", () =>
    Effect.gen(function* () {
      const provided = yield* Effect.serviceOption(SandboxOverrides).pipe(
        Effect.provide(sandboxSeamLayer(makeGateRegistry()).pipe(Layer.provideMerge(AtomRegistry.layer))),
      );
      assert.strictEqual(Option.getOrUndefined(provided)?.build, liveBuild);
      assert.strictEqual(liveBuild, "qadi-sandbox-live:effect-ui");
    }).pipe(Effect.scoped),
  );
});
