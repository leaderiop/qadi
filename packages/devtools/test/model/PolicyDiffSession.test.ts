/**
 * The policy diff session (ADR-QD-247, BEH-QD-1009, INV-QD-494): a draft the explorer holds is planned, run
 * through `policyDiff` as one stated run, and its result never outlives the draft it was measured on.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasRole, labeled, policyHashOf, toJson } from "@qadi/core";
import type { Policy } from "@qadi/core";
import * as Option from "effect/Option";
import type { PolicySighting } from "../../src/model/Catalogue.ts";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import { makePinSession } from "../../src/model/PinSession.ts";
import { DiffBase, makePolicyDiffSession } from "../../src/model/PolicyDiffSession.ts";
import type { PolicyDiffState } from "../../src/model/PolicyDiffSession.ts";
import { RemediesGrant } from "../../src/model/RemediesGrant.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import type { Timeline } from "../../src/model/Timeline.ts";
import { settleTurns } from "../helpers.ts";
import { memoryStorage, partsOf } from "../pinSessionFixtures.ts";
import { sighting } from "../simulationFixtures.ts";

const loaded: Policy = labeled("docs.edit", hasRole("editor"));
const widened: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));
const another: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("auditor")]));

const carol: SimulationInput = { subject: { id: "carol", roles: ["contractor"] }, action: "read" };

const encode = (policy: Policy): string => Effect.runSync(toJson(policy));

const hashOf = (policy: Policy): string | undefined => Option.getOrUndefined(policyHashOf(policy));

/** What a session is built over: a rail of sightings, a real explorer, simulator and pin session, and two stores. */
const rig = (
  sightings: ReadonlyArray<PolicySighting>,
  options: { readonly grant?: RemediesGrant; readonly frame?: Effect.Effect<void> } = {},
) =>
  Effect.gen(function* () {
    const rail = makeExternalStore(sightings);
    const explorer = makeExplorerSession({ sightings });
    const simulation = yield* makeSimulationSession({ sightings });
    const { storage } = memoryStorage();
    const pins = yield* makePinSession({ storage, sightings: rail, explorer, simulation });
    const timeline = makeExternalStore<Timeline>({ entries: [], capacity: 500 });
    const grant = makeExternalStore<RemediesGrant>(options.grant ?? RemediesGrant.NotGranted());
    const session = yield* makePolicyDiffSession({
      explorer,
      sightings: rail,
      simulation,
      pins,
      timeline,
      grant,
      frame: options.frame,
    });
    return { session, rail, explorer, simulation, pins, timeline, grant };
  });

/** Holds `policy` in the explorer as a pasted draft. */
const drafting = (explorer: ReturnType<typeof makeExplorerSession>, policy: Policy): void => {
  explorer.editJson(encode(policy));
  explorer.load();
};

const planned = (state: PolicyDiffState) => {
  if (state._tag !== "Planned") throw new Error(`expected Planned, read ${state._tag}`);
  return state;
};

describe("a draft held in the explorer is planned, run, and returned to its plan when it changes", () => {
  it.effect("Planned with the plan, Done with the one widening, and Planned again once the draft is edited", () =>
    Effect.gen(function* () {
      const { session, explorer, pins } = yield* rig([sighting(loaded)]);
      assert.strictEqual(session.getSnapshot()._tag, "Unavailable");

      pins.pin(partsOf(loaded, undefined, carol));
      drafting(explorer, widened);

      const first = planned(session.getSnapshot());
      assert.deepStrictEqual(first.base, DiffBase.Draft({ name: "docs.edit", hash: hashOf(loaded), how: "Pasted" }));
      assert.strictEqual(first.questions.pins, 1);
      assert.isAbove(first.plan.candidates, 0);

      session.run();
      yield* settleTurns;
      const done = session.getSnapshot();
      if (done._tag !== "Done") throw new Error(`expected Done, read ${done._tag}`);
      assert.strictEqual(done.diff.widenings.length, 1);
      assert.strictEqual(done.diff.evaluated, first.plan.candidates);

      drafting(explorer, another);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    }));
});
