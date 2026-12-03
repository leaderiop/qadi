import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, SeededAllow, SeededDeny } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Query } from "effect/ui";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionLayerOptions } from "../src/DecisionLayer.ts";
import { QadiDecision } from "../src/DecisionQuery.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

/** The binding's layer over `catalog`, a registry seeded with `state` and a query cache. */
const environment = <R>(state: SubjectState, options: DecisionLayerOptions<R>) =>
  Layer.mergeAll(decisionLayer(catalog, options), Query.layer()).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
  );

describe("QadiDecision answered through decisionLayer", () => {
  it.effect("QadiDecision.get for the current subject answers the local evaluation's verdict", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const options: DecisionLayerOptions<Scope.Scope> = {
        role: "client",
        evaluate: localEvaluation(EvaluationServicesNone),
      };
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
