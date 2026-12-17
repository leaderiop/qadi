/**
 * What every store of the dock model keeps, and how full it is (DVMOD-03).
 *
 * Each row is read through a built model, so a count is the one a host would see: a timeline
 * filled through a source, a catalogue handed to `configure`, a frame that never fires. The five
 * edges (adjacency, empty, ordering, idempotency, concurrency) each have a test of their own.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import { anyOf, GapCount, hasPermission, hasRole, labeled, NO_DROPS, permission, role, toJson } from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import { dockModelOf } from "../builtFeeds.ts";
import { logOf } from "../dockModelFixtures.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { editorReads, recordedAt } from "../coverageFixtures.ts";
import { decisionRecord, guard, heardOn, read, readPolicy, settleTurns } from "../helpers.ts";
import { recorded } from "../replayFixtures.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import { DEFAULT_PORT_CALL_CAPACITY } from "../../src/model/PortCalls.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { StoreBound } from "../../src/model/ModelBounds.ts";
import { CANDIDATE_BOUND } from "../../src/model/Candidates.ts";
import { COMMAND_INDEX_BOUND } from "../../src/model/CommandIndex.ts";
import { COVERAGE_NODE_BOUND, COVERAGE_REVISION_BOUND } from "../../src/model/Coverage.ts";
import { MATRIX_CELL_BOUND } from "../../src/model/Matrix.ts";
import { PIN_BOUND, PIN_TEXT_BOUND, encodeStoredPins } from "../../src/model/Pins.ts";
import { REPLAY_FLIP_BOUND } from "../../src/model/ImpactReplay.ts";
import { DIFF_QUESTION_BOUND } from "../../src/model/PolicyDiff.ts";
import type {
  ModelAccumulatorName,
  ModelBounds,
  StoreMembers,
} from "../../src/model/ModelBounds.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import type { Source } from "../../src/model/Source.ts";
import { DEFAULT_TIMELINE_CAPACITY } from "../../src/model/Timeline.ts";
import { SANDBOX_LANE_BOUND } from "../../src/model/SandboxLane.ts";
import { WHY_NOT_BRANCH_BOUND } from "../../src/model/WhyNot.ts";

const write = permission("doc", "write");
const writePolicy: Policy = hasPermission(write);
const deletePolicy: Policy = hasPermission(permission("doc", "delete"));
const editor = role({ name: "editor", permissions: [read] });
const writer = role({ name: "writer", permissions: [write] });

const record = (evaluationId: string, at: number, environment?: string): StoredRecord =>
  decisionRecord({ evaluationId, at, ...(environment === undefined ? {} : { environment }) });

const records = (count: number): ReadonlyArray<StoredRecord> =>
  Array.from({ length: count }, (_, index) => record(`r${index + 1}`, index + 1));

const Fixed = StoreBound.Fixed();

/** The rows no test below moves, so each states only the rows it is about. */
const fixedRows = {
  dock: Fixed,
  lens: Fixed,
  explorer: Fixed,
  simulation: Fixed,
  diagnostics: Fixed,
  timelineStatus: Fixed,
  drops: Fixed,
  connection: Fixed,
  explanation: Fixed,
  services: Fixed,
  hydration: Fixed,
  grants: Fixed,
  faults: Fixed,
  // Nothing decided in a sandbox: the lane's ring of its bound with no entry.
  sandboxLane: StoreBound.Ring({ capacity: SANDBOX_LANE_BOUND, occupancy: 0 }),
  bounds: Fixed,
  // Handed no command index: the command row's ring of its bound with no Command held.
  commands: StoreBound.Ring({ capacity: COMMAND_INDEX_BOUND, occupancy: 0 }),
};

/** The why-not row of a model with no denial selected: a ring of the branch bound with nothing listed. */
const noDenialRow = StoreBound.Ring({ capacity: WHY_NOT_BRANCH_BOUND, occupancy: 0 });

/** The diff row of a model with nothing to compare: the question bound with nothing planned. */
const noDiffRow = StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: 0 });

/** The replay row of a model with no result: the listed-flip bound with nothing listed. */
const noReplayRow = StoreBound.Ring({ capacity: REPLAY_FLIP_BOUND, occupancy: 0 });

/**
 * The matrix rows of a model that has asked nothing: the cell bound with no cell held, who-can's candidate bound with no row held,
 * and the candidate bound with none named.
 */
const noMatrixRows = {
  matrix: StoreBound.Ring({ capacity: MATRIX_CELL_BOUND, occupancy: 0 }),
  whoCan: StoreBound.Ring({ capacity: CANDIDATE_BOUND, occupancy: 0 }),
  candidates: StoreBound.Ring({ capacity: CANDIDATE_BOUND, occupancy: 0 }),
};

/** The coverage rows of a model that has counted no decision: both rings at their bounds with nothing in them. */
const noCoverageRows = {
  coverage: StoreBound.Ring({ capacity: COVERAGE_REVISION_BOUND, occupancy: 0 }),
  coverageNodes: StoreBound.Ring({ capacity: COVERAGE_NODE_BOUND, occupancy: 0 }),
};

/** The pin rows of a model with no pin: the list's bound with nothing in it, and the empty envelope's text against its own. */
const noPinRows = {
  pins: StoreBound.Ring({ capacity: PIN_BOUND, occupancy: 0 }),
  storedPins: StoreBound.Ring({ capacity: PIN_TEXT_BOUND, occupancy: encodeStoredPins([]).length }),
};

/** The rows of every store of a model, in the order the model writes them. */
const ROW_NAMES: ReadonlyArray<string> = [
  "timeline",
  "dock",
  "lens",
  "explorer",
  "roles",
  "simulation",
  "diagnostics",
  "timelineStatus",
  "drops",
  "connection",
  "explanation",
  "questions",
  "services",
  "hydration",
  "grants",
  "whyNot",
  "pins",
  "policyDiff",
  "impactReplay",
  "matrix",
  "whoCan",
  "faults",
  "sandboxLane",
  "coverage",
  "bounds",
  "pendingBatch",
  "pairIndex",
  "sightings",
  "portCalls",
  "storedPins",
  "coverageNodes",
  "candidates",
  "commands",
];

/** A frame the test completes: each `nextFrame` waits on its own deferred, and `fire` completes the oldest. */
const controlledFrame = () => {
  const waiting: Array<Deferred.Deferred<void>> = [];
  const nextFrame = Effect.suspend(() => {
    const frame = Deferred.makeUnsafe<void>();
    waiting.push(frame);
    return Deferred.await(frame);
  });
  const fire = Effect.suspend(() => {
    const frame = waiting.shift();
    return frame === undefined ? Effect.void : Deferred.succeed(frame, undefined);
  });
  return { nextFrame, fire };
};

/** A live stream that yields each record as a chunk of its own, then never ends. */
const chunksOf = (all: ReadonlyArray<StoredRecord>): Stream.Stream<StoredRecord> =>
  Stream.concat(
    all.reduce<Stream.Stream<StoredRecord>>(
      (stream, one) => Stream.concat(stream, Stream.make(one)),
      Stream.empty,
    ),
    Stream.never,
  );

/** A source that hands the records as live chunks, one record each, and has no backlog. */
const liveSource = (all: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: [], live: chunksOf(all) }),
});

/** A source whose live records are the ones a test offers to `queue`, after the model is configured. */
const queuedSource = (queue: Queue.Queue<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: [], live: Stream.fromQueue(queue) }),
});

/** Offers each record on a turn of its own, so each is its own chunk. */
const offerEach = (queue: Queue.Queue<StoredRecord>, all: ReadonlyArray<StoredRecord>) =>
  Effect.forEach(all, (one) => Effect.andThen(Queue.offer(queue, one), Effect.yieldNow), { discard: true });

// A store added to the model without a row, or a row without a store, is a compile error here
// as well as at the model's own compute.
type Unreported = Exclude<StoreMembers<DockModel>, keyof ModelBounds>;
type Unbacked = Exclude<keyof ModelBounds, StoreMembers<DockModel> | ModelAccumulatorName>;
const everyStoreHasARow: [Unreported] extends [never] ? true : never = true;
const everyRowHasAStore: [Unbacked] extends [never] ? true : never = true;

describe("the model's bounds", () => {
  // The tracer: a timeline of three records at capacity ten reads Ring 3 of 10 through the real model.
  it.effect("DVMOD-03 a model holding three records at capacity ten reports its timeline as a ring of ten with three in it", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ capacity: 10, source: sourceFromRecords(records(3)) });
      yield* Effect.yieldNow;

      assert.deepStrictEqual(
        model.bounds.getSnapshot().timeline,
        StoreBound.Ring({ capacity: 10, occupancy: 3 }),
      );
    }),
  );

  it("DVMOD-03 every store of the model has a row, and every row has a store", () => {
    assert.isTrue(everyStoreHasARow);
    assert.isTrue(everyRowHasAStore);
  });

  it.effect("DVMOD-03 every row has the kind the model gives its store, and the value of what that store holds", () =>
    Effect.gen(function* () {
      const catalogue: Catalogue = { policies: { canWrite: writePolicy, canDelete: deletePolicy }, roles: [editor] };
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({
        capacity: 5,
        catalogue,
        source: sourceFromRecords([record("r1", 1, "Server"), record("r1", 2, "Browser"), record("r2", 3)]),
        gates: makeGateRegistryDouble([guard("g1", readPolicy), guard("g2", writePolicy)]).registry,
        reading: { portCalls: logOf("a", "b"), questions: [{ policy: readPolicy }] },
      });
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot(), {
        ...fixedRows,
        whyNot: noDenialRow,
        policyDiff: noDiffRow,
        impactReplay: noReplayRow,
        ...noMatrixRows,
        // The catalogue's one role and the no-role subject: two candidates the matrix's question names.
        candidates: StoreBound.Ring({ capacity: CANDIDATE_BOUND, occupancy: 2 }),
        ...noPinRows,
        // The three records are one policy's one revision, whose tree is one node.
        coverage: StoreBound.Ring({ capacity: COVERAGE_REVISION_BOUND, occupancy: 1 }),
        coverageNodes: StoreBound.Ring({ capacity: COVERAGE_NODE_BOUND, occupancy: 1 }),
        timeline: StoreBound.Ring({ capacity: 5, occupancy: 3 }),
        roles: StoreBound.Mirror({ occupancy: 1 }),
        // Two guards the registry lists and one question asked.
        questions: StoreBound.Mirror({ occupancy: 3 }),
        pendingBatch: StoreBound.Ring({ capacity: 5, occupancy: 0 }),
        // The family of "r1" holds both of its environments.
        pairIndex: StoreBound.Ring({ capacity: 5, occupancy: 3 }),
        // The one policy that ran, and the two declared ones that have not.
        sightings: StoreBound.Ring({ capacity: 7, occupancy: 3 }),
        portCalls: StoreBound.Ring({ capacity: 200, occupancy: 2 }),
      });
    }),
  );

  it.effect("DVMOD-03 a model built with no frame and sampling no port calls states those two stores as fixed", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ capacity: 4, source: sourceFromRecords(records(2)) });
      yield* Effect.yieldNow;

      const rows = model.bounds.getSnapshot();
      assert.deepStrictEqual(rows.pendingBatch, Fixed);
      assert.deepStrictEqual(rows.portCalls, Fixed);
      assert.deepStrictEqual(rows.pairIndex, StoreBound.Ring({ capacity: 4, occupancy: 2 }));
    }),
  );

  it.effect("DVMOD-03 the port-call row reads the log's own capacity, so a collector kept smaller than the default is not stated as the default", () =>
    Effect.gen(function* () {
      const small = { ...logOf("a", "b", "c"), capacity: 3 };
      const model = yield* dockModelOf({ reading: { portCalls: small } });

      assert.deepStrictEqual(
        model.bounds.getSnapshot().portCalls,
        StoreBound.Ring({ capacity: 3, occupancy: 3 }),
      );
      assert.notStrictEqual(small.capacity, DEFAULT_PORT_CALL_CAPACITY);
    }),
  );

  it.effect("DVMOD-03 empty: a model just built reports every ring at zero with its capacity, and questions with no registry as a mirror of zero", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 7, reading: { portCalls: logOf() } });
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot(), {
        ...fixedRows,
        whyNot: noDenialRow,
        policyDiff: noDiffRow,
        impactReplay: noReplayRow,
        ...noMatrixRows,
        ...noPinRows,
        ...noCoverageRows,
        timeline: StoreBound.Ring({ capacity: 7, occupancy: 0 }),
        roles: StoreBound.Mirror({ occupancy: 0 }),
        questions: StoreBound.Mirror({ occupancy: 0 }),
        pendingBatch: StoreBound.Ring({ capacity: 7, occupancy: 0 }),
        pairIndex: StoreBound.Ring({ capacity: 7, occupancy: 0 }),
        sightings: StoreBound.Ring({ capacity: 7, occupancy: 0 }),
        portCalls: StoreBound.Ring({ capacity: 200, occupancy: 0 }),
      });
    }),
  );

  it.effect("DVMOD-03 empty: a bare model reports the default timeline bound with nothing in it", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const rows = model.bounds.getSnapshot();

      assert.deepStrictEqual(rows.timeline, StoreBound.Ring({ capacity: DEFAULT_TIMELINE_CAPACITY, occupancy: 0 }));
      assert.deepStrictEqual(rows.questions, StoreBound.Mirror({ occupancy: 0 }));
      assert.deepStrictEqual(rows.roles, StoreBound.Mirror({ occupancy: 0 }));
    }),
  );

  it.effect("DVMOD-03 adjacency: a ring holding exactly its capacity reports occupancy equal to it, and one more record evicts and leaves it there", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ capacity: 3 });
      const seen: Array<ModelBounds> = [];
      model.bounds.subscribe(() => seen.push(model.bounds.getSnapshot()));

      for (let count = 1; count <= 8; count++) {
        model.timeline.accept(record(`r${count}`, count));
        const rows = model.bounds.getSnapshot();
        const held = Math.min(count, 3);
        assert.deepStrictEqual(rows.timeline, StoreBound.Ring({ capacity: 3, occupancy: held }), `after ${count}`);
        assert.deepStrictEqual(rows.pairIndex, StoreBound.Ring({ capacity: 3, occupancy: held }), `after ${count}`);
      }

      // Every row that was ever published held at most its capacity.
      for (const rows of seen) {
        for (const name of ["timeline", "pairIndex", "sightings"] as const) {
          const bound = rows[name];
          if (bound._tag === "Ring") assert.isAtMost(bound.occupancy, bound.capacity, name);
        }
      }
      // The ring filled in three publishes; the five records after it moved no count.
      assert.strictEqual(seen.length, 3);
    }),
  );

  it.effect("DVMOD-03 ordering: the rows come in the same order on every snapshot, whatever the model holds", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const bare = yield* makeDockModel();
      const framed = yield* makeDockModel({ nextFrame: frame.nextFrame });
      framed.configure({ capacity: 2, reading: { portCalls: logOf("a") }, catalogue: { roles: [editor] } });
      yield* settleTurns;

      const before = Object.keys(framed.bounds.getSnapshot());
      framed.timeline.accept(record("r1", 1));
      framed.configure({ capacity: 3, catalogue: { roles: [editor, writer] } });
      yield* settleTurns;

      assert.deepStrictEqual(before, ROW_NAMES);
      assert.deepStrictEqual(Object.keys(framed.bounds.getSnapshot()), ROW_NAMES);
      assert.deepStrictEqual(Object.keys(bare.bounds.getSnapshot()), ROW_NAMES);
    }),
  );

  it.effect("DVMOD-03 idempotency: a parent publish that leaves every row equal does not publish bounds, and the snapshot is the same reference", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({
        capacity: 4,
        catalogue: { roles: [editor] },
        source: sourceFromRecords(records(2)),
      });
      yield* settleTurns;
      const before = model.bounds.getSnapshot();
      const heard = heardOn(model.bounds);
      const parents = heardOn(model.timeline);
      const roles = heardOn(model.roles);

      // The timeline publishes the pause with the entries it held, the roles publish a list of the
      // same size, and a repeated configure moves nothing: none of them moves a count.
      model.timeline.setPaused(true);
      model.timeline.setPaused(false);
      model.configure({ capacity: 4, catalogue: { roles: [writer] }, source: undefined });
      yield* settleTurns;

      assert.isAbove(parents.calls, 0);
      assert.isAbove(roles.calls, 0);
      assert.strictEqual(heard.calls, 0);
      assert.strictEqual(model.bounds.getSnapshot(), before);
    }),
  );

  it.effect("DVMOD-03 concurrency: bounds is recomputed once per parent publish, never per pending record", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const queue = yield* Queue.unbounded<StoredRecord>();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 200, source: queuedSource(queue) });
      yield* settleTurns;
      const heard = heardOn(model.bounds);

      yield* offerEach(queue, records(100));
      yield* settleTurns;

      // A hundred live records are waiting for a frame that has not come: no parent published.
      assert.strictEqual(heard.calls, 0);
      assert.deepStrictEqual(model.bounds.getSnapshot().timeline, StoreBound.Ring({ capacity: 200, occupancy: 0 }));

      yield* frame.fire;
      yield* settleTurns;

      // One flush is one fold of the batch, and it moved the timeline, the pair index and the rail together.
      assert.strictEqual(heard.calls, 1);
      const rows = model.bounds.getSnapshot();
      assert.deepStrictEqual(rows.timeline, StoreBound.Ring({ capacity: 200, occupancy: 100 }));
      assert.deepStrictEqual(rows.pairIndex, StoreBound.Ring({ capacity: 200, occupancy: 100 }));
      assert.deepStrictEqual(rows.pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 0 }));
    }),
  );

  it.effect("DVMOD-03 the pending batch reports its size at the last publish: records waiting for a frame appear when a parent next publishes", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const queue = yield* Queue.unbounded<StoredRecord>();
      const source = queuedSource(queue);
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 200, source });
      yield* settleTurns;

      yield* offerEach(queue, records(100));
      yield* settleTurns;
      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 0 }));

      // A catalogue's roles publish while the batch still waits, and the read of the same source goes on.
      model.configure({ capacity: 200, source, catalogue: { roles: [editor] } });
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 100 }));
    }),
  );

  it.effect("DVMOD-03 a batch that overflows its frame reports itself full when the ledger publishes the loss", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const queue = yield* Queue.unbounded<StoredRecord>();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 3, source: queuedSource(queue) });
      yield* settleTurns;

      yield* offerEach(queue, records(5));
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 3, occupancy: 3 }));
    }),
  );

  it.effect("DVMOD-03 a capacity change restates every ring against the new bound at once, with the pending batch never above its own", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 8, source: liveSource(records(6)) });
      yield* settleTurns;
      const seen: Array<ModelBounds> = [];
      model.bounds.subscribe(() => seen.push(model.bounds.getSnapshot()));

      model.configure({ capacity: 2, source: liveSource(records(6)) });
      yield* settleTurns;

      assert.isAbove(seen.length, 0);
      for (const rows of seen) {
        for (const name of ["timeline", "pairIndex", "pendingBatch", "sightings"] as const) {
          const bound = rows[name];
          if (bound._tag === "Ring") assert.isAtMost(bound.occupancy, bound.capacity, name);
        }
      }
      // The restart emptied the batch the new read fills, and bounded it by the new capacity.
      const rows = model.bounds.getSnapshot();
      assert.deepStrictEqual(rows.timeline, StoreBound.Ring({ capacity: 2, occupancy: 0 }));
      assert.deepStrictEqual(rows.pendingBatch, StoreBound.Ring({ capacity: 2, occupancy: 2 }));
    }),
  );

  it.effect("DVMOD-03 a framed model reports its pending batch against the capacity it was configured with, with nothing else to publish", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 7 });
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 7, occupancy: 0 }));
    }),
  );

  it.effect("DVMOD-03 a catalogue that declares fewer policies never states the rail against a declaration its rows were not made from", () =>
    Effect.gen(function* () {
      // Four policies that ran and two declared ones that have not: six rows at capacity four plus two.
      const ran = ["a", "b", "c", "d"].map((name) => hasPermission(permission("doc", name)));
      const backlog = ran.map((policy, index) => decisionRecord({ evaluationId: `r${index}`, at: index + 1, policy }));
      const slowReader: Source = {
        read: Effect.succeed({
          backlog,
          live: Stream.never,
          dropped: Effect.succeed({ serverQueue: 2, disconnectGap: GapCount.Unknown() }),
        }),
      };
      const model = yield* dockModelOf({
        capacity: 4,
        catalogue: { policies: { canWrite: writePolicy, canDelete: deletePolicy } },
        source: slowReader,
      });
      yield* settleTurns;
      assert.deepStrictEqual(model.bounds.getSnapshot().sightings, StoreBound.Ring({ capacity: 6, occupancy: 6 }));
      const seen: Array<ModelBounds> = [];
      model.bounds.subscribe(() => seen.push(model.bounds.getSnapshot()));

      // A new read starts the ledger over, which publishes before the rail follows the smaller catalogue.
      model.configure({
        capacity: 4,
        catalogue: { policies: { canWrite: writePolicy } },
        source: sourceFromRecords(backlog),
      });
      yield* settleTurns;

      assert.isAbove(seen.length, 0);
      for (const rows of seen) {
        const bound = rows.sightings;
        if (bound._tag === "Ring") assert.isAtMost(bound.occupancy, bound.capacity);
      }
      assert.deepStrictEqual(model.bounds.getSnapshot().sightings, StoreBound.Ring({ capacity: 5, occupancy: 5 }));
    }),
  );

  it.effect("DVMOD-03 a store that holds a host's input is a mirror: the host's list is the bound and the model adds no cap", () =>
    Effect.gen(function* () {
      const many = Array.from({ length: 50 }, (_, index) => role({ name: `r${index}`, permissions: [read] }));
      const model = yield* dockModelOf({ catalogue: { roles: many } });

      assert.deepStrictEqual(model.bounds.getSnapshot().roles, StoreBound.Mirror({ occupancy: 50 }));
    }),
  );

  it.effect("DVMOD-03 a restart empties the pending batch, and the row stops saying records wait in it", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const queue = yield* Queue.unbounded<StoredRecord>();
      // A source that counts its losses as none, so a restart moves the ledger from zero to zero.
      const source: Source = {
        read: Effect.succeed({ backlog: [], live: Stream.fromQueue(queue), dropped: Effect.succeed(NO_DROPS) }),
      };
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 200, source });
      yield* settleTurns;
      yield* offerEach(queue, records(5));
      yield* settleTurns;
      // A roles publish reads the batch while the five wait.
      model.configure({ capacity: 200, source, catalogue: { roles: [editor] } });
      yield* settleTurns;
      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 5 }));

      model.timelineStatus.restart();
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 0 }));
    }),
  );

  it.effect("DVMOD-03 a flush that changes nothing empties the batch, and the row stops saying records wait in it", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const queue = yield* Queue.unbounded<StoredRecord>();
      const source = queuedSource(queue);
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 200, source });
      yield* settleTurns;
      yield* offerEach(queue, records(3));
      yield* settleTurns;
      yield* frame.fire;
      yield* settleTurns;
      // The same three slots again: every one is a duplicate, so the flush publishes no timeline.
      yield* offerEach(queue, records(3));
      yield* settleTurns;
      model.configure({ capacity: 200, source, catalogue: { roles: [editor] } });
      yield* settleTurns;
      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 3 }));

      yield* frame.fire;
      yield* settleTurns;

      assert.deepStrictEqual(model.bounds.getSnapshot().pendingBatch, StoreBound.Ring({ capacity: 200, occupancy: 0 }));
    }),
  );

  it.effect("DVMOD-03 while the view is paused the pair index row follows the records the index holds", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const queue = yield* Queue.unbounded<StoredRecord>();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ capacity: 200, source: queuedSource(queue) });
      yield* settleTurns;
      yield* offerEach(queue, records(3));
      yield* settleTurns;
      yield* frame.fire;
      yield* settleTurns;
      model.timeline.setPaused(true);

      yield* offerEach(queue, [record("p1", 10), record("p2", 11)]);
      yield* settleTurns;
      yield* frame.fire;
      yield* settleTurns;

      const rows = model.bounds.getSnapshot();
      assert.deepStrictEqual(rows.timeline, StoreBound.Ring({ capacity: 200, occupancy: 3 }));
      assert.deepStrictEqual(rows.pairIndex, StoreBound.Ring({ capacity: 200, occupancy: 5 }));
    }),
  );
  it.effect("DVMOD-03 the policy diff row is a ring of the question bound: nothing while there is nothing to compare, the plan's candidates once a draft is planned", () =>
    Effect.gen(function* () {
      const loaded: Policy = labeled("docs.edit", hasRole("editor"));
      const widened: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));
      const model = yield* makeDockModel();
      model.configure({ catalogue: { policies: { docsEdit: loaded } } });
      assert.deepStrictEqual(model.bounds.getSnapshot().policyDiff, StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: 0 }));

      // Each pin asks its own question and one weakening of it, so fifteen pins plan thirty questions.
      for (let index = 0; index < 15; index += 1) {
        model.simulation.choosePolicy(loaded);
        model.simulation.edit({ subject: { id: `user-${index}`, roles: ["contractor"] }, action: "read" });
        model.pins.pinSimulator();
      }
      model.explorer.editJson(Effect.runSync(toJson(widened)));
      model.explorer.load();
      yield* settleTurns;

      const state = model.policyDiff.getSnapshot();
      if (state._tag !== "Planned") throw new Error(`expected Planned, read ${state._tag}`);
      assert.strictEqual(state.plan.candidates, 30);
      assert.deepStrictEqual(model.bounds.getSnapshot().policyDiff, StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: 30 }));

      // A pin added with nothing listening to the diff: the plan is not built again for it, and the row never keeps the old count.
      model.simulation.edit({ subject: { id: "user-extra", roles: ["contractor"] }, action: "read" });
      model.pins.pinSimulator();
      assert.deepStrictEqual(model.bounds.getSnapshot().policyDiff, StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: 0 }));
      const rebuilt = model.policyDiff.getSnapshot();
      if (rebuilt._tag !== "Planned") throw new Error(`expected Planned, read ${rebuilt._tag}`);
      assert.strictEqual(rebuilt.plan.candidates, 32);
      assert.deepStrictEqual(model.bounds.getSnapshot().policyDiff, StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: 32 }));

      model.explorer.choose(loaded);
      yield* settleTurns;
      assert.deepStrictEqual(model.bounds.getSnapshot().policyDiff, StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: 0 }));
    }),
  );
  it.effect("DVMOD-03 the replay row is a ring of the listed-flip bound: nothing without a result, the flips a report lists once it is done, nothing again once the draft changes", () =>
    Effect.gen(function* () {
      const base: Policy = anyOf([hasRole("editor"), hasRole("owner")]);
      const draft: Policy = hasRole("editor");
      const records = [
        yield* recorded(base, { subject: { id: "alice", roles: ["editor"] }, action: "read" }, { evaluationId: "ev-alice", at: 1 }),
        yield* recorded(base, { subject: { id: "carol", roles: ["owner"] }, action: "read" }, { evaluationId: "ev-carol", at: 2 }),
      ];
      const model = yield* dockModelOf({ source: sourceFromRecords(records) });
      yield* settleTurns;
      model.explorer.choose(base);
      model.explorer.editJson(Effect.runSync(toJson(draft)));
      model.explorer.load();
      assert.deepStrictEqual(model.bounds.getSnapshot().impactReplay, StoreBound.Ring({ capacity: REPLAY_FLIP_BOUND, occupancy: 0 }));

      model.impactReplay.run();
      yield* settleTurns;
      assert.strictEqual(model.impactReplay.getSnapshot()._tag, "Done");
      assert.deepStrictEqual(model.bounds.getSnapshot().impactReplay, StoreBound.Ring({ capacity: REPLAY_FLIP_BOUND, occupancy: 1 }));

      model.explorer.choose(base);
      yield* settleTurns;
      assert.deepStrictEqual(model.bounds.getSnapshot().impactReplay, StoreBound.Ring({ capacity: REPLAY_FLIP_BOUND, occupancy: 0 }));
    }),
  );
  it.effect("DVMOD-03 the coverage rows are a ring of the revision bound and a ring of the node bound: revisions counted, and the largest revision's nodes", () =>
    Effect.gen(function* () {
      const small: Policy = labeled("small", hasRole("editor"));
      const large: Policy = labeled("large", anyOf([hasRole("editor"), hasRole("writer"), hasRole("owner")]));
      const smallRecord = yield* recordedAt(small, editorReads, { evaluationId: "s1", at: 1 });
      const largeRecord = yield* recordedAt(large, editorReads, { evaluationId: "l1", at: 2 });
      const model = yield* dockModelOf({ source: sourceFromRecords([smallRecord, smallRecord, largeRecord]) });
      yield* settleTurns;

      const rows = model.bounds.getSnapshot();
      // Two policies: the label and its leaf for the small one, the label, the anyOf and three leaves for the large one.
      assert.deepStrictEqual(rows.coverage, StoreBound.Ring({ capacity: COVERAGE_REVISION_BOUND, occupancy: 2 }));
      assert.deepStrictEqual(rows.coverageNodes, StoreBound.Ring({ capacity: COVERAGE_NODE_BOUND, occupancy: 5 }));

      model.coverage.reset();
      assert.deepStrictEqual(model.bounds.getSnapshot().coverage, StoreBound.Ring({ capacity: COVERAGE_REVISION_BOUND, occupancy: 0 }));
      assert.deepStrictEqual(model.bounds.getSnapshot().coverageNodes, StoreBound.Ring({ capacity: COVERAGE_NODE_BOUND, occupancy: 0 }));
    }),
  );
});
