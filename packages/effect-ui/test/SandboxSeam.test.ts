/**
 * The decision layer's sandbox seam end to end (ADR-QD-248, BEH-QD-1033): `sandboxSeamOf(gates)` enters an
 * override, every gate renders the sealed local verdict, the decisions route is asked nothing, and leaving shows the
 * page as it was.
 */
import { assert, describe, it } from "@effect/vitest";
import { DECISIONS_ROUTE_PATH, EvaluationServicesNone, makeGateRegistry } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component } from "effect/ui";
import { TestHost, TestQuery } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { remoteEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { sandboxSeamOf } from "../src/SandboxReach.ts";
import { subjectInitialValue } from "../src/Subject.ts";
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
