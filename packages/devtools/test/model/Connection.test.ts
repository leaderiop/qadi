/**
 * What the dock's source is doing (DVISL-06, ADR-QD-242).
 *
 * Driven through the real model: a stream source is a state ref the test moves, so each view
 * the model publishes is one a host would read.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import { ConnectionView } from "../../src/model/Connection.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { SourceState, sourceFromRecords, type Source } from "../../src/model/Source.ts";
import { settleTurns } from "../helpers.ts";

/** One word per view, so a test states the sequence it expects as text. */
const label = (view: ConnectionView): string =>
  ConnectionView.$match(view, {
    NoSource: () => "NoSource",
    InProcess: () => "InProcess",
    Stream: ({ state }) =>
      SourceState.$match(state, {
        Connecting: () => "Connecting",
        Connected: () => "Connected",
        Refused: ({ status }) => `Refused ${status}`,
        Disconnected: () => "Disconnected",
      }),
  });

/** A stream source whose one connection is the ref, and whose live half ends only when `live` does. */
const streamSource = (
  state: SubscriptionRef.SubscriptionRef<SourceState>,
  live: Stream.Stream<never> = Stream.never,
): Source => ({
  read: Effect.succeed({
    backlog: [],
    live,
    connections: [{ current: SubscriptionRef.get(state), changes: SubscriptionRef.changes(state) }],
  }),
});

/** Every view the model's connection store announced, as text. */
const heard = (model: { readonly connection: { readonly subscribe: (l: () => void) => () => void; readonly getSnapshot: () => ConnectionView } }) => {
  const seen: Array<string> = [];
  model.connection.subscribe(() => seen.push(label(model.connection.getSnapshot())));
  return seen;
};

describe("the dock model's connection (DVISL-06)", () => {
  // The tracer: one stream source, from its state ref through the feed to the public store.
  it.effect("a stream source going Connecting, Connected, then Refused 403 is published in that order", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connecting());
      const model = yield* makeDockModel();
      const seen = heard(model);

      model.configure({ source: streamSource(state) });
      yield* settleTurns;
      yield* SubscriptionRef.set(state, SourceState.Connected());
      yield* settleTurns;
      yield* SubscriptionRef.set(state, SourceState.Refused({ status: 403 }));
      yield* settleTurns;

      assert.deepStrictEqual(seen, ["Connecting", "Connected", "Refused 403"]);
    }),
  );

  it.effect("a model with no source reads NoSource", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({});
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "NoSource");
    }),
  );

  it.effect("a source whose read hands no connections reads InProcess", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([]) });
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "InProcess");
    }),
  );

  it.effect("a refusal that ends the live half at once is still the last view", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      const refusal = Stream.fromEffect(SubscriptionRef.set(state, SourceState.Refused({ status: 401 }))).pipe(Stream.drain);

      model.configure({ source: streamSource(state, refusal) });
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "Refused 401");
    }),
  );
});
