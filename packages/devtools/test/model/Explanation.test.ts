/**
 * Why the dock shows what it shows (DVISL-06, BEH-QD-947, ADR-QD-242).
 *
 * Driven through the real model: a stream source is a state ref the test moves, so each explanation
 * the model publishes is one a status strip and an empty log would read.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { explanationFix, explanationText } from "../../src/model/Explanation.ts";
import { SourceState, type Source } from "../../src/model/Source.ts";
import { settleTurns } from "../helpers.ts";

/** A stream source whose one connection is the ref, and whose live half ends only when `live` does. */
export const streamSource = (
  state: SubscriptionRef.SubscriptionRef<SourceState>,
  live: Stream.Stream<never> = Stream.never,
): Source => ({
  read: Effect.succeed({
    backlog: [],
    live,
    connections: [{ current: SubscriptionRef.get(state), changes: SubscriptionRef.changes(state) }],
  }),
});

describe("the dock model's explanation (DVISL-06)", () => {
  // The tracer: one refused stream, from its state ref through the connection store to the public explanation.
  it.effect("a stream refused 403 reads Refused 403, whose title says so and whose body says the dock will not retry", () =>
    Effect.gen(function* () {
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const model = yield* makeDockModel();
      const refusal = Stream.fromEffect(SubscriptionRef.set(state, SourceState.Refused({ status: 403 }))).pipe(Stream.drain);

      model.configure({ source: streamSource(state, refusal) });
      yield* settleTurns;

      const explanation = model.explanation.getSnapshot();
      assert.strictEqual(explanation._tag, "Refused");
      assert.strictEqual(explanationText(explanation)?.title, "The decision stream refused this viewer (403).");
      assert.include(explanationText(explanation)?.body, "will not retry");
      assert.include(explanationFix(explanation), "grant the devtools permission");
    }),
  );
});
