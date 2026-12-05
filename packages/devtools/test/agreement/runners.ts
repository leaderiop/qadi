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
import { remedyEdits } from "../../src/model/Remedies.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationOptions } from "../../src/model/Simulation.ts";
import { live } from "../../src/model/SimulationSource.ts";
import { whatIf } from "../../src/model/WhatIf.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";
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

/** The baseline, then each edited row, which answers the edited input and not the corpus one. */
const whatIfRows: Runner = (question) =>
  whatIf(question.policy, question.input, optionsOf(question)).pipe(
    Effect.map((report) => [
      { name: "baseline", question, verdict: verdictOf(report.baseline) },
      ...report.rows.map((row) => ({
        name: row.edit.label,
        question: { ...question, input: row.input },
        verdict: verdictOf(row.outcome),
      })),
    ]),
  );

/**
 * A logged record of the question, replayed. The question the row answers is built from the
 * record's own fields, not from `replayInput`'s answer, so a field `replayInput` drops or
 * garbles disagrees with `evaluate` of what the record says was asked. A record carries the
 * subject's id and nothing else about them, so the replay asks as that bare subject.
 */
const replay: Runner = (question) => {
  if (question.unkeyable === true) return Effect.succeed([]);
  const { subject, action, resource } = question.input;
  const record = decisionRecord({
    policy: question.policy,
    subjectId: subject.id,
    ...(action === undefined ? {} : { action }),
    ...(resource === undefined ? {} : { resource }),
  });
  const replayed = replayInput(entryOf(record));
  if (replayed._tag !== "Replayable") return Effect.die("a decision record was not replayable");
  return simulate(replayed.policy, replayed.input, optionsOf(question)).pipe(
    Effect.map((outcome) => [
      {
        name: "replay",
        question: {
          ...question,
          input: {
            subject: { id: subject.id },
            ...(action === undefined ? {} : { action }),
            ...(resource === undefined ? {} : { resource }),
          },
        },
        verdict: verdictOf(outcome),
      },
    ]),
  );
};

/** What the remedy table claims of an input a remedy built: it decides Allow, owing nothing. */
const REMEDIED: Verdict = { decision: "Allow", failure: undefined, obligations: [] };

/**
 * One row per remedy the table offers. A question on a replaced port has none: a remedy edits
 * the fixture data and a replacement ignores it.
 */
const remedies: Runner = (question) =>
  Effect.succeed(
    question.ports === undefined
      ? remedyEdits(question.policy, question.input).edits.map((edit) => ({
          name: edit.label,
          question: { ...question, input: edit.apply(question.input) },
          verdict: REMEDIED,
        }))
      : [],
  );

export const runners: Record<AgreementFeature, Runner> = {
  simulation,
  whatIf: whatIfRows,
  replay,
  remedies,
};
