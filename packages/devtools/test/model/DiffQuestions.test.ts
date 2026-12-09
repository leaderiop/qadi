/**
 * Which questions the diff asks: the ones the dock knows, their weakenings, and, only behind the
 * remedies grant, strengthened ones (ADR-QD-247, ADR-QD-246's amendment, INV-QD-494).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, anyOf, gte, hasAttribute, hasCustom, hasRole } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { diffQuestions } from "../../src/model/DiffQuestions.ts";
import type { DiffQuestionSources } from "../../src/model/DiffQuestions.ts";
import { AffectedSubject, policyDiff } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, PolicyDiff } from "../../src/model/PolicyDiff.ts";
import { RemediesGrant } from "../../src/model/RemediesGrant.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const diffed = (self: PolicyDiff) => {
  if (self._tag !== "Diffed") throw new Error(`expected Diffed, got ${self._tag}`);
  return self;
};

const loaded: Policy = allOf([hasRole("editor"), hasAttribute("clearance", gte(2))]);
const draft: Policy = hasRole("editor");

/** `dana` holds `editor` and a clearance of 1: loaded denies her and the draft lets her in. */
const dana: SimulationInput = { subject: { id: "dana", roles: ["editor"], attributes: { clearance: 1 } } };

const sources = (over: Partial<DiffQuestionSources> = {}): DiffQuestionSources => ({
  simulator: undefined,
  pins: [],
  records: [],
  loaded,
  draft,
  grant: RemediesGrant.NotGranted(),
  ...over,
});

const origins = (questions: ReadonlyArray<DiffQuestion>) => questions.map((question) => question.from);

describe("diffQuestions, the known questions and their weakenings", () => {
  it.effect("feeds a pin's question and its weakenings to policyDiff, and the widening names the pin's subject", () =>
    Effect.gen(function* () {
      const { questions } = diffQuestions(sources({ pins: [{ input: dana }] }));

      assert.strictEqual(questions[0]?.from, "Pin");
      // `editor` is one thing dana holds, and dropping it is a question of its own naming her.
      const withoutEditor = questions.find(
        (question) =>
          question.from === "Weakening" && question.input.subject.roles?.includes("editor") !== true,
      );
      assert.strictEqual(withoutEditor?.from, "Weakening");
      assert.strictEqual(withoutEditor.subjectId, "dana");
      assert.strictEqual(withoutEditor.of, "Pin");

      const result = diffed(yield* policyDiff(loaded, draft, questions));

      assert.strictEqual(result.evaluated, questions.length);
      assert.strictEqual(result.widenings.length, 1);
      assert.deepStrictEqual(result.widenings[0]?.affected, [AffectedSubject.Known({ subjectId: "dana", from: "Pin" })]);
      assert.strictEqual(result.widenings[0]?.witness.from, "Pin");
    }));
});

describe("diffQuestions, the order and the origins", () => {
  const record = (policy: Policy, subjectId: string, evaluationId: string) =>
    entryOf(decisionRecord({ evaluationId, subjectId, policy, action: "read", resource: { id: "doc-1" } }));

  it("orders the Simulator, the pins, the records of the loaded policy, the weakenings, and drops a repeat", () => {
    const simulator: SimulationInput = { subject: { id: "sim", roles: ["editor"] } };
    const { questions } = diffQuestions(
      sources({
        simulator,
        pins: [{ input: dana }, { input: simulator }],
        records: [record(loaded, "rae", "ev-1"), record(draft, "other", "ev-2"), record(loaded, "rae", "ev-3")],
      }),
    );

    // The pin of the Simulator's own question repeats it and is dropped; the record of another policy
    // asks nothing; the second record of `rae` repeats the first.
    assert.deepStrictEqual(origins(questions).filter((from) => from !== "Weakening"), ["Simulator", "Pin", "Recorded"]);
    const order = origins(questions);
    assert.isTrue(order.lastIndexOf("Recorded") < order.indexOf("Weakening"));
    assert.deepStrictEqual(
      questions.filter((question) => question.from === "Recorded").map((question) => question.subjectId),
      ["rae"],
    );
    assert.isFalse(questions.some((question) => question.subjectId === "other"));
    // A recorded question is replayed as the record's own subject, action and resource.
    assert.deepStrictEqual(questions.find((question) => question.from === "Recorded")?.input, {
      subject: { id: "rae" },
      action: "read",
      resource: { id: "doc-1" },
    });
  });

  it("asks no strengthened question without the grant, and a weakening carries its base's origin", () => {
    const { questions } = diffQuestions(
      sources({ simulator: dana, records: [record(loaded, "rae", "ev-1")], pins: [{ input: dana }] }),
    );

    assert.isFalse(origins(questions).includes("Synthesised"));
    const weakenedOrigins = questions.flatMap((question) => (question.from === "Weakening" ? [question.of] : []));
    // `dana` is dedupe'd under the Simulator, whose question comes first; `rae` holds nothing to drop.
    assert.deepStrictEqual([...new Set(weakenedOrigins)], ["Simulator"]);
  });
});

// The tests below name the limits and the strengthened questions.
void anyOf;
void hasCustom;
