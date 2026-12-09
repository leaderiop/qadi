/**
 * The ground truth the replay-source spike measures against: core's `evaluate`, and nothing else.
 *
 * This is the one file of the spike that imports `evaluate` (S4, ADR-QD-247): the candidate
 * source answers through `simulate`, and what it is compared with is what `evaluate` says
 * about the question the record was made from. A record is what a server's sink receives, so
 * it is captured from a sink on the evaluation, not built by hand.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import {
  Decided,
  DecisionRecord,
  DecisionSink,
  Failed,
  NO_REDACTION,
  Withheld,
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  makeSubject,
} from "@qadi/core";
import type { EvaluationOutcome, Policy, PortServices, Redaction, SinkRecord } from "@qadi/core";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";

/** A policy and the true input it is asked over, as the agreement corpus states a question. */
export interface SpikeQuestion {
  readonly name: string;
  readonly policy: Policy;
  readonly input: SimulationInput;
  /** Ports that replace the input's fixtures (a question on a failing port). */
  readonly ports?: Layer.Layer<PortServices>;
  /**
   * The custom predicates the application registered, which no record carries and a replay cannot
   * seed (`CustomPredicate` has no form vocabulary, ADR-QD-055).
   */
  readonly custom?: Readonly<Record<string, boolean>>;
}

const portsOf = (question: SpikeQuestion): Layer.Layer<PortServices> =>
  question.ports ??
  fixturePortsLayer({
    AttributeResolver: { answers: question.input.attributes },
    RelationshipResolver: { answers: question.input.relationships },
    DecisionHistory: { answers: question.input.history },
    SignatureHistory: { answers: question.input.signatures },
    CustomPredicate: { answers: question.custom },
  });

/** `evaluate` of one policy over a question's true input, sealed from any real sink and cache. */
const evaluated = (policy: Policy, question: SpikeQuestion, extra: Layer.Layer<never>, shadow: "none" | "sinkAndCache") => {
  const { subject, resource, action } = question.input;
  return evaluate(policy, {
    ...(resource === undefined ? {} : { resource }),
    ...(action === undefined ? {} : { action }),
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        currentSubjectLayer(
          makeSubject({
            id: subject.id,
            roles: subject.roles ?? [],
            permissions: subject.permissions ?? [],
            attributes: subject.attributes ?? {},
          }),
        ),
        evaluationEnvironment({ ports: portsOf(question), idPrefix: "truth", clock: TestClock.layer(), shadow }),
        extra,
      ),
    ),
    Effect.result,
  );
};

/** What `evaluate` decides for `policy` over the question's true input. */
export const truthOutcome = (policy: Policy, question: SpikeQuestion): Effect.Effect<EvaluationOutcome> =>
  evaluated(policy, question, Layer.empty, "sinkAndCache").pipe(
    Effect.map((result) =>
      Result.isSuccess(result) ? new Decided({ decision: result.success }) : new Failed({ error: result.failure }),
    ),
  );

/**
 * The record a sink declaring `redaction` receives from the question's evaluation: the
 * identity redaction by default, which is the record whole. The sink is the real delivery path
 * (`deliverRecord`), so an erased record is erased by the projection and not by this file.
 */
export const truthRecord = (
  question: SpikeQuestion,
  redaction: Redaction = NO_REDACTION,
): Effect.Effect<DecisionRecord> =>
  Effect.suspend(() => {
    const captured: Array<SinkRecord> = [];
    const sink = Layer.succeed(DecisionSink, {
      name: "spike.truth",
      redaction,
      record: (record) => Effect.sync(() => void captured.push(record)),
    });
    return evaluated(question.policy, question, sink, "none").pipe(
      Effect.map(() => {
        const record = captured.find((one): one is DecisionRecord => one._tag === "Decision");
        if (record === undefined) throw new Error(`the sink received no decision record for ${question.name}`);
        return record;
      }),
    );
  });

/**
 * A record whose redaction was total: what a sink keeps when its projection fails
 * (`minimalRecord`, ADR-QD-235), written out because core keeps that builder to itself.
 */
export const withheldOf = (record: DecisionRecord): DecisionRecord =>
  new DecisionRecord({
    evaluationId: record.evaluationId,
    at: record.at,
    subjectId: record.subjectId,
    policy: record.policy,
    erased: { total: true },
    outcome: new Withheld({
      kept: record.outcome._tag === "Decided" ? record.outcome.decision._tag : record.outcome._tag === "Failed" ? record.outcome.error._tag : record.outcome.kept,
    }),
  });
