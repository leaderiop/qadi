// @vitest-environment happy-dom
/**
 * The startup re-check of BEH-QD-895 on a hydrated page: a server render of three `Can` gates under
 * the server role, adopted by a client under the client role, with `RecheckOnAdoption` placed once.
 *
 * Both roles run in one process but in two environments, as a server and a browser would: the page is
 * rendered by `HtmlServer.renderToHtml` under the server-role layer and adopted by `HtmlHydrate`
 * under the client-role layer, each over its own registry. `effect/ui/html` is namespace-imported
 * here, the only place the binding's tests reach it (ADR-QD-230, BEH-QD-889).
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationServicesNone,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  permits,
} from "@qadi/core";
import type { SeededDecision } from "@qadi/core";
import { makeSeededAllow, makeSeededDeny } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { MessageLog, Query } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { projectFor } from "../../src/Asking.ts";
import { decisionLayer } from "../../src/DecisionLayer.ts";
import type { SeedSuperseded } from "../../src/DecisionLayer.ts";
import type { DecisionAsk, DecisionEvaluation } from "../../src/Evaluation.ts";
import { localEvaluation } from "../../src/Evaluation.ts";
import { Can } from "../../src/Gates.ts";
import { RecheckOnAdoption } from "../../src/Recheck.ts";
import { subjectInitialValue } from "../../src/Subject.ts";
import { alice, catalog, stateOf } from "../fixtures/Policies.ts";

const local = localEvaluation(EvaluationServicesNone);

/** The three questions the page asks: an allow, a denial and an allow of one row. */
const readDoc = catalog.ref("readDoc");
const adminOnly = catalog.ref("adminOnly");
const ownDoc = catalog.ref("ownDoc");
const ownedByAlice = Result.getOrThrow(projectFor(catalog, ownDoc, { ownerId: "alice", title: "x" }));

/** The gate's word for each way it reads, so a page's text is its decisions. */
const word = (name: string) => ({
  allowed: () => `${name}:allowed`,
  denied: () => `${name}:denied`,
  pending: () => `${name}:pending`,
});

/** Three gates, then the component that re-checks them once the page is adopted. */
const Page = EffectHtml.Html.component({
  name: "RecheckPage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h
      .el("ul")
      .children(
        RecheckOnAdoption(h, { props: {} }),
        Can(h, { key: "a", props: { policy: readDoc }, view: ({ render }) => h.el("li").children(render(word("a")) ?? "") }),
        Can(h, { key: "b", props: { policy: adminOnly }, view: ({ render }) => h.el("li").children(render(word("b")) ?? "") }),
        Can(h, { key: "c", props: { policy: ownDoc, resource: ownedByAlice }, view: ({ render }) => h.el("li").children(render(word("c")) ?? "") }),
      ),
});

/** An evaluation that answers `ownDoc` as `override` says and every other question as the local one does. */
const disagreeingOn = (
  asked: Array<DecisionAsk>,
  override: SeededDecision | undefined,
): DecisionEvaluation<Scope.Scope> =>
  Effect.map(local, (evaluate) => (ask: DecisionAsk) => {
    asked.push(ask);
    return override !== undefined && ask.args.policy === ownDoc ? Effect.succeed(override) : evaluate(ask);
  });

/** The environment of one role: its decision layer over a registry that already holds alice. */
const environment = <R>(role: "server" | "client", evaluate: DecisionEvaluation<R>, report?: (r: SeedSuperseded) => void) =>
  Effect.gen(function* () {
    const state = yield* stateOf(alice);
    return decisionLayer(catalog, {
      role,
      evaluate,
      ...(report === undefined ? {} : { onSeedSuperseded: report }),
    }).pipe(Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })));
  });

const count = (counter: typeof hydrationRechecksTotal) => Effect.map(Metric.value(counter), (state) => state.count);

/**
 * Renders `Page` as the server role, adopts it as the client role and lets the re-check settle.
 *
 * Returns what the client asked, what it reported, the client's log and the page text after.
 */
const hydrated = (override: SeededDecision | undefined) =>
  Effect.gen(function* () {
    const serverEnv = yield* environment("server", local);
    const server = yield* EffectHtml.HtmlServer.renderToHtml(Page, {}).pipe(Effect.provide(serverEnv));
    const markup = `<!doctype html><html><head></head><body><div id="app">${server.html}</div></body></html>`;
    const container = new DOMParser().parseFromString(markup, "text/html").getElementById("app");
    if (container === null) return yield* Effect.die("the server markup has no app element");
    const asked: Array<DecisionAsk> = [];
    const reports: Array<SeedSuperseded> = [];
    const log = MessageLog.makeMemory({ size: Infinity });
    const problems: Array<Query.Problem.Any> = [];
    const clientEnv = yield* environment("client", disagreeingOn(asked, override), (report) => reports.push(report));
    const rechecks = yield* count(hydrationRechecksTotal);
    const mismatches = yield* count(hydrationMismatchesTotal);
    // The client layer stays built until the re-check has settled: a layer's scope ends with the
    // effect it is provided to, and ending it interrupts the fetches the layer serves.
    return yield* Effect.gen(function* () {
      const root = yield* EffectHtml.HtmlHydrate.hydrateEffect(Page, {}, container, server.state).pipe(
        Effect.provideService(MessageLog.MessageLog, log),
        Effect.provideService(Query.Problems, (problem) => {
          problems.push(problem);
        }),
      );
      yield* root.adopted;
      yield* Effect.sleep("100 millis");
      return {
        asked,
        reports,
        problems,
        fetches: log.entries().filter((entry) => entry._tag === "FetchStarted" && entry.query === "qadi/Decision").length,
        rechecked: (yield* count(hydrationRechecksTotal)) - rechecks,
        mismatched: (yield* count(hydrationMismatchesTotal)) - mismatches,
        text: container.textContent ?? "",
      };
    }).pipe(Effect.provide(clientEnv));
  }).pipe(Effect.scoped);

describe("a hydrated page placing RecheckOnAdoption", () => {
  it.live("every hydrated seed is re-checked once after adoption and the changed one is reported", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated(makeSeededDeny());
      assert.deepStrictEqual(seen.problems, []);
      assert.strictEqual(seen.fetches, 3);
      assert.strictEqual(seen.asked.length, 3);
      assert.strictEqual(seen.rechecked, 3);
      assert.strictEqual(seen.mismatched, 1);
      assert.strictEqual(seen.reports.length, 1);
      const report = seen.reports[0];
      assert.strictEqual(report?.policy, ownDoc);
      assert.isTrue(report !== undefined && permits(report.seeded));
      assert.isTrue(report !== undefined && !permits(report.decided));
      assert.strictEqual(seen.text, "a:allowedb:deniedc:denied");
    }),
  );

  it.live("an answer that agrees with its seed reports nothing", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated(makeSeededAllow());
      assert.strictEqual(seen.fetches, 3);
      assert.strictEqual(seen.rechecked, 3);
      assert.strictEqual(seen.mismatched, 0);
      assert.deepStrictEqual(seen.reports, []);
    }),
  );
});
