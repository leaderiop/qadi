/**
 * The pin session as a member of the dock model (ADR-QD-247, BEH-QD-996): the model builds it over
 * its own Simulator, explorer and rail, hands it the storage it was given, and reports it in `bounds`
 * like every other store.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { StoreBound } from "../../src/model/ModelBounds.ts";
import { PIN_BOUND, PIN_TEXT_BOUND, PinPolicy, encodeStoredPins } from "../../src/model/Pins.ts";
import { settleTurns } from "../helpers.ts";
import { canRead, memoryStorage, question } from "../pinSessionFixtures.ts";

describe("a dock model's pins", () => {
  // The tracer: the whole path from the Simulator's question to a stored pin and its bound row.
  it.effect("pin the Simulator's question: the pin runs, is written to the storage once, and the model's bounds count it", () =>
    Effect.gen(function* () {
      const { storage, calls } = memoryStorage();
      const model = yield* makeDockModel({ pinStorage: storage });
      model.configure({ catalogue: { policies: { canRead } } });
      model.simulation.choosePolicy(canRead);
      model.simulation.edit(question);

      const made = model.pins.pinSimulator();
      assert.strictEqual(made?._tag, "Pinned");
      yield* settleTurns;

      const [row] = model.pins.getSnapshot().rows;
      assert.strictEqual(row?.badge._tag, "Allowed");
      assert.strictEqual(calls.writes.length, 1);
      assert.deepStrictEqual(model.bounds.getSnapshot().pins, StoreBound.Ring({ capacity: PIN_BOUND, occupancy: 1 }));
      assert.deepStrictEqual(
        model.bounds.getSnapshot().storedPins,
        StoreBound.Ring({ capacity: PIN_TEXT_BOUND, occupancy: encodeStoredPins(calls.writes[0] ?? []).length }),
      );
    }));

  it.effect("a policy the catalogue declares is pinned by its name, any other by its body", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel({ pinStorage: memoryStorage().storage });
      model.configure({ catalogue: { policies: { canRead } } });
      model.simulation.choosePolicy(canRead);
      model.simulation.edit(question);
      const declared = model.pins.pinSimulator();

      model.configure({});
      const undeclared = model.pins.pinSimulator();

      if (declared?._tag !== "Pinned" || undeclared?._tag !== "Pinned") throw new Error("pinned");
      assert.strictEqual(declared.pin.policy._tag, "Named");
      assert.strictEqual(undeclared.pin.policy._tag, "Inline");
      assert.deepStrictEqual(undeclared.pin.policy, PinPolicy.Inline({ policy: canRead }));
    }));

  it.effect("a model built without storage keeps its pins in memory", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.simulation.choosePolicy(canRead);
      model.simulation.edit(question);
      assert.strictEqual(model.pins.pinSimulator()?._tag, "Pinned");
      yield* settleTurns;

      assert.strictEqual(model.pins.getSnapshot().rows.length, 1);
      assert.strictEqual(model.pins.getSnapshot().storage._tag, "Stored");
    }));

  it.effect("the Simulator holds no policy: there is nothing to pin", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      assert.isUndefined(model.pins.pinSimulator());
      assert.strictEqual(model.pins.getSnapshot().rows.length, 0);
    }));
});
