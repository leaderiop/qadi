import { assert, describe, it } from "@effect/vitest";
import {
  DecisionUnavailable,
  EvaluationId,
  EvaluationServicesNone,
  PolicyRefWire,
  SeededAllow,
  SeededDeny,
  portsLayer,
} from "@qadi/core";
import type { PolicyCatalog } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as TestClock from "effect/testing/TestClock";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, UiSchema } from "effect/ui";
import { TestHost, TestQuery } from "effect/ui/testing";
import { subjectMismatchesTotal } from "../src/BindingMetrics.ts";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionLayerOptions } from "../src/DecisionLayer.ts";
import { decisionRefetchInterval, QadiDecision } from "../src/DecisionQuery.ts";
import type { DecisionAsk, DecisionEvaluation } from "../src/Evaluation.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

/** The binding's layer over `catalog`, a registry seeded with `state` and a test query cache. */
const environment = <R>(
  state: SubjectState,
  options: DecisionLayerOptions<R>,
  over: Pick<PolicyCatalog<never>, "resolve" | "ref" | "refOf" | "refsOf"> = catalog,
) =>
  Layer.mergeAll(decisionLayer(over, options), TestQuery.layer()).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
  );

/** The local evaluation, recording every entry it is asked. */
const recording = <R>(asked: Array<DecisionAsk>, inner: DecisionEvaluation<R>): DecisionEvaluation<R> =>
  Effect.map(inner, (evaluate) => (ask: DecisionAsk) =>
    Effect.suspend(() => {
      asked.push(ask);
      return evaluate(ask);
    }),
  );

const local = localEvaluation(EvaluationServicesNone);

/** An evaluation that always answers with `answer`. */
const answering = (
  asked: Array<DecisionAsk>,
  answer: Effect.Effect<never, DecisionUnavailable>,
): DecisionEvaluation<never> =>
  Effect.succeed((ask: DecisionAsk) =>
    Effect.suspend(() => {
      asked.push(ask);
      return answer;
    }),
  );

const unknownRef = Schema.decodeUnknownSync(PolicyRefWire)("nobody#00000000");

/** The reason a call failed with, which is a failure and not an interrupt. */
const reasonOf = <A>(exit: Exit.Exit<A, DecisionUnavailable>): string | undefined =>
  Exit.isFailure(exit) ? Option.getOrUndefined(Option.map(Cause.findErrorOption(exit.cause), (e) => e.reason)) : undefined;

/** Whether an exit is an interrupt alone: no typed failure, no defect. */
const interruptedOnly = <A, E>(exit: Exit.Exit<A, E>): boolean =>
  Exit.isFailure(exit) && Cause.hasInterrupts(exit.cause) && !Cause.hasFails(exit.cause) && !Cause.hasDies(exit.cause);

describe("QadiDecision answered through decisionLayer", () => {
  it.effect("QadiDecision.get for the current subject answers the local evaluation's verdict", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const options: DecisionLayerOptions<Scope.Scope> = { role: "client", evaluate: local };
      const allowed = yield* QadiDecision.get({ subject: state.key, policy: catalog.ref("readDoc") }).pipe(
        Effect.provide(environment(state, options)),
      );
      assert.instanceOf(allowed, SeededAllow);
      const denied = yield* QadiDecision.get({ subject: state.key, policy: catalog.ref("adminOnly") }).pipe(
        Effect.provide(environment(state, options)),
      );
      assert.instanceOf(denied, SeededDeny);
    }),
  );
});

describe("the fetcher's guards, in order", () => {
  it.effect("args for another subject key are interrupted: nothing stored, nothing evaluated, one mismatch counted", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const other = (yield* stateOf(bob)).key;
      const asked: Array<DecisionAsk> = [];
      const before = (yield* Metric.value(subjectMismatchesTotal)).count;
      const args = { subject: other, policy: catalog.ref("readDoc") };
      const exit = yield* Effect.exit(QadiDecision.get(args)).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: recording(asked, local) })),
      );
      assert.isTrue(interruptedOnly(exit));
      assert.lengthOf(asked, 0);
      assert.strictEqual((yield* Metric.value(subjectMismatchesTotal)).count, before + 1);
    }),
  );

  it.effect("an interrupted entry stores nothing", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const other = (yield* stateOf(bob)).key;
      const args = { subject: other, policy: catalog.ref("readDoc") };
      const stored = yield* Effect.gen(function* () {
        yield* Effect.exit(QadiDecision.get(args));
        return yield* TestQuery.entry(QadiDecision, args);
      }).pipe(Effect.provide(environment(state, { role: "client", evaluate: local })));
      assert.isUndefined(stored);
    }),
  );

  it.effect("an unknown policy ref fails UnknownPolicy without evaluating", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      const exit = yield* Effect.exit(QadiDecision.get({ subject: state.key, policy: unknownRef })).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: recording(asked, local) })),
      );
      assert.strictEqual(reasonOf(exit), "UnknownPolicy");
      assert.lengthOf(asked, 0);
    }),
  );

  it.effect("a mismatched key with an unknown ref is interrupted, not UnknownPolicy", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const other = (yield* stateOf(bob)).key;
      const exit = yield* Effect.exit(QadiDecision.get({ subject: other, policy: unknownRef })).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: local })),
      );
      assert.isTrue(interruptedOnly(exit));
    }),
  );
});

describe("localEvaluation", () => {
  /** Services whose evaluation ids are counted, so an evaluation that did not run mints none. */
  const counted = () => {
    let minted = 0;
    return {
      minted: () => minted,
      services: Layer.mergeAll(
        portsLayer(),
        Layer.succeed(EvaluationId, {
          next: Effect.sync(() => {
            minted += 1;
            return `id-${minted}`;
          }),
        }),
      ),
    };
  };

  it.effect("local evaluation with no subject fails closed as Evaluation without evaluating", () =>
    Effect.gen(function* () {
      const held = yield* stateOf(alice);
      const ids = counted();
      const options: DecisionLayerOptions<Scope.Scope> = { role: "client", evaluate: localEvaluation(ids.services) };
      const unknown = { key: held.key, subject: Option.none() };
      const exit = yield* Effect.exit(QadiDecision.get({ subject: held.key, policy: catalog.ref("readDoc") })).pipe(
        Effect.provide(environment(unknown, options)),
      );
      assert.strictEqual(reasonOf(exit), "Evaluation");
      assert.strictEqual(ids.minted(), 0);
      // The control: with the subject held, the same entry evaluates and mints an id.
      yield* QadiDecision.get({ subject: held.key, policy: catalog.ref("readDoc") }).pipe(
        Effect.provide(environment(held, options)),
      );
      assert.strictEqual(ids.minted(), 1);
    }),
  );

  it.effect("a policy that reads the action fails Evaluation, never an allow", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const exit = yield* Effect.exit(QadiDecision.get({ subject: state.key, policy: catalog.ref("readsAction") })).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: local })),
      );
      assert.strictEqual(reasonOf(exit), "Evaluation");
    }),
  );
});

describe("the server role", () => {
  const evaluationFailed = new DecisionUnavailable({ reason: "Evaluation" });

  it.effect("the server role turns an Evaluation failure into an interrupt", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const args = { subject: state.key, policy: catalog.ref("readDoc") };
      const { exit, stored } = yield* Effect.gen(function* () {
        const exit = yield* Effect.exit(QadiDecision.get(args));
        return { exit, stored: yield* TestQuery.entry(QadiDecision, args) };
      }).pipe(
        Effect.provide(environment(state, { role: "server", evaluate: answering([], Effect.fail(evaluationFailed)) })),
      );
      assert.isTrue(interruptedOnly(exit));
      assert.isUndefined(stored);
    }),
  );

  it.effect("the server role turns a defect into an interrupt", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const args = { subject: state.key, policy: catalog.ref("readDoc") };
      const { exit, stored } = yield* Effect.gen(function* () {
        const exit = yield* Effect.exit(QadiDecision.get(args));
        return { exit, stored: yield* TestQuery.entry(QadiDecision, args) };
      }).pipe(
        Effect.provide(environment(state, { role: "server", evaluate: answering([], Effect.die("boom")) })),
      );
      assert.isTrue(interruptedOnly(exit));
      assert.isUndefined(stored);
    }),
  );

  it.effect("the server role's seed carries the args' subject key; the client role's answer carries none", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const args = { subject: state.key, policy: catalog.ref("readDoc") };
      const served = yield* QadiDecision.get(args).pipe(
        Effect.provide(environment(state, { role: "server", evaluate: local })),
      );
      assert.strictEqual(served.subjectKey, state.key);
      const answered = yield* QadiDecision.get(args).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: local })),
      );
      assert.isUndefined(answered.subjectKey);
    }),
  );

  it.effect("disclose puts the trace in a server seed", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const args = { subject: state.key, policy: catalog.ref("readDoc") };
      const hidden = yield* QadiDecision.get(args).pipe(
        Effect.provide(environment(state, { role: "server", evaluate: local })),
      );
      assert.strictEqual(hidden.disclosure._tag, "Withheld");
      const shown = yield* QadiDecision.get(args).pipe(
        Effect.provide(environment(state, { role: "server", evaluate: local, disclose: true })),
      );
      assert.strictEqual(shown.disclosure._tag, "Disclosed");
    }),
  );

  it.effect("disclose is ignored in the client role", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const answered = yield* QadiDecision.get({ subject: state.key, policy: catalog.ref("readDoc") }).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: local, disclose: true })),
      );
      assert.strictEqual(answered.disclosure._tag, "Withheld");
    }),
  );
});

describe("the refetch rule", () => {
  it.effect("refetchInterval: a success 5 minutes, Evaluation 5 seconds, UnknownPolicy none", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const seed = yield* QadiDecision.get({ subject: state.key, policy: catalog.ref("readDoc") }).pipe(
        Effect.provide(environment(state, { role: "client", evaluate: local })),
      );
      const failed = (reason: DecisionUnavailable["reason"]) =>
        AsyncResult.failure<typeof seed, DecisionUnavailable>(Cause.fail(new DecisionUnavailable({ reason })));
      assert.strictEqual(decisionRefetchInterval(AsyncResult.success(seed)), "5 minutes");
      assert.strictEqual(decisionRefetchInterval(failed("Evaluation")), "5 seconds");
      assert.isUndefined(decisionRefetchInterval(failed("UnknownPolicy")));
    }),
  );

  const Nothing = UiSchema.TaggedEnum({ Noop: {} });

  /** Watches one entry and renders its state's tag. */
  const watcherOf = (args: typeof QadiDecision.args.Type) =>
    Component.define({
      name: "Watcher",
      model: Schema.Number,
      message: Nothing,
      queries: { decision: { query: QadiDecision, args: () => args } },
    }).make({
      init: () => 0,
      update: ($) => $.model,
      view: (h) => h.el("span").children("watching"),
    });

  /** Resolutions of the catalog, one per fetch that got past the subject guard. */
  const countingCatalog = (resolved: Array<string>): Pick<PolicyCatalog<never>, "resolve" | "ref" | "refOf" | "refsOf"> => ({
    ref: catalog.ref,
    refOf: catalog.refOf,
    refsOf: catalog.refsOf,
    resolve: (ref) => {
      resolved.push(ref);
      return catalog.resolve(ref);
    },
  });

  /** Mounts a watcher of `policy` and returns how many fetches it took in an hour of clock. */
  const fetchesInAnHour = (policy: PolicyRefWire, evaluate: DecisionEvaluation<Scope.Scope>) =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const resolved: Array<string> = [];
      yield* Effect.gen(function* () {
        yield* TestHost.mount(watcherOf({ subject: state.key, policy }), {});
        yield* TestHost.settle;
        yield* TestClock.adjust("1 hour");
        yield* TestHost.settle;
      }).pipe(
        Effect.scoped,
        Effect.provide(
          decisionLayer(countingCatalog(resolved), { role: "client", evaluate }).pipe(
            Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
            Layer.provideMerge(TestHost.layer()),
          ),
        ),
      );
      return resolved.length;
    });

  it.effect("an unknown policy is fetched once in an hour", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* fetchesInAnHour(unknownRef, local), 1);
    }),
  );

  it.effect("a failed evaluation is fetched again, the control of the unknown policy's single fetch", () =>
    Effect.gen(function* () {
      const failing = answering([], Effect.fail(new DecisionUnavailable({ reason: "Evaluation" })));
      assert.isAbove(yield* fetchesInAnHour(catalog.ref("readDoc"), failing), 1);
    }),
  );
});

describe("sharing", () => {
  it.effect("two equal args share one entry and one fetch", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      const args = { subject: state.key, policy: catalog.ref("readDoc") };
      const fetched = yield* Effect.gen(function* () {
        yield* Effect.all([QadiDecision.get(args), QadiDecision.get({ ...args })], { concurrency: "unbounded" });
        return yield* TestQuery.fetches;
      }).pipe(Effect.provide(environment(state, { role: "client", evaluate: recording(asked, local) })));
      assert.lengthOf(fetched, 1);
      assert.lengthOf(asked, 1);
    }),
  );
});
