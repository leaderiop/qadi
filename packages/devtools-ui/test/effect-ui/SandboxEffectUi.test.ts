// @vitest-environment happy-dom
/**
 * An Effect UI page sandboxed through `devtoolsMount` (ADR-QD-248, BEH-QD-1033, BEH-QD-1036, INV-QD-501).
 *
 * One page holds a `Can` and the dock's mount element, over a client-role `decisionLayer({ gates })`. The island's
 * controller reaches the layer's seam through `devtoolsMount`, which is the only way in. The renderer is wrapped to
 * read what it was handed (the model and the run's controller), because the Sandbox tab that drives them is a later
 * plan's panel. The host's own evaluation counts what it is asked: a sandboxed guard must ask it nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Digest from "effect/crypto/Digest";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as EffectHtml from "effect/ui/html";
import { afterEach, vi } from "vitest";
import {
  EvaluationServicesNone,
  GatePolicy,
  definePolicies,
  encodeAuthSubject,
  gateKeyOf,
  hasRole,
  makeGateRegistry,
  makeSubject,
  role,
  subjectKeyOf,
} from "@qadi/core";
import { CandidateSubject, Hold } from "@qadi/devtools";
import { Can, decisionLayer, localEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import type { DecisionEvaluation, SubjectState } from "@qadi/effect-ui";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import type { IslandInput } from "../../src/Mount.ts";
import { settle } from "./support.ts";

// What the renderer was handed, newest last.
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

const readDoc = hasRole("editor");
const catalog = definePolicies({ readDoc });
const editor = role({ name: "editor", permissions: [] });
const page = makeSubject({ id: "dave" });
const gates = makeGateRegistry();
const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: catalog.ref("readDoc") }), undefined));

/** The subject state of `subject`: its real key and itself, redacted. */
const stateOf = (subject: typeof page): Effect.Effect<NonNullable<SubjectState>> =>
  Effect.gen(function* () {
    const key = yield* subjectKeyOf(subject);
    return { key, subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(subject)))) };
  }).pipe(Effect.provide(Digest.layerWebCrypto), Effect.orDie);

const Page = EffectHtml.Html.component({
  name: "SandboxedPage",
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
        props: { policy: catalog.ref("readDoc") },
        view: ({ render }) =>
          h.el("span").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "pending" }) ?? ""),
      }),
      h.div.onMount(devtoolsMount({ gates, catalog })),
    ),
});

/** Mounts the page over a client-role decision layer whose host evaluation counts what it is asked. */
const mounted = Effect.gen(function* () {
  const state = yield* stateOf(page);
  const asked = { count: 0 };
  const host: DecisionEvaluation<Scope.Scope> = Effect.map(localEvaluation(EvaluationServicesNone), (evaluate) => (ask) => {
    asked.count += 1;
    return evaluate(ask);
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  yield* Effect.addFinalizer(() => Effect.sync(() => container.remove()));
  // Built in the test's scope, so the registry and the decision layer outlive the mount call.
  const environment = yield* Layer.build(
    Layer.merge(
      EffectHtml.BrowserHost.layer(),
      decisionLayer(catalog, { role: "client", evaluate: host, gates }).pipe(
        Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
      ),
    ),
  );
  yield* EffectHtml.BrowserHost.mountEffect(Page, {}, container).pipe(Effect.provideContext(environment));
  yield* settle;
  const input = rendered.inputs.at(-1);
  if (input === undefined) return yield* Effect.die("the dock was never rendered");
  const gateText = (): string | null => container.querySelector("span")?.textContent ?? null;
  const states = (): ReadonlyArray<string> => gates.instances().map((instance) => instance.state);
  return { asked, gateText, input, states };
});

/** Lets the sandbox's evaluation, the re-ask's poll and the page's render settle on the real clock. */
const waits = Effect.sleep("150 millis").pipe(Effect.andThen(settle));

describe("an Effect UI page sandboxed through devtoolsMount", () => {
  it.live("starts as another subject, renders the sandbox's verdict with the host asked nothing, and a reset restores the page", () =>
    Effect.gen(function* () {
      const { asked, gateText, input } = yield* mounted;
      yield* waits;
      assert.strictEqual(gateText(), "denied");
      const hostAsks = asked.count;
      assert.isAbove(hostAsks, 0);
      const { sandbox } = input.sessions;

      assert.deepStrictEqual(yield* sandbox.start(), { _tag: "Done" });
      assert.deepStrictEqual(yield* sandbox.setSubject(CandidateSubject.Role({ role: editor })), { _tag: "Done" });
      yield* waits;
      assert.strictEqual(gateText(), "allowed");
      assert.strictEqual(asked.count, hostAsks, "the host's evaluation was asked for a sandboxed guard");

      assert.deepStrictEqual(yield* sandbox.reset(), { _tag: "Done" });
      yield* waits;
      assert.strictEqual(gateText(), "denied");
      assert.strictEqual(asked.count, hostAsks);
    }).pipe(Effect.scoped),
  );

  it.live("a Pending hold reads Pending until it is released, then settles to the sandbox's verdict", () =>
    Effect.gen(function* () {
      const { gateText, input } = yield* mounted;
      const { sandbox } = input.sessions;
      yield* sandbox.start();
      yield* sandbox.setSubject(CandidateSubject.Role({ role: editor }));
      yield* waits;
      const decided = input.model.sandboxLane.getSnapshot().length;
      yield* sandbox.hold(heldKey, Hold.Pending());
      yield* waits;
      assert.strictEqual(gateText(), "pending");
      assert.strictEqual(input.model.sandboxLane.getSnapshot().length, decided, "a Pending hold answered");

      yield* sandbox.release(heldKey);
      yield* waits;
      assert.strictEqual(gateText(), "allowed");
      yield* sandbox.reset();
    }).pipe(Effect.scoped),
  );

  it.live("a Rechecking hold answers once, then holds the next ask until it is released", () =>
    Effect.gen(function* () {
      const { gateText, input, states } = yield* mounted;
      const { sandbox } = input.sessions;
      const { model } = input;
      yield* sandbox.start();
      yield* sandbox.setSubject(CandidateSubject.Role({ role: editor }));
      yield* waits;
      const decided = model.sandboxLane.getSnapshot().length;
      yield* sandbox.hold(heldKey, Hold.Rechecking());
      yield* waits;
      // Effect UI's own answers carry no subject key, so a gate reads one being re-checked as Pending whatever it held
      // (INV-QD-463): the hold shows as the first ask's pending, but the first ask was answered, which a Pending hold's is not.
      assert.deepStrictEqual(states(), ["Pending"]);
      assert.strictEqual(gateText(), "pending");
      assert.isAbove(model.sandboxLane.getSnapshot().length, decided, "the Rechecking hold's first ask was never answered");

      yield* sandbox.release(heldKey);
      yield* waits;
      assert.strictEqual(gateText(), "allowed");
      assert.deepStrictEqual(states(), ["Allowed"]);
      yield* sandbox.reset();
    }).pipe(Effect.scoped),
  );

  it.live("a hold on a pure role question, which reads no port, holds it", () =>
    Effect.gen(function* () {
      const { gateText, input } = yield* mounted;
      yield* input.sessions.sandbox.start();
      yield* input.sessions.sandbox.hold(heldKey, Hold.Pending());
      yield* waits;
      assert.strictEqual(gateText(), "pending");
      yield* input.sessions.sandbox.reset();
    }).pipe(Effect.scoped),
  );
});
