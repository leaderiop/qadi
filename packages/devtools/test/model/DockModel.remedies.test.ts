/**
 * The model's `grants` store and the Simulator that follows it (ADR-QD-246, DVEXP-02).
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
import { Grant, grantsOf } from "../../src/model/Grants.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { settleTurns } from "../helpers.ts";
import { onlyRemedies } from "../onlyRemedies.ts";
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
const modelFor = (grant: Grant | undefined) =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    model.configure({ catalogue: { policies: { editorOnly } }, ...(grant === undefined ? {} : { grants: onlyRemedies(grant) }) });
    model.simulation.choosePolicy(editorOnly);
    model.simulation.edit(denied);
    return model;
  });

const labelsOf = (model: DockModel): ReadonlyArray<string> => {
  const run = model.simulation.getSnapshot().run;
  if (run._tag !== "Ran" || run.report === undefined) throw new Error("expected a sweep");
  return run.report.rows.map((row) => row.edit.label);
};

describe("the grants store (ADR-QD-246, ADR-QD-248, DVEXP-02)", () => {
  it.effect("a model with no grant input reads NotGranted, and so does one told so", () =>
    Effect.gen(function* () {
      const bare = yield* makeDockModel();
      assert.deepStrictEqual(bare.grants.getSnapshot(), onlyRemedies(Grant.NotGranted()));

      bare.configure({ grants: onlyRemedies(Grant.NotGranted()) });
      assert.deepStrictEqual(bare.grants.getSnapshot(), onlyRemedies(Grant.NotGranted()));
    }));

  it.effect("a Granted remedies input reads Granted for remedies only, and omitting it again reads NotGranted", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      assert.deepStrictEqual(model.grants.getSnapshot(), onlyRemedies(Grant.Granted()));

      model.configure({});
      assert.deepStrictEqual(model.grants.getSnapshot(), onlyRemedies(Grant.NotGranted()));
    }));

  it.effect("configuring the same grant again notifies no one and keeps the snapshot", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      const held = model.grants.getSnapshot();
      let heard = 0;
      model.grants.subscribe(() => {
        heard += 1;
      });

      model.configure({ grants: onlyRemedies(Grant.Granted()) });

      assert.strictEqual(heard, 0);
      assert.strictEqual(model.grants.getSnapshot(), held);
    }));
});

describe("a capability's row moves alone (ADR-QD-248)", () => {
  it.effect("changing only whoCan keeps the remedies row itself, and changing only remedies keeps the whoCan row", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      const before = model.grants.getSnapshot();

      model.configure({ grants: { remedies: Grant.Granted(), whoCan: Grant.Granted(), whyNot: Grant.NotGranted() } });
      const afterWhoCan = model.grants.getSnapshot();
      assert.strictEqual(afterWhoCan.remedies, before.remedies);
      assert.deepStrictEqual(afterWhoCan.whoCan, Grant.Granted());

      model.configure({ grants: { remedies: Grant.NotGranted(), whoCan: Grant.Granted(), whyNot: Grant.NotGranted() } });
      const afterRemedies = model.grants.getSnapshot();
      assert.strictEqual(afterRemedies.whoCan, afterWhoCan.whoCan);
      assert.deepStrictEqual(afterRemedies, grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted())));
    }));
});

describe("a whoCan grant leaves the remedies a sweep holds alone (ADR-QD-248)", () => {
  it.effect("granting whoCan after a remedies sweep keeps its remedy rows", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(Grant.Granted());
      yield* ran(model.simulation, "Sweep");
      const labels = labelsOf(model);
      assert.deepStrictEqual(labels, ["without role auditor", "with role editor"]);

      model.configure({ catalogue: { policies: { editorOnly } }, grants: { remedies: Grant.Granted(), whoCan: Grant.Granted(), whyNot: Grant.NotGranted() } });
      assert.deepStrictEqual(labelsOf(model), labels);
    }));
});

describe("the Simulator follows the grant (ADR-QD-246, DVEXP-02)", () => {
  it.effect("not granted, a sweep holds no remedy row and no skipped remedy, and the cost states the sweep without them", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(Grant.NotGranted());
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
      const model = yield* modelFor(Grant.NotGranted());
      yield* ran(model.simulation, "Sweep");
      yield* ran(model.simulation, "Run");

      assert.strictEqual(derived.calls, 0);
    }));

  it.effect("granted, the derivation is reached", () =>
    Effect.gen(function* () {
      derived.calls = 0;
      const model = yield* modelFor(Grant.Granted());
      yield* ran(model.simulation, "Sweep");

      assert.isAbove(derived.calls, 0);
    }));

  it.effect("granted, the same sweep holds the remedy row", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(Grant.Granted());
      yield* ran(model.simulation, "Sweep");

      assert.deepStrictEqual(labelsOf(model), ["without role auditor", "with role editor"]);
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 3);
    }));

  it.effect("a grant that arrives after the plan was stated moves the stated cost with it", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(Grant.NotGranted());
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 2);

      model.configure({ catalogue: { policies: { editorOnly } }, grants: onlyRemedies(Grant.Granted()) });
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 3);

      model.configure({ catalogue: { policies: { editorOnly } } });
      assert.strictEqual(model.simulation.getSnapshot().plan?.evaluations, 2);
    }));

  it.effect("a grant withdrawn after a sweep clears its remedy rows, and a single run stays (INV-QD-485)", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(Grant.Granted());
      yield* ran(model.simulation, "Sweep");
      assert.deepStrictEqual(labelsOf(model), ["without role auditor", "with role editor"]);

      model.configure({ catalogue: { policies: { editorOnly } } });

      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Idle");

      model.configure({ catalogue: { policies: { editorOnly } }, grants: onlyRemedies(Grant.Granted()) });
      yield* ran(model.simulation, "Run");
      model.configure({ catalogue: { policies: { editorOnly } } });

      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Ran");
    }));

  it.effect("a grant withdrawn while a sweep runs stops it, so no remedy row lands afterwards", () =>
    Effect.gen(function* () {
      const model = yield* modelFor(Grant.Granted());
      model.simulation.run("Sweep");
      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Running");

      model.configure({ catalogue: { policies: { editorOnly } } });
      yield* settleTurns;

      assert.strictEqual(model.simulation.getSnapshot().run._tag, "Idle");
    }));
});
