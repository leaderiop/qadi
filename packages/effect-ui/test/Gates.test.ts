/**
 * `Can` and `Cannot` (BEH-QD-894): a page places a headless gate and renders what a real decision
 * allows or refuses, through the real decision layer, with no query or reader code of its own.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone } from "@qadi/core";
import type { PolicyRefWire } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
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
