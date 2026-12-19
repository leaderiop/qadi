/**
 * The impact replay session (ADR-QD-247, BEH-QD-1013, BEH-QD-1014, INV-QD-495): a draft the explorer holds is
 * planned, replayed over the recorded decisions of its base as one stated run, and its result never outlives
 * the draft it was measured on.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import { GapCount, anyOf, hasRole, toJson } from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import { NO_LEDGER, ledgerOf } from "../../src/model/DropLedger.ts";
import type { DropLedger } from "../../src/model/DropLedger.ts";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import { ImpactReplayState, makeImpactReplaySession } from "../../src/model/ImpactReplaySession.ts";
import type { Timeline } from "../../src/model/Timeline.ts";
import { evaluationRuns } from "../evaluationRuns.ts";
import { settleTurns } from "../helpers.ts";
import { entriesOf, recorded } from "../replayFixtures.ts";
import { sighting } from "../simulationFixtures.ts";

// The seal hides the evaluation span, so evaluations are counted at `simulate` (`evaluationRuns.ts`).
vi.mock("../../src/model/Simulation.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/Simulation.ts")>();
  const { countingSimulate } = await import("../evaluationRuns.ts");
  return { ...original, simulate: countingSimulate(original.simulate) };
});

const base: Policy = anyOf([hasRole("editor"), hasRole("owner")]);
const withoutOwner: Policy = hasRole("editor");
const withoutEditor: Policy = hasRole("owner");

const alice = { subject: { id: "alice", roles: ["editor"] }, action: "read" };
const bob = { subject: { id: "bob", roles: ["editor"] }, action: "read" };
const carol = { subject: { id: "carol", roles: ["owner"] }, action: "read" };

const encode = (policy: Policy): string => Effect.runSync(toJson(policy));

/** The three allowed records of `base`, one per subject. */
const threeRecords = Effect.gen(function* () {
  return [
    yield* recorded(base, alice, { evaluationId: "ev-alice", at: 1_000 }),
    yield* recorded(base, bob, { evaluationId: "ev-bob", at: 2_000 }),
    yield* recorded(base, carol, { evaluationId: "ev-carol", at: 3_000 }),
  ];
});

/** What a session is built over: a real explorer showing `base`, and a timeline and a ledger a test moves. */
const rig = (
  records: ReadonlyArray<StoredRecord>,
  options: { readonly frame?: Effect.Effect<void>; readonly capacity?: number } = {},
) =>
  Effect.gen(function* () {
    const explorer = makeExplorerSession({ sightings: [sighting(base)] });
    const timeline = makeExternalStore<Timeline>({ entries: entriesOf(records), capacity: options.capacity ?? 500 });
    const drops = makeExternalStore<DropLedger>(NO_LEDGER);
    const session = yield* makeImpactReplaySession({ explorer, timeline, drops, frame: options.frame });
    return { session, explorer, timeline, drops };
  });

/** Holds `policy` in the explorer as a pasted draft. */
const drafting = (explorer: ReturnType<typeof makeExplorerSession>, policy: Policy): void => {
  explorer.editJson(encode(policy));
  explorer.load();
};

type Watched = {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => ImpactReplayState;
};

/** Resumes once the state satisfies `done`: at once when it does, else on the notification that makes it so. */
const until = (session: Watched, done: (state: ImpactReplayState) => boolean) =>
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

/** The tags the session showed, one per change of tag. */
const watched = (session: Watched) => {
  const seen: Array<string> = [];
  session.subscribe(() => {
    const { _tag } = session.getSnapshot();
    if (seen[seen.length - 1] !== _tag) seen.push(_tag);
  });
  return seen;
};

const is = <T extends ImpactReplayState["_tag"]>(state: ImpactReplayState, tag: T) => {
  if (!ImpactReplayState.$is(tag)(state)) throw new Error(`expected ${tag}, read ${state._tag}`);
  return state;
};

describe("a draft held in the explorer is planned, replayed, and returned to its plan when it changes", () => {
  it.effect("is Unavailable with no draft, then Planned with the plan once a draft is held", () =>
    Effect.gen(function* () {
      const { session, explorer } = yield* rig(yield* threeRecords);
      assert.strictEqual(session.getSnapshot()._tag, "Unavailable");

      drafting(explorer, withoutOwner);
      const planned = is(session.getSnapshot(), "Planned");
      assert.strictEqual(planned.plan.records, 3);
      assert.strictEqual(planned.plan.maxEvaluations, 6);
      assert.deepStrictEqual(planned.scope.retained, 500);
    }));

  it.effect("Planned, Calibrating, Replaying and Done with the one flip, and Planned again once the draft is edited", () =>
    Effect.gen(function* () {
      const { session, explorer } = yield* rig(yield* threeRecords);
      drafting(explorer, withoutOwner);
      // The state is computed when it is first read, so a view that is open has read the plan before the run.
      session.getSnapshot();
      const seen = watched(session);

      session.run();
      yield* until(session, (state) => state._tag === "Done");
      assert.deepStrictEqual(seen, ["Calibrating", "Replaying", "Done"]);

      const done = is(session.getSnapshot(), "Done");
      assert.strictEqual(done.report.calibrated, 3);
      assert.strictEqual(done.report.same, 2);
      assert.deepStrictEqual(
        done.report.flips.map((flip) => flip.evaluationId),
        ["ev-carol"],
      );

      drafting(explorer, withoutEditor);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    }));

  it.effect("a state names its progress while it runs: the calibration, then the records that reproduce", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer } = yield* rig(yield* threeRecords, { frame: Deferred.await(latch) });
      drafting(explorer, withoutOwner);

      session.run();
      yield* until(session, (state) => state._tag === "Calibrating" && state.done === 3);
      const calibrating = is(session.getSnapshot(), "Calibrating");
      assert.deepStrictEqual([calibrating.done, calibrating.total, calibrating.plan.records], [3, 3, 3]);

      yield* Deferred.succeed(latch, undefined);
      yield* until(session, (state) => state._tag === "Done");
    }));

  it.effect("a draft with no recorded decision of its base is Empty, carries its scope, and does not run", () =>
    Effect.gen(function* () {
      const { session, explorer } = yield* rig([]);
      drafting(explorer, withoutOwner);

      const empty = is(session.getSnapshot(), "Empty");
      assert.strictEqual(empty.plan.records, 0);
      assert.strictEqual(empty.scope.drops._tag, "Exact");

      session.run();
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Empty");
    }));

  it.effect("a result is not dropped by the timeline moving", () =>
    Effect.gen(function* () {
      const { session, explorer, timeline } = yield* rig(yield* threeRecords);
      drafting(explorer, withoutOwner);
      session.run();
      yield* until(session, (state) => state._tag === "Done");
      const finished = session.getSnapshot();

      const more = yield* recorded(base, alice, { evaluationId: "ev-late", at: 4_000 });
      timeline.set({ entries: entriesOf([...(yield* threeRecords), more]), capacity: 500 });
      assert.strictEqual(session.getSnapshot(), finished);
    }));

  it.effect("an edit of the draft while a run is in flight interrupts it, and the run never reports", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer } = yield* rig(yield* threeRecords, { frame: Deferred.await(latch) });
      drafting(explorer, withoutOwner);
      session.run();
      yield* until(session, (state) => state._tag === "Calibrating" && state.done === 3);

      drafting(explorer, withoutEditor);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");

      yield* Deferred.succeed(latch, undefined);
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    }));
});

describe("what a replay covers is stated with every state that has a plan", () => {
  it.effect("the ledger's total reads as exact, then as at least when a stage cannot count, and a result keeps what it was run under", () =>
    Effect.gen(function* () {
      const { session, explorer, drops } = yield* rig(yield* threeRecords, { capacity: 7 });
      drafting(explorer, withoutOwner);
      assert.deepStrictEqual(is(session.getSnapshot(), "Planned").scope.drops._tag, "Exact");

      drops.set(ledgerOf({ serverQueue: GapCount.Exact({ count: 4 }), disconnectGap: GapCount.Unknown() }, 0, 0));
      const planned = is(session.getSnapshot(), "Planned");
      assert.deepStrictEqual([planned.scope.drops._tag, planned.scope.drops.count, planned.scope.retained], ["AtLeast", 4, 7]);

      session.run();
      yield* until(session, (state) => state._tag === "Done");
      drops.set(NO_LEDGER);
      const done = is(session.getSnapshot(), "Done");
      assert.deepStrictEqual([done.scope.drops._tag, done.scope.drops.count], ["AtLeast", 4]);
    }));
});

/** Sixty allowed records of `base`: three chunks of the default size in each pass. */
const sixtyRecords = Effect.forEach(Array.from({ length: 60 }, (_, index) => index), (index) =>
  recorded(base, alice, { evaluationId: `ev-${String(index)}`, at: index }),
);

/** A frame that waits on its own turn: the `block`th call (1-based) holds until `release`, the others pass. */
const holdingFrame = (block: number) => {
  const latch = Deferred.makeUnsafe<void>();
  let calls = 0;
  const frame = Effect.suspend(() => {
    calls += 1;
    return calls === block ? Deferred.await(latch) : Effect.void;
  });
  return { frame, release: Deferred.succeed(latch, undefined) };
};

describe("a stopped run states how far it got, and is partial", () => {
  it.effect("stopping in pass one is Cancelled in the calibration pass with no counts of the draft, and no draft ran", () => {
    return Effect.gen(function* () {
      const held = holdingFrame(1);
      const { session, explorer } = yield* rig(yield* sixtyRecords, { frame: held.frame });
      drafting(explorer, withoutOwner);
      // Making the records evaluated their policy too: count from here.
      const before = evaluationRuns.count;
      session.run();
      yield* until(session, (state) => state._tag === "Calibrating" && state.done === 25);

      session.stop();
      const cancelled = is(session.getSnapshot(), "Cancelled");
      assert.deepStrictEqual(
        [cancelled.pass, cancelled.done, cancelled.total, cancelled.partial],
        ["calibration", 25, 60, { calibrated: undefined, replayed: 0 }],
      );
      assert.strictEqual(cancelled.plan.records, 60);

      yield* held.release;
      yield* settleTurns;
      assert.strictEqual(session.getSnapshot(), cancelled);
      // One chunk of calibration runs, and not one evaluation of the draft.
      assert.strictEqual(evaluationRuns.count - before, 25);
    });
  });

  it.effect("stopping in pass two is Cancelled in the replay pass with the records that reproduce and those replayed", () =>
    Effect.gen(function* () {
      // Three chunks of calibration, then the first chunk of the replay: the fourth frame holds.
      const held = holdingFrame(4);
      const { session, explorer } = yield* rig(yield* sixtyRecords, { frame: held.frame });
      drafting(explorer, withoutOwner);
      session.run();
      yield* until(session, (state) => state._tag === "Replaying");

      session.stop();
      const cancelled = is(session.getSnapshot(), "Cancelled");
      assert.deepStrictEqual(
        [cancelled.pass, cancelled.done, cancelled.total, cancelled.partial],
        ["replay", 25, 60, { calibrated: 60, replayed: 25 }],
      );
      yield* held.release;
    }),
  );

  it.effect("a stop with no run in flight changes nothing, and a cancelled replay can be run again", () =>
    Effect.gen(function* () {
      const { session, explorer } = yield* rig(yield* threeRecords);
      drafting(explorer, withoutOwner);
      const planned = session.getSnapshot();
      session.stop();
      assert.strictEqual(session.getSnapshot(), planned);

      session.run();
      yield* until(session, (state) => state._tag === "Done");
      const done = session.getSnapshot();
      session.stop();
      assert.strictEqual(session.getSnapshot(), done);
    }),
  );

  it.effect("a draft edit after a cancel returns to the plan", () =>
    Effect.gen(function* () {
      const held = holdingFrame(1);
      const { session, explorer } = yield* rig(yield* sixtyRecords, { frame: held.frame });
      drafting(explorer, withoutOwner);
      session.run();
      yield* until(session, (state) => state._tag === "Calibrating" && state.done === 25);
      session.stop();
      drafting(explorer, withoutEditor);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
      yield* held.release;
    }),
  );
});

describe("a run that ends on a defect, a second run, and a notification that moves nothing", () => {
  it.effect("a run that dies is RunFailed with its plan and scope, never a result, and an edit of the draft plans it again", () =>
    Effect.gen(function* () {
      const { session, explorer } = yield* rig(yield* threeRecords, { frame: Effect.die("the frame died") });
      drafting(explorer, withoutOwner);

      session.run();
      yield* until(session, (state) => state._tag === "RunFailed");
      const failed = is(session.getSnapshot(), "RunFailed");
      assert.strictEqual(failed.error, "Defect");
      assert.strictEqual(failed.plan.records, 3);
      assert.strictEqual(failed.scope.retained, 500);

      drafting(explorer, withoutEditor);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    }));

  it.effect("run while a run is in flight changes nothing: the progress it stated stays", () =>
    Effect.gen(function* () {
      const latch = yield* Deferred.make<void>();
      const { session, explorer } = yield* rig(yield* threeRecords, { frame: Deferred.await(latch) });
      drafting(explorer, withoutOwner);

      session.run();
      yield* until(session, (state) => state._tag === "Calibrating" && state.done === 3);
      const before = session.getSnapshot();
      session.run();
      assert.strictEqual(session.getSnapshot(), before);
    }));

  it.effect("a timeline or a ledger that moved to an equal value leaves the very snapshot it had", () =>
    Effect.gen(function* () {
      const { session, explorer, timeline, drops } = yield* rig(yield* threeRecords);
      drafting(explorer, withoutOwner);
      const planned = session.getSnapshot();

      drops.set({ ...NO_LEDGER });
      assert.strictEqual(session.getSnapshot(), planned);
      timeline.set({ ...timeline.getSnapshot() });
      assert.strictEqual(session.getSnapshot(), planned);
    }));
});

describe("a defect in the replay pass, and a draft edited mid-run (T-125-83)", () => {
  it.effect("a run that dies in the replay pass is RunFailed, not a result with nothing covered", () =>
    Effect.gen(function* () {
      // The first frame (after the calibration chunk) passes and the second, after the replay chunk, dies.
      let calls = 0;
      const { session, explorer } = yield* rig(yield* threeRecords, {
        frame: Effect.suspend(() => {
          calls += 1;
          return calls === 2 ? Effect.die("the replay pass died") : Effect.void;
        }),
      });
      drafting(explorer, withoutOwner);
      session.run();
      yield* until(session, (state) => state._tag === "RunFailed" || state._tag === "Done");
      const failed = is(session.getSnapshot(), "RunFailed");
      assert.strictEqual(failed.error, "Defect");
      assert.strictEqual(calls, 2);
    }));

  it.effect("an edited draft interrupts the run: no evaluation of the old draft follows it", () => {
    return Effect.gen(function* () {
      const held = holdingFrame(2);
      const { session, explorer } = yield* rig(yield* sixtyRecords, { frame: held.frame });
      drafting(explorer, withoutOwner);
      const before = evaluationRuns.count;
      session.run();
      yield* until(session, (state) => state._tag === "Calibrating" && state.done === 50);
      drafting(explorer, withoutEditor);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
      const at = evaluationRuns.count;

      yield* held.release;
      yield* settleTurns;
      assert.strictEqual(evaluationRuns.count, at);
      assert.isAbove(at, before);
      assert.strictEqual(session.getSnapshot()._tag, "Planned");
    });
  });
});
