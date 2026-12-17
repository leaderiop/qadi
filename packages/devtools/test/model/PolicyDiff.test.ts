/**
 * The semantic diff's spine: a draft that lets a known subject in is a widening naming them, from
 * two real evaluations; the run states its cost and its limits; identical policies run nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import * as Effect from "effect/Effect";
import type * as Tracer from "effect/Tracer";
import { anyOf, hasRole, isAllowed } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { collectingTracer } from "@qadi/testing";
import { AffectedSubject, DIFF_QUESTION_BOUND, policyDiff, policyDiffPlan } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, PolicyDiff } from "../../src/model/PolicyDiff.ts";
import { evaluationRuns } from "../evaluationRuns.ts";

// The seal hides the evaluation span, so evaluations are counted at `simulate` (`evaluationRuns.ts`).
vi.mock("../../src/model/Simulation.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/Simulation.ts")>();
  const { countingSimulate } = await import("../evaluationRuns.ts");
  return { ...original, simulate: countingSimulate(original.simulate) };
});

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
        edit: "without role contractor",
        subjectId: "dana",
        input: { subject: { id: "dana", roles: ["contractor"] } },
      };

      const result = diffed(yield* policyDiff(loaded, draft, [carol, dana, carol]));

      assert.strictEqual(result.widenings.length, 1);
      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "carol", from: "Pin" }),
        AffectedSubject.Known({ subjectId: "dana", from: "Simulator", edit: "without role contractor" }),
      ]);
    }));

  it.effect("names the grants of a synthesised question, which has no known subject", () =>
    Effect.gen(function* () {
      const synthesised: DiffQuestion = {
        from: "Synthesised",
        grants: ["role contractor"],
        of: undefined,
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

describe("policyDiffPlan", () => {
  const many = (count: number): ReadonlyArray<DiffQuestion> => Array.from({ length: count }, () => carol);

  it("states 30 questions as 60 evaluations with nothing omitted and no I/O", () => {
    assert.deepStrictEqual(policyDiffPlan(many(30)), {
      candidates: 30,
      evaluations: 60,
      omitted: 0,
      causesIO: false,
    });
  });

  it("bounds 620 questions to 500 candidates and counts the 120 omitted", () => {
    assert.strictEqual(DIFF_QUESTION_BOUND, 500);
    assert.deepStrictEqual(policyDiffPlan(many(620)), {
      candidates: 500,
      evaluations: 1000,
      omitted: 120,
      causesIO: false,
    });
  });

  it.effect("runs the first 500 in order and holds Omitted in the limits", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(loaded, draft, many(620)));

      assert.strictEqual(result.evaluated, 500);
      assert.deepStrictEqual(
        result.limits.filter((limit) => limit._tag === "Omitted"),
        [{ _tag: "Omitted", omitted: 120, bound: 500 }],
      );
      // One row for the one branch, every candidate listed once.
      assert.strictEqual(result.widenings.length, 1);
    }));
});

describe("policyDiff boundaries", () => {
  it.effect("answers Identical for equal policies and runs no evaluation", () =>
    Effect.gen(function* () {
      const before = evaluationRuns.count;

      const result = yield* policyDiff(loaded, hasRole("editor"), [carol]);

      assert.strictEqual(result._tag, "Identical");
      assert.strictEqual(evaluationRuns.count - before, 0);
    }));

  it.effect("runs each question under both policies when they differ", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const before = evaluationRuns.count;

      yield* policyDiff(loaded, draft, [carol]).pipe(Effect.provide(collectingTracer(spans)));

      assert.isDefined(spans.find((span) => span.name === "qadi.devtools.policyDiff"));
      assert.strictEqual(evaluationRuns.count - before, 2);
    }));

  it.effect("answers Diffed with QuestionsOnly 0 of 0 and NoBase for no question", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(loaded, draft, []));

      assert.deepStrictEqual([result.widenings, result.narrowings, result.failures], [[], [], []]);
      assert.strictEqual(result.evaluated, 0);
      assert.isTrue(result.limits.some((limit) => limit._tag === "QuestionsOnly" && limit.evaluated === 0 && limit.candidates === 0));
      assert.isTrue(result.limits.some((limit) => limit._tag === "NoBase"));
    }));

  it.effect("carries QuestionsOnly and ClockFixed on every Diffed result", () =>
    Effect.gen(function* () {
      const result = diffed(yield* policyDiff(loaded, draft, [carol]));

      const tags = result.limits.map((limit) => limit._tag);
      assert.include(tags, "QuestionsOnly");
      assert.include(tags, "ClockFixed");
      assert.notInclude(tags, "NoBase");
      assert.notInclude(tags, "Omitted");
    }));

  it.effect("states chunk progress as the questions run", () =>
    Effect.gen(function* () {
      const progress: Array<readonly [number, number]> = [];

      yield* policyDiff(loaded, draft, [carol, carol, carol], {
        chunk: 2,
        progress: (done, total) => progress.push([done, total]),
      });

      assert.deepStrictEqual(progress, [
        [2, 3],
        [3, 3],
      ]);
    }));
});
