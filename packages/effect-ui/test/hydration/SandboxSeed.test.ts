// @vitest-environment happy-dom
/**
 * A seed the server keyed never answers for the sandbox subject, even for an identical subject (ADR-QD-248,
 * INV-QD-503, T-126-90, T-126-92).
 *
 * A server render of one `Can` is adopted by a client whose own evaluation never answers, so the gate shows the
 * server's seeded allow. Entering a sandbox as that same subject, with the same grants, keys the sandbox's entries
 * under a key of its own that the seed does not cover: the gate reads `Pending` and then the sandbox's own verdict,
 * a denial the seed contradicts, and the seed's decision id never reaches the gate registry. The five hydration
 * counters do not move over the session, and the host's evaluation is asked nothing for it.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  AttributeResolver,
  EvaluationServicesNone,
  definePolicies,
  eq,
  hasAttribute,
  hydrationDehydratedTotal,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
  literal,
  makeGateRegistry,
  makeSubject,
} from "@qadi/core";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as EffectHtml from "effect/ui/html";
import { decisionLayer } from "../../src/DecisionLayer.ts";
import { localEvaluation } from "../../src/Evaluation.ts";
import type { DecisionEvaluation } from "../../src/Evaluation.ts";
import { Can } from "../../src/Gates.ts";
import { sandboxSeamOf } from "../../src/SandboxReach.ts";
import { subjectInitialValue } from "../../src/Subject.ts";
import { stateOf } from "../fixtures/Policies.ts";

const standing = hasAttribute("standing", eq(literal("good")));
const catalog = definePolicies({ standing });
const reader = makeSubject({ id: "u1" });

/** The standing services, with an attribute store that answers through `resolve`. */
const resolving = (resolve: () => Effect.Effect<unknown>) =>
  Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve }));

/** One gate for `standing`, saying what it renders. */
const Page = EffectHtml.Html.component({
  name: "SeedPage",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: ($) => $.set({}),
  update: ($) => $.model,
  view: (h) =>
    h
      .el("ul")
      .children(
        Can(h, {
          key: "a",
          props: { policy: catalog.ref("standing") },
          view: ({ render }) =>
            h.el("li").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "pending" }) ?? ""),
        }),
      ),
});

/** The five hydration counters as numbers, read from the default registry. */
const counters = Effect.gen(function* () {
  const count = (counter: typeof hydrationRechecksTotal) => Effect.map(Metric.value(counter), (state) => state.count);
  return {
    dehydrated: yield* count(hydrationDehydratedTotal),
    seeded: yield* count(hydrationSeededTotal),
    rechecks: yield* count(hydrationRechecksTotal),
    mismatches: yield* count(hydrationMismatchesTotal),
    dropped: Array.from((yield* Metric.value(hydrationDroppedTotal)).occurrences.values()).reduce((a, b) => a + b, 0),
  };
});

describe("a hydrated gate entering a sandbox as the same subject", () => {
  it.live("reads Pending, then the sandbox's own verdict, never the server's seed", () =>
    Effect.gen(function* () {
      const real = yield* stateOf(reader);
      const environment = (role: "server" | "client", evaluate: DecisionEvaluation<Scope.Scope>, gates = makeGateRegistry()) =>
        decisionLayer(catalog, { role, evaluate, gates }).pipe(
          Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] })),
        );

      const serverEnv = environment("server", localEvaluation(resolving(() => Effect.succeed("good"))));
      const server = yield* EffectHtml.HtmlServer.renderToHtml(Page, {}).pipe(Effect.provide(serverEnv));
      const markup = `<!doctype html><html><head></head><body><div id="app">${server.html}</div></body></html>`;
      const container = new DOMParser().parseFromString(markup, "text/html").getElementById("app");
      if (container === null) return yield* Effect.die("the server markup has no app element");
      assert.strictEqual(container.textContent, "allowed");

      const gates = makeGateRegistry();
      let hostAsks = 0;
      // The host's own evaluation never answers: the seed is all the page has, and it is waiting to be re-checked.
      const host: DecisionEvaluation<Scope.Scope> = Effect.succeed(() => {
        hostAsks += 1;
        return Effect.never;
      });
      const release = yield* Deferred.make<void>();
      const sealed = resolving(() => Deferred.await(release).pipe(Effect.as("poor")));

      return yield* Effect.gen(function* () {
        const root = yield* EffectHtml.HtmlHydrate.hydrateEffect(Page, {}, container, server.state);
        yield* root.adopted;
        yield* Effect.sleep("100 millis");
        // The host shows its seed, so the id its gate registers is the seed's.
        const seedId = gates.instances()[0]?.decisionId;
        assert.isString(seedId);
        assert.strictEqual(container.textContent, "allowed");

        const hostAsksBefore = hostAsks;
        const countersBefore = yield* counters;
        const seam = sandboxSeamOf(gates);
        if (seam === undefined) return yield* Effect.die("no sandbox seam is registered for the registry");
        // Every decision id the registry carried while the sandbox was set.
        const ids: Array<string | undefined> = [];
        const stop = gates.subscribe(() => {
          for (const instance of gates.instances()) ids.push(instance.decisionId);
        });

        yield* seam.enter({ layer: sealed, subject: reader });
        yield* Effect.sleep("100 millis");
        const first = container.textContent;
        yield* Deferred.succeed(release, undefined);
        yield* Effect.sleep("100 millis");
        const second = container.textContent;
        const verdictId = gates.instances()[0]?.decisionId;
        stop();
        seam.leave();
        yield* Effect.sleep("100 millis");

        assert.strictEqual(first, "pending");
        assert.strictEqual(second, "denied");
        assert.notStrictEqual(verdictId, seedId);
        assert.notInclude(ids, seedId);
        // Leaving shows the seed again, and the host and the counters were never involved.
        assert.strictEqual(container.textContent, "allowed");
        assert.strictEqual(hostAsks, hostAsksBefore);
        assert.deepStrictEqual(yield* counters, countersBefore);
      }).pipe(Effect.provide(environment("client", host, gates)), Effect.scoped);
    }).pipe(Effect.scoped),
  );
});
