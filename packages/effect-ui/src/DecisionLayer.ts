/**
 * The layer that answers `QadiDecision`: one fetcher, and the subject's one write.
 *
 * The fetcher resolves the entry's policy reference against the catalog and hands the entry to the
 * layer's evaluation (BEH-QD-891). `role` is required: a server render and a browser answer the
 * same query under different rules, and a default would pick one silently.
 *
 * No `"use client"`: a server render builds it too.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import type * as Scope from "effect/Scope";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Query } from "effect/ui";
import {
  DecisionUnavailable,
  SeededAllow,
  SeededDeny,
  currentDecision,
  isSeeded,
  permits,
  thrownName,
} from "@qadi/core";
import type { DecisionResult } from "@qadi/core";
import type { GateRegistry, Policy, PolicyCatalog, PolicyRefWire, ResourceWire, SeededDecision, SubjectKey } from "@qadi/core";
import { subjectMismatchesTotal } from "./BindingMetrics.ts";
import { QadiDecision } from "./DecisionQuery.ts";
import type { DecisionArgs } from "./DecisionQuery.ts";
import type { DecisionEvaluation } from "./Evaluation.ts";
import { gateRegistrationLayer } from "./GateRegistration.ts";
import { countDehydrated, countMismatch, countRecheck } from "./HydrationCounts.ts";
import { recheckLayer } from "./Recheck.ts";
import type { HydrationMarker, RecheckDecisions, StartupRecheck } from "./Recheck.ts";
import { sandboxSeamLayer } from "./SandboxReach.ts";
import { SandboxOverrides } from "./SandboxSeam.ts";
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
  /**
   * A core gate registry each mounted `Can` and `Cannot` registers in, so a development panel
   * sees the gates a page renders. Opt-in and client role only: absent, a registry with no
   * writer (a hand-built `{ instances, subscribe }`) and the server role register nothing.
   */
  readonly gates?: GateRegistry | undefined;
}

/**
 * What the fetcher's layer is provided before it builds: the sandbox seam of `options.gates`, or nothing.
 *
 * Only a client role with `gates` registers one, so the server role and a page with no registry carry none, and
 * outside development `#sandbox` makes this empty whatever the options are.
 */
const sandboxLayer = <R>(options: DecisionLayerOptions<R>): Layer.Layer<never, never, AtomRegistry.AtomRegistry> =>
  options.role === "client" && options.gates !== undefined ? sandboxSeamLayer(options.gates) : Layer.empty;

/** A seed as the same seed for `key`, so a server's seed covers an entry on hydration (INV-QD-463). */
const keyedFor = (seed: SeededDecision, key: SubjectKey): SeededDecision =>
  Match.value(seed).pipe(
    Match.tagsExhaustive({
      SeededAllow: (allow): SeededDecision => new SeededAllow({ ...allow, subjectKey: key }),
      SeededDeny: (deny): SeededDecision => new SeededDeny({ ...deny, subjectKey: key }),
    }),
  );

/** Whether a result reads as an allow (`true`), a denial (`false`) or as no settled decision (`undefined`). */
const verdictOf = (result: DecisionResult<DecisionUnavailable>, key?: SubjectKey): boolean | undefined => {
  const decision = currentDecision(result, key);
  return decision === undefined ? undefined : permits(decision);
};

/**
 * The server's seed an entry holds right now, or none.
 *
 * A server seed carries the subject key it was decided for; this client's own answers are keyless,
 * so a keyed seed is exactly a hydrated one. Read through `currentDecision` under the args' key
 * (INV-QD-463), never off the result's fields.
 */
const heldSeed = (args: DecisionArgs): Effect.Effect<Option.Option<SeededDecision>, never, Query.Cache> =>
  Effect.map(QadiDecision.peek(args), (held) => {
    const decision = currentDecision(held, args.subject);
    return decision !== undefined && isSeeded(decision) && decision.subjectKey !== undefined
      ? Option.some(decision)
      : Option.none();
  });

/** The context a fetch runs in, with the query's own service in it, or none when the fetch holds no such service. */
const queryContext: Effect.Effect<Option.Option<Context.Context<Query.Cache | QadiDecision>>, never, Query.Cache> =
  Effect.gen(function* () {
    const self = yield* Effect.serviceOption(QadiDecision);
    const cache = yield* Effect.context<Query.Cache>();
    return Option.map(self, (service) => Context.add(cache, QadiDecision, service));
  });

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
 *
 * The client role also reports a re-check of a hydrated seed: it reads the seed the entry holds
 * before evaluating, and once its own answer is in it counts a re-check, and when the
 * verdict differs counts a mismatch (both through `HydrationCounts.ts`, into the default registry
 * the dock reads) and calls `onSeedSuperseded`, whose throw is
 * contained and logged as one warning naming the thrown value: the entry keeps the decision it
 * evaluated. What causes the re-check is the start-up re-check every `Can` and `Cannot` issues, or
 * `RecheckOnAdoption` on a page with no gate (BEH-QD-895). A hydrated seed re-checked before any
 * start-up re-check ran, because something else asked, is warned of once per layer build: that page
 * showed its seeds unchecked until then (AR-118-01).
 *
 * Under `development` and with `gates` in the client role, the fetcher also answers a development sandbox's
 * override when one is set (`sandboxSeamOf(gates)`): the entry is guarded as above under the sandbox's own
 * subject key, then answered by a local sealed evaluation against this catalog with the override's layer,
 * whatever `evaluate` is configured, and never counted as a re-check of a seed (ADR-QD-248). Under every other
 * condition `#sandbox` resolves to nothing and this branch never runs.
 *
 * With `gates` and the client role it also provides the package-private `GateRegistration`, which a
 * mounted gate reads with `Effect.serviceOption` to register itself. It is not in the layer's type,
 * because it is optional by design: in every other case the service is absent, not empty, and so is
 * every gate's registration (ADR-QD-240).
 */
export const decisionLayer = <Policies extends Readonly<Record<string, Policy>>, R>(
  catalog: PolicyCatalog<Policies>,
  options: DecisionLayerOptions<R>,
): Layer.Layer<QadiDecision | SetSubject | RecheckDecisions | HydrationMarker | StartupRecheck, never, Exclude<AtomRegistry.AtomRegistry | R, Scope.Scope>> =>
  Layer.unwrap(Effect.map(Ref.make(false), (started) => Layer.mergeAll(
    QadiDecision.toLayer(
      Effect.gen(function* () {
        const registry = yield* AtomRegistry.AtomRegistry;
        const sandbox = yield* Effect.serviceOption(SandboxOverrides);
        const warned = yield* Ref.make(false);
        const evaluate = yield* options.evaluate;
        const server = options.role === "server";
        const includeTrace = server && options.disclose === true;
        const fetch = Effect.fn("qadi.effect_ui.decision")(function* (
          args: DecisionArgs,
        ): Effect.fn.Return<SeededDecision, DecisionUnavailable, Query.Cache> {
          const state = yield* currentSubjectState.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry));
          const overrides = Option.getOrUndefined(sandbox);
          const sandboxed = overrides?.current();
          if (state === undefined || state.key !== args.subject) {
            // An entry for the page's own subject that a sandbox keeps watched is polled by the query's own interval: it is
            // answered with what the host last answered, and the host is asked nothing, so the sandbox's end finds the page as
            // it was (WR-C-03).
            const kept = overrides === undefined || sandboxed === undefined ? undefined : overrides.hostAnswer(args);
            if (kept !== undefined) return kept;
            yield* Metric.update(subjectMismatchesTotal, 1);
            return yield* Effect.interrupt;
          }
          const policy = catalog.resolve(args.policy);
          if (Option.isNone(policy)) return yield* new DecisionUnavailable({ reason: "UnknownPolicy" });
          // The fetch runs with the query's own service in its context, which the seam needs to watch the entry.
          const queried = overrides === undefined ? Option.none() : yield* queryContext;
          // A sandbox's entry is answered sealed and local: no seed is held for its key, so nothing is re-checked.
          if (overrides !== undefined && sandboxed !== undefined && sandboxed.state.key === state.key) {
            if (Option.isSome(queried)) overrides.track(args, queried.value);
            return yield* sandboxed.evaluate({ args, policy: policy.value, state, includeTrace: false });
          }
          const held = server ? Option.none() : yield* heldSeed(args);
          const seed = yield* evaluate({ args, policy: policy.value, state, includeTrace });
          if (Option.isSome(held)) {
            if (!(yield* Ref.get(started)) && !(yield* Ref.getAndSet(warned, true))) {
              yield* Effect.logWarning(
                "qadi/effect-ui: a hydrated seed was re-checked before any start-up re-check ran; " +
                  "place a Can, a Cannot or RecheckOnAdoption on the page so every seed is re-checked once it is adopted",
              );
            }
            yield* Effect.sync(countRecheck);
            if (verdictOf(AsyncResult.success(held.value), args.subject) !== verdictOf(AsyncResult.success(seed))) {
              yield* Effect.sync(countMismatch);
              // A host's callback that throws must not turn the evaluation it reports into a defect.
              // Only the thrown value's name or type is logged: its message may carry the host's own
              // data (INV-QD-104, ADR-QD-182).
              yield* Effect.try({
                try: () =>
                  options.onSeedSuperseded?.({ policy: args.policy, resource: args.resource, seeded: held.value, decided: seed }),
                catch: thrownName,
              }).pipe(
                Effect.catch((thrown) =>
                  Effect.logWarning("qadi/effect-ui: onSeedSuperseded threw").pipe(
                    Effect.annotateLogs({ "qadi.thrown": thrown }),
                  ),
                ),
              );
            }
          }
          if (!server) {
            if (overrides !== undefined && Option.isSome(queried)) overrides.remember(args, queried.value, seed);
            return seed;
          }
          // A server seed is a dehydrated entry once the page ships it, so it is counted as one.
          yield* Effect.sync(countDehydrated);
          return keyedFor(seed, args.subject);
        });
        return server ? (args: DecisionArgs) => fetch(args).pipe(Effect.catchCause(() => Effect.interrupt)) : fetch;
      }),
    ).pipe(Layer.provide(sandboxLayer(options))),
    setSubjectLayer,
    recheckLayer(options.role, started),
    options.role === "client" && options.gates !== undefined ? gateRegistrationLayer(options.gates) : Layer.empty,
  )));
