/**
 * Steps for `effect-ui-gates.feature`.
 *
 * A DOM-free page places `Can` or `Cannot` on `effect/ui`'s test host, over `@qadi/effect-ui`'s
 * real decision layer. The evaluation behind the layer is scripted, because what the scenarios
 * vary is how the decision reads (a first ask, a failure being asked again, an allow with a duty,
 * a denial, a failure) and local evaluation can only produce the allow and the denial.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { DecisionUnavailable, obligation } from "@qadi/core";
import type { SeededDecision } from "@qadi/core";
import { Can, Cannot, decisionLayer, subjectInitialValue } from "@qadi/effect-ui";
import type { CannotArms, DecisionEvaluation, DeniedOutcome, GateArms } from "@qadi/effect-ui";
import { makeSeededAllow, makeSeededDeny } from "@qadi/testing";
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { catalog, editor, stateOf } from "../effect-ui-support/Support.ts";

const feature = await loadFeature(fileURLToPath(new URL("./effect-ui-gates.feature", import.meta.url)));

/** One entry as the evaluation is asked it. */
type Ask = Parameters<Effect.Success<DecisionEvaluation<never>>>[0];

/** What a scripted evaluation answers one ask with: a decision, a failure, or never. */
type Reply = SeededDecision | DecisionUnavailable | "hold";

const unavailable = new DecisionUnavailable({ reason: "Evaluation" });

/**
 * How a decision reads as a scenario names it: the script the evaluation follows, and, for a
 * failure being asked again, how long the page waits for the second ask to be made.
 */
interface Reading {
  readonly script: (ask: Ask, index: number) => Reply;
  readonly waits: Duration.Input | undefined;
}

const allow = (ask: Ask, obligations: ReadonlyArray<ReturnType<typeof obligation>> = []): SeededDecision =>
  makeSeededAllow({ subjectKey: ask.state.key, obligations });

const readings = new Map<string, Reading>([
  ["pending", { script: () => "hold", waits: undefined }],
  ["re-checking", { script: (_ask, index) => (index === 0 ? unavailable : "hold"), waits: "5 seconds" }],
  ["allowed", { script: (ask) => allow(ask), waits: undefined }],
  [
    "allowed with an advisory duty",
    { script: (ask) => allow(ask, [obligation("note", {}, { advisory: true })]), waits: undefined },
  ],
  ["allowed with a binding duty", { script: (ask) => allow(ask, [obligation("audit")]), waits: undefined }],
  ["denied", { script: (ask) => makeSeededDeny({ subjectKey: ask.state.key }), waits: undefined }],
  ["failed", { script: () => unavailable, waits: undefined }],
]);

const readingNamed = (name: string): Reading => {
  const found = readings.get(name);
  if (found === undefined) throw new Error(`no decision reads as "${name}"`);
  return found;
};

/** Every arm renders its own name; a `denied` arm also names the outcome it stands in for. */
const allowedArm = () => "allowed";
const deniedArm = (outcome: DeniedOutcome) => `denied(${outcome._tag})`;
const obligatedArm = () => "obligated";
const pendingArm = () => "pending";
const failedArm = () => "failed";

const canArms = new Map<string, GateArms<string>>([
  [
    "every arm",
    { allowed: allowedArm, denied: deniedArm, obligated: obligatedArm, pending: pendingArm, failed: failedArm },
  ],
  ["no obligated arm", { allowed: allowedArm, denied: deniedArm, pending: pendingArm, failed: failedArm }],
  ["no failed arm", { allowed: allowedArm, denied: deniedArm, obligated: obligatedArm, pending: pendingArm }],
  ["the allowed arm alone", { allowed: allowedArm }],
]);

const cannotArms = new Map<string, CannotArms<string>>([
  ["every arm", { denied: deniedArm, pending: pendingArm, failed: failedArm }],
  ["the denied arm alone", { denied: deniedArm }],
]);

/** What a scenario placed: the gate, and the arms it gave it. */
type Placed =
  | { readonly gate: "Can"; readonly arms: GateArms<string> }
  | { readonly gate: "Cannot"; readonly arms: CannotArms<string> };

/** A DOM-free page placing one gate for `readDoc`, rendering what its arms select, or `nothing`. */
const pageOf = (placed: Placed) =>
  Component.define({
    name: "GatePage",
    model: Schema.Number,
    message: Schema.Never,
  }).make({
    init: () => 0,
    update: ($) => $.model,
    view: (h) => {
      const policy = catalog.ref("readDoc");
      return placed.gate === "Can"
        ? Can(h, {
            props: { policy },
            view: ({ render }) => h.el("span").children(render(placed.arms) ?? "nothing"),
          })
        : Cannot(h, {
            props: { policy },
            view: ({ render }) => h.el("span").children(render(placed.arms) ?? "nothing"),
          });
    },
  });

interface GatesState {
  readonly placed: Placed | undefined;
  readonly shown: string | undefined;
}

class World extends Context.Service<World, { readonly state: Ref.Ref<GatesState> }>()(
  "features/effect-ui-gates/World",
) {}

const WorldLive = Layer.effect(
  World,
  Effect.gen(function* () {
    return World.of({ state: yield* Ref.make<GatesState>({ placed: undefined, shown: undefined }) });
  }),
);

const placedOf = (gate: string, arms: string): Placed => {
  if (gate === "Can") {
    const found = canArms.get(arms);
    if (found === undefined) throw new Error(`Can has no arms called "${arms}"`);
    return { gate, arms: found };
  }
  if (gate === "Cannot") {
    const found = cannotArms.get(arms);
    if (found === undefined) throw new Error(`Cannot has no arms called "${arms}"`);
    return { gate, arms: found };
  }
  throw new Error(`no gate called "${gate}"`);
};

describeFeature(feature, WorldLive, ({ Given, When, Then }) => {
  Given("a page placing {string} with {string}", function* (gate: string, arms: string) {
    const { state } = yield* World;
    yield* Ref.update(state, (s) => ({ ...s, placed: placedOf(gate, arms) }));
  });

  When("the decision reads as {string}", function* (outcome: string) {
    const { state } = yield* World;
    const { placed } = yield* Ref.get(state);
    if (placed === undefined) throw new Error("no gate was placed");
    const reading = readingNamed(outcome);
    const subject = yield* stateOf(editor("alice"));
    let asked = 0;
    const evaluate = Effect.sync(
      () => (ask: Ask) => {
        const reply = reading.script(ask, asked++);
        return reply === "hold"
          ? Effect.never
          : reply instanceof DecisionUnavailable
            ? Effect.fail(reply)
            : Effect.succeed(reply);
      },
    );
    const host = decisionLayer(catalog, { role: "client", evaluate }).pipe(
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(subject)] })),
      Layer.provideMerge(TestHost.layer()),
    );
    const shown = yield* Effect.gen(function* () {
      const root = yield* TestHost.mount(pageOf(placed), {});
      yield* TestHost.settle;
      if (reading.waits !== undefined) {
        yield* TestClock.adjust(reading.waits);
        yield* TestHost.settle;
      }
      return root.text();
    }).pipe(Effect.scoped, Effect.provide(host), Effect.orDie);
    yield* Ref.update(state, (s) => ({ ...s, shown }));
  });

  Then("the gate renders {string}", function* (expected: string) {
    const { state } = yield* World;
    assert.equal((yield* Ref.get(state)).shown, expected);
  });
});
