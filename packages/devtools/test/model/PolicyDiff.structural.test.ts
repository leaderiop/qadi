/**
 * The diff's structural part: the nodes that differ between the two policies' explanations, aligned
 * by path, with no verdict, and the limit a custom predicate adds.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, anyOf, denyWhen, hasCustom, hasRole, not, obligation, obliged, permitWhen, rules } from "@qadi/core";
import { policyDiff } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, PolicyDiff } from "../../src/model/PolicyDiff.ts";

const diffed = (self: PolicyDiff) => {
  if (self._tag !== "Diffed") throw new Error(`expected Diffed, got ${self._tag}`);
  return self;
};

const erin: DiffQuestion = {
  from: "Pin",
  subjectId: "erin",
  input: { subject: { id: "erin", roles: ["editor"] } },
};

describe("policyDiff, structural changes", () => {
  it.effect("lists a part added to an anyOf as one Added at its path", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(
          anyOf([hasRole("editor"), hasRole("author")]),
          anyOf([hasRole("editor"), hasRole("author"), hasRole("guest")]),
          [erin],
        ),
      );

      assert.deepStrictEqual(result.structural, [{ path: "$.2", change: "Added" }]);
    }));

  it.effect("lists a part removed from an anyOf as one Removed at its path", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(
          anyOf([hasRole("editor"), hasRole("author"), hasRole("guest")]),
          anyOf([hasRole("editor"), hasRole("author")]),
          [erin],
        ),
      );

      assert.deepStrictEqual(result.structural, [{ path: "$.2", change: "Removed" }]);
    }));

  it.effect("lists a leaf whose role name changed as one Changed", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(
          allOf([hasRole("editor"), hasRole("author")]),
          allOf([hasRole("editor"), hasRole("writer")]),
          [erin],
        ),
      );

      assert.deepStrictEqual(result.structural, [{ path: "$.1", change: "Changed" }]);
    }));

  it.effect("lists an added subtree once, at its root, and not its descendants", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(
          anyOf([hasRole("editor")]),
          anyOf([hasRole("editor"), allOf([hasRole("a"), not(hasRole("b"))])]),
          [erin],
        ),
      );

      assert.deepStrictEqual(result.structural, [{ path: "$.1", change: "Added" }]);
    }));

  it.effect("lists a changed duty, a changed label and a changed row effect", () =>
    Effect.gen(function* () {
      const audit = obligation("audit", { level: 1 });
      const stricter = obligation("audit", { level: 2 });

      const duty = diffed(yield* policyDiff(obliged(audit, hasRole("editor")), obliged(stricter, hasRole("editor")), [erin]));
      const effect = diffed(
        yield* policyDiff(
          rules([permitWhen(hasRole("editor"))]),
          rules([denyWhen(hasRole("editor"))]),
          [erin],
        ),
      );

      assert.deepStrictEqual(duty.structural, [{ path: "$", change: "Changed" }]);
      assert.deepStrictEqual(effect.structural, [{ path: "$.0", change: "Changed" }]);
    }));

  it.effect("keeps a structural change that alters no answer out of both lists", () =>
    Effect.gen(function* () {
      // The added part is a role erin lacks: the text moved, every question answers as before.
      const result = diffed(
        yield* policyDiff(
          anyOf([hasRole("editor")]),
          anyOf([hasRole("editor"), hasRole("guest")]),
          [erin],
        ),
      );

      assert.deepStrictEqual(result.structural, [{ path: "$.1", change: "Added" }]);
      assert.deepStrictEqual([result.widenings, result.narrowings, result.failures], [[], [], []]);
    }));

  it.effect("gives a structural change no verdict", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(hasRole("editor"), anyOf([hasRole("editor"), hasRole("guest")]), [erin]),
      );

      for (const change of result.structural) {
        assert.deepStrictEqual(Object.keys(change).sort(), ["change", "path"]);
      }
    }));
});

describe("policyDiff, the custom-predicate limit", () => {
  const hasLimit = (result: ReturnType<typeof diffed>): boolean =>
    result.limits.some((limit) => limit._tag === "CustomAnsweredByDefault");

  it.effect("adds CustomAnsweredByDefault when the draft holds a custom leaf", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(hasRole("editor"), anyOf([hasRole("editor"), hasCustom("rare")]), [erin]),
      );

      assert.isTrue(hasLimit(result));
    }));

  it.effect("adds CustomAnsweredByDefault when the loaded policy holds one", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(allOf([hasRole("editor"), hasCustom("rare")]), hasRole("editor"), [erin]),
      );

      assert.isTrue(hasLimit(result));
    }));

  it.effect("leaves it out when neither policy holds a custom leaf", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(hasRole("editor"), anyOf([hasRole("editor"), hasRole("guest")]), [erin]),
      );

      assert.isFalse(hasLimit(result));
    }));
});
