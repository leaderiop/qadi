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
import { DropTotal, StoreBound, dropTotal, makeDockModel, sourceFromRecords } from "../../src/index.ts";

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
});
