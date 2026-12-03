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
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { DecisionUnavailable, SeededAllow, SeededDeny } from "@qadi/core";
import type { Policy, PolicyCatalog, PolicyRefWire, ResourceWire, SeededDecision, SubjectKey } from "@qadi/core";
import { subjectMismatchesTotal } from "./BindingMetrics.ts";
import { QadiDecision } from "./DecisionQuery.ts";
import type { DecisionArgs } from "./DecisionQuery.ts";
import type { DecisionEvaluation } from "./Evaluation.ts";
import { currentSubjectState, SetSubject, setSubjectLayer } from "./Subject.ts";

/**
 * What a client-role re-check reports when its verdict differs from the seed it replaced.
 *
 * Refs and wire values, never policies: the report names the question, the seed the server gave
 * and the answer this client got.
 */
export interface SeedSuperseded {
  readonly policy: PolicyRefWire;
  readonly resource: ResourceWire | undefined;
  readonly seeded: SeededDecision;
  readonly decided: SeededDecision;
}

/** What {@link decisionLayer} is built with. */
export interface DecisionLayerOptions<R> {
  /** Which rules answer: `server` for a render, `client` for a browser. Required. */
  readonly role: "server" | "client";
  /** How an entry is evaluated, built once per layer build. */
  readonly evaluate: DecisionEvaluation<R>;
  /** Puts the trace in the answer; development only, and ignored in the client role. */
  readonly disclose?: boolean;
  /** Called once per seed whose re-checked verdict differs; client role only. */
  readonly onSeedSuperseded?: (report: SeedSuperseded) => void;
}

/** A seed as the same seed for `key`, so a server's seed covers an entry on hydration (INV-QD-463). */
const keyedFor = (seed: SeededDecision, key: SubjectKey): SeededDecision =>
  Match.value(seed).pipe(
    Match.tagsExhaustive({
      SeededAllow: (allow): SeededDecision => new SeededAllow({ ...allow, subjectKey: key }),
      SeededDeny: (deny): SeededDecision => new SeededDeny({ ...deny, subjectKey: key }),
    }),
  );

/**
 * Provides `QadiDecision`'s fetcher and `SetSubject`, over a catalog.
 *
 * Needs the registry whose subject the decisions are for, and whatever the evaluation needs. The
 * fetcher applies three guards in order, each before the next costs anything (BEH-QD-891):
 *
 * 1. an entry whose subject key is not the registry's current one is interrupted and counted,
 *    never failed, so a subject switch leaves nothing stored for someone else;
 * 2. a policy reference the catalog refuses fails `DecisionUnavailable("UnknownPolicy")` without
 *    evaluating;
 * 3. otherwise the entry is evaluated.
 *
 * The fetcher never retries. The server role turns every failure, typed or a defect, into an
 * interrupt, so a failed decision is never stored, dehydrated or serialised (INV-QD-464); its seeds
 * carry the entry's subject key. The client role stores the typed failure and its answers carry no
 * key. `disclose` puts the trace in a server seed and is ignored in the client role.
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
        const server = options.role === "server";
        const includeTrace = server && options.disclose === true;
        const fetch = Effect.fn("qadi.effect_ui.decision")(function* (
          args: DecisionArgs,
        ): Effect.fn.Return<SeededDecision, DecisionUnavailable> {
          const state = yield* currentSubjectState.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry));
          if (state === undefined || state.key !== args.subject) {
            yield* Metric.update(subjectMismatchesTotal, 1);
            return yield* Effect.interrupt;
          }
          const policy = catalog.resolve(args.policy);
          if (Option.isNone(policy)) return yield* new DecisionUnavailable({ reason: "UnknownPolicy" });
          const seed = yield* evaluate({ args, policy: policy.value, state, includeTrace });
          return server ? keyedFor(seed, args.subject) : seed;
        });
        return server ? (args: DecisionArgs) => fetch(args).pipe(Effect.catchCause(() => Effect.interrupt)) : fetch;
      }),
    ),
    setSubjectLayer,
  );
