/**
 * Effect UI counts its hydration where the dock reads it (ADR-QD-240, DVMOD-06): one module writes
 * core's five counters into the default registry, and a refused page state is a hydration drop.
 */
import { assert, describe, it } from "@effect/vitest";
import { hydrationDroppedTotal } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Metric from "effect/Metric";
import { readPageState } from "../src/PageState.ts";

/** One reason's count in the default registry, read on the fiber with no registry provided. */
const droppedUnder = (reason: string) =>
  Effect.map(Metric.value(hydrationDroppedTotal), (state) => state.occurrences.get(reason) ?? 0);

describe("DVMOD-06: a refused page is a hydration drop in the default registry", () => {
  it.effect("a page state that is not JSON counts one MalformedPayload drop", () =>
    Effect.gen(function* () {
      const before = yield* droppedUnder("MalformedPayload");
      const reading = yield* readPageState("not json");
      assert.strictEqual(reading._tag, "Fresh");
      assert.strictEqual((yield* droppedUnder("MalformedPayload")) - before, 1);
    }),
  );
});
