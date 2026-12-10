/**
 * The decision layer's sandbox seam end to end (ADR-QD-248, BEH-QD-1033): `sandboxSeamOf(gates)` enters an
 * override, every gate renders the sealed local verdict, the decisions route is asked nothing, and leaving shows the
 * page as it was.
 */
import { assert, describe, it } from "@effect/vitest";
import { DECISIONS_ROUTE_PATH, EvaluationServicesNone, makeGateRegistry, makeSubject } from "@qadi/core";
import type { GateRegistry } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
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
import { SandboxKeyUnavailable } from "../src/SandboxSeam.ts";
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
