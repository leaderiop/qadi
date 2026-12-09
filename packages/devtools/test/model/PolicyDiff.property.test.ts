/**
 * The policy diff is complete over what it asks, and over every single-step weakening
 * (ADR-QD-247, INV-QD-494, DVPOL-03).
 *
 * **P1 proves completeness over the sweep.** For a generated loaded policy, a draft (a weakening of
 * it, or another generated policy) and a question, the diff asks the Simulator's question and the
 * weakenings of its input (`diffQuestions`, the `Edits` sweep). `evaluate` is the oracle: every one
 * of those questions that the loaded policy denies and the draft allows must be a widening the diff
 * reports, naming that question's subject, and every verdict widening the diff reports must be one
 * `evaluate` finds. Nothing the sweep finds is missed, and nothing it claims is invented.
 *
 * **P2 proves every single-step weakening is found.** For each corpus policy and each of the seven
 * weakenings that let a subject in (`arbitraries.ts`), the diff of the policy against its weakened
 * self, run with the remedies grant, reports at least one widening, and `evaluate` confirms each
 * (the loaded policy denies and the draft allows, or, for a widening of the fields or of the duties,
 * both allow and the answers differ as the row says). A weakening whose witness needs a value
 * `remedyEdits` cannot build is excluded only when the result's limits name it (`Unsynthesisable`).
 *
 * A counterexample from either is a defect in `src`: the properties are never weakened to match it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import * as FastCheck from "fast-check";
import type { Policy } from "@qadi/core";
import { diffQuestions } from "../../src/model/DiffQuestions.ts";
import { AffectedSubject, policyDiff } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, PolicyDiff } from "../../src/model/PolicyDiff.ts";
import { RemediesGrant } from "../../src/model/RemediesGrant.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import {
  ARBITRARY_SEED,
  FIELD_QUESTIONS,
  inputArb,
  policyArb,
  WEAKENINGS,
  WIDENING_KINDS,
  weakeningOf,
} from "../agreement/arbitraries.ts";
import { CORPUS } from "../agreement/corpus.ts";
import { reference } from "../agreement/runners.ts";

const RUNS = 200;

const diffed = (self: PolicyDiff) => {
  if (self._tag !== "Diffed") throw new Error(`expected Diffed, got ${self._tag}`);
  return self;
};

interface Triple {
  readonly loaded: Policy;
  readonly draft: Policy;
  readonly input: SimulationInput;
}

/** A policy, its question, and a draft that is a weakening of it as often as it is another policy. */
const triples: FastCheck.Arbitrary<Triple> = FastCheck.tuple(policyArb, inputArb).chain(([loaded, input]) =>
  FastCheck.oneof(
    policyArb,
    weakeningOf(loaded, input).map((weakened) => weakened?.policy ?? loaded),
  ).map((draft): Triple => ({ loaded, draft, input })),
);

/** A question with a subject behind it: without the grant, every question the sweep builds. */
type Known = Exclude<DiffQuestion, { readonly from: "Synthesised" }>;

const originOf = (question: Known) => (question.from === "Weakening" ? question.of : question.from);

/** Who the sweep says a question is: a weakening is its subject without the grant it dropped, never the subject itself. */
const subjectOf = (question: Known) =>
  question.from === "Weakening"
    ? AffectedSubject.Known({ subjectId: question.subjectId, from: question.of, edit: question.edit })
    : AffectedSubject.Known({ subjectId: question.subjectId, from: question.from });

/** The verdict `evaluate` gives a policy for a question, as the decision tag or undefined for a failure. */
const decisionOf = (policy: Policy, input: SimulationInput) =>
  reference({ name: "oracle", policy, input }).pipe(Effect.map((verdict) => verdict.decision));

describe("P1 the diff reports every widening of the sweep and invents none (DVPOL-03, INV-QD-494)", () => {
  const samples = FastCheck.sample(triples, { numRuns: RUNS, seed: ARBITRARY_SEED });

  it.effect("every question the sweep asks that the loaded policy denies and the draft allows is a reported widening naming its subject", () =>
    Effect.gen(function* () {
      let found = 0;
      let asked = 0;
      for (const { loaded, draft, input } of samples) {
        const set = diffQuestions({
          simulator: input,
          pins: [],
          records: [],
          loaded,
          draft,
          grant: RemediesGrant.NotGranted(),
        });
        const result = yield* policyDiff(loaded, draft, set.questions, { limits: set.limits });
        const oracle: Array<Known> = [];
        for (const question of set.questions) {
          if (question.from === "Synthesised") return assert.fail("a synthesised question without the grant");
          if (
            (yield* decisionOf(loaded, question.input)) === "Deny" &&
            (yield* decisionOf(draft, question.input)) === "Allow"
          ) {
            oracle.push(question);
          }
        }
        asked += set.questions.length;
        found += oracle.length;

        if (result._tag === "Identical") {
          assert.isTrue(Equal.equals(loaded, draft));
          assert.deepStrictEqual(oracle, []);
          continue;
        }
        const reported = diffed(result).widenings.filter((row) => row.kind === "verdict");
        for (const question of oracle) {
          const subject = subjectOf(question);
          assert.isTrue(
            reported.some((row) => row.affected.some((affected) => Equal.equals(affected, subject))),
            `a widening for ${question.subjectId} from ${originOf(question)} was not reported`,
          );
        }
        // Nothing is invented: the witness of each verdict widening is a Deny turned Allow by evaluate.
        for (const row of reported) {
          assert.strictEqual(yield* decisionOf(loaded, row.witness.input), "Deny");
          assert.strictEqual(yield* decisionOf(draft, row.witness.input), "Allow");
        }
        assert.isTrue(reported.length === 0 || oracle.length > 0, "a widening was reported where evaluate found none");
      }
      // The property is not vacuous: the sample holds widenings, and the sweep asked more than the one question.
      assert.isAbove(found, 20, "too few widenings in the sample for the property to mean anything");
      assert.isAbove(asked, samples.length);
    }),
    // The sweep is CPU-bound; under coverage on a loaded host it has exceeded the default five seconds.
    60_000,
  );
});

describe("P2 every single-step weakening of a corpus policy is found (DVPOL-03, INV-QD-494)", () => {
  const questions = [...CORPUS, ...FIELD_QUESTIONS].filter(
    (question) => question.ports === undefined && question.unkeyable !== true,
  );
  /** The class of change each weakening makes: the others make a verdict. */
  const expectedKind = { WidenFields: "visibleFields", DropObligation: "obligations" } as const;

  it.effect("with the grant, each weakening shows at least one widening that evaluate confirms, or its limits name why not", () =>
    Effect.gen(function* () {
      const seen = new Set<string>();
      const excluded: Array<string> = [];
      for (const question of questions) {
        for (const kind of WIDENING_KINDS) {
          const weakened = WEAKENINGS[kind](question.policy, question.input);
          if (Option.isNone(weakened) || Equal.equals(weakened.value, question.policy)) continue;
          seen.add(kind);
          const set = diffQuestions({
            simulator: question.input,
            pins: [],
            records: [],
            loaded: question.policy,
            draft: weakened.value,
            grant: RemediesGrant.Granted(),
          });
          const result = diffed(yield* policyDiff(question.policy, weakened.value, set.questions, { limits: set.limits }));
          const title = `${question.name} | ${kind}`;

          if (result.widenings.length === 0) {
            assert.isTrue(
              result.limits.some((limit) => limit._tag === "Unsynthesisable"),
              `${title}: no widening, and no limit names why`,
            );
            excluded.push(title);
            continue;
          }
          const wanted = kind === "WidenFields" || kind === "DropObligation" ? expectedKind[kind] : "verdict";
          assert.isTrue(
            result.widenings.some((row) => row.kind === wanted),
            `${title}: no ${wanted} widening among ${result.widenings.map((row) => row.kind).join(", ")}`,
          );
          for (const row of result.widenings) {
            const before = yield* decisionOf(question.policy, row.witness.input);
            const after = yield* decisionOf(weakened.value, row.witness.input);
            assert.strictEqual(after, "Allow", `${title}: the draft does not allow the witness`);
            assert.strictEqual(before, row.kind === "verdict" ? "Deny" : "Allow", `${title}: the loaded answer`);
          }
        }
      }
      assert.deepStrictEqual([...seen].sort(), [...WIDENING_KINDS].sort(), "a weakening kind no question gave a place for");
      assert.deepStrictEqual(excluded, [], "every excluded weakening is named by an Unsynthesisable limit, listed here");
    }),
    // The sweep is CPU-bound; under coverage on a loaded host it has exceeded the default five seconds.
    60_000,
  );
});
