/**
 * The policy diff as a member of the dock model (ADR-QD-247, BEH-QD-1009): the explorer offers a `Diff` view
 * exactly when there is something to compare, the model's `policyDiff` runs it over the model's own
 * Simulator, pins and grant, and a draft that is dropped takes the view and the result with it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasRole, labeled, toJson } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import type { PolicyDiffState } from "../../src/model/PolicyDiffSession.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";

const loaded: Policy = labeled("docs.edit", hasRole("editor"));
const widened: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));

/** Holds a role the loaded policy refuses and the draft lets in. */
const carol: SimulationInput = { subject: { id: "carol", roles: ["contractor"] }, action: "read" };

/** Resumes once the diff session satisfies `done`: at once when it does, else on the notification that makes it so. */
const untilDiff = (model: DockModel, done: (state: PolicyDiffState) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(model.policyDiff.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = model.policyDiff.subscribe(() => {
      if (!done(model.policyDiff.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

describe("a dock model's policy diff", () => {
  // The tracer: from a pinned question and a pasted draft to a result, and back to Tree when the draft is dropped.
  it.effect("a draft with a pin it lets in: Diff is offered, the run reads one widening, and dropping the draft returns the view to Tree", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ catalogue: { policies: { docsEdit: loaded } } });
      model.simulation.choosePolicy(loaded);
      model.simulation.edit(carol);
      assert.strictEqual(model.pins.pinSimulator()?._tag, "Pinned");
      assert.strictEqual(model.policyDiff.getSnapshot()._tag, "Unavailable");

      model.explorer.editJson(Effect.runSync(toJson(widened)));
      model.explorer.load();
      model.explorer.setView("Diff");
      const snapshot = model.explorer.getSnapshot();
      assert.strictEqual(snapshot._tag === "Showing" ? snapshot.view : undefined, "Diff");
      assert.strictEqual(model.policyDiff.getSnapshot()._tag, "Planned");

      model.policyDiff.run();
      yield* untilDiff(model, (state) => state._tag !== "Planned" && state._tag !== "Running");
      const done = model.policyDiff.getSnapshot();
      if (done._tag !== "Done") throw new Error(`expected Done, read ${done._tag}`);
      assert.strictEqual(done.diff.widenings.length, 1);

      model.explorer.choose(loaded);
      const after = model.explorer.getSnapshot();
      assert.strictEqual(after._tag === "Showing" ? after.view : undefined, "Tree");
      assert.strictEqual(model.policyDiff.getSnapshot()._tag, "Unavailable");
    }));

  it.effect("a model with no draft and one revision of a name offers no Diff view", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ catalogue: { policies: { docsEdit: loaded } } });
      model.explorer.setView("Diff");
      const snapshot = model.explorer.getSnapshot();
      assert.strictEqual(snapshot._tag === "Showing" ? snapshot.view : undefined, "Tree");
      assert.strictEqual(snapshot._tag === "Showing" ? snapshot.diffAvailable : undefined, false);
    }));
});
