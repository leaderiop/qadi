import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, outcomeOf } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decision, decisions, projectFor } from "../src/Asking.ts";
import type { Asker, DecisionEntry, DecisionsEntry } from "../src/Asking.ts";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionAsk } from "../src/Evaluation.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { qadiReads, SetSubject, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

const local = localEvaluation(EvaluationServicesNone);

/** Every entry the evaluation is asked, in order. */
const recording = (asked: Array<DecisionAsk>) =>
  Effect.map(local, (evaluate) => (ask: DecisionAsk) =>
    Effect.suspend(() => {
      asked.push(ask);
      return evaluate(ask);
    }),
  );

/** The binding's layer over the fixture catalog, a registry seeded with `state` and a test host. */
const host = (state: SubjectState, asked: Array<DecisionAsk>) =>
  decisionLayer(catalog, { role: "client", evaluate: recording(asked) }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

const Messages = UiSchema.TaggedEnum({ Switched: {} });

/** Holds one entry, renders what its answer reads as, and switches the subject to `next` on `Switched`. */
const pageOf = (entry: DecisionEntry<unknown, unknown>, next: NonNullable<SubjectState>) =>
  Component.define({
    name: "Asker",
    model: Schema.Number,
    message: Messages,
    reads: qadiReads,
    queries: { answer: entry },
  }).make({
    init: () => 0,
    update: { Switched: ($) => $.run(SetSubject.make(next)) },
    view: (h) => h.el("span").children(outcomeOf(h.queries.answer, h.reads.qadiSubject?.key)._tag),
  });

const readDoc = decision(catalog.ref("readDoc"));

/** The args an entry builds for a given subject state. */
const argsFor = <A>(
  entry: { readonly args: ($: Asker<unknown, unknown>) => A },
  state: SubjectState,
): A => entry.args({ props: undefined, model: undefined, reads: { qadiSubject: state } });

describe("decision: one question for the current subject", () => {
  it.effect("a component asks one decision for the current subject and holds the answer", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(pageOf(readDoc, state), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed");
      }).pipe(Effect.scoped, Effect.provide(host(state, asked)));
      assert.deepStrictEqual(
        asked.map((ask) => ask.args.subject),
        [state.key],
      );
    }),
  );

  it.effect("after SetSubject the entry asks again under the new key", () =>
    Effect.gen(function* () {
      const first = yield* stateOf(alice);
      const second = yield* stateOf(bob);
      const asked: Array<DecisionAsk> = [];
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(pageOf(readDoc, second), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed");
        root.send(Messages.Switched());
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Denied");
      }).pipe(Effect.scoped, Effect.provide(host(first, asked)));
      assert.deepStrictEqual(
        asked.map((ask) => ask.args.subject),
        [first.key, second.key],
      );
    }),
  );

  it.effect("an equal SetSubject does not refetch", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(pageOf(readDoc, { key: state.key, subject: state.subject }), {});
        yield* TestHost.settle;
        root.send(Messages.Switched());
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed");
      }).pipe(Effect.scoped, Effect.provide(host(state, asked)));
      assert.lengthOf(asked, 1);
    }),
  );

  it.effect("an undefined subject state disables the entry", () =>
    Effect.gen(function* () {
      const next = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(pageOf(readDoc, next), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Pending");
        assert.lengthOf(asked, 0);
        root.send(Messages.Switched());
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed");
      }).pipe(Effect.scoped, Effect.provide(host(undefined, asked)));
      assert.lengthOf(asked, 1);
    }),
  );

  it("a decision entry is restore: false and dropPrevious: true", () => {
    assert.strictEqual(readDoc.restore, false);
    assert.strictEqual(readDoc.dropPrevious, true);
  });

  it.effect("args carry exactly subject, policy and resource", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const ref = catalog.ref("ownDoc");
      const projected = projectFor(catalog, ref, { ownerId: "alice", title: "x" });
      assert.isTrue(Result.isSuccess(projected));
      const entry = decision(ref, { resource: () => Result.getOrUndefined(projected) });
      assert.deepStrictEqual(argsFor(entry, state), { subject: state.key, policy: ref, resource: { ownerId: "alice" } });
      assert.deepStrictEqual(Object.keys(argsFor(entry, state) ?? {}).sort(), ["policy", "resource", "subject"]);
      // Without a resource the key is absent, not undefined.
      assert.deepStrictEqual(Object.keys(argsFor(readDoc, state) ?? {}).sort(), ["policy", "subject"]);
      assert.isUndefined(argsFor(readDoc, undefined));
    }),
  );
});

/** Holds one `queryMany` entry and renders what each row's answer reads as, in order. */
const rowsPageOf = (entry: DecisionsEntry<unknown, unknown>) =>
  Component.define({
    name: "RowsAsker",
    model: Schema.Number,
    message: Messages,
    reads: qadiReads,
    queries: { rows: entry },
  }).make({
    init: () => 0,
    update: { Switched: ($) => $.model },
    view: (h) =>
      h.el("span").children(
        h.queries.rows.map(({ result }) => outcomeOf(result, h.reads.qadiSubject?.key)._tag).join(","),
      ),
  });

/** A resource projected for `ownDoc`, which reads only `ownerId`. */
const ownedBy = (ownerId: string) =>
  Result.getOrThrow(projectFor(catalog, catalog.ref("ownDoc"), { ownerId, title: `${ownerId}'s` }));

describe("decisions: one question per resource, as one queryMany", () => {
  it.effect("decisions over three projected resources is one queryMany of three keys", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      const rows = decisions(catalog.ref("ownDoc"), {
        resources: () => [ownedBy("alice"), ownedBy("bob"), ownedBy("carol")],
      });
      assert.lengthOf(argsFor(rows, state), 3);
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(rowsPageOf(rows), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed,Denied,Denied");
      }).pipe(Effect.scoped, Effect.provide(host(state, asked)));
      assert.lengthOf(asked, 3);
      assert.isTrue(asked.every((ask) => ask.args.subject === state.key));
    }),
  );

  it.effect("an empty resources list asks nothing", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const asked: Array<DecisionAsk> = [];
      const rows = decisions(catalog.ref("ownDoc"), { resources: () => [] });
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(rowsPageOf(rows), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "");
      }).pipe(Effect.scoped, Effect.provide(host(state, asked)));
      assert.lengthOf(asked, 0);
    }),
  );

  it("an undefined subject state asks no row", () => {
    const rows = decisions(catalog.ref("ownDoc"), { resources: () => [ownedBy("alice")] });
    assert.deepStrictEqual(argsFor(rows, undefined), []);
  });

  it("a decisions entry is restore: false and carries no dropPrevious", () => {
    const rows = decisions(catalog.ref("ownDoc"), { resources: () => [] });
    assert.strictEqual(rows.restore, false);
    assert.isFalse(Object.hasOwn(rows, "dropPrevious"));
  });
});

/** What a projection holds, as plain data: the brand is a type and not a value. */
const wireOf = (result: Result.Result<unknown, unknown>): unknown => Result.getOrUndefined(result);

describe("projectFor: a resource cut to the keys one policy reads", () => {
  it("projectFor keeps only the keys the policy reads", () => {
    const result = projectFor(catalog, catalog.ref("ownDoc"), {
      ownerId: "alice",
      title: "private title",
      nested: { secret: 1 },
    });
    assert.deepStrictEqual(wireOf(result), { ownerId: "alice" });
  });

  it("a policy that reads no resource key projects an empty object", () => {
    const result = projectFor(catalog, catalog.ref("readDoc"), { ownerId: "alice", title: "private title" });
    assert.deepStrictEqual(wireOf(result), {});
  });

  it("a reference the catalog does not resolve projects nothing", () => {
    const result = projectFor({ resolve: () => Option.none() }, catalog.ref("ownDoc"), { ownerId: "alice" });
    assert.deepStrictEqual(wireOf(result), {});
  });

  it("a Date in the resource is a typed refusal, not a throw", () => {
    const result = projectFor(catalog, catalog.ref("ownDoc"), { ownerId: new Date(0) });
    assert.isTrue(Result.isFailure(result));
    assert.strictEqual(Result.isFailure(result) ? result.failure._tag : undefined, "Date");
  });

  it("a bigint or a NaN in a read key is a typed refusal, not a throw", () => {
    const big = projectFor(catalog, catalog.ref("ownDoc"), { ownerId: 10n });
    const nan = projectFor(catalog, catalog.ref("ownDoc"), { ownerId: Number.NaN });
    assert.isTrue(Result.isFailure(big));
    assert.isTrue(Result.isFailure(nan));
  });

  it("a key the policy does not read is never encoded", () => {
    const result = projectFor(catalog, catalog.ref("ownDoc"), { ownerId: "alice", when: new Date(0), big: 10n });
    assert.deepStrictEqual(wireOf(result), { ownerId: "alice" });
  });
});
