/**
 * One runner per devtools feature that produces a verdict, and the reference they are compared with.
 *
 * A runner asks its feature a question and returns what the feature said as rows. A row carries
 * the question the verdict answers, which is not always the corpus question: a what-if edit asks
 * about an edited input. `reference` evaluates a question with `@qadi/core`'s `evaluate` through
 * the sealed `evaluationEnvironment`, sharing nothing with the devtools model it checks.
 * A verdict is compared on all three parts: the decision tag, the failure tag and the obligations
 * in the order `evaluate` produces them.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import {
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  makeSubject,
} from "@qadi/core";
import type { Decision, EvaluationOutcome, Obligation } from "@qadi/core";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationOptions } from "../../src/model/Simulation.ts";
import { live } from "../../src/model/SimulationSource.ts";
import type { AgreementFeature } from "./AgreementFeature.ts";
import type { Question } from "./corpus.ts";

/** What a feature says a question decides. */
export interface Verdict {
  readonly decision: "Allow" | "Deny" | undefined;
  readonly failure: string | undefined;
  readonly obligations: ReadonlyArray<Obligation>;
}

/** A verdict, and the question it answers. */
export interface Row {
  readonly name: string;
  readonly question: Question;
  readonly verdict: Verdict;
}

export type Runner = (question: Question) => Effect.Effect<ReadonlyArray<Row>>;

// A denial owes nothing (`Deny` carries no obligations).
const decided = (decision: Decision): Verdict => ({
  decision: decision._tag,
  failure: undefined,
  obligations: decision._tag === "Allow" ? decision.obligations : [],
});

export const verdictOf: (outcome: EvaluationOutcome) => Verdict = Match.type<EvaluationOutcome>().pipe(
  Match.tagsExhaustive({
    Decided: (o) => decided(o.decision),
    Failed: (o) => ({ decision: undefined, failure: o.error._tag, obligations: [] }),
  }),
);

/** What `evaluate` decides for a question, through the sealed environment. */
export const reference = (question: Question): Effect.Effect<Verdict> => {
  const { subject, resource, action } = question.input;
  const ports =
    question.ports ??
    fixturePortsLayer({
      AttributeResolver: { answers: question.input.attributes },
      RelationshipResolver: { answers: question.input.relationships },
      DecisionHistory: { answers: question.input.history },
      SignatureHistory: { answers: question.input.signatures },
    });
  return evaluate(question.policy, {
    ...(resource === undefined ? {} : { resource }),
    ...(action === undefined ? {} : { action }),
  }).pipe(
    Effect.provide(
      Layer.merge(
        currentSubjectLayer(
          makeSubject({
            id: subject.id,
            roles: subject.roles ?? [],
            permissions: subject.permissions ?? [],
            attributes: subject.attributes ?? {},
          }),
        ),
        evaluationEnvironment({ ports, idPrefix: "ref", clock: Layer.empty, shadow: "sinkAndCache" }),
      ),
    ),
    Effect.result,
    Effect.map((result) =>
      result._tag === "Success"
        ? decided(result.success)
        : { decision: undefined, failure: result.failure._tag, obligations: [] },
    ),
  );
};

const optionsOf = (question: Question): SimulationOptions | undefined =>
  question.ports === undefined ? undefined : { source: live(question.ports) };

const simulation: Runner = (question) =>
  simulate(question.policy, question.input, optionsOf(question)).pipe(
    Effect.map((outcome) => [{ name: "run", question, verdict: verdictOf(outcome) }]),
  );

export const runners: Record<AgreementFeature, Runner> = { simulation };
