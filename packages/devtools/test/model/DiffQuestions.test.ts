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
import { NO_CUSTOM_PREDICATE_FIELD } from "../../src/model/SimulationFields.ts";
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

/** What a record of `rae` calibrates to: her id, the action and resource, and no more. */
const raeSeed: SimulationInput = { subject: { id: "rae" }, action: "read", resource: { id: "doc-1" } };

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
      if (withoutEditor?.from !== "Weakening") throw new Error("expected a weakening");
      assert.strictEqual(withoutEditor.subjectId, "dana");
      assert.strictEqual(withoutEditor.of, "Pin");

      const result = diffed(yield* policyDiff(loaded, draft, questions));

      assert.strictEqual(result.evaluated, questions.length);
      assert.strictEqual(result.widenings.length, 1);
      // The weakening that drops the clearance widens too, and it is named as dana without it, never as dana herself.
      assert.deepStrictEqual(result.widenings[0]?.affected, [
        AffectedSubject.Known({ subjectId: "dana", from: "Pin" }),
        AffectedSubject.Known({ subjectId: "dana", from: "Pin", edit: "without subject attribute clearance" }),
      ]);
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
        seedOf: () => raeSeed,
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
    // A recorded question is built on the record's calibrated seed.
    assert.deepStrictEqual(questions.find((question) => question.from === "Recorded")?.input, raeSeed);
  });

  it("a record with no calibrated seed is no recorded question: without the grant it asks nothing, with it a synthesised one with no grants", () => {
    const records = [record(loaded, "rae", "ev-1")];
    const withheld = diffQuestions(sources({ records })).questions;
    assert.deepStrictEqual(origins(withheld), []);

    const { questions } = diffQuestions(sources({ records, grant: RemediesGrant.Granted() }));
    assert.isFalse(origins(questions).includes("Recorded"));
    // The record's own subject id, action and resource, on the input the replay reads, and named as built on the record.
    const bare = questions.find((question) => question.from === "Synthesised" && question.grants.length === 0);
    assert.deepStrictEqual(bare, {
      from: "Synthesised",
      subjectId: "rae",
      grants: [],
      of: "Recorded",
      input: { subject: { id: "rae" }, action: "read", resource: { id: "doc-1" } },
    });
    // It has no grants to drop, so no weakening is built on it, and its action and resource are asked of the empty subject too.
    assert.isFalse(origins(questions).includes("Weakening"));
    assert.isTrue(
      questions.some(
        (question) =>
          question.from === "Synthesised" && question.subjectId === "synthesised" && question.input.action === "read" && question.input.resource?.id === "doc-1",
      ),
    );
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

const granted = RemediesGrant.Granted();

const synthesised = (questions: ReadonlyArray<DiffQuestion>) =>
  questions.flatMap((question) => (question.from === "Synthesised" ? [question] : []));

describe("diffQuestions, without the remedies grant", () => {
  it("asks no strengthened question and says so in the limits, though the draft asks for a role nobody holds", () => {
    const result = diffQuestions(
      sources({ loaded: hasRole("editor"), draft: hasRole("contractor"), pins: [{ input: dana }] }),
    );

    assert.deepStrictEqual(synthesised(result.questions), []);
    assert.deepStrictEqual(
      result.limits.map((limit) => limit._tag),
      ["StrengtheningWithheld"],
    );
  });

  it.effect("runs only the known questions and their weakenings, and the diff's limits hold StrengtheningWithheld", () =>
    Effect.gen(function* () {
      const set = diffQuestions(
        sources({ loaded: hasRole("editor"), draft: hasRole("contractor"), pins: [{ input: dana }] }),
      );

      const result = diffed(yield* policyDiff(hasRole("editor"), hasRole("contractor"), set.questions, set));

      assert.isTrue(result.limits.some((limit) => limit._tag === "StrengtheningWithheld"));
      assert.deepStrictEqual(result.widenings, []);
      assert.deepStrictEqual(
        result.narrowings.flatMap((row) => row.affected),
        [
          AffectedSubject.Known({ subjectId: "dana", from: "Pin" }),
          AffectedSubject.Known({ subjectId: "dana", from: "Pin", edit: "without subject attribute clearance" }),
        ],
      );
    }));
});

describe("diffQuestions, with the remedies grant", () => {
  const editorOnly: Policy = hasRole("editor");
  const contractorOnly: Policy = hasRole("contractor");

  it.effect("asks a strengthened question whose grants name the role, and the widening reaches a synthesised subject", () =>
    Effect.gen(function* () {
      const set = diffQuestions(
        sources({ loaded: editorOnly, draft: contractorOnly, pins: [{ input: dana }], grant: granted }),
      );

      assert.deepStrictEqual(set.limits, []);
      const bare = synthesised(set.questions).find((question) => question.subjectId === "synthesised");
      assert.deepStrictEqual(bare?.grants, ["with role contractor"]);

      const result = diffed(yield* policyDiff(editorOnly, contractorOnly, set.questions, set));

      assert.deepStrictEqual(
        result.widenings.flatMap((row) => row.affected),
        [AffectedSubject.Synthesised({ grants: ["with role contractor"] })],
      );
      // Where the draft takes access away, dana is named, and so is the subject the loaded policy's own
      // remedy builds: a strengthening of the loaded policy shows who a narrowing reaches.
      assert.deepStrictEqual(
        result.narrowings.flatMap((row) => row.affected),
        [
          AffectedSubject.Known({ subjectId: "dana", from: "Pin" }),
          AffectedSubject.Known({ subjectId: "dana", from: "Pin", edit: "without subject attribute clearance" }),
          AffectedSubject.Synthesised({ grants: ["with role editor"] }),
        ],
      );
    }));

  it("composes the grants of one sweep into a combined fix beside each single one", () => {
    const both = allOf([hasRole("contractor"), hasRole("auditor")]);
    const { questions } = diffQuestions(sources({ loaded: editorOnly, draft: both, grant: granted }));

    assert.deepStrictEqual(
      synthesised(questions).map((question) => question.grants),
      [
        // The draft's sweep: each grant, then both together.
        ["with role contractor"],
        ["with role auditor"],
        ["with role contractor", "with role auditor"],
        // The loaded policy's sweep.
        ["with role editor"],
      ],
    );
  });

  it("asks the empty subject for each distinct action and resource the known questions asked", () => {
    const reads: SimulationInput = { subject: { id: "sim" }, action: "read", resource: { id: "doc-1" } };
    const writes: SimulationInput = { subject: { id: "pat" }, action: "write", resource: { id: "doc-2" } };
    const { questions } = diffQuestions(
      sources({
        loaded: editorOnly,
        draft: contractorOnly,
        simulator: reads,
        pins: [{ input: writes }, { input: { ...writes, subject: { id: "quinn" } } }],
        grant: granted,
      }),
    );

    assert.deepStrictEqual(
      synthesised(questions)
        .filter((question) => question.subjectId === "synthesised" && question.grants[0] === "with role contractor")
        .map(({ input }) => [input.action, input.resource]),
      [
        ["read", { id: "doc-1" }],
        ["write", { id: "doc-2" }],
      ],
    );
  });

  it("counts a requirement remedyEdits skipped, with its reason, once", () => {
    const custom = hasCustom("vip");
    const result = diffQuestions(
      sources({
        loaded: anyOf([editorOnly, custom]),
        draft: anyOf([contractorOnly, custom]),
        pins: [{ input: dana }],
        grant: granted,
      }),
    );

    assert.deepStrictEqual(
      result.limits.map((limit) => limit._tag === "Unsynthesisable" && limit.skipped),
      [[{ requirement: "custom predicate vip", reason: NO_CUSTOM_PREDICATE_FIELD.reason }]],
    );
    // The custom leaf yields no question; the role next to it still does.
    assert.isTrue(synthesised(result.questions).some((question) => question.grants.includes("with role contractor")));
  });

  it("keeps the origin order: Simulator, Pin, Recorded, Weakening, Synthesised", () => {
    const simulator: SimulationInput = { subject: { id: "sim", roles: ["editor"] } };
    const records = [
      entryOf(decisionRecord({ evaluationId: "ev-1", subjectId: "rae", policy: editorOnly, action: "read" })),
    ];
    const { questions } = diffQuestions(
      sources({
        loaded: editorOnly,
        draft: contractorOnly,
        simulator,
        pins: [{ input: dana }],
        records,
        grant: granted,
        seedOf: () => ({ subject: { id: "rae", roles: ["editor"] }, action: "read" }),
      }),
    );

    const order = origins(questions);
    const first = (from: DiffQuestion["from"]) => order.indexOf(from);
    // Each origin's questions come before the next origin's: one block per origin, in this order.
    assert.deepStrictEqual(
      [...new Set(order)],
      ["Simulator", "Pin", "Recorded", "Weakening", "Synthesised"],
    );
    assert.isTrue(order.lastIndexOf("Weakening") < first("Synthesised"));
  });
});

describe("diffQuestions, with no known question", () => {
  const editorOnly: Policy = hasRole("editor");
  const contractorOnly: Policy = hasRole("contractor");

  it.effect("holds NoBase with no question at all, and without the grant asks nothing", () =>
    Effect.gen(function* () {
      const set = diffQuestions(sources({ loaded: editorOnly, draft: contractorOnly }));

      assert.deepStrictEqual(set.questions, []);
      const result = diffed(yield* policyDiff(editorOnly, contractorOnly, set.questions, set));

      assert.deepStrictEqual(
        result.limits.map((limit) => limit._tag),
        ["QuestionsOnly", "StrengtheningWithheld", "NoBase", "ClockFixed"],
      );
    }));

  it.effect("runs only synthesised questions from an empty subject under NoBase when granted", () =>
    Effect.gen(function* () {
      const set = diffQuestions(sources({ loaded: editorOnly, draft: contractorOnly, grant: granted }));

      assert.isTrue(set.questions.length > 0);
      assert.deepStrictEqual(new Set(origins(set.questions)), new Set(["Synthesised"]));
      const result = diffed(yield* policyDiff(editorOnly, contractorOnly, set.questions, set));

      assert.isTrue(result.limits.some((limit) => limit._tag === "NoBase"));
      assert.isFalse(result.limits.some((limit) => limit._tag === "StrengtheningWithheld"));
      assert.deepStrictEqual(
        result.widenings.flatMap((row) => row.affected),
        [AffectedSubject.Synthesised({ grants: ["with role contractor"] })],
      );
    }));
});
