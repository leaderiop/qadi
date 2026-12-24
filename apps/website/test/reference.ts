import {
  AuthSubjectWire,
  EvaluationServicesNone,
  ResourceWire,
  currentSubjectLayer,
  decide,
  explain,
  fromJsonValue,
  makeSubject,
  renderExplanation,
  renderTrace,
  untrustedDecoder,
} from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

/** What the playground shows of a decision, as the reference reads it off core. */
export interface Projection {
  readonly verdict: "Allow" | "Deny";
  readonly trace: string;
  readonly explanation: string;
  readonly visibleFields: ReadonlyArray<string> | undefined;
  readonly reason: string | undefined;
}

/** The four inputs as parsed JSON values; an empty `action` means no action. */
export interface ReferenceInput {
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
}

const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
const resourceDecoder = untrustedDecoder(ResourceWire, { unknownKeys: "refuse" });

/**
 * Evaluates a scenario directly against `@qadi/core`, with no playground code in between.
 *
 * The playground's engine is pinned equal to this on verdict, trace, explanation, visible fields and
 * reason (PLAY-01). It is written separately on purpose: it takes values, not text, and reads the decision
 * itself, so a drift in the engine's projection shows as a difference here rather than being shared.
 */
export const reference = (input: ReferenceInput): Effect.Effect<Projection, unknown> =>
  Effect.gen(function* () {
    const policy = yield* fromJsonValue(input.policy);
    const wire = yield* Effect.fromResult(subjectDecoder.decode(input.subject));
    const resource = yield* Effect.fromResult(resourceDecoder.decode(input.resource));
    const subject = makeSubject(wire);
    const decision = yield* decide(policy, {
      resource,
      ...(input.action === "" ? {} : { action: input.action }),
    }).pipe(Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))));
    return {
      verdict: decision._tag,
      trace: renderTrace(decision.trace),
      explanation: renderExplanation(explain(policy)),
      visibleFields: decision._tag === "Allow" ? decision.visibleFields : undefined,
      reason: decision._tag === "Deny" ? decision.reason : undefined,
    };
  });
