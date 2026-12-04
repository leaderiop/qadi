/**
 * How the decision layer gets a decision for one entry: an evaluation, local here.
 *
 * `decisionLayer` guards an entry (its subject, its policy) and then hands it to a
 * {@link DecisionEvaluation}. This module holds the evaluator's type and the local one, which
 * evaluates in this process with core's `decide` and no network. The remote one is the
 * documented browser choice and groups entries into one request per window (BEH-QD-891).
 *
 * No `"use client"`: a server render evaluates through it too.
 */
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import {
  CurrentSubject,
  DecisionUnavailable,
  decide,
  encodeDecision,
  makeSubject,
  seedEntryOf,
  seededDecisionOf,
} from "@qadi/core";
import type { Policy, SeededDecision, StandingEvaluationServices } from "@qadi/core";
import { makeDecisionBatcher } from "./DecisionBatcher.ts";
import type { DecisionArgs } from "./DecisionQuery.ts";
import type { SubjectState } from "./Subject.ts";

/**
 * One entry as the evaluator is asked it, after the layer's guards passed.
 *
 * `state` is the registry's current subject state, whose key is the entry's own; `includeTrace`
 * says whether the answer may carry its trace (the server role with `disclose` on, and only then).
 */
export interface DecisionAsk {
  readonly args: DecisionArgs;
  readonly policy: Policy;
  readonly state: NonNullable<SubjectState>;
  readonly includeTrace: boolean;
}

/** Answers one entry with a keyless seed, or says why it has none. */
export type DecisionEvaluator = (ask: DecisionAsk) => Effect.Effect<SeededDecision, DecisionUnavailable>;

/**
 * An effect run once per layer build that yields the per-entry evaluator.
 *
 * Run once so an evaluator that holds something for its lifetime, the remote one's grouped
 * resolver, builds it per layer build and not per entry. `R` is what building needs.
 */
export type DecisionEvaluation<R> = Effect.Effect<DecisionEvaluator, never, R>;

/**
 * Evaluates in this process, over the services layer, using the whole subject the state holds.
 *
 * Rows are not batched: each entry is one `decide`. A state that holds no subject (a key known
 * before the subject behind it arrives) fails closed as `DecisionUnavailable("Evaluation")`
 * without evaluating, and so does any evaluation error, so an outage is never an allow. The
 * services layer is built once per layer build and holds no `CurrentSubject`, which each entry
 * brings from its own state.
 */
export const localEvaluation = (
  services: Layer.Layer<StandingEvaluationServices>,
): DecisionEvaluation<Scope.Scope> =>
  Effect.map(Layer.build(services), (context): DecisionEvaluator =>
    Effect.fn("qadi.effect_ui.local_evaluation")(function* (ask) {
      if (Option.isNone(ask.state.subject)) return yield* new DecisionUnavailable({ reason: "Evaluation" });
      const subject = makeSubject(Redacted.value(ask.state.subject.value));
      const decision = yield* decide(ask.policy, ask.args.resource === undefined ? {} : { resource: ask.args.resource }).pipe(
        Effect.provideService(CurrentSubject, subject),
        Effect.provideContext(context),
        Effect.mapError(() => new DecisionUnavailable({ reason: "Evaluation" })),
      );
      return seededDecisionOf(seedEntryOf(encodeDecision(decision), ask.includeTrace), decision.subjectId);
    }),
  );

/**
 * Evaluates on a server, the browser's documented choice: entries asked within a 5 millisecond
 * window go out as one `POST` of a `DecisionsRequest` to the decisions route at `url`.
 *
 * The grouped resolver is built once per layer build, in the effect this is, by
 * `makeDecisionBatcher`, which also states how each entry is completed on its own. It sends
 * through the ambient `HttpClient`, so the host chooses the transport and any cookie or header
 * the route's session needs, and an entry never carries a subject the server did not itself read
 * from the session: the route compares the key the batch names with the session's own.
 */
export const remoteEvaluation = (options: { readonly url: string }): DecisionEvaluation<HttpClient.HttpClient> =>
  Effect.map(makeDecisionBatcher(options.url), (ask): DecisionEvaluator => (entry) => ask(entry.args));
