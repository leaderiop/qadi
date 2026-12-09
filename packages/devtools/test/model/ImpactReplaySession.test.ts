/**
 * The impact replay session (ADR-QD-247, BEH-QD-1013, BEH-QD-1014, INV-QD-495): a draft the explorer holds is
 * planned, replayed over the recorded decisions of its base as one stated run, and its result never outlives
 * the draft it was measured on.
 */
import { assert, describe, it } from "@effect/vitest";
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
import { settleTurns } from "../helpers.ts";
import { entriesOf, recorded } from "../replayFixtures.ts";
import { sighting } from "../simulationFixtures.ts";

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
