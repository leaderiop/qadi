/**
 * Steps for `effect-ui-subject-switch.feature`.
 *
 * A DOM-free component gating on its decision is mounted on `effect/ui`'s test host, over
 * `@qadi/effect-ui`'s decision layer with local evaluation, and every answer is held back by
 * `TestClock` time so the frames between a switch and its answer can be read. The scenario's
 * scope is the World's own, so a mounted page outlives the step that mounted it and is torn down
 * with the Scenario.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { EvaluationServicesNone } from "@qadi/core";
import {
  SetSubject,
  decision,
  decisionLayer,
  gate,
  localEvaluation,
  qadiReads,
  subjectInitialValue,
} from "@qadi/effect-ui";
import type { SubjectState } from "@qadi/effect-ui";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { catalog, editor, nobody, stateNamed, stateOf } from "../effect-ui-support/Support.ts";

const feature = await loadFeature(
  fileURLToPath(new URL("./effect-ui-subject-switch.feature", import.meta.url)),
);

/** How long every answer is held back by `TestClock`. */
const HELD = "50 millis";

const Messages = UiSchema.TaggedEnum({ SwitchedTo: { name: Schema.String } });

/** A DOM-free component that renders what `gate` selects for its one decision, and switches to the subject a message names. */
const Doc = (targets: ReadonlyMap<string, NonNullable<SubjectState>>) =>
  Component.define({
    name: "Doc",
    model: Schema.Number,
    message: Messages,
    reads: qadiReads,
    queries: { answer: decision(catalog.ref("readDoc")) },
  }).make({
    init: () => 0,
    update: ($, message) =>
      Messages.match(message, {
        SwitchedTo: ({ name }) => $.run(SetSubject.make(stateNamed(targets, name))),
      }),
    view: (h) =>
      h
        .el("span")
        .children(
          gate(
            h.queries.answer,
            {
              allowed: () => `allowed:${h.reads.qadiSubject?.key ?? "?"}`,
              denied: () => "denied",
              pending: () => "pending",
            },
            h.reads.qadiSubject,
          ) ?? "",
        ),
  });

/** What a step reads of the mounted page and drives it with. */
interface Page {
  readonly text: () => string;
  readonly frames: () => ReadonlyArray<string>;
  readonly settle: Effect.Effect<void>;
  readonly switchTo: (name: string) => void;
}

interface SubjectSwitchState {
  readonly states: ReadonlyMap<string, NonNullable<SubjectState>>;
  readonly page: Page | undefined;
  /** How many frames the page had recorded when it was switched. */
  readonly switchedAt: number | undefined;
}

const initialState: SubjectSwitchState = { states: new Map(), page: undefined, switchedAt: undefined };

interface WorldShape {
  readonly scope: Scope.Scope;
  readonly state: Ref.Ref<SubjectSwitchState>;
  /** How many decisions the evaluation was asked. */
  readonly asked: Ref.Ref<number>;
}

class World extends Context.Service<World, WorldShape>()("features/effect-ui-subject-switch/World") {}

const WorldLive = Layer.effect(
  World,
  Effect.gen(function* () {
    return World.of({
      scope: yield* Effect.scope,
      state: yield* Ref.make(initialState),
      asked: yield* Ref.make(0),
    });
  }),
);

const readState = Effect.fn("effect-ui-subject-switch.readState")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

const pageOf = Effect.fn("effect-ui-subject-switch.pageOf")(function* () {
  const { page } = yield* readState();
  if (page === undefined) throw new Error("the page was never shown");
  return page;
});

/** Mounts the page for `initial` and settles it: its first frame, with every answer still held back. */
const showPage = Effect.fn("effect-ui-subject-switch.showPage")(function* (initial: SubjectState) {
  const { scope, state, asked } = yield* World;
  const { states } = yield* Ref.get(state);
  const evaluate = Effect.map(localEvaluation(EvaluationServicesNone), (answer) => (ask: Parameters<typeof answer>[0]) =>
    Ref.update(asked, (count) => count + 1).pipe(Effect.andThen(Effect.sleep(HELD)), Effect.andThen(answer(ask))),
  );
  const host = decisionLayer(catalog, { role: "client", evaluate }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(initial)] })),
    Layer.provideMerge(TestHost.layer()),
  );
  const context = yield* Layer.buildWithScope(host, scope);
  const root = yield* TestHost.mount(Doc(states), {}).pipe(
    Effect.provideContext(context),
    Effect.provideService(Scope.Scope, scope),
  );
  const settle = TestHost.settle.pipe(Effect.provideContext(context), Effect.orDie);
  yield* settle;
  const page: Page = {
    text: () => root.text(),
    frames: () => root.frames(),
    settle,
    switchTo: (name) => root.send(Messages.SwitchedTo({ name })),
  };
  yield* Ref.update(state, (s) => ({ ...s, page }));
});

describeFeature(feature, WorldLive, ({ Given, When, Then }) => {
  Given(
    "a catalog where {string} may read a document and {string} may not",
    function* (allowed: string, refused: string) {
      const { state } = yield* World;
      const states = new Map([
        [allowed, yield* stateOf(editor(allowed))],
        [refused, yield* stateOf(nobody(refused))],
      ]);
      yield* Ref.update(state, (s) => ({ ...s, states }));
    },
  );

  Given("a page holding a gate for reading the document", function* () {
    // The page is the `Doc` component above: one `decision` for the catalog's `readDoc`, read through `gate`.
    const { states } = yield* readState();
    assert.equal(states.size, 2);
  });

  Given("the page is shown to {string}", function* (name: string) {
    const { states } = yield* readState();
    yield* showPage(stateNamed(states, name));
  });

  Given("the page is shown before any subject is known", function* () {
    yield* showPage(undefined);
  });

  When("the decision is answered", function* () {
    const page = yield* pageOf();
    yield* TestClock.adjust(HELD);
    yield* page.settle;
  });

  When("the page switches to {string}", function* (name: string) {
    const { state } = yield* World;
    const page = yield* pageOf();
    yield* Ref.update(state, (s) => ({ ...s, switchedAt: page.frames().length }));
    page.switchTo(name);
    yield* page.settle;
  });

  Then("the page shows the allow for {string}", function* (name: string) {
    const { states } = yield* readState();
    const page = yield* pageOf();
    assert.equal(page.text(), `allowed:${stateNamed(states, name).key}`);
  });

  Then("the page shows {string}", function* (text: string) {
    const page = yield* pageOf();
    assert.equal(page.text(), text);
  });

  Then("no frame after the switch shows an allow", function* () {
    const { switchedAt } = yield* readState();
    const page = yield* pageOf();
    if (switchedAt === undefined) throw new Error("the page was never switched");
    const after = page.frames().slice(switchedAt);
    // The control: frames were recorded after the switch, so there is something to search.
    assert.ok(after.length > 0, "no frame was recorded after the switch");
    assert.ok(!after.some((frame) => frame.includes("allowed:")), `frames after the switch: ${after.join(" | ")}`);
  });

  Then("the page shows nothing allowed", function* () {
    const page = yield* pageOf();
    assert.ok(!page.text().includes("allowed"), `the page shows ${page.text()}`);
    assert.ok(!page.frames().some((frame) => frame.includes("allowed")), `frames: ${page.frames().join(" | ")}`);
  });

  Then("no decision has been asked", function* () {
    const { asked } = yield* World;
    assert.equal(yield* Ref.get(asked), 0);
  });
});
