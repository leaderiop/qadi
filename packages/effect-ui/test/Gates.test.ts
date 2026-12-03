/**
 * `Can` and `Cannot` (BEH-QD-894): a page places a headless gate and renders what a real decision
 * allows or refuses, through the real decision layer, with no query or reader code of its own.
 */
import { assert, describe, it } from "@effect/vitest";
import { DecisionUnavailable, EvaluationServicesNone, obligation } from "@qadi/core";
import type { PolicyRefWire, SeededDecision } from "@qadi/core";
import { makeSeededAllow, makeSeededDeny } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can, Cannot } from "../src/Gates.ts";
import type { CannotArms } from "../src/Gates.ts";
import type { DecisionAsk, DecisionEvaluator } from "../src/Evaluation.ts";
import type { GateArms } from "../src/Reading.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

/** The binding's layer over the fixture catalog, local evaluation, a registry seeded with `state` and a test host. */
const host = (state: SubjectState) =>
  decisionLayer(catalog, { role: "client", evaluate: localEvaluation(EvaluationServicesNone) }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

/** A DOM-free page placing a `Can` for `policy`, with a different word for each arm. */
const pageOf = (policy: PolicyRefWire) =>
  Component.define({
    name: "CanPage",
    model: Schema.Number,
    message: Schema.Never,
  }).make({
    init: () => 0,
    update: ($) => $.model,
    view: (h) =>
      Can(h, {
        props: { policy },
        view: ({ render }) =>
          h
            .el("span")
            .children(render({ allowed: () => "edit", denied: () => "read-only", pending: () => "…" }) ?? ""),
      }),
  });

/** Mounts `pageOf(policy)` for alice and returns what it renders before and after the decision settles. */
const textsFor = (policy: PolicyRefWire) =>
  Effect.gen(function* () {
    const state = yield* stateOf(alice);
    return yield* Effect.gen(function* () {
      const root = yield* TestHost.mount(pageOf(policy), {});
      const before = root.text();
      yield* TestHost.settle;
      return { before, after: root.text() };
    }).pipe(Effect.scoped, Effect.provide(host(state)));
  });

describe("a page placing Can", () => {
  it.effect("renders the allowed arm for an allowed policy", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* textsFor(catalog.ref("readDoc")), { before: "…", after: "edit" });
    }),
  );

  it.effect("renders the denied arm for a denied policy", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* textsFor(catalog.ref("adminOnly")), { before: "…", after: "read-only" });
    }),
  );
});

/** What a scripted evaluator answers one ask with: a decision, a failure, or never. */
type Reply = SeededDecision | DecisionUnavailable | "hold";

/** An evaluation whose `index`th ask is answered as `script` says, the seed made for the ask's own subject. */
const scripted = (script: (ask: DecisionAsk, index: number) => Reply) =>
  Effect.sync((): DecisionEvaluator => {
    let index = 0;
    return (ask) => {
      const reply = script(ask, index++);
      return reply === "hold" ? Effect.never : reply instanceof DecisionUnavailable ? Effect.fail(reply) : Effect.succeed(reply);
    };
  });

const unavailable = new DecisionUnavailable({ reason: "Evaluation" });

/** The seed each outcome is answered with, made for the subject the ask names. */
const allow = (ask: DecisionAsk, obligations: ReadonlyArray<ReturnType<typeof obligation>> = []) =>
  makeSeededAllow({ subjectKey: ask.state.key, obligations });
const deny = (ask: DecisionAsk) => makeSeededDeny({ subjectKey: ask.state.key });

/** Every arm of `Can` renders its own name, so a row names the arm it expects. */
const canArms: GateArms<string> = {
  allowed: () => "allowed",
  denied: (outcome) => `denied:${outcome._tag}`,
  obligated: () => "obligated",
  pending: () => "pending",
  failed: () => "failed",
};

/** Only the required arm: what each outcome renders when every optional arm is absent. */
const canBare: GateArms<string> = { allowed: () => "allowed" };

const cannotArms: CannotArms<string> = {
  denied: (outcome) => `denied:${outcome._tag}`,
  pending: () => "pending",
  failed: () => "failed",
};

const cannotBare: CannotArms<string> = { denied: (outcome) => `denied:${outcome._tag}` };

/**
 * A page placing four gates for one policy, `Can` and `Cannot`, each with every arm and with the
 * required arm alone. One policy and one subject make one entry, so the four read one answer, and
 * the page's text is what they render in that order, `-` for nothing.
 */
const gatesPage = Component.define({
  name: "GatesPage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h
      .el("div")
      .children(
        Can(h, { key: "can-full", props: { policy }, view: ({ render }) => h.el("i").children(`${render(canArms) ?? "-"}/`) }),
        Can(h, { key: "can-bare", props: { policy }, view: ({ render }) => h.el("i").children(`${render(canBare) ?? "-"}/`) }),
        Cannot(h, {
          key: "cannot-full",
          props: { policy },
          view: ({ render }) => h.el("i").children(`${render(cannotArms) ?? "-"}/`),
        }),
        Cannot(h, {
          key: "cannot-bare",
          props: { policy },
          view: ({ render }) => h.el("i").children(`${render(cannotBare) ?? "-"}/`),
        }),
      ),
});

const policy = catalog.ref("readDoc");

/** What the four gates render once the evaluation has answered as `script` says (and again after 5 seconds). */
const renderedUnder = (script: (ask: DecisionAsk, index: number) => Reply) =>
  Effect.gen(function* () {
    const state = yield* stateOf(alice);
    return yield* Effect.gen(function* () {
      const root = yield* TestHost.mount(gatesPage, {});
      yield* TestHost.settle;
      const settled = root.text();
      yield* TestClock.adjust("5 seconds");
      yield* TestHost.settle;
      return { settled, later: root.text() };
    }).pipe(
      Effect.scoped,
      Effect.provide(
        decisionLayer(catalog, { role: "client", evaluate: scripted(script) }).pipe(
          Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
          Layer.provideMerge(TestHost.layer()),
        ),
      ),
    );
  });

describe("a gate needs no slot", () => {
  it("Can and Cannot declare none, and a page places them with props and a view alone", () => {
    assert.deepStrictEqual(Can.definition.slots, []);
    assert.deepStrictEqual(Cannot.definition.slots, []);
  });
});

describe("Can and Cannot under every outcome, rendered as text: Can full, Can bare, Cannot full, Cannot bare", () => {
  it.effect("Pending (a first ask)", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* renderedUnder(() => "hold")).settled, "pending/-/pending/-/");
    }),
  );

  it.effect("Rechecking (a failure being asked again)", () =>
    Effect.gen(function* () {
      const seen = yield* renderedUnder((_ask, index) => (index === 0 ? unavailable : "hold"));
      assert.strictEqual(seen.settled, "failed/-/failed/denied:Failed/");
      assert.strictEqual(seen.later, "pending/-/pending/-/");
    }),
  );

  it.effect("Allowed", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* renderedUnder((ask) => allow(ask))).settled, "allowed/allowed/-/-/");
    }),
  );

  it.effect("Allowed with an advisory obligation only", () =>
    Effect.gen(function* () {
      const seen = yield* renderedUnder((ask) => allow(ask, [obligation("note", {}, { advisory: true })]));
      assert.strictEqual(seen.settled, "allowed/allowed/-/-/");
    }),
  );

  it.effect("obligated Allowed: Can never shows allowed, and Cannot renders nothing", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* renderedUnder((ask) => allow(ask, [obligation("audit")]))).settled, "obligated/-/-/-/");
    }),
  );

  it.effect("Denied", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* renderedUnder(deny)).settled, "denied:Denied/-/denied:Denied/denied:Denied/");
    }),
  );

  it.effect("Failed", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* renderedUnder(() => unavailable)).settled, "failed/-/failed/denied:Failed/");
    }),
  );
});
