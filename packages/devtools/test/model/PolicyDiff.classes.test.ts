/**
 * The diff's classification: a both-allow pair is a widening or a narrowing by the timeline diff's
 * own classes, a failure is kept apart from every verdict, and both lists group by branch.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasRelationship, hasResourceAttribute, hasRole, eq, literal, obligation, obliged } from "@qadi/core";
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

describe("policyDiff, the classes of a both-allow pair", () => {
  const audit = obligation("audit", { level: 1 });

  it.effect("reports a draft that drops a duty as a widening of class obligations and one that adds it as a narrowing", () =>
    Effect.gen(function* () {
      const owing = obliged(audit, hasRole("editor"));
      const free = hasRole("editor");

      const dropped = diffed(yield* policyDiff(owing, free, [erin]));
      const added = diffed(yield* policyDiff(free, owing, [erin]));

      assert.deepStrictEqual(
        dropped.widenings.map((row) => row.kind),
        ["obligations"],
      );
      assert.deepStrictEqual(dropped.narrowings, []);
      assert.deepStrictEqual(
        added.narrowings.map((row) => row.kind),
        ["obligations"],
      );
      assert.deepStrictEqual(added.widenings, []);
    }));

  it.effect("lists a pair with incomparable field sets in both lists", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(editorSeeing(["a", "b"]), editorSeeing(["b", "c"]), [erin]));

      assert.deepStrictEqual(
        result.widenings.map((row) => row.kind),
        ["visibleFields"],
      );
      assert.deepStrictEqual(
        result.narrowings.map((row) => row.kind),
        ["visibleFields"],
      );
    }));

  it.effect("lists a narrower field set only as a narrowing", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(editorSeeing(["title", "body"]), editorSeeing(["title"]), [erin]));

      assert.deepStrictEqual(result.widenings, []);
      assert.deepStrictEqual(
        result.narrowings.map((row) => row.kind),
        ["visibleFields"],
      );
    }));

  it.effect("lists nothing for equal field sets and equal duties", () =>
    Effect.gen(function* () {
      const same = diffed(
        yield* policyDiff(
          obliged(audit, editorSeeing(["title"])),
          obliged(audit, hasRole("editor", { fields: ["title.**"] })),
          [erin],
        ),
      );

      assert.deepStrictEqual([same.widenings, same.narrowings, same.failures], [[], [], []]);
      assert.strictEqual(same.allowedWhereLoadedFailed, 0);
    }));

  it.effect("lists the two classes of one pair as two rows", () =>
    Effect.gen(function* () {
      const result = diffed(
        yield* policyDiff(
          obliged(audit, editorSeeing(["title"])),
          editorSeeing(["title", "body"]),
          [erin],
        ),
      );

      assert.deepStrictEqual(
        result.widenings.map((row) => row.kind),
        ["visibleFields", "obligations"],
      );
    }));
});

describe("policyDiff, failures", () => {
  // No resource: a relationship lookup fails with MissingResourceId, a resource attribute with
  // MissingResource.
  const failsOnId = hasRelationship("blocked");
  const failsOnResource = hasResourceAttribute("owner", eq(literal("erin")));
  const allows = hasRole("editor");

  it.effect("lists a draft that allows where the loaded policy failed as a failure, counted in allowedWhereLoadedFailed", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(failsOnId, allows, [erin]));

      assert.strictEqual(result.failures.length, 1);
      assert.strictEqual(result.failures[0]?.loaded._tag, "Failed");
      assert.strictEqual(result.failures[0]?.draft._tag, "Decided");
      assert.strictEqual(result.allowedWhereLoadedFailed, 1);
      assert.deepStrictEqual([result.widenings, result.narrowings], [[], []]);
    }));

  it.effect("lists a draft that fails where the loaded policy allowed as a failure, not counted as allowed", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(allows, failsOnId, [erin]));

      assert.strictEqual(result.failures.length, 1);
      assert.strictEqual(result.allowedWhereLoadedFailed, 0);
      assert.deepStrictEqual([result.widenings, result.narrowings], [[], []]);
    }));

  it.effect("counts only the allowing draft: a deny where the loaded policy failed is a failure and no allow", () =>
    Effect.gen(function* () {
      const guest = asks("gus", ["guest"]);

      const result = diffed(yield* policyDiff(failsOnId, allows, [erin, guest]));

      assert.strictEqual(result.failures.length, 2);
      assert.strictEqual(result.allowedWhereLoadedFailed, 1);
    }));

  it.effect("lists nothing when both fail with the same error and a failure when the errors differ", () =>
    Effect.gen(function* () {
      const same = diffed(yield* policyDiff(failsOnId, anyOf([failsOnId, failsOnId]), [erin]));
      const different = diffed(yield* policyDiff(failsOnId, failsOnResource, [erin]));

      assert.deepStrictEqual([same.widenings, same.narrowings, same.failures], [[], [], []]);
      assert.strictEqual(different.failures.length, 1);
      assert.strictEqual(different.allowedWhereLoadedFailed, 0);
    }));
});

describe("policyDiff, grouping and order", () => {
  const roles = (count: number): ReadonlyArray<string> => Array.from({ length: count }, (_, i) => `r${i}`);
  const loaded = hasRole("editor");

  it.effect("groups two widenings through one draft branch into one row with two subjects", () =>
    Effect.gen(function* () {
      const draft = anyOf([hasRole("editor"), hasRole("contractor")]);

      const result = diffed(
        yield* policyDiff(loaded, draft, [asks("carol", ["contractor"]), asks("dana", ["contractor"])]),
      );

      assert.strictEqual(result.widenings.length, 1);
      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "carol", from: "Pin" }),
        AffectedSubject.Known({ subjectId: "dana", from: "Pin" }),
      ]);
    }));

  it.effect("gives two widenings through different draft branches two rows", () =>
    Effect.gen(function* () {
      const draft = anyOf([hasRole("editor"), hasRole("contractor"), hasRole("guest")]);

      const result = diffed(
        yield* policyDiff(loaded, draft, [asks("gus", ["guest"]), asks("carol", ["contractor"])]),
      );

      assert.deepStrictEqual(
        result.widenings.map((row) => row.path),
        ["$.1", "$.2"],
      );
    }));

  it.effect("groups narrowings by the loaded policy's branch", () =>
    Effect.gen(function* () {
      const wide = anyOf([hasRole("editor"), hasRole("contractor"), hasRole("guest")]);

      const result = diffed(
        yield* policyDiff(wide, loaded, [
          asks("carol", ["contractor"]),
          asks("gus", ["guest"]),
          asks("dana", ["contractor"]),
        ]),
      );

      assert.deepStrictEqual(result.widenings, []);
      assert.deepStrictEqual(
        result.narrowings.map((row) => [row.path, row.affected.length]),
        [
          ["$.1", 2],
          ["$.2", 1],
        ],
      );
    }));

  it.effect("orders rows by branch path as numbers, so $.2 comes before $.10", () =>
    Effect.gen(function* () {
      const draft = anyOf(roles(12).map((role) => hasRole(role)));

      const result = diffed(
        yield* policyDiff(hasRole("none"), draft, [asks("ten", ["r10"]), asks("two", ["r2"])]),
      );

      assert.deepStrictEqual(
        result.widenings.map((row) => row.path),
        ["$.2", "$.10"],
      );
    }));

  it.effect("orders a row's subjects, and so its witness, by origin", () =>
    Effect.gen(function* () {
      const draft = anyOf([hasRole("editor"), hasRole("contractor")]);
      const at = (subjectId: string): DiffQuestion["input"] => ({
        subject: { id: subjectId, roles: ["contractor"] },
      });
      const questions: ReadonlyArray<DiffQuestion> = [
        { from: "Synthesised", grants: ["role contractor"], of: undefined, subjectId: "s4", input: at("s4") },
        { from: "Weakening", of: "Pin", edit: "without role contractor", subjectId: "s3", input: at("s3") },
        { from: "Recorded", subjectId: "s2", input: at("s2") },
        { from: "Pin", subjectId: "s1", input: at("s1") },
        { from: "Simulator", subjectId: "s0", input: at("s0") },
      ];

      const result = diffed(yield* policyDiff(loaded, draft, questions));

      assert.strictEqual(result.widenings[0]?.witness.subjectId, "s0");
      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "s0", from: "Simulator" }),
        AffectedSubject.Known({ subjectId: "s1", from: "Pin" }),
        AffectedSubject.Known({ subjectId: "s2", from: "Recorded" }),
        AffectedSubject.Known({ subjectId: "s3", from: "Pin", edit: "without role contractor" }),
        AffectedSubject.Synthesised({ grants: ["role contractor"] }),
      ]);
    }));
});
