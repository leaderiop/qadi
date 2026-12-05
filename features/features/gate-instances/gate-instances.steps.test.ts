/**
 * Steps for `gate-instances.feature`.
 *
 * These scenarios render React, which no other feature file does — the property
 * under test is what a *component* records about itself, and there is no way to
 * observe that without mounting one. `@testing-library/react` and a DOM come
 * from the same devDependencies the package's own suite uses.
 *
 * The grouping is asserted over `@qadi/core`'s `GateInstance`, the one contract
 * `@qadi/react` registers into and `@qadi/devtools` reads (ADR-QD-239): the two
 * agree about what one question is because both go through `Equal.equals` over the
 * guard's `GatePolicy`.
 *
 * The registry under test is the scenario's own atom set's `gates`
 * (ADR-QD-080), which lives in World state beside the rest of the step state
 * (`policyName`/`guards`/`hooks`/`view`), per ADR-EC-009. Nothing is process-wide,
 * so nothing is reset between scenarios.
 *
 * The last scenario is the two-binding proof (ADR-QD-240): one core registry handed to
 * a React provider and to an Effect UI page's `decisionLayer`, read through the public
 * `makeDockModel` of `@qadi/devtools`. The Effect UI page runs on `effect/ui`'s DOM-free
 * test host, as `effect-ui-gates.feature`'s does, so the acceptance suite hosts it.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  EvaluationServicesNone,
  GatePolicy,
  hasPermission,
  hasRole,
  makeGateRegistry,
  makeSubject,
  permission,
} from "@qadi/core";
import type { GateInstance, GateRegistry, Policy } from "@qadi/core";
import { makeDockModel } from "@qadi/devtools";
import type { QuestionsSnapshot } from "@qadi/devtools";
import { Can as EffectUiCan, decisionLayer, localEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import type { QadiAtoms } from "@qadi/react";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { catalog, editor, stateOf } from "../effect-ui-support/Support.ts";

// Registered before `@testing-library/react` is imported: it reads `document`
// at module scope, so the order here is load-bearing rather than stylistic.
if (!GlobalRegistrator.isRegistered) GlobalRegistrator.register();

const { Can, makeQadiAtoms, QadiProvider, useCan } = await import(
  "@qadi/react"
);
const { act, cleanup, render } = await import("@testing-library/react");
const { createElement, Fragment } = await import("react");

const feature = await loadFeature(fileURLToPath(new URL("./gate-instances.feature", import.meta.url)));

const policies: Record<string, Policy> = {
  "doc:read": hasPermission(permission("doc", "read")),
  admin: hasRole("admin"),
};

const alice = makeSubject({ id: "alice", permissions: ["doc:read"] });

const atoms = () => makeQadiAtoms(EvaluationServicesNone);

const policyNamed = (name: string): Policy => {
  const found = policies[name];
  if (found === undefined) throw new Error(`no policy named ${name}`);
  return found;
};

/**
 * How many questions these guards ask: the distinct `(policy, resource)` pairs,
 * compared with `Equal.equals`.
 *
 * What the dock's Questions panel groups by. The grouping function itself is
 * package-private (ARCH-40), so this reads the same rule off core's
 * `GateInstance`: the two packages agree about what one question is because
 * both go through `Equal.equals`.
 */
const questionsAsked = (xs: ReadonlyArray<GateInstance>): number =>
  xs.filter(
    (g, i) =>
      xs.findIndex((h) => Equal.equals(h.policy, g.policy) && Equal.equals(h.resource, g.resource)) === i,
  ).length;

/** A guard with a node of its own can be pointed at; a hook has none. */
const locatable = (g: GateInstance): boolean => g.element !== undefined && g.element !== null;

const instances = Effect.fn("gate-instances.instances")(function* () {
  const { atoms: built } = yield* readState();
  const listed: ReadonlyArray<GateInstance> = built?.gates.instances() ?? [];
  return listed;
});

const theOne = Effect.fn("gate-instances.theOne")(function* () {
  const first = (yield* instances())[0];
  if (first === undefined) throw new Error("no guard is registered");
  return first;
});

interface GateInstancesWorldState {
  readonly policyName: string;
  readonly guards: number;
  readonly hooks: number;
  readonly view: { readonly unmount: () => void } | undefined;
  /** The atom set the page rendered under, whose `gates` is the registry under test. */
  readonly atoms: QadiAtoms | undefined;
  /** A second page, under its own atom set, when a scenario asks for one. */
  readonly secondPolicyName: string | undefined;
  readonly secondAtoms: QadiAtoms | undefined;
  /** The one core registry a React page and an Effect UI page both register in, when a scenario asks for it. */
  readonly sharedGates: GateRegistry | undefined;
  /** What a dock model's `questions` store held while both pages were mounted. */
  readonly modelReading: QuestionsSnapshot | undefined;
}

const initialState: GateInstancesWorldState = {
  policyName: "doc:read",
  guards: 0,
  hooks: 0,
  view: undefined,
  atoms: undefined,
  secondPolicyName: undefined,
  secondAtoms: undefined,
  sharedGates: undefined,
  modelReading: undefined,
};

export interface WorldShape {
  readonly state: Ref.Ref<GateInstancesWorldState>;
}

export class World extends Context.Service<World, WorldShape>()("features/gate-instances/World") {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      return World.of({ state: yield* Ref.make(initialState) });
    }),
  );
}

const readState = Effect.fn("gate-instances.readState")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

const patch = Effect.fn("gate-instances.patch")(function* (
  fn: (s: GateInstancesWorldState) => Partial<GateInstancesWorldState>,
) {
  const { state } = yield* World;
  yield* Ref.update(state, (s) => ({ ...s, ...fn(s) }));
});

const Probe = ({ policy }: { readonly policy: Policy }) =>
  createElement("span", null, String(useCan(policy)));

const draw = Effect.fn("gate-instances.draw")(function* (instrument: boolean) {
  const s = yield* readState();
  const policy = policyNamed(s.policyName);
  const children = [
    ...Array.from({ length: s.guards }, (_unused, index) =>
      createElement(Can, { key: `g${String(index)}`, policy, children: "control" }),
    ),
    ...Array.from({ length: s.hooks }, (_unused, index) =>
      createElement(Probe, { key: `h${String(index)}`, policy }),
    ),
  ];

  const built = atoms();
  let rendered: { readonly unmount: () => void } | undefined;
  act(() => {
    rendered = render(
      createElement(QadiProvider, {
        atoms: built,
        subject: alice,
        instrument,
        children: createElement(Fragment, null, ...children),
      }),
    );
  });
  yield* patch(() => ({ view: rendered, atoms: built }));

  if (s.secondPolicyName !== undefined) {
    const secondBuilt = atoms();
    const secondPolicy = policyNamed(s.secondPolicyName);
    act(() => {
      render(
        createElement(QadiProvider, {
          atoms: secondBuilt,
          subject: alice,
          instrument,
          children: createElement(Can, { policy: secondPolicy, children: "control" }),
        }),
      );
    });
    yield* patch(() => ({ secondAtoms: secondBuilt }));
  }
});

/** A DOM-free Effect UI page placing one `Can` for the catalog's `readDoc`. */
const effectUiPage = Component.define({ name: "SharedQuestionPage", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    EffectUiCan(h, {
      props: { policy: catalog.ref("readDoc") },
      view: ({ render }) => h.el("span").children(render({ allowed: () => "control", pending: () => "..." }) ?? ""),
    }),
});

/**
 * A React guard and an Effect UI gate on `readDoc`, both registering in `gates`, and a dock model
 * reading that registry and the React atom set's asked questions, all while both are mounted.
 */
const readThroughModel = Effect.fn("gate-instances.readThroughModel")(function* (gates: GateRegistry) {
  const built = atoms();
  const readDoc = Option.getOrThrow(catalog.resolve(catalog.ref("readDoc")));
  act(() => {
    render(
      createElement(QadiProvider, {
        atoms: built,
        subject: editor("alice"),
        instrument: true,
        gates,
        children: createElement(Can, { policy: readDoc, children: "control" }),
      }),
    );
  });

  const state = yield* stateOf(editor("alice"));
  const host = decisionLayer(catalog, {
    role: "client",
    evaluate: localEvaluation(EvaluationServicesNone),
    gates,
  }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

  return yield* Effect.gen(function* () {
    yield* TestHost.mount(effectUiPage, {});
    yield* TestHost.settle;
    const model = yield* makeDockModel();
    model.configure({ gates, questions: built.asked });
    return model.questions.getSnapshot();
  }).pipe(Effect.scoped, Effect.provide(host), Effect.orDie);
});

describeFeature(feature, World.layer, ({ AfterAllScenarios, Before, Given, When, Then }) => {
  Before(function* () {
    cleanup();
    const { state } = yield* World;
    yield* Ref.set(state, initialState);
  });

  // vitest's `isolate: false` (features/vitest.config.ts) means this file's
  // module scope — and the `GlobalRegistrator.register()` call above — is
  // never re-evaluated per file, so without this the happy-dom globals would
  // stay installed on `globalThis` for every file that runs after this one.
  AfterAllScenarios(function* () {
    // Unmount first: a tree left mounted in a document that is then
    // unregistered makes the next file's `cleanup()` throw on `removeChild`.
    cleanup();
    yield* Effect.promise(() => GlobalRegistrator.unregister());
  });

  // -------------------------------------------------------------------------
  // Given
  // -------------------------------------------------------------------------

  Given("a page with {int} guards on {string}", function* (count: number, name: string) {
    yield* patch(() => ({ guards: count, policyName: name }));
  });

  Given("a page with {int} guard on {string}", function* (count: number, name: string) {
    yield* patch(() => ({ guards: count, policyName: name }));
  });

  Given(
    "a second page, under its own atom set, with {int} guard on {string}",
    function* (_count: number, name: string) {
      yield* patch(() => ({ secondPolicyName: name }));
    },
  );

  Given("a page with {int} hook asking {string}", function* (count: number, name: string) {
    yield* patch(() => ({ hooks: count, policyName: name }));
  });

  Given("one core gate registry that a React page and an Effect UI page both register in", function* () {
    yield* patch(() => ({ sharedGates: makeGateRegistry() }));
  });

  // -------------------------------------------------------------------------
  // When
  // -------------------------------------------------------------------------

  When(
    "a React guard and an Effect UI gate ask the same question and a dock model reads the registry",
    function* () {
      const { sharedGates } = yield* readState();
      if (sharedGates === undefined) throw new Error("no shared registry was introduced");
      const reading = yield* readThroughModel(sharedGates);
      yield* patch(() => ({ modelReading: reading }));
    },
  );

  When("the page renders without instrumentation", function* () {
    yield* draw(false);
  });

  When("the page renders with instrumentation", function* () {
    yield* draw(true);
  });

  When("both pages render with instrumentation", function* () {
    yield* draw(true);
  });

  When("the page unmounts", function* () {
    const s = yield* readState();
    act(() => {
      s.view?.unmount();
    });
  });

  // -------------------------------------------------------------------------
  // Then
  // -------------------------------------------------------------------------

  Then("no guard is registered", function* () {
    assert.deepEqual(yield* instances(), []);
  });

  Then("{int} guards are registered", function* (count: number) {
    assert.equal((yield* instances()).length, count);
  });

  Then("{int} guard is registered", function* (count: number) {
    assert.equal((yield* instances()).length, count);
  });

  Then("exactly {int} guard is registered", function* (count: number) {
    // The surfaces nest, so the failure this catches is one component appearing
    // twice with the inner row labelled a hook its author never wrote.
    assert.equal((yield* instances()).length, count);
  });

  Then("they are grouped into {int} question", function* (count: number) {
    assert.equal(questionsAsked(yield* instances()), count);
  });

  Then("that guard reports the state {string}", function* (state: string) {
    assert.equal((yield* theOne()).state, state);
  });

  Then("that guard is registered by the {string} binding", function* (binding: string) {
    assert.equal((yield* theOne()).binding, binding);
  });

  Then("{int} guard can be pointed at", function* (count: number) {
    assert.equal((yield* instances()).filter(locatable).length, count);
  });

  Then("no guard can be pointed at", function* () {
    // A hook has no node of its own: enumerable, and not locatable.
    assert.equal((yield* instances()).filter(locatable).length, 0);
  });

  Then("the marker generates no box", function* () {
    const element = (yield* theOne()).element;
    assert.ok(element !== undefined && element !== null);
    // `display: contents` is the enabling condition: a wrapper with default
    // styling would reflow a flex row the moment somebody started debugging it.
    assert.equal((element as HTMLElement).style.display, "contents");
  });

  Then("the first atom set lists {int} guard on {string}", function* (count: number, name: string) {
    const { atoms: first } = yield* readState();
    assert.deepEqual(
      first?.gates.instances().map((one) => one.policy),
      Array.from({ length: count }, () => GatePolicy.Body({ policy: policyNamed(name) })),
    );
  });

  Then("the second atom set lists {int} guard on {string}", function* (count: number, name: string) {
    const { secondAtoms } = yield* readState();
    assert.deepEqual(
      secondAtoms?.gates.instances().map((one) => one.policy),
      Array.from({ length: count }, () => GatePolicy.Body({ policy: policyNamed(name) })),
    );
  });

  const askedRows = Effect.fn("gate-instances.askedRows")(function* () {
    const { modelReading } = yield* readState();
    if (modelReading === undefined) throw new Error("no dock model read the registry");
    assert.equal(modelReading.questions._tag, "Rows");
    return modelReading.questions._tag === "Rows" ? modelReading.questions.rows : [];
  });

  Then("the dock model holds {int} question asked by {int} guards", function* (questions: number, guards: number) {
    const rows = yield* askedRows();
    assert.equal(rows.length, questions);
    assert.equal(rows[0]?.asking?.length, guards);
  });

  Then(
    "the guards are registered by the {string} and the {string} binding",
    function* (first: string, second: string) {
      const rows = yield* askedRows();
      assert.deepEqual(
        rows[0]?.asking?.map((one) => one.binding).sort(),
        [first, second].sort(),
      );
    },
  );
});
