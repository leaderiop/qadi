/**
 * The layer that answers `QadiDecision`: one fetcher, and the subject's one write.
 *
 * The fetcher resolves the entry's policy reference against the catalog and hands the entry to the
 * layer's evaluation (BEH-QD-891). `role` is required: a server render and a browser answer the
 * same query under different rules, and a default would pick one silently.
 *
 * No `"use client"`: a server render builds it too.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { DecisionUnavailable } from "@qadi/core";
import type { Policy, PolicyCatalog, SeededDecision } from "@qadi/core";
import { QadiDecision } from "./DecisionQuery.ts";
import type { DecisionArgs } from "./DecisionQuery.ts";
import type { DecisionEvaluation } from "./Evaluation.ts";
import { currentSubjectState, SetSubject, setSubjectLayer } from "./Subject.ts";

/** What {@link decisionLayer} is built with. */
export interface DecisionLayerOptions<R> {
  /** Which rules answer: `server` for a render, `client` for a browser. Required. */
  readonly role: "server" | "client";
  /** How an entry is evaluated, built once per layer build. */
  readonly evaluate: DecisionEvaluation<R>;
  /** Puts the trace in the answer; development only, and ignored in the client role. */
  readonly disclose?: boolean;
}

/**
 * Provides `QadiDecision`'s fetcher and `SetSubject`, over a catalog.
 *
 * Needs the registry whose subject the decisions are for, and whatever the evaluation needs.
 */
export const decisionLayer = <Policies extends Readonly<Record<string, Policy>>, R>(
  catalog: PolicyCatalog<Policies>,
  options: DecisionLayerOptions<R>,
): Layer.Layer<QadiDecision | SetSubject, never, Exclude<AtomRegistry.AtomRegistry | R, Scope.Scope>> =>
  Layer.mergeAll(
    QadiDecision.toLayer(
      Effect.gen(function* () {
        const registry = yield* AtomRegistry.AtomRegistry;
        const evaluate = yield* options.evaluate;
        return Effect.fn("qadi.effect_ui.decision")(function* (
          args: DecisionArgs,
        ): Effect.fn.Return<SeededDecision, DecisionUnavailable> {
          const state = yield* currentSubjectState.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry));
          const policy: Option.Option<Policy> = catalog.resolve(args.policy);
          if (state === undefined) return yield* Effect.interrupt;
          if (Option.isNone(policy)) return yield* new DecisionUnavailable({ reason: "UnknownPolicy" });
          return yield* evaluate({ args, policy: policy.value, state, includeTrace: false });
        });
      }),
    ),
    setSubjectLayer,
  );
