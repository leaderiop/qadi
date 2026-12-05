/** A renderer double: records what it was handed and when its scope closed. */
import * as Effect from "effect/Effect";
import type { IslandInput, IslandRenderer } from "../../src/Mount.ts";

export interface RecordingRenderer extends IslandRenderer {
  readonly inputs: Array<IslandInput>;
  readonly finalized: { count: number };
}

export const recordingRenderer = (): RecordingRenderer => {
  const inputs: Array<IslandInput> = [];
  const finalized = { count: 0 };
  return {
    inputs,
    finalized,
    render: (input) =>
      Effect.gen(function* () {
        inputs.push(input);
        yield* Effect.addFinalizer(() => Effect.sync(() => void (finalized.count += 1)));
      }),
  };
};
