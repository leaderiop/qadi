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
import { ConnectionView, connectionOfStates } from "../../src/model/Connection.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { DisconnectCause, mergeSources, SourceState, sourceFromRecords, type Source } from "../../src/model/Source.ts";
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

  it.effect("a new source whose read has not answered never shows the old source's refusal", () =>
    Effect.gen(function* () {
      const refused = yield* SubscriptionRef.make<SourceState>(SourceState.Refused({ status: 403 }));
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(refused) });
      yield* settleTurns;
      assert.strictEqual(label(model.connection.getSnapshot()), "Refused 403");

      model.configure({ source: { read: Effect.never } });
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "Connecting");
    }),
  );

  it.effect("configuring source B after source A refused reads B's state once B answers", () =>
    Effect.gen(function* () {
      const refused = yield* SubscriptionRef.make<SourceState>(SourceState.Refused({ status: 403 }));
      const fresh = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(refused) });
      yield* settleTurns;

      model.configure({ source: streamSource(fresh) });
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "Connected");
    }),
  );

  it.effect("removing the source reads NoSource, and the old source's later states do not reach it", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(state) });
      yield* settleTurns;

      model.configure({});
      yield* SubscriptionRef.set(state, SourceState.Refused({ status: 500 }));
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "NoSource");
    }),
  );

  it.effect("a repeat of the same state notifies the store's listeners once", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connecting());
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(state) });
      yield* settleTurns;
      const seen = heard(model);

      yield* SubscriptionRef.set(state, SourceState.Connected());
      yield* SubscriptionRef.set(state, SourceState.Connected());
      yield* SubscriptionRef.set(state, SourceState.Connected());
      yield* settleTurns;

      assert.deepStrictEqual(seen, ["Connected"]);
    }),
  );

  it.effect("a merged source with one refused part reads Refused, however the other parts stand", () =>
    Effect.gen(function* () {
      const open = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const shut = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      model.configure({ source: mergeSources([streamSource(open), streamSource(shut)]) });
      yield* settleTurns;
      assert.strictEqual(label(model.connection.getSnapshot()), "Connected");

      yield* SubscriptionRef.set(shut, SourceState.Refused({ status: 401 }));
      yield* settleTurns;

      assert.strictEqual(label(model.connection.getSnapshot()), "Refused 401");
    }),
  );

  it.effect("a refused view holds the state's own keys and nothing a server or a cause said", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Refused({ status: 403 }));
      const model = yield* makeDockModel();
      model.configure({ source: streamSource(state) });
      yield* settleTurns;

      const view = model.connection.getSnapshot();
      assert.isTrue(ConnectionView.$is("Stream")(view));
      assert.deepStrictEqual(Object.keys(view).sort(), ["_tag", "state"]);
      if (ConnectionView.$is("Stream")(view)) assert.deepStrictEqual(Object.keys(view.state).sort(), ["_tag", "status"]);
    }),
  );
});

describe("connectionOfStates (DVISL-06)", () => {
  const connected = SourceState.Connected();
  const refused = SourceState.Refused({ status: 401 });
  const disconnected = SourceState.Disconnected({ cause: DisconnectCause.Ended() });
  const connecting = SourceState.Connecting();

  it("no states is InProcess", () => {
    assert.strictEqual(label(connectionOfStates([])), "InProcess");
  });

  it("the most severe state wins: Refused, then Disconnected, Connecting, Connected", () => {
    assert.strictEqual(label(connectionOfStates([connected, refused])), "Refused 401");
    assert.strictEqual(label(connectionOfStates([connected, disconnected])), "Disconnected");
    assert.strictEqual(label(connectionOfStates([connected, connecting])), "Connecting");
    assert.strictEqual(label(connectionOfStates([disconnected, connecting, refused])), "Refused 401");
  });

  it("a tie keeps the first of the tied states", () => {
    const view = connectionOfStates([SourceState.Refused({ status: 401 }), SourceState.Refused({ status: 403 })]);
    assert.strictEqual(label(view), "Refused 401");
  });
});
