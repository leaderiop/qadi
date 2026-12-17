// @vitest-environment happy-dom
/**
 * Viewing an Effect UI page as another subject through the sandbox (ADR-QD-248, BEH-QD-1041, BEH-QD-1042, DVEXR-03).
 *
 * The page holds a `Can` and the dock's mount element over a client-role `decisionLayer({ gates })`; the renderer is wrapped only to
 * read what it was handed (the model and the run's controller), because the Sandbox tab's subject choice is a later plan's panel.
 * One test switches from alice to bob with bob's question held, and one adopts a server render whose seed is the real user's allow
 * and views the page as a subject with the same grants.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as EffectHtml from "effect/ui/html";
import { afterEach, vi } from "vitest";
import {
  AttributeResolver,
  EvaluationServicesNone,
  GatePolicy,
  definePolicies,
  encodeAuthSubject,
  eq,
  gateKeyOf,
  hasAttribute,
  hasRole,
  literal,
  makeGateRegistry,
  makeSubject,
  subjectKeyOf,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { CandidateSubject, Hold } from "@qadi/devtools";
import { Can, decisionLayer, localEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import type { DecisionEvaluation, SubjectState } from "@qadi/effect-ui";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import type { IslandInput } from "../../src/Mount.ts";
import { settle } from "./support.ts";

const rendered = vi.hoisted((): { inputs: Array<IslandInput> } => ({ inputs: [] }));
vi.mock("../../src/dock/Renderer.tsx", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/dock/Renderer.tsx")>();
  return {
    ...actual,
    dockRenderer: {
      render: (input: Parameters<typeof actual.dockRenderer.render>[0]) => {
        rendered.inputs.push(input);
        return actual.dockRenderer.render(input);
      },
    },
  };
});

afterEach(() => {
  rendered.inputs.length = 0;
});

/** The subject state of `subject`: its real key and itself, redacted, as a page's decision layer starts from. */
const stateOf = (subject: AuthSubject): Effect.Effect<NonNullable<SubjectState>> =>
  Effect.gen(function* () {
    const key = yield* subjectKeyOf(subject);
    return { key, subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(subject)))) };
  }).pipe(Effect.provide(Digest.layerWebCrypto), Effect.orDie);

const readDoc = hasRole("editor");
const standing = hasAttribute("standing", eq(literal("good")));
const catalog = definePolicies({ readDoc, standing });
const alice = makeSubject({ id: "alice", roles: ["editor"] });
const bob = makeSubject({ id: "bob" });

/** A page of one gate for `ref`, over the dock's mount element on `gates`. */
const pageOf = (ref: "readDoc" | "standing", gates: ReturnType<typeof makeGateRegistry>) =>
  EffectHtml.Html.component({
    name: "ViewAsPage",
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: ($) => $.set({}),
    update: ($) => $.model,
    view: (h) =>
      h.div.children(
        Can(h, {
          key: "a",
          props: { policy: catalog.ref(ref) },
          view: ({ render }) =>
            h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "pending" }) ?? ""),
        }),
        h.div.onMount(devtoolsMount({ gates, catalog })),
      ),
  });

/** Lets the sandbox's evaluation, the re-ask's poll and the page's render settle on the real clock. */
const waits = Effect.sleep("150 millis").pipe(Effect.andThen(settle));

describe("switching the subject on an Effect UI page", () => {
  it.live("leaves no alice verdict on a bob guard, with bob's question held mid-evaluation", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(makeSubject({ id: "dave" }));
      const host: DecisionEvaluation<Scope.Scope> = localEvaluation(EvaluationServicesNone);
      const container = document.createElement("div");
      document.body.appendChild(container);
      yield* Effect.addFinalizer(() => Effect.sync(() => container.remove()));
      const environment = yield* Layer.build(
        Layer.merge(
          EffectHtml.BrowserHost.layer(),
          decisionLayer(catalog, { role: "client", evaluate: host, gates }).pipe(
            Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] })),
          ),
        ),
      );
      yield* EffectHtml.BrowserHost.mountEffect(pageOf("readDoc", gates), {}, container).pipe(Effect.provideContext(environment));
      yield* settle;
      const input = rendered.inputs.at(-1);
      if (input === undefined) return yield* Effect.die("the dock was never rendered");
      const { sandbox } = input.sessions;
      const text = (): string | null => container.querySelector("span")?.textContent ?? null;
      const ids = (): ReadonlyArray<string | undefined> => gates.instances().map((instance) => instance.decisionId);
      const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: catalog.ref("readDoc") }), undefined));

      yield* sandbox.start();
      yield* sandbox.setSubject(CandidateSubject.Typed({ subject: alice }));
      yield* waits;
      assert.strictEqual(text(), "allowed");
      const aliceId = ids()[0];
      assert.isString(aliceId);

      yield* sandbox.hold(heldKey, Hold.Pending());
      yield* waits;
      const seen: Array<string | undefined> = [];
      const texts: Array<string | null> = [];
      const stop = gates.subscribe(() => {
        seen.push(...ids());
        texts.push(text());
      });
      yield* sandbox.setSubject(CandidateSubject.Typed({ subject: bob }));
      yield* waits;
      assert.strictEqual(text(), "pending");

      yield* sandbox.release(heldKey);
      yield* waits;
      stop();
      assert.strictEqual(text(), "denied");
      assert.notInclude(texts, "allowed", "an alice verdict was rendered for bob's guard");
      assert.notInclude(seen, aliceId);
      assert.notStrictEqual(ids()[0], aliceId);
      yield* sandbox.reset();
    }).pipe(Effect.scoped),
  );
});

describe("a seed of the real user viewed as a subject with identical grants", () => {
  const real = makeSubject({ id: "u1", attributes: { standing: "good" } });
  const twin = makeSubject({ id: "twin", attributes: { standing: "good" } });
  const resolving = (resolve: () => Effect.Effect<unknown>) =>
    Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve }));

  it.live("reads Pending, then the sandbox's own verdict, never the server's seed", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(real);
      const environment = (role: "server" | "client", evaluate: DecisionEvaluation<Scope.Scope>, gates = makeGateRegistry()) =>
        decisionLayer(catalog, { role, evaluate, gates }).pipe(
          Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
        );
      const serverGates = makeGateRegistry();
      const server = yield* EffectHtml.HtmlServer.renderToHtml(pageOf("standing", serverGates), {}).pipe(
        Effect.provide(environment("server", localEvaluation(resolving(() => Effect.succeed("good"))), serverGates)),
      );
      const markup = `<!doctype html><html><head></head><body><div id="app">${server.html}</div></body></html>`;
      const container = new DOMParser().parseFromString(markup, "text/html").getElementById("app");
      if (container === null) return yield* Effect.die("the server markup has no app element");
      assert.strictEqual(container.querySelector("span")?.textContent, "allowed");

      const gates = makeGateRegistry();
      // The host's own evaluation never answers: the seed is all the page has, and it waits to be re-checked.
      const host: DecisionEvaluation<Scope.Scope> = Effect.succeed(() => Effect.never);
      const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: catalog.ref("standing") }), undefined));

      return yield* Effect.gen(function* () {
        const root = yield* EffectHtml.HtmlHydrate.hydrateEffect(pageOf("standing", gates), {}, container, server.state);
        yield* root.adopted;
        yield* waits;
        const text = (): string | null => container.querySelector("span")?.textContent ?? null;
        const ids = (): ReadonlyArray<string | undefined> => gates.instances().map((instance) => instance.decisionId);
        const seedId = ids()[0];
        assert.isString(seedId);
        assert.strictEqual(text(), "allowed");
        const input = rendered.inputs.at(-1);
        if (input === undefined) return yield* Effect.die("the dock was never rendered");
        const { sandbox } = input.sessions;

        const seen: Array<string | undefined> = [];
        const stop = gates.subscribe(() => seen.push(...ids()));
        assert.deepStrictEqual(yield* sandbox.start(), { _tag: "Done" });
        yield* sandbox.hold(heldKey, Hold.Pending());
        yield* waits;
        assert.deepStrictEqual(yield* sandbox.setSubject(CandidateSubject.Typed({ subject: twin })), { _tag: "Done" });
        yield* waits;
        assert.strictEqual(text(), "pending");

        yield* sandbox.release(heldKey);
        yield* waits;
        stop();
        assert.strictEqual(text(), "allowed");
        assert.notStrictEqual(ids()[0], seedId);
        assert.notInclude(seen, seedId);
        yield* sandbox.reset();
      }).pipe(Effect.provide(Layer.merge(EffectHtml.BrowserHost.layer(), environment("client", host, gates))), Effect.scoped);
    }).pipe(Effect.scoped),
  );
});
