/**
 * The corpus arbitraries and the weakening generator the policy diff's proofs draw from
 * (ADR-QD-247, INV-QD-494): a generated policy decodes and evaluates, a generated question is one
 * `evaluate` answers, and each of the nine weakening kinds applies to a corpus policy and changes it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as FastCheck from "fast-check";
import { Policy } from "@qadi/core";
import {
  ARBITRARY_SEED,
  FIELD_QUESTIONS,
  inputArb,
  negateLeaf,
  policyArb,
  replaceLeaf,
  WEAKENING_KINDS,
  WEAKENINGS,
  weakeningOf,
  weakeningsOf,
} from "./arbitraries.ts";
import { CORPUS } from "./corpus.ts";
import { reference } from "./runners.ts";

const SAMPLES = 50;

const policies = FastCheck.sample(policyArb, { numRuns: SAMPLES, seed: ARBITRARY_SEED });
const inputs = FastCheck.sample(inputArb, { numRuns: SAMPLES, seed: ARBITRARY_SEED });

describe("the corpus arbitraries (ADR-QD-247)", () => {
  it("draws the same policies for the same seed", () => {
    const again = FastCheck.sample(policyArb, { numRuns: SAMPLES, seed: ARBITRARY_SEED });
    assert.isTrue(Equal.equals(policies, again));
  });

  it("draws policies that survive the codec: decode of the encoding is the policy", () => {
    for (const policy of policies) {
      const wire = Schema.encodeSync(Policy)(policy);
      assert.isTrue(Equal.equals(Schema.decodeUnknownSync(Policy)(wire), policy));
    }
  });

  it.effect("draws a policy and a question that evaluate without a defect, and reaches more than one verdict", () =>
    Effect.gen(function* () {
      const verdicts = yield* Effect.forEach(policies, (policy, index) =>
        reference({ name: `sample ${index}`, policy, input: inputs[index] ?? { subject: { id: "alice" } } }),
      );
      assert.strictEqual(verdicts.length, SAMPLES);
      assert.isTrue(verdicts.some((verdict) => verdict.decision === "Allow"));
      assert.isTrue(verdicts.some((verdict) => verdict.decision === "Deny"));
    }),
  );

  it("draws the composites and the field restrictions, not only leaves", () => {
    const tags = new Set<string>(FastCheck.sample(policyArb, { numRuns: 300, seed: ARBITRARY_SEED }).map((policy) => policy._tag));
    for (const tag of ["AllOf", "AnyOf", "Not", "Rules", "Obliged"]) assert.isTrue(tags.has(tag), tag);
  });
});

describe("the weakening generator (ADR-QD-247)", () => {
  /** Every corpus policy, and the one corpus-shaped question that has a field restriction. */
  const questions = [...CORPUS, ...FIELD_QUESTIONS];

  for (const kind of WEAKENING_KINDS) {
    it(`${kind} applies to a corpus policy and changes it`, () => {
      const applied = questions.flatMap((question) => {
        const done = WEAKENINGS[kind](question.policy, question.input);
        return Option.isSome(done) ? [{ question, policy: done.value }] : [];
      });
      assert.isAbove(applied.length, 0, `no corpus policy has a place for ${kind}`);
      for (const { question, policy } of applied) {
        assert.isFalse(Equal.equals(policy, question.policy), `${kind} left ${question.name} as it was`);
      }
    });
  }

  it("answers None where a policy has no place for the kind", () => {
    const [leaf] = CORPUS;
    assert.isDefined(leaf);
    if (leaf === undefined) return;
    assert.isTrue(Option.isNone(WEAKENINGS.DropAllOfPart(leaf.policy, leaf.input)));
    assert.isTrue(Option.isNone(WEAKENINGS.PermitAhead(leaf.policy, leaf.input)));
  });

  it("does not widen beneath a Not: a role added to an anyOf there is not offered", () => {
    const question = CORPUS.find((candidate) => candidate.name === "not, of a held role");
    assert.isDefined(question);
    if (question === undefined) return;
    assert.isTrue(Option.isNone(WEAKENINGS.AddAnyOfPart(question.policy, question.input)));
    // The two changes that claim no direction still act there.
    assert.isTrue(Option.isSome(replaceLeaf(question.policy, question.input)));
    assert.isTrue(Option.isSome(negateLeaf(question.policy, question.input)));
  });

  it("lists, for a generated policy, only weakenings that name a kind and change it", () => {
    for (const [index, policy] of policies.entries()) {
      for (const weakened of weakeningsOf(policy, inputs[index] ?? { subject: { id: "alice" } })) {
        assert.isTrue(WEAKENING_KINDS.some((kind) => kind === weakened.kind));
        assert.isFalse(Equal.equals(weakened.policy, policy));
      }
    }
  });

  it("draws a weakening of a policy, or none when it has no place for one", () => {
    const [leaf] = CORPUS;
    if (leaf === undefined) return assert.fail("an empty corpus");
    assert.deepStrictEqual(FastCheck.sample(weakeningOf(leaf.policy, leaf.input), { numRuns: 3, seed: 1 }).length, 3);
    const allOfQuestion = CORPUS.find((candidate) => candidate.name === "allOf, both held");
    if (allOfQuestion === undefined) return assert.fail("no allOf question");
    const drawn = FastCheck.sample(weakeningOf(allOfQuestion.policy, allOfQuestion.input), { numRuns: 20, seed: 1 });
    assert.isTrue(drawn.every((weakened) => weakened !== undefined));
  });
});
