/**
 * The dock model's session coverage (ADR-QD-247, BEH-QD-1015, INV-QD-496): a recorded decision that arrives
 * through the model's source marks the nodes it reached, and the model reads it back as `coverage`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, hasAction, hasRole } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { editorReads, recordedAt } from "../coverageFixtures.ts";
import { settleTurns } from "../helpers.ts";

const editorMayRead: Policy = allOf([hasRole("editor"), hasAction("read")]);

describe("a dock model's coverage", () => {
  // The tracer: from one recorded decision to the nodes it reached, through the model's own source and feed.
  it.effect("an allowed record of allOf([hasRole, hasAction]) reads as one revision with three reached nodes and one decision", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const record = yield* recordedAt(editorMayRead, editorReads);
      model.configure({ source: sourceFromRecords([record]) });
      yield* settleTurns;

      const read = model.coverage.getSnapshot();
      if (read._tag !== "Counted") throw new Error(`expected Counted, read ${read._tag}`);
      assert.strictEqual(read.source, "Recorded");
      assert.strictEqual(read.revisions.length, 1);
      const [revision] = read.revisions;
      assert.strictEqual(revision?.decisions, 1);
      assert.strictEqual(revision?.totalNodes, 3);
      assert.deepStrictEqual(
        [...(revision?.nodes ?? [])].map(([path, counts]) => [path, counts.reached, counts.allowed, counts.denied]),
        [
          ["$", 1, 1, 0],
          ["$.0", 1, 1, 0],
          ["$.1", 1, 1, 0],
        ],
      );
    }),
  );

  it.effect("a model that has seen no decision reads NoDecision from the recorded source", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      assert.deepStrictEqual(model.coverage.getSnapshot(), { _tag: "NoDecision", source: "Recorded", lost: { _tag: "Exact", count: 0 } });
    }),
  );
});
