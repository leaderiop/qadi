/**
 * The dock model, driven headless through the public root alone (DVMOD-04, ADR-QD-241).
 *
 * A host or an island builds the model in a scope, configures it with a source and reads its
 * stores with nothing rendered. This file imports the package only through `../../src/index.ts`,
 * so a name it cannot reach there is a name a host cannot reach either.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import {
  Allow,
  Decided,
  DecisionRecord,
  StoredRecord,
  hasPermission,
  makeSubjectId,
  permission,
} from "@qadi/core";
import {
  DropTotal,
  FAILURE_IS_NOT_A_DENIAL,
  LensSnapshot,
  StoreBound,
  dropTotal,
  isPicking,
  makeDockModel,
  noStops,
  pickedOf,
  sourceFromRecords,
  unwiredHydration,
  type LensSession,
} from "../../src/index.ts";

const policy = hasPermission(permission("doc", "read"));

/** One allowed decision of `alice`, stamped `at`, with nothing but what the model reads. */
const record = (evaluationId: string, at: number): StoredRecord =>
  new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId,
      at,
      subjectId: makeSubjectId("alice"),
      policy,
      outcome: new Decided({
        decision: new Allow({
          evaluationId,
          subjectId: makeSubjectId("alice"),
          durationMillis: 1,
          trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
        }),
      }),
    }),
  });

describe("the public dock model (DVMOD-04, ADR-QD-241)", () => {
  // The tracer: build, configure and read three stores through the root with no rendering.
  it.effect("DVMOD-04 a model built and configured through the root holds the records it read, drops none and states its bound", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ source: sourceFromRecords([record("r1", 1), record("r2", 2), record("r3", 3)]) });
      yield* Effect.yieldNow;

      assert.deepStrictEqual(
        model.timeline.getSnapshot().entries.map((entry) => entry.evaluationId),
        ["r1", "r2", "r3"],
      );
      const total = dropTotal(model.drops.getSnapshot());
      assert.isTrue(DropTotal.$is("Exact")(total));
      assert.strictEqual(total.count, 0);
      const bound = model.bounds.getSnapshot().timeline;
      assert.isTrue(StoreBound.$is("Ring")(bound));
      assert.strictEqual(bound._tag === "Ring" ? bound.occupancy : undefined, 3);
    }),
  );

  // The lens, through the root only: its transition table is `LensSession.test.ts`'s, and is unchanged.
  it.effect("DVMOD-04 the lens a model hands out starts idle with nothing drawn and nothing picked", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const lens: LensSession = model.lens;

      const snapshot = lens.getSnapshot();
      assert.isTrue(LensSnapshot.$is("Idle")(snapshot));
      assert.isFalse(isPicking(snapshot));
      assert.isUndefined(pickedOf(snapshot));
    }),
  );

  it.effect("DVMOD-04 a pick through the model's lens leaves picking holding the guard, and its reveal is taken once", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const lens = model.lens;

      lens.toggle();
      assert.isTrue(isPicking(lens.getSnapshot()));
      lens.hover("g1");
      assert.deepStrictEqual(lens.getSnapshot(), LensSnapshot.Picking({ highlighted: ["g1"] }));
      assert.isTrue(lens.choose("g1"));

      assert.isFalse(isPicking(lens.getSnapshot()));
      assert.strictEqual(pickedOf(lens.getSnapshot()), "g1");
      assert.isTrue(lens.takeReveal("g1"));
      assert.isFalse(lens.takeReveal("g1"));
    }),
  );

  it.effect("DVMOD-04 a configure leaves the lens as the host drove it", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.lens.toggle();
      const before = model.lens.getSnapshot();

      model.configure({ source: sourceFromRecords([record("r1", 1)]) });
      yield* Effect.yieldNow;

      assert.strictEqual(model.lens.getSnapshot(), before);
    }),
  );
});

describe("the constants the model shares are frozen or primitive (ADR-QD-242)", () => {
  // Every dock reads these, so a consumer that wrote to one would change what every other consumer reads.
  it("an empty stop ledger, and the store of a panel rendered alone, cannot be written to", () => {
    assert.isTrue(Object.isFrozen(noStops));
    assert.isTrue(Object.isFrozen(unwiredHydration));
    assert.isTrue(Object.isFrozen(unwiredHydration.getSnapshot()));
  });

  it("the sentence a failed evaluation shows is a string", () => {
    assert.strictEqual(typeof FAILURE_IS_NOT_A_DENIAL, "string");
  });
});
