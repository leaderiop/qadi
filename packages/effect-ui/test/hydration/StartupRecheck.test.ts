// @vitest-environment happy-dom
/**
 * The startup re-check of BEH-QD-895 on a hydrated page: a server render of three `Can` gates under
 * the server role, adopted by a client under the client role, with `RecheckOnAdoption` placed once,
 * or not placed, when the gates re-check by themselves (AR-118-01).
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
import { collectingLogger, makeSeededAllow, makeSeededDeny } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, MessageLog, Query, UiSchema } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { projectFor } from "../../src/Asking.ts";
import { decisionLayer } from "../../src/DecisionLayer.ts";
import type { SeedSuperseded } from "../../src/DecisionLayer.ts";
import type { DecisionAsk, DecisionEvaluation } from "../../src/Evaluation.ts";
import { localEvaluation } from "../../src/Evaluation.ts";
import { decision } from "../../src/Asking.ts";
import { Can } from "../../src/Gates.ts";
import { gate } from "../../src/Reading.ts";
import { RecheckDecisions, RecheckOnAdoption } from "../../src/Recheck.ts";
import { qadiReads, subjectInitialValue } from "../../src/Subject.ts";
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

/** What the page stages after it is adopted: a gate leaving, coming back or a second gate for a question already asked. */
const Message = UiSchema.TaggedEnum({ Hid: {}, Showed: {}, Duplicated: {} });

/**
 * The staging one page is mounted with: `bare` has no gate, `asker` asks `readDoc` through `decision` in a
 * component of its own and no gate, `asker-recheck` is the same tree whose client issues `RecheckDecisions`
 * at once, and the others differ only in what the client does after adopting.
 */
const Staging = Schema.Literals(["none", "bare", "hide", "duplicate", "asker", "asker-recheck"]);

/** Asks `readDoc` and `adminOnly` through `decision`, not a gate, so it issues no start-up re-check. */
const Asker = Component.define({
  name: "RecheckAsker",
  model: Schema.Struct({}),
  message: Schema.Never,
  reads: qadiReads,
  queries: { answer: decision(readDoc), other: decision(adminOnly) },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h
      .el("li")
      .children(
        (gate(h.queries.answer, word("e"), h.reads.qadiSubject) ?? "") +
          (gate(h.queries.other, word("f"), h.reads.qadiSubject) ?? ""),
      ),
});

const gated = (staging: typeof Staging.Type): boolean =>
  staging !== "bare" && staging !== "asker" && staging !== "asker-recheck";

/** Stages a change right after adoption: a `Command` issued from `init` starts after every hydrated instance adopted. */
class Stage extends Command.Service<Stage>()("test/Stage", {
  args: { step: Schema.Literals(["hide", "duplicate"]) },
  success: Message,
}) {}

const StageLayer = Stage.toLayer(({ step }) => Effect.succeed(step === "hide" ? Message.Hid() : Message.Duplicated()));

/** Three gates, then the component that re-checks them once the page is adopted. */
const Page = EffectHtml.Html.component({
  name: "RecheckPage",
  props: Schema.Struct({ staging: Staging, placed: Schema.Boolean }),
  model: Schema.Struct({ shown: Schema.Boolean, duplicate: Schema.Boolean }),
  message: Message,
}).make({
  init: ($) => {
    const first = $.set({ shown: true, duplicate: false });
    return $.props.staging === "hide"
      ? first.run(Stage.make({ step: "hide" }))
      : $.props.staging === "duplicate"
        ? first.run(Stage.make({ step: "duplicate" }))
        : $.props.staging === "asker-recheck"
          ? first.run(RecheckDecisions.make({}))
          : first;
  },
  update: {
    Hid: ($) => $.evolve({ shown: false }),
    Showed: ($) => $.evolve({ shown: true }),
    Duplicated: ($) => $.evolve({ duplicate: true }),
  },
  view: (h, model) =>
    h
      .el("ul")
      .children(
        h.props.placed && RecheckOnAdoption(h, { props: {} }),
        (h.props.staging === "asker" || h.props.staging === "asker-recheck") && Asker(h, { key: "e", props: {} }),
        gated(h.props.staging) &&
          Can(h, { key: "a", props: { policy: readDoc }, view: ({ render }) => h.el("li").children(render(word("a")) ?? "") }),
        gated(h.props.staging) &&
          Can(h, { key: "b", props: { policy: adminOnly }, view: ({ render }) => h.el("li").children(render(word("b")) ?? "") }),
        gated(h.props.staging) &&
          model.shown &&
          Can(h, {
            key: "c",
            props: { policy: ownDoc, resource: ownedByAlice },
            view: ({ render }) => h.el("li").children(render(word("c")) ?? ""),
          }),
        model.duplicate && Can(h, { key: "d", props: { policy: readDoc }, view: ({ render }) => h.el("li").children(render(word("d")) ?? "") }),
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

/** The environment of one role: its decision layer, and the staging command, over a registry that already holds alice. */
const environment = <R>(role: "server" | "client", evaluate: DecisionEvaluation<R>, report?: (r: SeedSuperseded) => void) =>
  Effect.gen(function* () {
    const state = yield* stateOf(alice);
    return Layer.mergeAll(
      decisionLayer(catalog, {
        role,
        evaluate,
        ...(report === undefined ? {} : { onSeedSuperseded: report }),
      }),
      StageLayer,
    ).pipe(Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })));
  });

const count = (counter: typeof hydrationRechecksTotal) => Effect.map(Metric.value(counter), (state) => state.count);

/** What a hydration run is told: how the server rendered, how the client adopts, what its evaluation answers and what happens after. */
interface Run {
  readonly server: typeof Staging.Type;
  readonly client: typeof Staging.Type;
  /** Whether the page places `RecheckOnAdoption`; it does unless a test says not. */
  readonly placed?: boolean | undefined;
  readonly override?: SeededDecision | undefined;
  /** Makes the host's `onSeedSuperseded` throw, as a host's logging bug would. */
  readonly throwing?: boolean | undefined;
  /** What that callback throws instead of the default error, when a test needs to name it. */
  readonly thrown?: Error | undefined;
  /** Runs after the page adopted and its re-check settled; `send` is the root's. */
  readonly after?: ((send: (message: typeof Message.Type) => void) => Effect.Effect<void>) | undefined;
}

/**
 * Renders `Page` as the server role, adopts it as the client role and lets the re-check settle.
 *
 * Returns what the client asked, what it reported, each fetch's trigger, every frame the container
 * showed and the page text after.
 */
const hydrated = (run: Run) =>
  Effect.gen(function* () {
    const serverEnv = yield* environment("server", local);
    const server = yield* EffectHtml.HtmlServer.renderToHtml(Page, { staging: run.server, placed: run.placed ?? true }).pipe(Effect.provide(serverEnv));
    const markup = `<!doctype html><html><head></head><body><div id="app">${server.html}</div></body></html>`;
    const container = new DOMParser().parseFromString(markup, "text/html").getElementById("app");
    if (container === null) return yield* Effect.die("the server markup has no app element");
    const asked: Array<DecisionAsk> = [];
    const reports: Array<SeedSuperseded> = [];
    const log = MessageLog.makeMemory({ size: Infinity });
    const problems: Array<Query.Problem.Any> = [];
    const frames: Array<string> = [container.textContent ?? ""];
    new MutationObserver(() => frames.push(container.textContent ?? "")).observe(container, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    const clientEnv = yield* environment("client", disagreeingOn(asked, run.override), (report) => {
      reports.push(report);
      if (run.thrown !== undefined) throw run.thrown;
      if (run.throwing === true) throw new Error("the host's callback threw");
    });
    const rechecks = yield* count(hydrationRechecksTotal);
    const mismatches = yield* count(hydrationMismatchesTotal);
    // The client layer stays built until the re-check has settled: a layer's scope ends with the
    // effect it is provided to, and ending it interrupts the fetches the layer serves.
    return yield* Effect.gen(function* () {
      const root = yield* EffectHtml.HtmlHydrate.hydrateEffect(Page, { staging: run.client, placed: run.placed ?? true }, container, server.state).pipe(
        Effect.provideService(MessageLog.MessageLog, log),
        Effect.provideService(Query.Problems, (problem) => {
          problems.push(problem);
        }),
      );
      yield* root.adopted;
      yield* Effect.sleep("100 millis");
      if (run.after !== undefined) {
        yield* run.after((message) => root.send(message));
        yield* Effect.sleep("100 millis");
      }
      const fetched = log
        .entries()
        .flatMap((entry) => (entry._tag === "FetchStarted" && entry.query === "qadi/Decision" ? [entry] : []));
      return {
        asked,
        reports,
        problems,
        fetches: fetched.length,
        triggers: fetched.map((entry) => entry.trigger),
        frames,
        rechecked: (yield* count(hydrationRechecksTotal)) - rechecks,
        mismatched: (yield* count(hydrationMismatchesTotal)) - mismatches,
        text: container.textContent ?? "",
      };
    }).pipe(Effect.provide(clientEnv));
  }).pipe(Effect.scoped);

/** The frames that show `word`, by position. */
const showing = (frames: ReadonlyArray<string>, word: string): ReadonlyArray<number> =>
  frames.flatMap((frame, index) => (frame.includes(word) ? [index] : []));

describe("a hydrated page placing RecheckOnAdoption", () => {
  it.live("every hydrated seed is re-checked once after adoption and the changed one is reported", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({ server: "none", client: "none", override: makeSeededDeny() });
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

  it.live("a callback that throws does not lose the decision it was told about", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({ server: "none", client: "none", override: makeSeededDeny(), throwing: true });
      // The callback was reached, and the denial it was told about is what the gate shows.
      assert.strictEqual(seen.reports.length, 1);
      assert.strictEqual(seen.mismatched, 1);
      assert.strictEqual(seen.text, "a:allowedb:deniedc:denied");
    }),
  );

  it.live("a callback that throws is logged once, by the thrown value's name and nothing of its message", () =>
    Effect.gen(function* () {
      const { lines, layer } = collectingLogger();
      const seen = yield* hydrated({
        server: "none",
        client: "none",
        override: makeSeededDeny(),
        thrown: new RangeError("alice-secret"),
      }).pipe(Effect.provide(layer));
      assert.strictEqual(seen.text, "a:allowedb:deniedc:denied");
      const threw = lines.filter((line) => String(line.message) === "qadi/effect-ui: onSeedSuperseded threw");
      assert.lengthOf(threw, 1);
      assert.strictEqual(threw[0]?.level, "Warn");
      assert.deepStrictEqual(Object.entries(Object(threw[0]?.annotations)), [["qadi.thrown", "RangeError"]]);
      assert.isFalse(JSON.stringify(lines).includes("alice-secret"));
    }),
  );

  it.live("an answer that agrees with its seed reports nothing", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({ server: "none", client: "none", override: makeSeededAllow() });
      assert.strictEqual(seen.fetches, 3);
      assert.strictEqual(seen.rechecked, 3);
      assert.strictEqual(seen.mismatched, 0);
      assert.deepStrictEqual(seen.reports, []);
    }),
  );

  it.live("once the re-check's denial lands, no later frame shows the seed's allow, and none reads pending meanwhile", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({ server: "none", client: "none", override: makeSeededDeny() });
      const allowed = showing(seen.frames, "c:allowed");
      const denied = showing(seen.frames, "c:denied");
      // The seed's allow is what the first frame shows, and it is held for the re-check's whole run:
      // a waiting seed reads as its verdict under its own key (INV-QD-463), never as pending.
      assert.strictEqual(allowed[0], 0);
      assert.isAbove(denied.length, 0);
      assert.isTrue(allowed.every((index) => index < (denied[0] ?? 0)));
      assert.deepStrictEqual(showing(seen.frames, ":pending"), []);
    }),
  );

  it.live("a page with no seed issues no startup re-check fetch", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({ server: "bare", client: "bare" });
      assert.deepStrictEqual(seen.problems, []);
      assert.strictEqual(seen.fetches, 0);
      assert.strictEqual(seen.asked.length, 0);
      assert.strictEqual(seen.rechecked, 0);
    }),
  );
});

describe("a gate that is not mounted when the page is adopted", () => {
  it.live("one that leaves right after adoption is re-checked on its first watch after the window", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({
        server: "none",
        client: "hide",
        override: makeSeededDeny(),
        after: (send) => Effect.sync(() => send(Message.Showed())),
      });
      assert.deepStrictEqual(seen.problems, []);
      // The two entries a gate watched at the edge are asked by the startup invalidation. The third had no
      // watcher then, so the invalidation flagged it and its first watch asked it: three entries, three asks.
      assert.deepStrictEqual(seen.triggers, ["invalidation", "invalidation", "watch"]);
      assert.strictEqual(seen.asked.length, 3);
      assert.strictEqual(seen.rechecked, 3);
      assert.strictEqual(seen.mismatched, 1);
      assert.strictEqual(seen.reports.length, 1);
      assert.strictEqual(seen.text, "a:allowedb:deniedc:denied");
      assert.deepStrictEqual(showing(seen.frames, ":pending"), []);
    }),
  );

  it.live("one mounted in the same flush as adoption, for a question already asked, joins the seed and is re-checked with it", () =>
    Effect.gen(function* () {
      const seen = yield* hydrated({ server: "none", client: "duplicate", override: makeSeededDeny() });
      assert.deepStrictEqual(seen.problems, []);
      // The second gate shares the first's entry, so it adds no fetch: one per entry, all by the invalidation.
      assert.deepStrictEqual(seen.triggers, ["invalidation", "invalidation", "invalidation"]);
      assert.strictEqual(seen.asked.length, 3);
      assert.strictEqual(seen.rechecked, 3);
      assert.strictEqual(seen.text, "a:allowedb:deniedc:deniedd:allowed");
      assert.deepStrictEqual(showing(seen.frames, ":pending"), []);
    }),
  );
});

const STALE_WARNING = "qadi/effect-ui: a hydrated seed was re-checked before any start-up re-check ran";
const STALE_WARNING_TEXT =
  STALE_WARNING + "; place a Can, a Cannot or RecheckOnAdoption on the page so every seed is re-checked once it is adopted";

describe("a hydrated page that does not place RecheckOnAdoption (AR-118-01)", () => {
  it.live("its gates re-check every hydrated seed once after adoption, by one invalidation, and warn of nothing", () =>
    Effect.gen(function* () {
      const { lines, layer } = collectingLogger();
      const seen = yield* hydrated({ server: "none", client: "none", placed: false, override: makeSeededDeny() }).pipe(
        Effect.provide(layer),
      );
      assert.deepStrictEqual(seen.problems, []);
      // Three gates each issue the start-up re-check; the layer's latch lets only the first invalidate.
      assert.deepStrictEqual(seen.triggers, ["invalidation", "invalidation", "invalidation"]);
      assert.strictEqual(seen.asked.length, 3);
      assert.strictEqual(seen.rechecked, 3);
      assert.strictEqual(seen.mismatched, 1);
      assert.strictEqual(seen.text, "a:allowedb:deniedc:denied");
      assert.deepStrictEqual(showing(seen.frames, ":pending"), []);
      assert.isFalse(lines.some((line) => String(line.message).startsWith(STALE_WARNING)));
    }),
  );

  it.live("with no gate either, held seeds re-checked by something else are warned of once", () =>
    Effect.gen(function* () {
      const { lines, layer } = collectingLogger();
      const seen = yield* hydrated({ server: "asker", client: "asker-recheck", placed: false }).pipe(Effect.provide(layer));
      assert.deepStrictEqual(seen.problems, []);
      assert.strictEqual(seen.rechecked, 2);
      const warned = lines.filter((line) => String(line.message).startsWith(STALE_WARNING));
      assert.lengthOf(warned, 1);
      assert.strictEqual(String(warned[0]?.message), STALE_WARNING_TEXT);
      assert.strictEqual(warned[0]?.level, "Warn");
    }),
  );

  it.live("with no gate and nothing else asking, a held seed is not re-checked and nothing is warned", () =>
    Effect.gen(function* () {
      const { lines, layer } = collectingLogger();
      const seen = yield* hydrated({ server: "asker", client: "asker", placed: false }).pipe(Effect.provide(layer));
      assert.strictEqual(seen.fetches, 0);
      assert.strictEqual(seen.text, "e:allowedf:denied");
      assert.isFalse(lines.some((line) => String(line.message).startsWith(STALE_WARNING)));
    }),
  );
});
