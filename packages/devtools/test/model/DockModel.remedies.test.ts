/**
 * The model's `remediesGrant` store and the Simulator that follows it (ADR-QD-246, DVEXP-02).
 *
 * A model starts `NotGranted` and takes a grant only from its inputs, and while it is not granted the
 * Simulator's what-if runs with no remedy row and no skipped remedy and states the cost of the sweep without them.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { vi } from "vitest";
import { hasRole } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { RemediesGrant } from "../../src/model/RemediesGrant.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { settleTurns } from "../helpers.ts";
import { ran } from "../simulationFixtures.ts";

// The remedy derivation, counted: `remedyEdits` is the one function that builds a remedy.
const derived = vi.hoisted(() => ({ calls: 0 }));
vi.mock("../../src/model/Remedies.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/Remedies.ts")>();
  return {
    ...original,
    remedyEdits: (...args: Parameters<typeof original.remedyEdits>) => {
      derived.calls += 1;
      return original.remedyEdits(...args);
    },
  };
});

const editorOnly = hasRole("editor");
const denied: SimulationInput = { subject: { id: "alice", roles: ["auditor"] } };

/** A model whose Simulator holds a denied question against a policy that has a remedy, configured with `grant`. */
const modelFor = (grant: RemediesGrant | undefined) =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    model.configure({ catalogue: { policies: { editorOnly } }, ...(grant === undefined ? {} : { remediesGrant: grant }) });
    model.simulation.choosePolicy(editorOnly);
    model.simulation.edit(denied);
    return model;
  });

const labelsOf = (model: DockModel): ReadonlyArray<string> => {
  const run = model.simulation.getSnapshot().run;
  if (run._tag !== "Ran" || run.report === undefined) throw new Error("expected a sweep");
  return run.report.rows.map((row) => row.edit.label);
};

describe("the remediesGrant store (ADR-QD-246, DVEXP-02)", () => {
  it.effect("a model with no grant input reads NotGranted, and so does one told so", () =>
    Effect.gen(function* () {
      const bare = yield* makeDockModel();
      assert.deepStrictEqual(bare.remediesGrant.getSnapshot(), RemediesGrant.NotGranted());

      bare.configure({ remediesGrant: RemediesGrant.NotGranted() });
      assert.deepStrictEqual(bare.remediesGrant.getSnapshot(), RemediesGrant.NotGranted());
    }));

  it.effect("a Granted input reads Granted, and omitting it again reads NotGranted", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ remediesGrant: RemediesGrant.Granted() });
      assert.deepStrictEqual(model.remediesGrant.getSnapshot(), RemediesGrant.Granted());

      model.configure({});
      assert.deepStrictEqual(model.remediesGrant.getSnapshot(), RemediesGrant.NotGranted());
    }));

  it.effect("configuring the same grant again notifies no one and keeps the snapshot", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ remediesGrant: RemediesGrant.Granted() });
      const held = model.remediesGrant.getSnapshot();
      let heard = 0;
      model.remediesGrant.subscribe(() => {
        heard += 1;
      });

      model.configure({ remediesGrant: RemediesGrant.Granted() });

      assert.strictEqual(heard, 0);
      assert.strictEqual(model.remediesGrant.getSnapshot(), held);
    }));
});

describe("the Simulator follows the grant (ADR-QD-246, DVEXP-02)", () => {
  it.effect("not granted, a sweep holds no remedy row and no skipped remedy, and the cost states the sweep without them", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(RemediesGrant.NotGranted());
      yield* ran(model.simulation, "Sweep");

      assert.deepStrictEqual(labelsOf(model), ["without role auditor"]);
      const run = model.simulation.getSnapshot().run;
      if (run._tag !== "Ran" || run.report === undefined) throw new Error("expected a sweep");
      assert.deepStrictEqual(run.report.skipped, []);
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 2);
    }));

  it.effect("not granted, the remedy derivation is never reached, by the plan or by the sweep", () =>
    Effect.gen(function* () {
      derived.calls = 0;
      const model = yield* modelFor(RemediesGrant.NotGranted());
      yield* ran(model.simulation, "Sweep");
      yield* ran(model.simulation, "Run");

      assert.strictEqual(derived.calls, 0);
    }));

  it.effect("granted, the derivation is reached", () =>
    Effect.gen(function* () {
      derived.calls = 0;
      const model = yield* modelFor(RemediesGrant.Granted());
      yield* ran(model.simulation, "Sweep");

      assert.isAbove(derived.calls, 0);
    }));

  it.effect("granted, the same sweep holds the remedy row", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(RemediesGrant.Granted());
      yield* ran(model.simulation, "Sweep");

      assert.deepStrictEqual(labelsOf(model), ["without role auditor", "with role editor"]);
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 3);
    }));

  it.effect("a grant that arrives after the plan was stated moves the stated cost with it", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(RemediesGrant.NotGranted());
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 2);

      model.configure({ catalogue: { policies: { editorOnly } }, remediesGrant: RemediesGrant.Granted() });
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 3);

      model.configure({ catalogue: { policies: { editorOnly } } });
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 2);
    }));

  it.effect("a grant withdrawn after a sweep clears its remedy rows, and a single run stays (INV-QD-485)", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(RemediesGrant.Granted());
      yield* ran(model.simulation, "Sweep");
      assert.deepStrictEqual(labelsOf(model), ["without role auditor", "with role editor"]);

      model.configure({ catalogue: { policies: { editorOnly } } });

      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Idle");

      model.configure({ catalogue: { policies: { editorOnly } }, remediesGrant: RemediesGrant.Granted() });
      yield* ran(model.simulation, "Run");
      model.configure({ catalogue: { policies: { editorOnly } } });

      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Ran");
    }));

  it.effect("a grant withdrawn while a sweep runs stops it, so no remedy row lands afterwards", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(RemediesGrant.Granted());
      model.simulation.run("Sweep");
      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Running");

      model.configure({ catalogue: { policies: { editorOnly } } });
      yield* settleTurns;

      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Idle");
    }));
});
