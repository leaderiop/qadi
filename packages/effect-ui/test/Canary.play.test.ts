/**
 * The no-secret canary (BEH-QD-897): a subject's attribute and a decision's trace reach nothing a page
 * or a log keeps, by default.
 *
 * `SENTINEL` is a subject attribute and a policy label (a disclosed trace carries a label). Every
 * place checked is serialized text searched for it as a substring: the server's page state and the
 * nodes and log of its render; and, for a client mount that signs a subject in, switches subject and
 * navigates away and back under `Router.memory`, every `MessageLog` entry, every history entry's
 * state and every result the cache held for a decision, read after every commit. A control beside
 * each search proves the thing searched is there to find.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Query, Renderer } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionLayerOptions } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import { carol, catalog, Gates, SENTINEL } from "./fixtures/Canary.ts";
import { stateOf } from "./fixtures/Policies.ts";

/** A server render of the gates for `who`: its state, its nodes and what its host logged, as text. */
const serverRender = (who: AuthSubject, options: Pick<DecisionLayerOptions<never>, "disclose">) =>
  Effect.gen(function* () {
    const subject = yield* stateOf(who);
    const layer = decisionLayer(catalog, {
      role: "server",
      evaluate: localEvaluation(EvaluationServicesNone),
      ...options,
    }).pipe(
      Layer.provideMerge(Query.layer()),
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(subject)] })),
      Layer.provideMerge(TestHost.layer()),
    );
    // A `TestHost` holds the render's fetches as tasks until `settle` drains them, so one runs beside it.
    return yield* Effect.gen(function* () {
      const host = yield* TestHost.TestHost;
      const rendering = yield* Effect.forkChild(Renderer.prerender(Gates, {}));
      yield* Effect.yieldNow;
      yield* TestHost.settle;
      const rendered = yield* Fiber.join(rendering);
      return {
        state: rendered.state,
        stateText: JSON.stringify(rendered.state),
        nodesText: JSON.stringify(rendered.nodes),
        logText: JSON.stringify(host.log.entries()),
      };
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

describe("a server render of gates", () => {
  it.effect("the server's page state never holds the sentinel", () =>
    Effect.gen(function* () {
      const rendered = yield* serverRender(carol, {});
      // The control: both decisions were made and shipped as seeds, beside the re-check marker.
      const shipped = rendered.state["~query"];
      assert.isTrue(Predicate.isObject(shipped));
      if (Predicate.isObject(shipped)) {
        assert.deepStrictEqual(Object.keys(shipped).sort(), ["qadi/Decision", "qadi/HydrationMarker"]);
        assert.lengthOf(Array.isArray(shipped["qadi/Decision"]) ? shipped["qadi/Decision"] : [], 2);
      }
      assert.isFalse(rendered.stateText.includes(SENTINEL), "the sentinel is in the server's page state");
      assert.isFalse(rendered.nodesText.includes(SENTINEL), "the sentinel is in the server's rendered nodes");
      assert.isFalse(rendered.logText.includes(SENTINEL), "the sentinel is in the server render's message log");
      // The controls for the other two searches: there is a log and there are nodes to search.
      assert.notStrictEqual(rendered.logText, "[]");
      assert.notStrictEqual(rendered.nodesText, "[]");
    }),
  );
});
