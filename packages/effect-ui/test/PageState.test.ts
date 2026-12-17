/**
 * `readPageState` (BEH-QD-896): a server page's state is adopted whole or discarded whole.
 *
 * The state under test is a real server render's, from `Renderer.prerender` under `TestHost` in the
 * server role, edited as text where a test needs a payload the server would never write.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, MAX_DECODE_DEPTH, hydrationDroppedTotal, hydrationSeededTotal, makeSubject } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, Query, Renderer } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { readPageState } from "../src/PageState.ts";
import type { PageStateReading } from "../src/PageState.ts";
import { RecheckOnAdoption } from "../src/Recheck.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

const readDoc = catalog.ref("readDoc");
const adminOnly = catalog.ref("adminOnly");

/** A DOM-free page of two gates, an allow and a denial for alice, and the re-check component an app places once. */
const Page = Component.define({
  name: "StatePage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("div").children(
      RecheckOnAdoption(h, { props: {} }),
      Can(h, { key: "a", props: { policy: readDoc }, view: ({ render }) => h.el("i").children(render({ allowed: () => "a", denied: () => "-", pending: () => "…" }) ?? "") }),
      Can(h, { key: "b", props: { policy: adminOnly }, view: ({ render }) => h.el("i").children(render({ allowed: () => "b", denied: () => "-", pending: () => "…" }) ?? "") }),
    ),
});

/** The state a server render of `Page` hands the client, for `who`. */
const serverStateFor = (who: AuthSubject) => Effect.gen(function* () {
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
  }).pipe(Effect.scoped, Effect.provide(layer));
});

const serverState = serverStateFor(alice);

describe("readPageState", () => {
  it.effect("a server-rendered page's state is adopted", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      // The control: the page really shipped its two decisions and the re-check marker beside them.
      const shipped = state["~query"];
      assert.isTrue(Predicate.isObject(shipped));
      if (Predicate.isObject(shipped)) {
        assert.deepStrictEqual(Object.keys(shipped).sort(), ["qadi/Decision", "qadi/HydrationMarker"]);
        assert.lengthOf(Array.isArray(shipped["qadi/Decision"]) ? shipped["qadi/Decision"] : [], 2);
      }
      const reading = yield* readPageState(JSON.stringify(state));
      assert.strictEqual(reading._tag, "Adopt");
      if (reading._tag === "Adopt") assert.deepStrictEqual({ ...reading.state }, state);
    }),
  );
});

const Tuple = Schema.Tuple([Schema.String, Schema.Literals([0, 1]), Schema.Unknown, Schema.Number]);
type Tuple = typeof Tuple.Type;
const Shipped = Schema.Struct({ "~query": Schema.Struct({ "qadi/Decision": Schema.Array(Tuple) }) });
const Plain = Schema.Record(Schema.String, Schema.Unknown);
const JsonRecord = Schema.fromJsonString(Plain);

/** The dehydrated decision entries of a server render's state. */
const entriesOf = (state: Renderer.State): ReadonlyArray<Tuple> =>
  Schema.decodeUnknownSync(Shipped)(state)["~query"]["qadi/Decision"];

/** `state` as page text with its decision entries replaced. */
const textWith = (state: Renderer.State, entries: ReadonlyArray<Tuple>): string =>
  JSON.stringify({ ...state, "~query": { ...Schema.decodeUnknownSync(Plain)(state["~query"]), "qadi/Decision": entries } });

/** `state` as page text with `edit` applied to its envelope. */
const textEdited = (state: Renderer.State, edit: (envelope: typeof Plain.Type) => typeof Plain.Type): string =>
  JSON.stringify(edit(Schema.decodeUnknownSync(Plain)(state)));

/** A tuple whose seed is `edit` of its own. */
const withSeed = ([key, tag, seed, at]: Tuple, edit: (seed: typeof Plain.Type) => unknown): Tuple => [
  key,
  tag,
  edit(Schema.decodeUnknownSync(Plain)(seed)),
  at,
];

/** A tuple whose args name `subject`. */
const withArgsSubject = ([key, tag, seed, at]: Tuple, subject: string): Tuple => [
  JSON.stringify({ ...Schema.decodeUnknownSync(JsonRecord)(key), subject }),
  tag,
  seed,
  at,
];

/** What a reading says, as one line: `Adopt`, or the refusal and the entries discarded. */
const outcome = (reading: PageStateReading): string =>
  reading._tag === "Adopt" ? "Adopt" : `${reading.refusal._tag}:${reading.entries}`;

/** `depth` nested arrays, built as text so no recursive `JSON.stringify` ever meets them. */
const nested = (depth: number): string => "[".repeat(depth) + "]".repeat(depth);

const refusalCounts = Effect.map(Metric.value(hydrationDroppedTotal), (state) => state.occurrences);

describe("readPageState refuses the payload whole", () => {
  it.effect("empty text is NotJson", () =>
    Effect.gen(function* () {
      assert.strictEqual(outcome(yield* readPageState("")), "NotJson:0");
      assert.strictEqual(outcome(yield* readPageState("{")), "NotJson:0");
    }),
  );

  it.effect("a 50 000-level payload is TooDeep, never a RangeError", () =>
    Effect.gen(function* () {
      assert.strictEqual(outcome(yield* readPageState(nested(50_000))), "TooDeep:0");
      assert.strictEqual(outcome(yield* readPageState(`{"~props":${nested(50_000)}}`)), "TooDeep:0");
      assert.strictEqual(outcome(yield* readPageState(`{"/a":{"inner":${nested(50_000)}}}`)), "TooDeep:0");
    }),
  );

  it.effect("a payload exactly MAX_DECODE_DEPTH deep is read and one level deeper is TooDeep", () =>
    Effect.gen(function* () {
      // The envelope object is the root, depth 0, so its innermost array of `n` is at depth `n`.
      assert.strictEqual(outcome(yield* readPageState(`{"~props":${nested(MAX_DECODE_DEPTH)}}`)), "Adopt");
      assert.strictEqual(outcome(yield* readPageState(`{"~props":${nested(MAX_DECODE_DEPTH + 1)}}`)), "TooDeep:0");
    }),
  );

  it.effect("an envelope that is not the renderer's is Malformed", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      assert.strictEqual(outcome(yield* readPageState("[]")), "Malformed:0");
      assert.strictEqual(outcome(yield* readPageState("null")), "Malformed:0");
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~static": "yes" })))), "Malformed:0");
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~query": [] })))), "Malformed:0");
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~deferred": [1] })))), "Malformed:0");
    }),
  );

  it.effect("~static true is Static, counting the decision entries it discards", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~static": true })))), "Static:2");
    }),
  );

  it.effect("a payload with no decision entries is adopted with zero entries", () =>
    Effect.gen(function* () {
      const reading = yield* readPageState(JSON.stringify({ "~key": "k" }));
      assert.strictEqual(reading._tag, "Adopt");
      const without = yield* readPageState(
        textEdited(yield* serverState, (e) => ({ ...e, "~query": { "qadi/HydrationMarker": [] } })),
      );
      assert.strictEqual(outcome(without), "Adopt");
      const empty = yield* readPageState(textWith(yield* serverState, []));
      assert.strictEqual(outcome(empty), "Adopt");
    }),
  );

  it.effect("decision entries with no server marker beside them are Malformed, so a page cannot opt out of the re-check", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const marker = (entry: unknown): string =>
        textEdited(state, (e) => ({ ...e, "~query": { ...Schema.decodeUnknownSync(Plain)(e["~query"]), "qadi/HydrationMarker": entry } }));
      const query = Schema.decodeUnknownSync(Plain)(state["~query"]);
      const shipped = Schema.decodeUnknownSync(Schema.Array(Tuple))(query["qadi/HydrationMarker"]);
      const [first] = shipped;
      if (first === undefined) return assert.fail("the page shipped no marker");
      // The control: the marker as the server wrote it is adopted.
      assert.strictEqual(outcome(yield* readPageState(marker(shipped))), "Adopt");
      const { "qadi/HydrationMarker": _marker, ...withoutMarker } = query;
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~query": withoutMarker })))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(marker([[first[0], 0, "client", first[3]]]))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(marker([]))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(marker([first, [first[0], 0, "client", first[3]]]))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(marker("server"))), "Malformed:2");
      // The client peeks the marker with `{}`, so a decoy under any other args key must not count.
      assert.strictEqual(first[0], "{}");
      assert.strictEqual(outcome(yield* readPageState(marker([["x", 0, "server", first[3]]]))), "Malformed:2");
    }),
  );

  it.effect("a marker with no decision entries is adopted whatever it says", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const query = Schema.decodeUnknownSync(Plain)(state["~query"]);
      const { "qadi/Decision": _decisions, ...markerOnly } = query;
      const asClient = { ...markerOnly, "qadi/HydrationMarker": [["{}", 0, "client", 0]] };
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~query": asClient })))), "Adopt");
    }),
  );

  it.effect("a decision failure entry is Failure", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const [first, ...rest] = entriesOf(state);
      if (first === undefined) return assert.fail("the page shipped no decision");
      const failed: Tuple = [first[0], 1, [{ _tag: "DecisionUnavailable", reason: "Evaluation" }], first[3]];
      assert.strictEqual(outcome(yield* readPageState(textWith(state, [failed, ...rest]))), "Failure:2");
    }),
  );

  it.effect("an undecodable seed is Malformed", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const [first, ...rest] = entriesOf(state);
      if (first === undefined) return assert.fail("the page shipped no decision");
      const broken = (seed: unknown): string => textWith(state, [[first[0], 0, seed, first[3]], ...rest]);
      assert.strictEqual(outcome(yield* readPageState(broken({ _tag: "Allow" }))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(broken("allow"))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(broken(null))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(broken({ ...Schema.decodeUnknownSync(Plain)(first[2]), extra: 1 }))), "Malformed:2");
    }),
  );

  it.effect("a seed with no subject key is Malformed", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const [first, ...rest] = entriesOf(state);
      if (first === undefined) return assert.fail("the page shipped no decision");
      const keyless = withSeed(first, ({ subjectKey: _key, ...seed }) => seed);
      assert.strictEqual(outcome(yield* readPageState(textWith(state, [keyless, ...rest]))), "Malformed:2");
    }),
  );

  it.effect("an undecodable args key is Malformed", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const [first, ...rest] = entriesOf(state);
      if (first === undefined) return assert.fail("the page shipped no decision");
      const keyed = (key: string): string => textWith(state, [[key, first[1], first[2], first[3]], ...rest]);
      assert.strictEqual(outcome(yield* readPageState(keyed("{"))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(keyed('{"policy":"readDoc"}'))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(keyed(`{"subject":"s","extra":1}`))), "Malformed:2");
    }),
  );

  it.effect("a decision list that is not a list of tuples is Malformed", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const listed = (list: unknown): string =>
        textEdited(state, (e) => ({ ...e, "~query": { ...Schema.decodeUnknownSync(Plain)(e["~query"]), "qadi/Decision": list } }));
      assert.strictEqual(outcome(yield* readPageState(listed(5))), "Malformed:0");
      assert.strictEqual(outcome(yield* readPageState(listed(["a", "b"]))), "Malformed:2");
      assert.strictEqual(outcome(yield* readPageState(listed([["k", 2, null, 0]]))), "Malformed:1");
    }),
  );

  it.effect("one entry naming another subject key refuses the whole payload as ForeignSubject, counting every decision entry", () =>
    Effect.gen(function* () {
      const aliceState = yield* serverState;
      const bobEntries = entriesOf(yield* serverStateFor(bob));
      const [own, other] = [entriesOf(aliceState), bobEntries[0]];
      if (other === undefined) return assert.fail("the page shipped no decision");
      assert.strictEqual(outcome(yield* readPageState(textWith(aliceState, [...own, other]))), "ForeignSubject:3");
      // The offending entry first, then the subject's own: the order does not matter.
      assert.strictEqual(outcome(yield* readPageState(textWith(aliceState, [other, ...own]))), "ForeignSubject:3");
    }),
  );

  it.effect("a seed whose key differs from its args' subject is ForeignSubject", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const [first, ...rest] = entriesOf(state);
      const bobKey = (yield* stateOf(bob)).key;
      if (first === undefined) return assert.fail("the page shipped no decision");
      const crossed = withSeed(first, (seed) => ({ ...seed, subjectKey: bobKey }));
      assert.strictEqual(outcome(yield* readPageState(textWith(state, [crossed, ...rest]))), "ForeignSubject:2");
    }),
  );

  it.effect("keys that differ only in normalization form are ForeignSubject", () =>
    Effect.gen(function* () {
      const composed = makeSubject({ id: "Jos\u00e9" });
      const key = (yield* stateOf(composed)).key;
      const state = yield* serverStateFor(composed);
      const [first, ...rest] = entriesOf(state);
      if (first === undefined) return assert.fail("the page shipped no decision");
      const decomposed = key.normalize("NFD");
      assert.notStrictEqual(decomposed, key);
      // The control: the payload as the server wrote it is adopted.
      assert.strictEqual(outcome(yield* readPageState(textWith(state, [first, ...rest]))), "Adopt");
      const altered = withArgsSubject(first, decomposed);
      assert.strictEqual(outcome(yield* readPageState(textWith(state, [altered, ...rest]))), "ForeignSubject:2");
      const alteredSeed = withSeed(first, (seed) => ({ ...seed, subjectKey: decomposed }));
      assert.strictEqual(outcome(yield* readPageState(textWith(state, [alteredSeed, ...rest]))), "ForeignSubject:2");
    }),
  );

  it.effect("another query's entries are accepted as they are, a tuple that is not the dehydrated shape included", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const other = textEdited(state, (e) => ({
        ...e,
        "~query": { ...Schema.decodeUnknownSync(Plain)(e["~query"]), "other/Query": ["not a tuple", 7], "other/Two": [["k", 9, null, "x"]] },
        "/Unrelated[x]": { whatever: true },
      }));
      // effect/ui skips what it cannot decode and ignores a malformed `~query` whole (availability only), so the
      // reader checks the envelope and the decision entries, not another query's.
      assert.strictEqual(outcome(yield* readPageState(other)), "Adopt");
    }),
  );
});

describe("readPageState counts what it refuses", () => {
  it.effect("each Fresh reading counts one under its refusal's mapped reason, and an adopted one counts none", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const own = entriesOf(state);
      const bobEntry = entriesOf(yield* serverStateFor(bob))[0];
      const first = own[0];
      if (bobEntry === undefined || first === undefined) return assert.fail("the page shipped no decision");
      const failed: Tuple = [first[0], 1, [], first[3]];
      const payloads: ReadonlyArray<readonly [tag: string, reason: string, text: string]> = [
        ["NotJson", "MalformedPayload", ""],
        ["TooDeep", "PayloadTooDeep", nested(50_000)],
        ["Malformed", "MalformedPayload", "[]"],
        ["Static", "StaticPayload", textEdited(state, (e) => ({ ...e, "~static": true }))],
        ["ForeignSubject", "PayloadSubjectMismatch", textWith(state, [...own, bobEntry])],
        ["Failure", "PayloadWithFailure", textWith(state, [failed, ...own.slice(1)])],
      ];
      for (const [tag, reason, text] of payloads) {
        const before = yield* refusalCounts;
        const reading = yield* readPageState(text);
        const after = yield* refusalCounts;
        assert.strictEqual(reading._tag, "Fresh", tag);
        assert.strictEqual((after.get(reason) ?? 0) - (before.get(reason) ?? 0), 1, tag);
        assert.strictEqual(
          [...after.values()].reduce((sum, n) => sum + n, 0) - [...before.values()].reduce((sum, n) => sum + n, 0),
          1,
          tag,
        );
      }
      const before = yield* refusalCounts;
      assert.strictEqual(outcome(yield* readPageState(JSON.stringify(state))), "Adopt");
      assert.deepStrictEqual(yield* refusalCounts, before);
    }),
  );

  it.effect("an adopted page counts its decision entries as seeded, and refused ones count none", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      const seeded = Effect.map(Metric.value(hydrationSeededTotal), (value) => value.count);
      const before = yield* seeded;
      assert.strictEqual(outcome(yield* readPageState(JSON.stringify(state))), "Adopt");
      assert.strictEqual((yield* seeded) - before, entriesOf(state).length);
      assert.strictEqual(outcome(yield* readPageState(textEdited(state, (e) => ({ ...e, "~static": true })))), "Static:2");
      assert.strictEqual((yield* seeded) - before, entriesOf(state).length);
    }),
  );
});
