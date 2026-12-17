/**
 * Session coverage as the dock model keeps it (ADR-QD-247, BEH-QD-1015, INV-QD-496): counted when a record
 * arrives, so eviction does not un-reach a node; apart per revision; bounded; resettable; read from the asserted
 * pins on request; and never raised by a simulation.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import {
  allOf,
  anyOf,
  hasAction,
  hasCustom,
  hasPermission,
  hasRole,
  labeled,
  obligation,
  obliged,
  permission,
  permissionKey,
  toJson,
  Withheld,
} from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import * as Stream from "effect/Stream";
import { GapCount, NO_DROPS } from "@qadi/core";
import { makeCoverageStore } from "../../src/model/Coverage.ts";
import { NO_LEDGER } from "../../src/model/DropLedger.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import type { Source } from "../../src/model/Source.ts";
import { COVERAGE_NODE_BOUND, COVERAGE_REVISION_BOUND } from "../../src/model/Coverage.ts";
import type { Coverage } from "../../src/model/Coverage.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import type { PolicyDiffState } from "../../src/model/PolicyDiffSession.ts";
import { editorReads, recordedAt } from "../coverageFixtures.ts";
import { decisionRecord, failedRecord, obligationRecord, settleTurns } from "../helpers.ts";
import { canRead, question } from "../pinSessionFixtures.ts";

const editorMayRead: Policy = allOf([hasRole("editor"), hasAction("read")]);

/** The read of a window that has counted something, or a failure naming what it read instead. */
const counted = (coverage: Coverage) => {
  if (coverage._tag !== "Counted") throw new Error(`expected Counted, read ${coverage._tag}`);
  return coverage;
};

/** A model fed these records through its source. */
const modelOf = (records: ReadonlyArray<StoredRecord>, capacity?: number) =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    model.configure({ ...(capacity === undefined ? {} : { capacity }), source: sourceFromRecords(records) });
    yield* settleTurns;
    return model;
  });

/** Resumes once the diff session satisfies `done`. */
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

describe("session coverage", () => {
  // INV-QD-496: the ring is a view, the count is a fact.
  it.effect("eviction: 25 records through a timeline of ten leave ten rows and 25 counted decisions, and the reached counts do not drop", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach(Array.from({ length: 25 }, (_, index) => index), (index) =>
        recordedAt(editorMayRead, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all, 10);

      assert.strictEqual(model.timeline.getSnapshot().entries.length, 10);
      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.strictEqual(revision?.decisions, 25);
      assert.deepStrictEqual(
        [...(revision?.nodes.values() ?? [])].map(({ reached }) => reached),
        [25, 25, 25],
      );

      // More records push more of the ring out, and what was counted stays counted.
      model.timeline.clear();
      assert.strictEqual(model.timeline.getSnapshot().entries.length, 0);
      assert.strictEqual(counted(model.coverage.getSnapshot()).revisions[0]?.decisions, 25);
    }),
  );

  it.effect("a backlog the source delivers again counts once: only the records the timeline admitted are counted", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach(Array.from({ length: 5 }, (_, index) => index), (index) =>
        recordedAt(editorMayRead, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all);
      assert.strictEqual(counted(model.coverage.getSnapshot()).revisions[0]?.decisions, 5);

      // An equal but new source object re-reads the backlog; the ring already holds every slot.
      model.configure({ source: sourceFromRecords([...all]) });
      yield* settleTurns;
      assert.strictEqual(model.timeline.getSnapshot().entries.length, 5);
      assert.strictEqual(counted(model.coverage.getSnapshot()).revisions[0]?.decisions, 5);
      assert.deepStrictEqual(
        [...(counted(model.coverage.getSnapshot()).revisions[0]?.nodes.values() ?? [])].map(({ reached }) => reached),
        [5, 5, 5],
      );
    }),
  );

  it.effect("a node an allOf never examined is not reached, and a denied node counts as denied", () =>
    Effect.gen(function* () {
      // The subject holds no role, so the first part denies and the second is never examined.
      const record = yield* recordedAt(editorMayRead, { subject: { id: "bob" }, action: "read" });
      const model = yield* modelOf([record]);

      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.deepStrictEqual(
        [...(revision?.nodes ?? [])].map(([path, { reached, allowed, denied }]) => [path, reached, allowed, denied]),
        [
          ["$", 1, 0, 1],
          ["$.0", 1, 0, 1],
          ["$.1", 0, 0, 0],
        ],
      );
    }),
  );

  it.effect("two hashes under one name are two revisions, and three records of one hash add to one", () =>
    Effect.gen(function* () {
      const first = labeled("docs.edit", hasRole("editor"));
      const second = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));
      const all = yield* Effect.forEach(
        [first, first, first, second],
        (policy, index) => recordedAt(policy, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all);

      const { revisions } = counted(model.coverage.getSnapshot());
      assert.deepStrictEqual(
        revisions.map(({ identity, decisions }) => [identity, decisions]),
        [
          ["docs.edit", 3],
          ["docs.edit", 1],
        ],
      );
      assert.notStrictEqual(revisions[0]?.hash, revisions[1]?.hash);
    }),
  );

  it.effect("a failed record, a withheld record and an obligation orphan add no decision", () =>
    Effect.gen(function* () {
      const model = yield* modelOf([
        failedRecord({ evaluationId: "failed", at: 1 }),
        decisionRecord({ evaluationId: "withheld", at: 2, outcome: new Withheld({ kept: "Allow" }) }),
        obligationRecord({ evaluationId: "orphan", at: 3 }),
      ]);

      assert.strictEqual(model.timeline.getSnapshot().entries.length, 3);
      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Recorded", lost: { _tag: "Exact", count: 0 } });
    }),
  );

  it.effect("a Simulator run, a pin run and a diff run in the same model add no decision", () =>
    Effect.gen(function* () {
      const loaded: Policy = labeled("docs.edit", hasRole("editor"));
      const widened: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));
      const model = yield* makeDockModel();
      model.configure({ catalogue: { policies: { docsEdit: loaded } } });
      model.simulation.choosePolicy(loaded);
      model.simulation.edit({ subject: { id: "carol", roles: ["contractor"] }, action: "read" });
      model.simulation.run("Run");
      assert.strictEqual(model.pins.pinSimulator()?._tag, "Pinned");
      yield* settleTurns;
      assert.strictEqual(model.pins.getSnapshot().rows[0]?.badge._tag, "Denied");

      model.explorer.editJson(Effect.runSync(toJson(widened)));
      model.explorer.load();
      model.explorer.setView("Diff");
      model.policyDiff.run();
      yield* untilDiff(model, (state) => state._tag !== "Planned" && state._tag !== "Running");
      assert.strictEqual(model.policyDiff.getSnapshot()._tag, "Done");

      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Recorded", lost: { _tag: "Exact", count: 0 } });
    }),
  );

  it.effect("reset: the counts drop to zero with no windowStart, and the next record's at becomes the windowStart", () =>
    Effect.gen(function* () {
      const record = yield* recordedAt(editorMayRead, editorReads, { at: 4_000 });
      const model = yield* modelOf([record]);
      assert.strictEqual(counted(model.coverage.getSnapshot()).windowStart, 4_000);

      model.coverage.reset();
      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Recorded", lost: { _tag: "Exact", count: 0 } });
      assert.deepStrictEqual(
        [model.bounds.getSnapshot().coverage, model.bounds.getSnapshot().coverageNodes],
        [
          { _tag: "Ring", capacity: COVERAGE_REVISION_BOUND, occupancy: 0 },
          { _tag: "Ring", capacity: COVERAGE_NODE_BOUND, occupancy: 0 },
        ],
      );

      const later = yield* recordedAt(editorMayRead, editorReads, { at: 9_000, evaluationId: "later" });
      model.configure({ source: sourceFromRecords([later]) });
      yield* settleTurns;
      const after = counted(model.coverage.getSnapshot());
      assert.strictEqual(after.windowStart, 9_000);
      assert.strictEqual(after.revisions[0]?.decisions, 1);
    }),
  );

  it.effect("the pins source counts only the asserted pins' last runs, and an unasserted pin adds nothing", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.simulation.choosePolicy(canRead);
      model.simulation.edit(question);
      const asserted = model.pins.pinSimulator();
      const unasserted = model.pins.pinSimulator();
      if (asserted?._tag !== "Pinned" || unasserted?._tag !== "Pinned") throw new Error("pinned");
      yield* settleTurns;

      model.coverage.setSource("Pins");
      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Pins", lost: { _tag: "Exact", count: 0 } });

      model.pins.expect(asserted.pin.id, "Allow");
      yield* settleTurns;
      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.strictEqual(revision?.decisions, 1);
      assert.strictEqual(revision?.nodes.get("$")?.reached, 1);

      // Removing the pin takes its count away: the reading is computed, never accumulated.
      model.pins.unpin(asserted.pin.id);
      yield* settleTurns;
      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Pins", lost: { _tag: "Exact", count: 0 } });

      // The recorded window was not touched by any of it.
      model.coverage.setSource("Recorded");
      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Recorded", lost: { _tag: "Exact", count: 0 } });
    }),
  );

  it.effect("51 revisions keep 50, drop the oldest first and count it in omittedRevisions", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach(Array.from({ length: COVERAGE_REVISION_BOUND + 1 }, (_, index) => index), (index) =>
        recordedAt(labeled(`policy.${index}`, hasRole("editor")), editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all, 100);

      const read = counted(model.coverage.getSnapshot());
      assert.strictEqual(read.revisions.length, COVERAGE_REVISION_BOUND);
      assert.strictEqual(read.omittedRevisions, 1);
      assert.strictEqual(read.revisions[0]?.identity, "policy.1");
      assert.deepStrictEqual(model.bounds.getSnapshot().coverage, {
        _tag: "Ring",
        capacity: COVERAGE_REVISION_BOUND,
        occupancy: COVERAGE_REVISION_BOUND,
      });
    }),
  );

  it.effect("the bound drops the least recently counted revision, and a revision that comes back is not counted as shed twice", () =>
    Effect.gen(function* () {
      const revision = (index: number, at: number) =>
        recordedAt(labeled(`policy.${index}`, hasRole("editor")), editorReads, { at, evaluationId: `ev-${at}` });
      const first = yield* Effect.forEach(Array.from({ length: COVERAGE_REVISION_BOUND }, (_, index) => index), (index) =>
        revision(index, 1_000 + index),
      );
      // policy.0 is the oldest created, and the busiest: it is counted again after all the others.
      const busy = yield* revision(0, 2_000);
      const arriving = yield* revision(COVERAGE_REVISION_BOUND, 2_001);
      const model = yield* modelOf([...first, busy, arriving], 200);

      const read = counted(model.coverage.getSnapshot());
      const identities = read.revisions.map(({ identity }) => identity);
      assert.isTrue(identities.includes("policy.0"));
      assert.isFalse(identities.includes("policy.1"));
      assert.strictEqual(read.omittedRevisions, 1);

      // policy.1 returns and the least recently counted one (policy.2) goes: one revision is not tracked, not two.
      const back = yield* revision(1, 3_000);
      model.configure({ source: sourceFromRecords([...first, busy, arriving, back]) });
      yield* settleTurns;
      const again = counted(model.coverage.getSnapshot());
      assert.isTrue(again.revisions.some(({ identity }) => identity === "policy.1"));
      assert.isFalse(again.revisions.some(({ identity }) => identity === "policy.2"));
      assert.strictEqual(again.omittedRevisions, 1);
    }),
  );

  it.effect("what a read lost stays in the window when the next read begins, and a reset drops it", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach([0, 1, 2], (index) =>
        recordedAt(editorMayRead, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const droppingTwo: Source = {
        read: Effect.succeed({ backlog: all, live: Stream.empty, dropped: Effect.succeed({ serverQueue: 2, disconnectGap: GapCount.Exact({ count: 0 }) }) }),
      };
      const droppingNone: Source = {
        read: Effect.succeed({ backlog: all, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
      };
      const model = yield* makeDockModel();
      model.configure({ source: droppingTwo });
      yield* settleTurns;
      assert.deepStrictEqual(counted(model.coverage.getSnapshot()).lost, { _tag: "Exact", count: 2 });

      // A new read begins with a clean ledger of its own, and the window still says what the earlier read lost.
      model.configure({ source: droppingNone });
      yield* settleTurns;
      assert.deepStrictEqual(model.drops.getSnapshot().serverQueue, GapCount.Exact({ count: 0 }));
      assert.deepStrictEqual(counted(model.coverage.getSnapshot()).lost, { _tag: "Exact", count: 2 });

      model.coverage.reset();
      assert.deepStrictEqual(model.coverage.getSnapshot().lost, { _tag: "Exact", count: 0 });
    }),
  );

  it.effect("a policy of 2,100 nodes tracks 2,000 and counts 100 in omittedNodes", () =>
    Effect.gen(function* () {
      const wide = allOf(Array.from({ length: 2_099 }, (_, index) => hasRole(`role-${index}`)));
      const record = yield* recordedAt(wide, { subject: { id: "carol" }, action: "read" });
      const model = yield* modelOf([record]);

      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.strictEqual(revision?.totalNodes, 2_100);
      assert.strictEqual(revision?.nodes.size, COVERAGE_NODE_BOUND);
      assert.strictEqual(revision?.omittedNodes, 100);
      assert.deepStrictEqual(model.bounds.getSnapshot().coverageNodes, {
        _tag: "Ring",
        capacity: COVERAGE_NODE_BOUND,
        occupancy: COVERAGE_NODE_BOUND,
      });
    }),
  );

  it.effect("a reached HasPermission leaf keeps its requirement, whose key is core's permissionKey", () =>
    Effect.gen(function* () {
      const write = permission("doc", "write");
      const record = yield* recordedAt(hasPermission(write), {
        subject: { id: "dave", permissions: [permissionKey(write)] },
        action: "write",
      });
      const model = yield* modelOf([record]);

      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.deepStrictEqual(revision?.nodes.get("$")?.requirement, { kind: "Permission", key: permissionKey(write) });
    }),
  );

  it.effect("a leaf nothing examined carries no requirement", () =>
    Effect.gen(function* () {
      const record = yield* recordedAt(editorMayRead, { subject: { id: "bob" }, action: "read" });
      const model = yield* modelOf([record]);

      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.deepStrictEqual(revision?.nodes.get("$.0")?.requirement, { kind: "Role", key: "editor" });
      assert.isUndefined(revision?.nodes.get("$.1")?.requirement);
    }),
  );
});

describe("what a node's counts say", () => {
  it.effect("a duty whose id is a requirement word is no requirement, and a node with none has no requirement key at all", () =>
    Effect.gen(function* () {
      const record = yield* recordedAt(obliged(obligation("role"), hasRole("editor")), editorReads);
      const model = yield* modelOf([record]);

      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.deepStrictEqual(revision?.nodes.get("$"), { reached: 1, allowed: 1, denied: 0 });
      assert.deepStrictEqual(revision?.nodes.get("$.0"), { reached: 1, allowed: 1, denied: 0, requirement: { kind: "Role", key: "editor" } });
    }),
  );

  it.effect("a node beyond the bound that every decision reached is untracked and breaks nothing", () =>
    Effect.gen(function* () {
      const roles = Array.from({ length: 2_099 }, (_, index) => `role-${index}`);
      const wide = allOf(roles.map((role) => hasRole(role)));
      const record = yield* recordedAt(wide, { subject: { id: "carol", roles }, action: "read" });
      const model = yield* modelOf([record]);

      const [revision] = counted(model.coverage.getSnapshot()).revisions;
      assert.strictEqual(revision?.nodes.size, COVERAGE_NODE_BOUND);
      assert.strictEqual(revision?.decisions, 1);
      assert.strictEqual(revision?.nodes.get("$.1998")?.reached, 1);
      assert.isUndefined(revision?.nodes.get("$.1999"));
    }),
  );
});

describe("what makes two sightings one revision", () => {
  it.effect("a policy no hash names is one revision when it is the same value and two when it only has the same name", () =>
    Effect.gen(function* () {
      const same = labeled("custom", hasCustom("c", { run: () => true }));
      const lookalike = labeled("custom", hasCustom("c", { run: () => true }));
      const all = yield* Effect.forEach(
        [same, same, lookalike],
        (policy, index) => recordedAt(policy, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all);

      const { revisions } = counted(model.coverage.getSnapshot());
      assert.deepStrictEqual(
        revisions.map(({ identity, hash, decisions }) => [identity, hash, decisions]),
        [
          ["custom", undefined, 2],
          ["custom", undefined, 1],
        ],
      );
    }),
  );

  it.effect("a policy the catalogue names after it was counted is a revision of its new name, apart from the old one", () =>
    Effect.gen(function* () {
      const policy = hasRole("editor");
      const first = yield* recordedAt(policy, editorReads, { at: 1_000, evaluationId: "ev-1" });
      const second = yield* recordedAt(policy, editorReads, { at: 2_000, evaluationId: "ev-2" });
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([first]) });
      yield* settleTurns;
      model.configure({ catalogue: { policies: { docsEdit: policy } }, source: sourceFromRecords([first, second]) });
      yield* settleTurns;

      const { revisions } = counted(model.coverage.getSnapshot());
      assert.deepStrictEqual(
        revisions.map(({ identity, decisions }) => [identity === "docsEdit", decisions]),
        [
          [false, 1],
          [true, 1],
        ],
      );
    }),
  );

  it.effect("a revision named in the catalogue takes the catalogue's name, not its label", () =>
    Effect.gen(function* () {
      const policy = hasRole("editor");
      const record = yield* recordedAt(policy, editorReads);
      const model = yield* makeDockModel();
      model.configure({ catalogue: { policies: { docsEdit: policy } }, source: sourceFromRecords([record]) });
      yield* settleTurns;

      assert.strictEqual(counted(model.coverage.getSnapshot()).revisions[0]?.identity, "docsEdit");
    }),
  );
});

describe("the revisions the bound shed", () => {
  it.effect("two hashes under one name that are both shed are two revisions lost", () =>
    Effect.gen(function* () {
      const policies = [
        labeled("same", hasRole("editor")),
        labeled("same", anyOf([hasRole("editor"), hasRole("a")])),
        ...Array.from({ length: COVERAGE_REVISION_BOUND }, (_, index) => labeled(`other.${index}`, hasRole("editor"))),
      ];
      const all = yield* Effect.forEach(policies, (policy, index) =>
        recordedAt(policy, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all, 100);

      assert.strictEqual(counted(model.coverage.getSnapshot()).omittedRevisions, 2);
    }),
  );

  it.effect("the shed names are remembered up to twenty windows of revisions, and the oldest is forgotten past that", () =>
    Effect.gen(function* () {
      const bound = 20 * COVERAGE_REVISION_BOUND;
      const total = bound + COVERAGE_REVISION_BOUND + 25;
      const all = yield* Effect.forEach(Array.from({ length: total }, (_, index) => index), (index) =>
        recordedAt(labeled(`policy.${index}`, hasRole("editor")), editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all, total);

      const read = counted(model.coverage.getSnapshot());
      assert.strictEqual(read.revisions.length, COVERAGE_REVISION_BOUND);
      assert.strictEqual(read.omittedRevisions, bound);
    }),
    60_000,
  );

  it.effect("a reset forgets what was shed", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach(Array.from({ length: COVERAGE_REVISION_BOUND + 3 }, (_, index) => index), (index) =>
        recordedAt(labeled(`policy.${index}`, hasRole("editor")), editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const model = yield* modelOf(all, 100);
      assert.strictEqual(counted(model.coverage.getSnapshot()).omittedRevisions, 3);

      model.coverage.reset();
      const later = yield* recordedAt(editorMayRead, editorReads, { at: 9_000, evaluationId: "later" });
      model.configure({ source: sourceFromRecords([later]) });
      yield* settleTurns;
      assert.strictEqual(counted(model.coverage.getSnapshot()).omittedRevisions, 0);
    }),
  );
});

describe("a window's reading when what a read lost moves", () => {
  it.effect("keeps every revision's view the one value, and never replaces the reading with the pins' while the pins are shown", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach([0, 1], (index) =>
        recordedAt(editorMayRead, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }),
      );
      const droppingTwo: Source = {
        read: Effect.succeed({ backlog: all, live: Stream.empty, dropped: Effect.succeed({ serverQueue: 2, disconnectGap: GapCount.Exact({ count: 0 }) }) }),
      };
      const droppingNone: Source = {
        read: Effect.succeed({ backlog: all, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
      };
      const model = yield* makeDockModel();
      const seen: Array<unknown> = [];
      model.coverage.subscribe(() => {
        const read = model.coverage.getSnapshot();
        if (read._tag === "Counted") seen.push(read.revisions[0]);
      });
      model.configure({ source: droppingTwo });
      yield* settleTurns;
      assert.isAbove(seen.length, 1);
      assert.isTrue(seen.every((view) => view === seen[0]));

      // A read whose total is what the window already says is no change at all.
      const before = model.coverage.getSnapshot();
      model.configure({ source: droppingNone });
      yield* settleTurns;
      assert.strictEqual(model.coverage.getSnapshot(), before);

      // While the pins are shown, a read that loses something does not take the window's place.
      model.coverage.setSource("Pins");
      model.configure({ source: droppingTwo });
      yield* settleTurns;
      assert.strictEqual(model.coverage.getSnapshot().source, "Pins");
      model.coverage.setSource("Recorded");
      assert.deepStrictEqual(model.coverage.getSnapshot().lost, { _tag: "Exact", count: 4 });
    }),
  );

  it.effect("adds an unknown loss to a known one as at least that many, and never as an exact count", () =>
    Effect.gen(function* () {
      const all = yield* Effect.forEach([0], (index) => recordedAt(editorMayRead, editorReads, { at: 1_000 + index, evaluationId: `ev-${index}` }));
      const unknownGap: Source = {
        read: Effect.succeed({ backlog: all, live: Stream.empty, dropped: Effect.succeed({ serverQueue: 2, disconnectGap: GapCount.Unknown() }) }),
      };
      const knownThree: Source = {
        read: Effect.succeed({ backlog: all, live: Stream.empty, dropped: Effect.succeed({ serverQueue: 3, disconnectGap: GapCount.Exact({ count: 0 }) }) }),
      };
      const model = yield* makeDockModel();
      model.configure({ source: unknownGap });
      yield* settleTurns;
      assert.deepStrictEqual(model.coverage.getSnapshot().lost, { _tag: "AtLeast", count: 2 });

      // The earlier read's unknown total carries into the window: exact (3) and at least (2) is at least five.
      model.configure({ source: knownThree });
      yield* settleTurns;
      assert.deepStrictEqual(model.coverage.getSnapshot().lost, { _tag: "AtLeast", count: 5 });
    }),
  );
});

describe("the pins' reading", () => {
  it.effect("is the one value for as long as the pins are, and says it is the pins'", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.simulation.choosePolicy(canRead);
      model.simulation.edit(question);
      const pinned = model.pins.pinSimulator();
      if (pinned?._tag !== "Pinned") throw new Error("pinned");
      model.pins.expect(pinned.pin.id, "Allow");
      yield* settleTurns;

      model.coverage.setSource("Pins");
      const first = model.coverage.getSnapshot();
      assert.strictEqual(counted(first).source, "Pins");
      assert.deepStrictEqual(counted(first).lost, { _tag: "Exact", count: 0 });
      model.coverage.setSource("Recorded");
      model.coverage.setSource("Pins");
      assert.strictEqual(model.coverage.getSnapshot(), first);
    }),
  );
});

describe("the store's own wiring", () => {
  const pinsSnapshotOf = Effect.gen(function* () {
    const model = yield* makeDockModel();
    return model.pins.getSnapshot();
  });

  const depsOf = (releases: Array<() => void>, moved: () => void = () => {}) =>
    Effect.gen(function* () {
      const snapshot = yield* pinsSnapshotOf;
      const drops = makeExternalStore(NO_LEDGER);
      return {
        declared: () => undefined,
        pins: {
          subscribe: () => {
            const release = releases[0];
            return release ?? (() => {});
          },
          getSnapshot: () => snapshot,
        },
        drops: {
          subscribe: (listener: () => void) => {
            const off = drops.subscribe(listener);
            return () => {
              releases[1]?.();
              off();
            };
          },
          getSnapshot: drops.getSnapshot,
        },
        moved,
      };
    });

  it.effect("closing the scope releases both subscriptions", () =>
    Effect.gen(function* () {
      const released: Array<string> = [];
      const deps = yield* depsOf([() => released.push("pins"), () => released.push("drops")]);
      const scope = yield* Scope.make();
      yield* makeCoverageStore(deps).pipe(Scope.provide(scope));
      assert.deepStrictEqual(released, []);
      yield* Scope.close(scope, Exit.void);
      assert.deepStrictEqual(released, ["pins", "drops"]);
    }),
  );

  it.effect("closing the scope when both releases throw fails it with one error that says so", () =>
    Effect.gen(function* () {
      const deps = yield* depsOf([
        () => {
          throw new Error("pins");
        },
        () => {
          throw new Error("drops");
        },
      ]);
      const scope = yield* Scope.make();
      yield* makeCoverageStore(deps).pipe(Scope.provide(scope));
      const exit = yield* Effect.exit(Scope.close(scope, Exit.void));
      if (!Exit.isFailure(exit)) return assert.fail("expected the close to fail");
      const thrown = Cause.squash(exit.cause);
      assert.instanceOf(thrown, AggregateError);
      assert.strictEqual(thrown instanceof Error ? thrown.message : "", "More than one of the coverage store's parent releases threw.");
    }),
  );

  it.effect("a reset whose publication and whose bounds step both throw is one error that says so", () =>
    Effect.gen(function* () {
      const deps = yield* depsOf([() => {}, () => {}], () => {
        throw new Error("moved");
      });
      const scope = yield* Scope.make();
      const store = yield* makeCoverageStore(deps).pipe(Scope.provide(scope));
      store.accept([yield* recordedAt(editorMayRead, editorReads)]);
      store.subscribe(() => {
        throw new Error("listener");
      });
      let thrown: unknown;
      try {
        store.reset();
      } catch (error) {
        thrown = error;
      }
      assert.instanceOf(thrown, AggregateError);
      assert.strictEqual(thrown instanceof Error ? thrown.message : "", "More than one step of the coverage store's reset threw.");
      yield* Scope.close(scope, Exit.void);
    }),
  );

  it.effect("a decision whose tree cannot be read counts for nothing, and is no window start", () =>
    Effect.gen(function* () {
      const deps = yield* depsOf([() => {}, () => {}]);
      const scope = yield* Scope.make();
      const store = yield* makeCoverageStore(deps).pipe(Scope.provide(scope));
      const unreadable = Object.defineProperty({ ...hasRole("editor") }, "role", {
        enumerable: true,
        get: (): never => {
          throw new Error("unreadable");
        },
      });
      const good = yield* recordedAt(editorMayRead, editorReads, { at: 5_000, evaluationId: "good" });
      store.accept([decisionRecord({ evaluationId: "broken", at: 1, policy: unreadable })]);
      assert.deepStrictEqual(store.getSnapshot(), { _tag: "NoDecision", source: "Recorded", lost: { _tag: "Exact", count: 0 } });

      store.accept([decisionRecord({ evaluationId: "broken", at: 1, policy: unreadable }), good]);
      const read = counted(store.getSnapshot());
      assert.strictEqual(read.windowStart, 5_000);
      assert.strictEqual(read.revisions[0]?.decisions, 1);
      yield* Scope.close(scope, Exit.void);
    }),
  );
});
