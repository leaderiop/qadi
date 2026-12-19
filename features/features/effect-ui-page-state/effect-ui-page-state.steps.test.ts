/**
 * Steps for `effect-ui-page-state.feature`.
 *
 * The state read is a real server render's: a page of two gates and the re-check component, run
 * through `Renderer.prerender` on the test host in the server role, and edited as text where a
 * scenario needs a payload no server would write. What a scenario asserts is the reading
 * `readPageState` returns. The counting scenario reads what the dock reads: `@qadi/devtools`'
 * `hydrationActivity` over the default registry, before and after the page reads its states.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { EvaluationServicesNone } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { hydrationActivity } from "@qadi/devtools";
import type { HydrationActivity } from "@qadi/devtools";
import {
  Can,
  RecheckOnAdoption,
  decisionLayer,
  localEvaluation,
  readPageState,
  subjectInitialValue,
} from "@qadi/effect-ui";
import type { PageStateReading } from "@qadi/effect-ui";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, Query, Renderer } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { catalog, editor, nobody, stateOf } from "../effect-ui-support/Support.ts";

const feature = await loadFeature(fileURLToPath(new URL("./effect-ui-page-state.feature", import.meta.url)));

const readDoc = catalog.ref("readDoc");
const adminOnly = catalog.ref("adminOnly");

/** A DOM-free page of two gates, an allow and a denial for an editor, and the re-check component an app places once. */
const Page = Component.define({
  name: "StatePage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h
      .el("div")
      .children(
        RecheckOnAdoption(h, { props: {} }),
        Can(h, {
          key: "a",
          props: { policy: readDoc },
          view: ({ render }) => h.el("i").children(render({ allowed: () => "a", denied: () => "-", pending: () => "…" }) ?? ""),
        }),
        Can(h, {
          key: "b",
          props: { policy: adminOnly },
          view: ({ render }) => h.el("i").children(render({ allowed: () => "b", denied: () => "-", pending: () => "…" }) ?? ""),
        }),
      ),
});

/** The state a server render of `Page` hands the client, for `who`. */
const serverStateFor = (who: AuthSubject) =>
  Effect.gen(function* () {
    const subject = yield* stateOf(who);
    const layer = decisionLayer(catalog, { role: "server", evaluate: localEvaluation(EvaluationServicesNone) }).pipe(
      Layer.provideMerge(Query.layer()),
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(subject)] })),
      Layer.provideMerge(TestHost.layer()),
    );
    // A `TestHost` holds the render's fetches as tasks until `settle` drains them, so one runs beside it.
    return yield* Effect.gen(function* () {
      const rendering = yield* Effect.forkChild(Renderer.prerender(Page, {}));
      yield* Effect.yieldNow;
      yield* TestHost.settle;
      return (yield* Fiber.join(rendering)).state;
    }).pipe(Effect.scoped, Effect.provide(layer), Effect.orDie);
  });

const Tuple = Schema.Tuple([Schema.String, Schema.Literals([0, 1]), Schema.Unknown, Schema.Number]);
type Tuple = typeof Tuple.Type;
const Shipped = Schema.Struct({ "~query": Schema.Struct({ "qadi/Decision": Schema.Array(Tuple) }) });
const Plain = Schema.Record(Schema.String, Schema.Unknown);

/** The dehydrated decision entries of a server render's state. */
const entriesOf = (state: Renderer.State): ReadonlyArray<Tuple> =>
  Schema.decodeUnknownSync(Shipped)(state)["~query"]["qadi/Decision"];

/** `state` as page text with its decision entries replaced. */
const textWith = (state: Renderer.State, entries: ReadonlyArray<Tuple>): string =>
  JSON.stringify({ ...state, "~query": { ...Schema.decodeUnknownSync(Plain)(state["~query"]), "qadi/Decision": entries } });

/** `depth` nested arrays, built as text so no recursive `JSON.stringify` ever meets them. */
const nested = (depth: number): string => "[".repeat(depth) + "]".repeat(depth);

interface PageStateWorld {
  readonly own: Renderer.State | undefined;
  readonly other: Renderer.State | undefined;
  readonly reading: PageStateReading | undefined;
  readonly before: HydrationActivity | undefined;
}

class World extends Context.Service<World, { readonly state: Ref.Ref<PageStateWorld> }>()(
  "features/effect-ui-page-state/World",
) {}

const WorldLive = Layer.effect(
  World,
  Effect.gen(function* () {
    return World.of({ state: yield* Ref.make<PageStateWorld>({ own: undefined, other: undefined, reading: undefined, before: undefined }) });
  }),
);

const readState = Effect.fn("effect-ui-page-state.readState")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

/** The state the server wrote for the scenario's own subject. */
const ownState = Effect.fn("effect-ui-page-state.ownState")(function* () {
  const { own } = yield* readState();
  if (own === undefined) throw new Error("no server render was made");
  return own;
});

/** Reads `text` as the browser would and keeps the reading. */
const readText = Effect.fn("effect-ui-page-state.readText")(function* (text: string) {
  const { state } = yield* World;
  const reading = yield* readPageState(text);
  yield* Ref.update(state, (s) => ({ ...s, reading }));
});

const readingOf = Effect.fn("effect-ui-page-state.readingOf")(function* () {
  const { reading } = yield* readState();
  if (reading === undefined) throw new Error("no state was read");
  return reading;
});

/** One reason's count in a hydration reading, zero when the reading lists none. */
const droppedUnder = (activity: HydrationActivity, reason: string): number =>
  activity.drops.find((drop) => drop.reason === reason)?.count ?? 0;

/** Every reason's count in a hydration reading, summed. */
const droppedTotal = (activity: HydrationActivity): number =>
  activity.drops.reduce((sum, drop) => sum + drop.count, 0);

/** The activity the dock reads now, and the one the scenario read before the page read its states. */
const activityNow = Effect.fn("effect-ui-page-state.activityNow")(function* () {
  const { before } = yield* readState();
  if (before === undefined) throw new Error("the dock's hydration activity was not read first");
  return { before, after: yield* hydrationActivity };
});

describeFeature(feature, WorldLive, ({ Given, When, Then }) => {
  Given("a server render of a page with two gates for {string}", function* (name: string) {
    const { state } = yield* World;
    const own = yield* serverStateFor(editor(name));
    // The control: the page really shipped its two decisions, so a refusal has entries to count.
    assert.equal(entriesOf(own).length, 2);
    yield* Ref.update(state, (s) => ({ ...s, own }));
  });

  Given("a server render of the same page for {string}", function* (name: string) {
    const { state } = yield* World;
    const other = yield* serverStateFor(nobody(name));
    yield* Ref.update(state, (s) => ({ ...s, other }));
  });

  Given("the dock's hydration activity is read", function* () {
    const { state } = yield* World;
    const before = yield* hydrationActivity;
    yield* Ref.update(state, (s) => ({ ...s, before }));
  });

  When("the page reads the state as the server wrote it, then one state for each of the six refusals", function* () {
    const own = yield* ownState();
    const { other } = yield* readState();
    const foreign = other === undefined ? undefined : entriesOf(other)[0];
    const [first, ...rest] = entriesOf(own);
    if (foreign === undefined || first === undefined) throw new Error("a render shipped no decision");
    const failed: Tuple = [first[0], 1, [{ _tag: "DecisionUnavailable", reason: "Evaluation" }], first[3]];
    yield* readText(JSON.stringify(own));
    yield* readText("{");
    yield* readText(nested(50_000));
    yield* readText("[]");
    yield* readText(JSON.stringify({ ...own, "~static": true }));
    yield* readText(textWith(own, [...entriesOf(own), foreign]));
    yield* readText(textWith(own, [failed, ...rest]));
  });

  When("the page reads the state as the server wrote it", function* () {
    yield* readText(JSON.stringify(yield* ownState()));
  });

  When("the page reads the state with one of bob's entries added", function* () {
    const own = yield* ownState();
    const { other } = yield* readState();
    const foreign = other === undefined ? undefined : entriesOf(other)[0];
    if (foreign === undefined) throw new Error("the other render shipped no decision");
    yield* readText(textWith(own, [...entriesOf(own), foreign]));
  });

  When("the page reads the state marked static", function* () {
    const own = yield* ownState();
    yield* readText(JSON.stringify({ ...own, "~static": true }));
  });

  When("the page reads the state with one decision recorded as a failure", function* () {
    const own = yield* ownState();
    const [first, ...rest] = entriesOf(own);
    if (first === undefined) throw new Error("the page shipped no decision");
    const failed: Tuple = [first[0], 1, [{ _tag: "DecisionUnavailable", reason: "Evaluation" }], first[3]];
    yield* readText(textWith(own, [failed, ...rest]));
  });

  When("the page reads a payload nested {int} levels deep", function* (depth: number) {
    yield* readText(nested(depth));
  });

  When("the page reads the text {string}", function* (text: string) {
    yield* readText(text);
  });

  Then("the state is adopted whole", function* () {
    const reading = yield* readingOf();
    const own = yield* ownState();
    assert.equal(reading._tag, "Adopt");
    if (reading._tag === "Adopt") assert.deepEqual({ ...reading.state }, own);
  });

  Then("the page renders fresh, refusing {string}", function* (tag: string) {
    const reading = yield* readingOf();
    assert.equal(reading._tag, "Fresh");
    if (reading._tag === "Fresh") assert.equal(reading.refusal._tag, tag);
  });

  Then("the dock's hydration activity shows {int} more dropped", function* (count: number) {
    const { before, after } = yield* activityNow();
    assert.equal(droppedTotal(after) - droppedTotal(before), count);
  });

  Then("{string} rose by {int}", function* (reason: string, count: number) {
    const { before, after } = yield* activityNow();
    assert.equal(droppedUnder(after, reason) - droppedUnder(before, reason), count);
  });

  Then("the dock's hydration activity shows {int} more seeded", function* (count: number) {
    const { before, after } = yield* activityNow();
    assert.equal(after.seeded - before.seeded, count);
  });

  Then("{int} decision entries are discarded", function* (count: number) {
    const reading = yield* readingOf();
    assert.equal(reading._tag === "Fresh" ? reading.entries : undefined, count);
  });
});
