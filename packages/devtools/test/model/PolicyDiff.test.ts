/**
 * The semantic diff's spine: a draft that lets a known subject in is a widening naming them, from
 * two real evaluations; the run states its cost and its limits; identical policies run nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasRole, isAllowed } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { AffectedSubject, policyDiff } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, PolicyDiff } from "../../src/model/PolicyDiff.ts";

const loaded: Policy = hasRole("editor");
const draft: Policy = anyOf([hasRole("editor"), hasRole("contractor")]);

const carol: DiffQuestion = {
  from: "Pin",
  subjectId: "carol",
  input: { subject: { id: "carol", roles: ["contractor"] } },
};

const diffed = (self: PolicyDiff) => {
  if (self._tag !== "Diffed") throw new Error(`expected Diffed, got ${self._tag}`);
  return self;
};

describe("policyDiff", () => {
  it.effect("reports a draft that lets a known subject in as one widening naming them", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(loaded, draft, [carol]));

      assert.strictEqual(result.widenings.length, 1);
      assert.deepStrictEqual(result.narrowings, []);
      assert.deepStrictEqual(result.failures, []);
      const [row] = result.widenings;
      assert.deepStrictEqual(row?.affected, [AffectedSubject.Known({ subjectId: "carol", from: "Pin" })]);
      // The branch the draft let carol in through, not the root every allow shares.
      assert.strictEqual(row?.path, "$.1");
      assert.strictEqual(row?.witness, carol);
      assert.strictEqual(row?.loaded._tag, "Decided");
      assert.strictEqual(row?.draft._tag, "Decided");
      if (row?.loaded._tag === "Decided" && row.draft._tag === "Decided") {
        assert.isFalse(isAllowed(row.loaded.decision));
        assert.isTrue(isAllowed(row.draft.decision));
      }
    }));

  it.effect("reports the mirror as a narrowing, grouped under the loaded policy's branch", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(draft, loaded, [carol]));

      assert.deepStrictEqual(result.widenings, []);
      assert.strictEqual(result.narrowings.length, 1);
      assert.strictEqual(result.narrowings[0]?.path, "$.1");
      assert.deepStrictEqual(result.narrowings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "carol", from: "Pin" }),
      ]);
    }));

  it.effect("groups two subjects through one branch into one row and names a weakening's base", () =>
    Effect.gen(function* () {
      const dana: DiffQuestion = {
        from: "Weakening",
        of: "Simulator",
        subjectId: "dana",
        input: { subject: { id: "dana", roles: ["contractor"] } },
      };

      const result = diffed(yield* policyDiff(loaded, draft, [carol, dana, carol]));

      assert.strictEqual(result.widenings.length, 1);
      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "carol", from: "Pin" }),
        AffectedSubject.Known({ subjectId: "dana", from: "Simulator" }),
      ]);
    }));

  it.effect("names the grants of a synthesised question, which has no known subject", () =>
    Effect.gen(function* () {
      const synthesised: DiffQuestion = {
        from: "Synthesised",
        grants: ["role contractor"],
        subjectId: "synthetic",
        input: { subject: { id: "synthetic", roles: ["contractor"] } },
      };

      const result = diffed(yield* policyDiff(loaded, draft, [synthesised]));

      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Synthesised({ grants: ["role contractor"] }),
      ]);
      assert.isTrue(result.limits.some((limit) => limit._tag === "NoBase"));
    }));

  it.effect("keeps a question both policies answer alike out of every list", () =>
    Effect.gen(function* () {
      const editor: DiffQuestion = {
        from: "Simulator",
        subjectId: "erin",
        input: { subject: { id: "erin", roles: ["editor"] } },
      };

      const result = diffed(yield* policyDiff(loaded, draft, [editor]));

      assert.deepStrictEqual([result.widenings, result.narrowings, result.failures], [[], [], []]);
      assert.strictEqual(result.evaluated, 1);
    }));
});
