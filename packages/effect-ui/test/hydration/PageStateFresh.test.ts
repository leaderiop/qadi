// @vitest-environment happy-dom
/**
 * A refused page state leads to a fresh client render (BEH-QD-896): no state reaches hydration and
 * every gate asks for itself.
 *
 * A server render of two gates under the server role is edited to carry another subject's decision
 * entry, read with `readPageState` and then branched on as an app would: `Adopt` hydrates with the
 * state, `Fresh` empties the container and mounts the page fresh. `effect/ui/html` is namespace-imported here, the only place
 * the binding's tests reach it (ADR-QD-230, BEH-QD-889).
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, hydrationRechecksTotal } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { MessageLog, Query } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { decisionLayer } from "../../src/DecisionLayer.ts";
import type { DecisionAsk } from "../../src/Evaluation.ts";
import { localEvaluation } from "../../src/Evaluation.ts";
import { Can } from "../../src/Gates.ts";
import { readPageState } from "../../src/PageState.ts";
import { RecheckOnAdoption } from "../../src/Recheck.ts";
import { subjectInitialValue } from "../../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "../fixtures/Policies.ts";

const local = localEvaluation(EvaluationServicesNone);

/** Two gates and the component an app places once; the words are the decisions. */
const Page = EffectHtml.Html.component({
  name: "FreshPage",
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
        RecheckOnAdoption(h, { props: {} }),
        Can(h, {
          key: "a",
          props: { policy: catalog.ref("readDoc") },
          view: ({ render }) => h.el("li").children(render({ allowed: () => "a:allowed", denied: () => "a:denied", pending: () => "a:pending" }) ?? ""),
        }),
        Can(h, {
          key: "b",
          props: { policy: catalog.ref("adminOnly") },
          view: ({ render }) => h.el("li").children(render({ allowed: () => "b:allowed", denied: () => "b:denied", pending: () => "b:pending" }) ?? ""),
        }),
      ),
});

/** One role's environment over a registry that already holds `who`, recording what its evaluation is asked. */
const environment = (role: "server" | "client", who: AuthSubject, asked: Array<DecisionAsk>) =>
  Effect.gen(function* () {
    const state = yield* stateOf(who);
    const evaluate = Effect.map(local, (evaluation) => (ask: DecisionAsk) => {
      asked.push(ask);
      return evaluation(ask);
    });
    return decisionLayer(catalog, { role, evaluate }).pipe(
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    );
  });

/** The page a server renders for `who`: its markup and its state. */
const renderedFor = (who: AuthSubject) =>
  Effect.gen(function* () {
    const server = yield* EffectHtml.HtmlServer.renderToHtml(Page, {}).pipe(
      Effect.provide(yield* environment("server", who, [])),
    );
    return { html: server.html, state: server.state };
  }).pipe(Effect.scoped);

/** The state with its decision entries replaced by `entries`. */
const withDecisions = (state: object, entries: ReadonlyArray<unknown>): string =>
  JSON.stringify({ ...state, "~query": { ...Schema.decodeUnknownSync(Schema.Record(Schema.String, Schema.Unknown))(Reflect.get(state, "~query")), "qadi/Decision": entries } });

const decisionsOf = (state: object): ReadonlyArray<unknown> =>
  Schema.decodeUnknownSync(Schema.Array(Schema.Unknown))(
    Schema.decodeUnknownSync(Schema.Record(Schema.String, Schema.Unknown))(Reflect.get(state, "~query"))["qadi/Decision"],
  );

const rechecks = Effect.map(Metric.value(hydrationRechecksTotal), (state) => state.count);

/**
 * What an app does with the reading, in one line: hydrate with the state it adopted, or mount the page
 * fresh. Returns what the client asked, what its log fetched and the page text after it settled.
 */
const clientFor = (html: string, text: string) =>
  Effect.gen(function* () {
    const reading = yield* readPageState(text);
    const markup = `<!doctype html><html><head></head><body><div id="app">${html}</div></body></html>`;
    const container = new DOMParser().parseFromString(markup, "text/html").getElementById("app");
    if (container === null) return yield* Effect.die("the server markup has no app element");
    const asked: Array<DecisionAsk> = [];
    const log = MessageLog.makeMemory({ size: Infinity });
    const problems: Array<Query.Problem.Any> = [];
    const before = yield* rechecks;
    const env = yield* environment("client", alice, asked);
    return yield* Effect.gen(function* () {
      // `mountEffect` appends to its container and does not adopt what is there, so the fresh branch
      // empties it first: the refused server markup must not stay beside the client's render.
      const root = yield* (reading._tag === "Adopt"
        ? EffectHtml.HtmlHydrate.hydrateEffect(Page, {}, container, reading.state)
        : Effect.suspend(() => {
            container.replaceChildren();
            return EffectHtml.BrowserHost.mountEffect(Page, {}, container);
          })
      ).pipe(
        Effect.provideService(MessageLog.MessageLog, log),
        Effect.provideService(Query.Problems, (problem) => {
          problems.push(problem);
        }),
      );
      yield* root.adopted;
      yield* Effect.sleep("100 millis");
      return {
        reading: reading._tag,
        asked,
        problems,
        fetches: log.entries().filter((entry) => entry._tag === "FetchStarted" && entry.query === "qadi/Decision").length,
        rechecked: (yield* rechecks) - before,
        text: container.textContent ?? "",
      };
    }).pipe(Effect.provide(env));
  }).pipe(Effect.scoped);

describe("a refused page state", () => {
  it.live("an untouched server render is adopted, as the control", () =>
    Effect.gen(function* () {
      const { html, state } = yield* renderedFor(alice);
      const seen = yield* clientFor(html, JSON.stringify(state));
      assert.strictEqual(seen.reading, "Adopt");
      assert.deepStrictEqual(seen.problems, []);
      // Adopted: the seeds are what the page shows first, and the one re-check asks for each.
      assert.strictEqual(seen.rechecked, 2);
      assert.strictEqual(seen.text, "a:allowedb:denied");
    }),
  );

  it.live("a refused payload leads to a fresh client render: every gate asks for itself", () =>
    Effect.gen(function* () {
      const { html, state } = yield* renderedFor(alice);
      const foreign = decisionsOf((yield* renderedFor(bob)).state)[0];
      const altered = withDecisions(state, [...decisionsOf(state), foreign]);
      const seen = yield* clientFor(html, altered);
      assert.strictEqual(seen.reading, "Fresh");
      assert.deepStrictEqual(seen.problems, []);
      // No seed was adopted, so each of the two gates fetched once for itself and nothing was re-checked.
      assert.strictEqual(seen.fetches, 2);
      assert.strictEqual(seen.asked.length, 2);
      assert.strictEqual(seen.rechecked, 0);
      assert.strictEqual(seen.text, "a:allowedb:denied");
    }),
  );
});
