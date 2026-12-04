/**
 * Re-checking decisions (BEH-QD-895): `RecheckDecisions` on demand, a mutation that lists
 * `QadiDecision` in its own `invalidates`, and `RecheckOnAdoption` on a page that was not hydrated.
 *
 * DOM-free: a page mounted on `TestHost` over the real decision layer, counting what the evaluator is
 * asked. The hydrated half lives in `hydration/StartupRecheck.test.ts`.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, hydrationRechecksTotal } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, Query, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { QadiDecision } from "../src/DecisionQuery.ts";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionAsk, DecisionEvaluation } from "../src/Evaluation.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { RecheckDecisions, RecheckOnAdoption } from "../src/Recheck.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

const readDoc = catalog.ref("readDoc");

/** A mutation that changes what a decision says, and lists the query it changes in its own `invalidates`. */
class GrantRole extends Command.Service<GrantRole>()("test/GrantRole", {
  args: {},
  invalidates: () => [QadiDecision],
}) {}

/** A mutation that lists nothing. */
class RenameDoc extends Command.Service<RenameDoc>()("test/RenameDoc", { args: {} }) {}

const commandLayers = Layer.mergeAll(
  GrantRole.toLayer(() => Effect.void),
  RenameDoc.toLayer(() => Effect.void),
);

/** The local evaluation, recording every entry it is asked. */
const recording = (asked: Array<DecisionAsk>): DecisionEvaluation<Scope.Scope> =>
  Effect.map(localEvaluation(EvaluationServicesNone), (evaluate) => (ask: DecisionAsk) =>
    Effect.suspend(() => {
      asked.push(ask);
      return evaluate(ask);
    }),
  );

/** The binding's client layer over alice, the test commands and a test host. */
const host = (state: SubjectState, asked: Array<DecisionAsk>) =>
  Layer.mergeAll(decisionLayer(catalog, { role: "client", evaluate: recording(asked) }), commandLayers).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

const Message = UiSchema.TaggedEnum({ Recheck: {}, Grant: {}, Rename: {} });

/** A page with one gate, that issues the commands under test when it is sent their message. */
const Page = Component.define({
  name: "RecheckHost",
  model: Schema.Number,
  message: Message,
}).make({
  init: () => 0,
  update: {
    Recheck: ($) => $.run(RecheckDecisions.make({})),
    Grant: ($) => $.run(GrantRole.make({})),
    Rename: ($) => $.run(RenameDoc.make({})),
  },
  view: (h) =>
    Can(h, {
      props: { policy: readDoc },
      view: ({ render }) => h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied" }) ?? ""),
    }),
});

/** Mounts the page, lets its decision settle, then sends `message` and lets what follows settle. */
const asksAfter = (message: typeof Message.Type | undefined) =>
  Effect.gen(function* () {
    const state = yield* stateOf(alice);
    const asked: Array<DecisionAsk> = [];
    yield* Effect.gen(function* () {
      const root = yield* TestHost.mount(Page, {});
      yield* TestHost.settle;
      assert.lengthOf(asked, 1);
      if (message !== undefined) {
        root.send(message);
        yield* TestHost.settle;
      }
    }).pipe(Effect.scoped, Effect.provide(host(state, asked)));
    return asked.length;
  });

describe("RecheckDecisions", () => {
  it.effect("issuing RecheckDecisions re-fetches every watched decision", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* asksAfter(undefined), 1);
      assert.strictEqual(yield* asksAfter(Message.Recheck()), 2);
    }),
  );

  it.effect("a mutation listing QadiDecision in invalidates re-checks after it runs", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* asksAfter(Message.Grant()), 2);
    }),
  );

  it.effect("a mutation that lists nothing re-checks nothing", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* asksAfter(Message.Rename()), 1);
    }),
  );

  it.effect("Query.invalidatesEntry says a mutation listing QadiDecision covers a decision entry", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const args = { subject: state.key, policy: readDoc };
      assert.isTrue(Query.invalidatesEntry(RecheckDecisions.make({}), QadiDecision, args));
      assert.isTrue(Query.invalidatesEntry(GrantRole.make({}), QadiDecision, args));
      assert.isFalse(Query.invalidatesEntry(RenameDoc.make({}), QadiDecision, args));
    }),
  );
});

/** A page with one gate and the component that re-checks a hydrated page, mounted without hydration. */
const FreshPage = Component.define({
  name: "FreshPage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("div").children(
      RecheckOnAdoption(h, { props: {} }),
      Can(h, {
        props: { policy: readDoc },
        view: ({ render }) => h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied" }) ?? ""),
      }),
    ),
});

describe("RecheckOnAdoption on a page that was not hydrated", () => {
  it.effect("issues no startup re-check fetch: the one decision is asked once", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      const before = (yield* Metric.value(hydrationRechecksTotal)).count;
      const fetches = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(FreshPage, {});
        yield* TestHost.settle;
        return root
          .fetches()
          .filter((fetch) => fetch.query === "qadi/Decision")
          .map((fetch) => fetch.trigger);
      }).pipe(Effect.scoped, Effect.provide(host(state, asked)));
      assert.deepStrictEqual(fetches, ["watch"]);
      assert.lengthOf(asked, 1);
      assert.strictEqual((yield* Metric.value(hydrationRechecksTotal)).count, before);
    }),
  );
});
