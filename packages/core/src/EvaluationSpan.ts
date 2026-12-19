/**
 * The spans of the evaluate family, each declared once: its name, the question
 * annotated before the work, and the answer annotated after it.
 *
 * Each key is spelled once, in this file, and the subject id is the port spans'
 * own (`sharedQuestionKeys`), so a trace reads one fact under one key whichever
 * span carries it. Every write goes through the declaration, in one of four forms,
 * all in `PortSpanEncode.ts`: a question through `annotateAsked`, which must name
 * every member; the stream span's question, its `Stream.withSpan` attributes,
 * through `askedAttributes`, which must too; an answer through `annotateSpan`; and
 * the denial log line's annotations through `logAnnotations`. A failed span still
 * carries its question because that is annotated before the work, not after it
 * (ADR-QD-188, extending ADR-QD-051 and ADR-QD-109).
 *
 * A key spelled anywhere else in library source, or typed by hand in a test outside its
 * counted goldens, is refused by `[span-key-source]` and `[span-key-literal]` in
 * `scripts/check-house-style.mjs` (ADR-QD-188).
 *
 * Every field is a {@link SpanValue} leaf by type, which is INV-QD-044: a span
 * of this family cannot hold a resolved attribute, a resource or a policy body.
 *
 * Out of the barrel (AGENTS.md §9): a host has no span of this family to write.
 * What holds it is the compiler (the field types, the outcome tie below, `name`
 * typed {@link SpanKey}) and `EvaluationSpan.contract.test.ts`, which pins the keys
 * a tracer receives.
 */
import * as Schema from "effect/Schema";
import type { Decision } from "./Decision.ts";
import { POLICY_TAGS } from "./Policy.ts";
import type { Policy } from "./Policy.ts";
import type { SpanFields, SpanKey, SpanStruct } from "./PortSpan.ts";
import type { PoseOf } from "./PortSpanEncode.ts";
import type { EvaluateOptions, Question } from "./Question.ts";
import {
  logEventStruct,
  sharedQuestionFields,
  sharedQuestionKeys,
  spanStruct,
} from "./PortSpanEncode.ts";

/**
 * What an evaluation came to: a decision's tag, or `"Failed"`.
 *
 * A failure is not a decision, so it is the third value rather than a member of
 * {@link Decision}.
 */
export type SpanOutcome = Decision["_tag"] | "Failed";

/**
 * A typed identity: it returns its argument, so `name` is a {@link SpanKey} with
 * no cast, as `portSpan` does for a port's span.
 */
const declareSpan = <const Q extends SpanFields, const A extends SpanFields>(span: {
  readonly name: SpanKey;
  readonly question: SpanStruct<Q>;
  readonly answer: SpanStruct<A>;
}) => span;

/** What was asked, for each span of the family that has a subject and a policy. */
const askedFields = {
  subjectId: sharedQuestionFields.subjectId,
  policyTag: Schema.optionalKey(Schema.Literals(POLICY_TAGS)),
  action: Schema.optionalKey(Schema.String),
};

/** Their keys; `as const` because a widened `string` is not a {@link SpanKey}. */
const askedKeys = {
  subjectId: sharedQuestionKeys.subjectId,
  policyTag: "qadi.policy_tag",
  action: "qadi.action",
} as const;

/**
 * What a built question asks: its subject's id, its policy's tag and its action.
 *
 * The one projection from a {@link Question} to the shared question fields, read by
 * every writer that holds one, so the subject, the policy and the action a span
 * states are always the question's own and never a second source beside it.
 */
export const askedOf = (
  question: Question,
): PoseOf<SpanStruct<typeof askedFields>> => ({
  subjectId: question.subject.id,
  policyTag: question.policy._tag,
  action: question.action,
});

/** What a batch asks of every subject: the policy's tag and the action. */
const batchAskedFields = { policyTag: askedFields.policyTag, action: askedFields.action };

/** Their keys. */
const batchAskedKeys = { policyTag: askedKeys.policyTag, action: askedKeys.action };

/**
 * What a batch asks: its policy's tag and its action.
 *
 * The one projection to the batch spans' shared question fields, read by both batch
 * writers, which hold a policy and options rather than a built {@link Question}.
 */
export const batchAskedOf = (
  policy: Policy,
  options?: EvaluateOptions,
): PoseOf<SpanStruct<typeof batchAskedFields>> => ({
  policyTag: policy._tag,
  action: options?.action,
});

/** The tag of the failure a span ended on. */
const failedFields = { errorTag: Schema.optionalKey(Schema.String) };

/** Its key. */
const failedKeys = { errorTag: "qadi.error_tag" } as const;

/** Every {@link SpanOutcome}; `satisfies` makes a literal outside it a compile error. */
const outcomes = [
  "Allow",
  "Deny",
  "Failed",
] as const satisfies ReadonlyArray<SpanOutcome>;

/**
 * The `qadi.evaluate` span: one per decided question.
 *
 * The question is who asked what: the subject, the evaluation id, the policy's
 * tag and the action when there is one. The answer is the outcome on every path
 * that ends in a decision or a typed failure, the error tag only on `Failed`, and
 * the obligations comma-joined only on an allow that owes some. An interrupted or
 * defected evaluation carries its question and no outcome; its status says why.
 */
export const evaluateSpan = declareSpan({
  name: "qadi.evaluate",
  question: spanStruct(
    { ...askedFields, evaluationId: Schema.optionalKey(Schema.String) },
    { ...askedKeys, evaluationId: "qadi.evaluation_id" },
  ),
  answer: spanStruct(
    {
      outcome: Schema.optionalKey(Schema.Literals(outcomes)),
      ...failedFields,
      obligations: Schema.optionalKey(Schema.String),
    },
    { outcome: "qadi.outcome", ...failedKeys, obligations: "qadi.obligations" },
  ),
});

/**
 * The name of the `qadi.evaluate` span, for a reader that must tell it from the port spans
 * beneath it (a collecting tracer recording which evaluations it saw).
 *
 * A span name, not a span key: it names the span rather than annotating one, so it is read
 * through the declaration above and spelled nowhere else (ADR-QD-188).
 */
export const EVALUATE_SPAN_NAME: string = evaluateSpan.name;

/**
 * The `qadi.toPredicate` span: one per translation of a policy into a row filter.
 *
 * The question is who asked what: the subject, the policy's tag and the action
 * when there is one, annotated before admission, so a translation that fails still
 * says what it was asked. It has no resource, because a translation answers for
 * rows not yet loaded. The answer is the predicate's tag on success, or the error's
 * tag on any failure: too deep, a fields restriction, an untranslatable node or a
 * port failure.
 *
 * The predicate's tag is a string, not a closed list, because the predicate's tags
 * are declared in `Predicate.ts`, which reads this module.
 */
export const toPredicateSpan = declareSpan({
  name: "qadi.toPredicate",
  question: spanStruct(askedFields, askedKeys),
  answer: spanStruct(
    { predicateTag: Schema.optionalKey(Schema.String), ...failedFields },
    { predicateTag: "qadi.predicate_tag", ...failedKeys },
  ),
});

/**
 * The `qadi.guardHealthCheck` span: one per probe.
 *
 * The question is the canary's: the subject, the policy's tag and the action when
 * there is one, annotated before the walk. The answer is whether the probe was
 * healthy, and the error tag only when it was not, so a tracer still sees a failed
 * probe.
 */
export const guardHealthCheckSpan = declareSpan({
  name: "qadi.guardHealthCheck",
  question: spanStruct(askedFields, askedKeys),
  answer: spanStruct(
    { healthy: Schema.optionalKey(Schema.Boolean), ...failedFields },
    { healthy: "qadi.healthy", ...failedKeys },
  ),
});

/**
 * What a batch's span answers: nothing of its own.
 *
 * Each subject's decision is its own `qadi.evaluate` span.
 */
const answersNothing = spanStruct({}, {});

/**
 * The `qadi.decideSubject` span: one per subject of a batch, and keyless.
 *
 * It asks and answers nothing of its own, because the `qadi.evaluate` span it opens
 * carries the subject's question and outcome. It is declared so that its name, like
 * every other of the family, is read from here.
 */
export const decideSubjectSpan = declareSpan({
  name: "qadi.decideSubject",
  question: answersNothing,
  answer: answersNothing,
});

/**
 * The `qadi.decideSubjects` span: one per batch held as an array.
 *
 * The question is the batch's: how many subjects, the policy's tag and the action
 * when there is one, annotated before the first subject runs.
 */
export const decideSubjectsSpan = declareSpan({
  name: "qadi.decideSubjects",
  question: spanStruct(
    { subjectCount: Schema.optionalKey(Schema.Number), ...batchAskedFields },
    { subjectCount: "qadi.subject_count", ...batchAskedKeys },
  ),
  answer: answersNothing,
});

/**
 * The `qadi.decideEach` span: one per batch of resources decided for one policy.
 *
 * The question is the batch's: how many resources, the policy's tag and the action
 * when there is one, annotated before the first resource runs. Each resource's
 * decision is its own `qadi.evaluate` span.
 */
export const decideEachSpan = declareSpan({
  name: "qadi.decideEach",
  question: spanStruct(
    { resourceCount: Schema.optionalKey(Schema.Number), ...batchAskedFields },
    { resourceCount: "qadi.resource_count", ...batchAskedKeys },
  ),
  answer: answersNothing,
});

/**
 * The `qadi.decideSubjectsStream` span: one per batch held as a stream.
 *
 * The question is the policy's tag and the action when there is one, the facts known
 * before a single element runs. It has no subject count, because a stream's length is
 * not known in advance and may not be finite.
 */
export const decideSubjectsStreamSpan = declareSpan({
  name: "qadi.decideSubjectsStream",
  question: spanStruct(batchAskedFields, batchAskedKeys),
  answer: answersNothing,
});

/**
 * The annotations of the denial log line: the policy tag, the subject and the
 * reason.
 *
 * A `LogEventStruct`, encoded with `logAnnotations` into the line's annotations.
 * Every span-writing function the library has refuses it at compile time, so the
 * reason stays on the log line; a raw `Effect.annotateCurrentSpan`, or the event
 * upcast to a plain `SpanStruct`, is not refused and is kept by review.
 */
export const denialEvent = logEventStruct(
  {
    policyTag: askedFields.policyTag,
    subjectId: askedFields.subjectId,
    reason: Schema.optionalKey(Schema.String),
  },
  {
    policyTag: askedKeys.policyTag,
    subjectId: askedKeys.subjectId,
    reason: "qadi.reason",
  },
);
