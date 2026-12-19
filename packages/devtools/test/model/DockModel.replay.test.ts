/**
 * The impact replay as a member of the dock model (ADR-QD-247, BEH-QD-1013): recorded decisions that arrive
 * through the model's source are replayed through the explorer's draft, in two passes and with one flip, and a
 * draft that is edited returns the session to its plan.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasRole, toJson } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import type { ImpactReplayState } from "../../src/model/ImpactReplaySession.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { settleTurns } from "../helpers.ts";
import { recorded } from "../replayFixtures.ts";

const base: Policy = anyOf([hasRole("editor"), hasRole("owner")]);
const withoutOwner: Policy = hasRole("editor");
const withoutEditor: Policy = hasRole("owner");

const encode = (policy: Policy): string => Effect.runSync(toJson(policy));

/** Resumes once the replay session satisfies `done`: at once when it does, else on the notification that makes it so. */
const untilReplay = (model: DockModel, done: (state: ImpactReplayState) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(model.impactReplay.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = model.impactReplay.subscribe(() => {
      if (!done(model.impactReplay.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

describe("a dock model's impact replay", () => {
  // The tracer: from three recorded decisions and a pasted draft to one flip, through the model's source and explorer.
  it.effect("three allowed records and a draft that drops one subject's role: Calibrating, Replaying and Done with one flip, and an edit returns to Planned", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const records = [
        yield* recorded(base, { subject: { id: "alice", roles: ["editor"] }, action: "read" }, { evaluationId: "ev-alice", at: 1_000 }),
        yield* recorded(base, { subject: { id: "bob", roles: ["editor"] }, action: "read" }, { evaluationId: "ev-bob", at: 2_000 }),
        yield* recorded(base, { subject: { id: "carol", roles: ["owner"] }, action: "read" }, { evaluationId: "ev-carol", at: 3_000 }),
      ];
      model.configure({ catalogue: { policies: { docsEdit: base } }, source: sourceFromRecords(records) });
      yield* settleTurns;
      assert.strictEqual(model.impactReplay.getSnapshot()._tag, "Unavailable");

      model.explorer.choose(base);
      model.explorer.editJson(encode(withoutOwner));
      model.explorer.load();
      const planned = model.impactReplay.getSnapshot();
      if (planned._tag !== "Planned") throw new Error(`expected Planned, read ${planned._tag}`);
      assert.strictEqual(planned.plan.records, 3);

      const seen: Array<string> = [];
      model.impactReplay.subscribe(() => {
        const { _tag } = model.impactReplay.getSnapshot();
        if (seen[seen.length - 1] !== _tag) seen.push(_tag);
      });
      model.impactReplay.run();
      yield* untilReplay(model, (state) => state._tag === "Done");
      assert.deepStrictEqual(seen, ["Calibrating", "Replaying", "Done"]);

      const done = model.impactReplay.getSnapshot();
      if (done._tag !== "Done") throw new Error(`expected Done, read ${done._tag}`);
      assert.deepStrictEqual([done.report.calibrated, done.report.same, done.report.changed], [3, 2, 1]);
      assert.deepStrictEqual(
        done.report.flips.map((flip) => flip.evaluationId),
        ["ev-carol"],
      );

      model.explorer.editJson(encode(withoutEditor));
      model.explorer.load();
      assert.strictEqual(model.impactReplay.getSnapshot()._tag, "Planned");
    }));
});
