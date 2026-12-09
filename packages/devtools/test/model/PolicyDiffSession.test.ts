/**
 * The policy diff session (ADR-QD-247, BEH-QD-1009, INV-QD-494): a draft the explorer holds is planned, run
 * through `policyDiff` as one stated run, and its result never outlives the draft it was measured on.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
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
import { entriesOf, recorded } from "../replayFixtures.ts";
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


type Watched = { readonly subscribe: (listener: () => void) => () => void; readonly getSnapshot: () => PolicyDiffState };

/** Resumes once the state satisfies `done`: at once when it does, else on the notification that makes it so. */
const until = (session: Watched, done: (state: PolicyDiffState) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(session.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = session.subscribe(() => {
      if (!done(session.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

const finished = (state: PolicyDiffState): boolean => state._tag !== "Running";

/** What each notification of the session showed, by tag and progress. */
const watched = (session: Watched) => {
  const seen: Array<string> = [];
  session.subscribe(() => {
    const state = session.getSnapshot();
    seen.push(state._tag === "Running" ? `Running ${state.done}/${state.total}` : state._tag);
  });
  return seen;
};

/** Pins `count` distinct subjects, each holding `roles`, asking to read. */
const pinSubjects = (pins: ReturnType<typeof makePinSession> extends Effect.Effect<infer S, infer _E, infer _R> ? S : never, count: number, roles: ReadonlyArray<string>): void => {
  for (let index = 0; index < count; index += 1) {
    pins.pin(partsOf(loaded, undefined, { subject: { id: `user-${index}`, roles }, action: "read" }));
  }
};

const revision = (role: string): Policy => labeled("docs.edit", hasRole(role));

describe("what is compared", () => {
  it.effect("is Unavailable with no draft and one revision, and Planned over Revisions with two, the older loaded", () =>
    Effect.gen(function* () {
      const alone = yield* rig([sighting(revision("c"))]);
      assert.strictEqual(alone.session.getSnapshot()._tag, "Unavailable");

      const { session } = yield* rig([sighting(revision("c")), sighting(revision("b"))]);
      const state = planned(session.getSnapshot());
      assert.deepStrictEqual(
        state.base,
        DiffBase.Revisions({
          name: "docs.edit",
          newer: hashOf(revision("c")) ?? "",
          older: hashOf(revision("b")) ?? "",
          earlier: [hashOf(revision("b")) ?? ""],
        }),
      );
    }));

  it.effect("compareWith picks the older among three revisions, and a hash that is not an earlier one changes nothing", () =>
    Effect.gen(function* () {
      const oldest = hashOf(revision("a")) ?? "";
      const middle = hashOf(revision("b")) ?? "";
      const { session } = yield* rig([sighting(revision("c")), sighting(revision("b")), sighting(revision("a"))]);

      const first = planned(session.getSnapshot()).base;
      assert.strictEqual(first._tag === "Revisions" ? first.older : "", middle);
      assert.deepStrictEqual(first._tag === "Revisions" ? first.earlier : [], [middle, oldest]);

      session.compareWith(oldest);
      const picked = planned(session.getSnapshot()).base;
      assert.strictEqual(picked._tag === "Revisions" ? picked.older : "", oldest);

      session.compareWith("not-a-revision");
      const kept = planned(session.getSnapshot()).base;
      assert.strictEqual(kept._tag === "Revisions" ? kept.older : "", middle);
    }));

  it.effect("the earlier revision is the one first seen earlier, so two revisions that decide alternately keep their order", () =>
    Effect.gen(function* () {
      const older = revision("a");
      const newer = revision("b");
      // The newer revision first decided at 1 and the older at 0, but the older decided last: the rail lists it first.
      const alternating = [
        { ...sighting(older), firstAt: 0, lastAt: 9 },
        { ...sighting(newer), firstAt: 1, lastAt: 8 },
      ];
      const { session, explorer } = yield* rig(alternating);

      // Showing the newer revision compares it with the older, and the older is the loaded policy.
      explorer.choose(newer);
      const state = planned(session.getSnapshot());
      assert.deepStrictEqual(
        state.base,
        DiffBase.Revisions({ name: "docs.edit", newer: hashOf(newer) ?? "", older: hashOf(older) ?? "", earlier: [hashOf(older) ?? ""] }),
      );
      assert.isTrue(Equal.equals(session.policies()?.loaded, older));

      // Showing the older has nothing earlier to compare with, however recently it decided.
      explorer.choose(older);
      assert.strictEqual(session.getSnapshot()._tag, "Unavailable");
    }));

  it.effect("a declared revision no record has decided is the newest", () =>
    Effect.gen(function* () {
      const seen = revision("a");
      const unrun = revision("b");
      const { session, explorer } = yield* rig([sighting(seen), { ...sighting(unrun), count: 0, lastAt: undefined, firstAt: undefined }]);
      explorer.choose(unrun);
      assert.isTrue(Equal.equals(session.policies()?.loaded, seen));
      assert.isTrue(Equal.equals(session.policies()?.draft, unrun));
    }));

  it.effect("policies answers the loaded policy and the draft the state describes, and nothing while nothing is compared", () =>
    Effect.gen(function* () {
      const { session, explorer } = yield* rig([sighting(loaded)]);
      assert.strictEqual(session.policies(), undefined);

      drafting(explorer, widened);
      const held = session.policies();
      assert.isTrue(Equal.equals(held?.loaded, loaded));
      assert.isTrue(Equal.equals(held?.draft, widened));

      const revisions = yield* rig([sighting(revision("c")), sighting(revision("b"))]);
      assert.isTrue(Equal.equals(revisions.session.policies()?.loaded, revision("b")));
      assert.isTrue(Equal.equals(revisions.session.policies()?.draft, revision("c")));
    }));

  it.effect("a draft equal to its base is Identical, and run does nothing", () =>
    Effect.gen(function* () {
      let frames = 0;
      const { session, explorer } = yield* rig([sighting(loaded)], { frame: Effect.sync(() => void (frames += 1)) });
      drafting(explorer, widened);
      drafting(explorer, loaded);

      const state = session.getSnapshot();
      assert.strictEqual(state._tag, "Identical");
      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Identical");
      assert.strictEqual(frames, 0);
    }));
});

describe("a run publishes its progress per chunk and ends in a result, a cancellation or a failure", () => {
  it.effect("120 questions in chunks of 50 are Running at 50 and 100 before Done, one frame per chunk", () =>
    Effect.gen(function* () {
      let frames = 0;
      const { session, explorer, pins } = yield* rig([sighting(loaded)], { frame: Effect.sync(() => void (frames += 1)) });
      pinSubjects(pins, 120, []);
      drafting(explorer, widened);
      assert.strictEqual(planned(session.getSnapshot()).plan.candidates, 120);
      const seen = watched(session);

      session.run();
      yield* until(session, finished);

      assert.deepStrictEqual(seen, ["Running 0/120", "Running 50/120", "Running 100/120", "Running 120/120", "Done"]);
      assert.strictEqual(frames, 3);
    }));

  it.effect("stop after the first chunk is Cancelled at 50 with the rows of those 50, and nothing runs after it", () =>
    Effect.gen(function* () {
      let frames = 0;
      const latch = yield* Deferred.make<void>();
      const { session, explorer, pins } = yield* rig([sighting(loaded)], {
        frame: Effect.suspend(() => {
          frames += 1;
          return Deferred.await(latch);
        }),
      });
      pinSubjects(pins, 120, ["contractor"]);
      drafting(explorer, widened);

      session.run();
      yield* until(session, (state) => state._tag === "Running" && state.done === 50);
      const running = session.getSnapshot();
      assert.strictEqual(running._tag === "Running" ? running.done : -1, 50);

      session.stop();
      const cancelled = session.getSnapshot();
      if (cancelled._tag !== "Cancelled") throw new Error(`expected Cancelled, read ${cancelled._tag}`);
      assert.strictEqual(cancelled.done, 50);
      assert.strictEqual(cancelled.total, running._tag === "Running" ? running.total : -1);
      // The counts are stated at once and the rows come after: until then no list is shown, empty or not.
      assert.isUndefined(cancelled.partial);

      yield* Deferred.succeed(latch, undefined);
      yield* until(session, (state) => state._tag === "Cancelled" && state.partial !== undefined);
      const settled = session.getSnapshot();
      const partial = settled._tag === "Cancelled" ? settled.partial : undefined;
      if (partial === undefined) throw new Error("expected the partial rows");
      assert.strictEqual(partial.evaluated, 50);
      assert.strictEqual(partial.widenings.length, 1);
      assert.strictEqual(partial.widenings[0]?.affected.length, 50);
      assert.deepStrictEqual(
        partial.limits.find((limit) => limit._tag === "QuestionsOnly"),
        { _tag: "QuestionsOnly", evaluated: 50, candidates: cancelled.total },
      );
      // The partial reading keeps every limit of the run, with no `Omitted` while the bound left nothing out.
      assert.deepStrictEqual(
        partial.limits.map((limit) => limit._tag),
        ["QuestionsOnly", "StrengtheningWithheld", "ClockFixed"],
      );
      // The run's first chunk and the partial reading's own are the only frames: nothing went on after the stop.
      assert.isAtMost(frames, 2);
    }));

  it.effect("stop before any chunk finished is Cancelled at 0 with no rows, and stop with no run does nothing", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer, pins } = yield* rig([sighting(loaded)], { frame: Deferred.await(latch) });
      session.stop();
      assert.strictEqual(session.getSnapshot()._tag, "Unavailable");

      pins.pin(partsOf(loaded, undefined, carol));
      drafting(explorer, widened);
      session.stop();
      assert.strictEqual(session.getSnapshot()._tag, "Planned");

      session.run();
      session.stop();
      const cancelled = session.getSnapshot();
      if (cancelled._tag !== "Cancelled") throw new Error(`expected Cancelled, read ${cancelled._tag}`);
      assert.strictEqual(cancelled.done, 0);
      assert.isUndefined(cancelled.partial);
    }));

  it.effect("a run that dies is RunFailed with its tag, never a result, and the button runs it again", () =>
    Effect.gen(function* () {
      const { session, explorer, pins } = yield* rig([sighting(loaded)], { frame: Effect.die("the frame died") });
      pins.pin(partsOf(loaded, undefined, carol));
      drafting(explorer, widened);
      const seen = watched(session);

      session.run();
      yield* settleTurns;
      const failed = session.getSnapshot();
      assert.strictEqual(failed._tag === "RunFailed" ? failed.error : "", "Defect");

      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "RunFailed");
      assert.deepStrictEqual(seen.filter((tag) => tag.startsWith("Running 0")).length, 2);
      assert.isFalse(seen.includes("Done"));
    }));

  it.effect("run while a run is in flight, and stop once the run is over, change nothing", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer, pins } = yield* rig([sighting(loaded)], { frame: Deferred.await(latch) });
      pinSubjects(pins, 120, ["contractor"]);
      drafting(explorer, widened);

      session.run();
      yield* until(session, (state) => state._tag === "Running" && state.done === 50);
      const running = session.getSnapshot();
      session.run();
      assert.strictEqual(session.getSnapshot(), running);

      yield* Deferred.succeed(latch, undefined);
      yield* until(session, (state) => state._tag === "Done");
      const done = session.getSnapshot();
      session.stop();
      assert.strictEqual(session.getSnapshot(), done);
    }));

  it.effect("builds a recorded question on its seed once the seed lands, so no witness names a subject the loaded policy allows", () =>
    Effect.gen(function* () {
      const { session, explorer, timeline } = yield* rig([sighting(loaded)], { grant: RemediesGrant.Granted() });
      const omar = yield* recorded(loaded, { subject: { id: "omar", roles: ["editor"] }, action: "read" }, { evaluationId: "ev-omar" });
      timeline.set({ entries: entriesOf([omar]), capacity: 500 });
      drafting(explorer, widened);
      yield* settleTurns;

      session.run();
      yield* until(session, (state) => state._tag === "Done");
      const done = session.getSnapshot();
      if (done._tag !== "Done") throw new Error(`expected Done, read ${done._tag}`);
      // On the replay's input omar would hold nothing, and the widening would be witnessed by omar holding only `contractor`.
      assert.deepStrictEqual(
        done.diff.widenings.map(({ witness }) => [witness.from, witness.subjectId]),
        [["Synthesised", "synthesised"]],
      );
    }));

  it.effect("a cancelled run keeps the questions the bound left out in its partial limits", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer, pins, timeline } = yield* rig([sighting(loaded)], { frame: Deferred.await(latch) });
      pinSubjects(pins, 200, ["contractor"]);
      const records = yield* Effect.forEach(Array.from({ length: 320 }, (_, index) => index), (index) =>
        recorded(loaded, { subject: { id: `rec-${index}`, roles: ["editor"] }, action: "read" }, { evaluationId: `ev-${index}`, at: index }),
      );
      timeline.set({ entries: entriesOf(records), capacity: 500 });
      drafting(explorer, widened);
      // A recorded question is built on its calibrated seed, so the plan counts the records once their seeds have landed.
      yield* settleTurns;
      const omitted = planned(session.getSnapshot()).plan.omitted;
      assert.isAbove(omitted, 0);

      session.run();
      yield* until(session, (state) => state._tag === "Running" && state.done === 50);
      session.stop();
      yield* Deferred.succeed(latch, undefined);
      yield* until(session, (state) => state._tag === "Cancelled" && state.partial !== undefined);
      const settled = session.getSnapshot();
      const partial = settled._tag === "Cancelled" ? settled.partial : undefined;
      assert.deepStrictEqual(
        partial?.limits.find((limit) => limit._tag === "Omitted"),
        { _tag: "Omitted", omitted, bound: 500 },
      );
    }));

  it.effect("a draft edited after a stop returns to the plan, and the partial rows that land late are not shown", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer, pins } = yield* rig([sighting(loaded)], { frame: Deferred.await(latch) });
      pinSubjects(pins, 120, ["contractor"]);
      drafting(explorer, widened);

      session.run();
      yield* until(session, (state) => state._tag === "Running" && state.done === 50);
      session.stop();
      drafting(explorer, another);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");

      yield* Deferred.succeed(latch, undefined);
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    }));

  it.effect("a notification that moved nothing leaves the very snapshot it had", () =>
    Effect.gen(function* () {
      const { session, explorer, pins, rail, timeline, grant } = yield* rig([sighting(loaded)]);
      pins.pin(partsOf(loaded, undefined, carol));
      drafting(explorer, widened);
      const before = session.getSnapshot();

      timeline.set({ ...timeline.getSnapshot() });
      assert.strictEqual(session.getSnapshot(), before);
      grant.set(RemediesGrant.NotGranted());
      assert.strictEqual(session.getSnapshot(), before);
      rail.set([...rail.getSnapshot()]);
      assert.strictEqual(session.getSnapshot(), before);
    }));
});

describe("a result is dropped when what it was measured on changes", () => {
  it.effect("the remedies grant moving to Granted returns Done to Planned with synthesised questions counted, and withdrawing it does too", () =>
    Effect.gen(function* () {
      const { session, explorer, pins, grant } = yield* rig([sighting(loaded)]);
      pins.pin(partsOf(loaded, undefined, carol));
      drafting(explorer, widened);
      const withheld = planned(session.getSnapshot());
      assert.isFalse(withheld.questions.synthesised);

      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Done");

      grant.set(RemediesGrant.Granted());
      const granted = planned(session.getSnapshot());
      assert.isTrue(granted.questions.synthesised);
      assert.isAbove(granted.plan.candidates, withheld.plan.candidates);

      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Done");
      grant.set(RemediesGrant.NotGranted());
      assert.deepStrictEqual(planned(session.getSnapshot()).plan, withheld.plan);
    }));

  it.effect("a base chosen anew, a revision chosen anew and an edited draft each interrupt a run and drop its result", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer, pins } = yield* rig([sighting(loaded)], { frame: Deferred.await(latch) });
      pinSubjects(pins, 120, ["contractor"]);
      drafting(explorer, widened);

      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Running");
      drafting(explorer, another);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
      yield* Deferred.succeed(latch, undefined);
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Planned");

      session.run();
      yield* until(session, finished);
      assert.strictEqual(session.getSnapshot()._tag, "Done");
      // The base moves: the shown policy is now a newer revision of the name, so what was measured no longer stands.
      explorer.choose(widened);
      const moved = planned(session.getSnapshot());
      assert.strictEqual(moved.base._tag, "Revisions");
    }));

  it.effect("choosing another earlier revision returns Done to Planned", () =>
    Effect.gen(function* () {
      const { session, pins } = yield* rig([sighting(revision("c")), sighting(revision("b")), sighting(revision("a"))]);
      pins.pin(partsOf(revision("c"), undefined, { subject: { id: "dana", roles: ["c"] }, action: "read" }));
      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Done");

      session.compareWith(hashOf(revision("a")) ?? "");
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    }));
});
