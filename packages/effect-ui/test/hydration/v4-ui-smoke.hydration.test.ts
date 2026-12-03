// @vitest-environment happy-dom
/**
 * The hydration half of the `effect/ui` drift canary.
 *
 * These are the only tests that may import `effect/ui/html` and `effect/ui/html/testing`
 * (ADR-QD-230, BEH-QD-889), because a server render is adopted only through them: `Query.Cache`'s
 * hydrate is internal and `effect/ui/testing` has no hydration. The binding itself never imports them.
 *
 * It runs against a bare `Query.Service`, before the binding's code exists.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Query, UiSchema } from "effect/ui";
// `effect/ui/html` and `effect/ui/html/testing` are namespace-imported: the by-name exemption of
// `[no-named-effect-submodule-import]` covers `effect/ui` and `effect/ui/testing` only.
import * as EffectHtml from "effect/ui/html";
import * as EffectHtmlTesting from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";

class Probe extends Query.Service<Probe>()("hydration/Probe", {
  args: { key: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

const ProbeLayer = Probe.toLayer(({ key }) => Effect.succeed(`value:${key}`));

const Message = UiSchema.TaggedEnum({ Noop: {} });

/** A page holding one bare query entry; its text is the entry's value. */
const Page = EffectHtml.Html.component({
  name: "Page",
  model: Schema.Number,
  message: Message,
  queries: { probe: { query: Probe, args: () => ({ key: "a" }) } },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) => h.el("p").children(h.queries.probe._tag),
});

const provided = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.scoped,
    Effect.provide(ProbeLayer.pipe(Layer.provideMerge(TestHost.layer()))),
  );

describe("hydrating a server render of a page with a bare query", () => {
  it.effect("an adopted query entry causes no client fetch inside the fetch-free window", () =>
    provided(
      Effect.gen(function* () {
        const result = yield* EffectHtmlTesting.Ssr.ssr(Page, {});
        yield* TestHost.settle;
        const serverFetches = result.serverLog.filter((entry) => entry._tag === "FetchStarted");
        const clientFetches = result.root.fetches();
        assert.strictEqual(serverFetches.length, 1);
        assert.strictEqual(clientFetches.length, 0);
        assert.include(result.html, "Success");
        assert.include(result.adopted, "/Page");
      }),
    ),
  );
});
