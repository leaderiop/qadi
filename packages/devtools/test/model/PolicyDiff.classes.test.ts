/**
 * The diff's classification: a both-allow pair is a widening or a narrowing by the timeline diff's
 * own classes, a failure is kept apart from every verdict, and both lists group by branch.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasRole } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { AffectedSubject, policyDiff } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, PolicyDiff } from "../../src/model/PolicyDiff.ts";

const diffed = (self: PolicyDiff) => {
  if (self._tag !== "Diffed") throw new Error(`expected Diffed, got ${self._tag}`);
  return self;
};

const asks = (subjectId: string, roles: ReadonlyArray<string>): DiffQuestion => ({
  from: "Pin",
  subjectId,
  input: { subject: { id: subjectId, roles } },
});

const erin = asks("erin", ["editor"]);

const editorSeeing = (fields: ReadonlyArray<string>): Policy => hasRole("editor", { fields });

describe("policyDiff, both policies allow", () => {
  it.effect("reports a draft that shows more fields as one widening of class visibleFields", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(editorSeeing(["title"]), editorSeeing(["title", "body"]), [erin]),
      );

      assert.strictEqual(result.widenings.length, 1);
      assert.strictEqual(result.widenings[0]?.kind, "visibleFields");
      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "erin", from: "Pin" }),
      ]);
      assert.deepStrictEqual(result.narrowings, []);
      assert.deepStrictEqual(result.failures, []);
    }));
});
