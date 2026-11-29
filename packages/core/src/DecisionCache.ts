/**
 * An optional, caller-scoped cache for repeated identical questions.
 *
 * A request resolving forty fields may ask the same question forty times: same
 * subject, same policy, same resource. Each ask costs the lookups the policy needs
 * against the caller's own store.
 *
 * **Absent by default.** `evaluate` reads this with `Effect.serviceOption`, so it is
 * not part of `EvaluationServices` and an application that never provides it behaves
 * exactly as it did before this existed
 * ([ADR-QD-031](../../../spec/decisions/031-decision-cache.md)).
 *
 * `@qadi/react` does not need it: the atom graph already shares one evaluation per
 * policy across every component that asks.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type { Trace } from "./Decision.ts";
import type { EvaluationError } from "./Errors.ts";
import { decisionCacheLookupsTotal } from "./EvaluationMetrics.ts";
import type { CacheOutcome } from "./EvaluationMetrics.ts";
import type { PortServices } from "./Ports.ts";
import { questionKeyParts } from "./Question.ts";
import type { EvaluateOptions, Question, QuestionKeyParts } from "./Question.ts";
import { makeSharedComputation } from "./SharedComputation.ts";
import { walk } from "./Walk.ts";

/**
 * One stored answer's place in the eviction order: its two keys, and the inner map
 * that holds it, so leaving needs no lookup that could miss.
 */
interface Held {
  readonly policy: string;
  readonly rest: string;
  readonly inner: Map<string, Trace>;
}

/** A trace, and how the cache came by it. */
export interface CacheLookup {
  readonly trace: Trace;
  readonly outcome: CacheOutcome;
}

export interface DecisionCacheShape {
  /**
   * The trace for this exact question: from a completed walk of it, from
   * another fiber's walk of it still in flight, or from a walk run here.
   *
   * `decisionCacheLayer` walks the question it is given, so a trace it stores
   * answers its own key, and no caller can pair a key with an unrelated
   * computation, since this signature takes none
   * ([ADR-QD-174](../../../spec/decisions/174-a-decision-cache-is-asked-the-question.md)).
   * The key is the security boundary
   * ([ADR-QD-031](../../../spec/decisions/031-decision-cache.md)), and the pairing
   * used to hold only because the lifecycle passed in the walk of that same
   * question. `options` says how the walk runs, never what it answers, so it is
   * not part of the key: one question asked with two concurrencies is one entry.
   * A caller that joins a walk already in flight shares it, so a joiner's
   * `concurrency` is unused: the claimant's governs. That is safe because
   * `concurrency` changes lookups, never answers (INV-QD-020).
   *
   * At runtime `options` is the options object the decision was asked with,
   * passed through by reference with no copy per lookup (ADR-QD-174 decision
   * 4), so it may carry more keys than this type names: `resource`, `action`,
   * `maxDepth`, `evaluationId`, and on the enforcing entry points
   * `onObligations`.
   * An implementation reads only `concurrency`, and does not log or retain the
   * rest.
   *
   * Returns the {@link CacheOutcome} alongside it. It used to return a bare
   * `Trace`, which made "was this decision cached?" answerable only as a
   * process-global frequency metric — so an operator could see a hit *rate*
   * across every cache in the process and never learn whether the one decision
   * in front of them had been recomputed.
   *
   * **This does not weaken [INV-QD-025](../../../spec/invariants.md).** That
   * invariant is about the *decision*: a hit must produce the same verdict,
   * trace and fields as a miss, and it still does. What differs is what an
   * observer is told about how the answer was obtained — the same category as
   * `durationMillis` and the evaluation id, which already differ between a hit
   * and a miss by design.
   *
   * Concurrent calls for the **same key** share one walk: the first caller
   * runs it, every other caller concurrently asking the same question awaits
   * that caller's result instead of running its own — a genuine failure
   * included, per the fail-shared design of `DecisionCache.test.ts`'s
   * concurrency tests. A walk that fails does not poison the cache: the next
   * call for that key, once nothing is in flight for it, walks afresh.
   *
   * **One caller's interruption is not every caller's interruption.**
   * The walk runs on a fiber of its own — detached from whichever caller
   * happened to claim the key — so a caller who stops waiting (a timeout, a
   * cancelled request) only ever detaches itself; it does not cancel the
   * answer every other coalesced caller is still waiting on. Only once the
   * last waiter detaches does the shared walk itself get interrupted,
   * so an evaluation nobody wants any more does not keep running for no one.
   * `DecisionCache.test.ts`'s "a coalesced waiter's interruption does not
   * interrupt the shared compute — the other waiter still gets a result"
   * pins this.
   *
   * A host may still write its own `DecisionCacheShape`. It is handed the same
   * question and must answer with a trace for exactly that question; core does
   * not export the walk, so such a cache wraps `decisionCacheLayer()` and
   * delegates to it.
   */
  readonly getOrCompute: (
    question: Question,
    options?: Pick<EvaluateOptions, "concurrency">,
  ) => Effect.Effect<CacheLookup, EvaluationError, PortServices>;
  /**
   * How many completed entries are held. For tests and for a caller
   * reporting hit rates.
   */
  readonly size: Effect.Effect<number>;
  /**
   * Discards every completed entry.
   *
   * There was no way to empty a cache short of discarding the layer scope,
   * which a tool running *inside* that scope cannot do — so "flush" was
   * unofferable to an operator who could see a stale decision and knew exactly
   * why it was stale. `useInvalidate` in `@qadi/react` is not this: it
   * invalidates *atoms*, and an invalidated atom that re-evaluates through a
   * warm cache gets the same cached trace back.
   *
   * A walk already in flight keeps answering the fibers already awaiting
   * it — cancelling those would turn a housekeeping action into a source of
   * failures, and they are answering questions asked before the flush. This
   * call supersedes it, so its answer never re-enters the cache this call
   * just emptied, and a *new* ask for the same key arriving after this call
   * walks afresh rather than joining it. That rule lives in
   * `SharedComputation`'s `reset`.
   */
  readonly clear: Effect.Effect<void>;
}

/**
 * No static method accessors, unlike every other service here.
 *
 * The house shape is `static resolve = X.use((x) => x.resolve(...))`, and it is
 * unreachable in this case: `evaluate` has to read the service *optionally*, through
 * `Effect.serviceOption`, so it holds the shape directly and never goes through the
 * class. A caller inspecting the cache uses `DecisionCache.use` in one line. Keeping
 * accessors nothing can call would be convention-shaped dead code.
 */
export class DecisionCache extends Context.Service<
  DecisionCache,
  DecisionCacheShape
>()("qadi/DecisionCache") {}

/**
 * A fresh cache, held for as long as the layer it is provided through.
 *
 * A **function**, not a constant, and deliberately: `decisionCacheLayer()` at a call
 * site reads as "make a cache here", where a `decisionCacheLive` constant would read
 * as "the cache". The difference is the mistake to avoid.
 *
 * Provide it **per request** and the cache dies with the request. Provide it once at
 * application scope and it lives for the process — which is not a leak across
 * subjects, since the key includes the whole subject.
 *
 * Staleness is narrower than it used to be stated here, and the boundary is worth
 * knowing. A grant revoked in the **subject** changes the key, so the next request
 * carrying the reduced subject misses and re-evaluates — it does not inherit the
 * old allow. A grant revoked only in a **store this evaluation consults** —
 * an `AttributeResolver` value, a relationship edge, a history event — is invisible
 * to the key, so that decision does stay cached until the cache is discarded. An
 * application-scoped cache is therefore safe against token downgrade and unsafe
 * against backend revocation; per-request scope is safe against both.
 *
 * Qadi cannot choose this. It has no notion of a request boundary, and inventing one
 * would be inventing a framework.
 *
 * **A cached answer is for the question as it stood when its lookup ran.** The key
 * is a text snapshot of the subject, policy, resource, action and depth limit, taken
 * when the lookup starts, so a subject or a resource the caller changes in place is
 * a different question at its next lookup and does not inherit the old answer.
 * Changing an object while an evaluation of it is running is out of contract: the
 * walk reads the question as it is, and what it stores is stored under the key taken
 * before it began. A question the key cannot read, or whose key would pass
 * `QUESTION_KEY_BOUND`, is not cached at all: it is walked on every ask, shares
 * nothing with a concurrent ask for it, and is counted as a `miss`
 * ([ADR-QD-216](../../../spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)).
 *
 * **Provide it around the unit of work, not around each evaluation.**
 * `Effect.provide` builds a layer per *execution*, so
 *
 * ```ts
 * evaluate(p).pipe(Effect.provide(decisionCacheLayer()))   // a fresh empty cache, every time
 * ```
 *
 * caches nothing while looking exactly right. The cache has to wrap the work:
 *
 * ```ts
 * Effect.gen(function* () {
 *   yield* evaluate(p)
 *   yield* evaluate(p)   // hit
 * }).pipe(Effect.provide(decisionCacheLayer()))
 * ```
 *
 * `DecisionCache.test.ts` asserts the trap as well as the correct shape.
 *
 * **Unbounded by default** — a completed entry is never evicted unless `capacity` is
 * given. That matches every behaviour this doc comment already describes: a
 * cache scoped to one request's lifetime never grows large enough for it to
 * matter, and inventing a default limit for the one caller who *does* provide
 * this at a longer-lived scope would be a behaviour change nobody asked for.
 * A caller who provides it at application scope — this file already warns
 * that is staleness, not a leak, since the key includes the subject — should
 * pass `capacity` so unboundedness is a choice made at that call site rather
 * than an absence noticed later, in production, as memory growth.
 *
 * Eviction, when `capacity` is set, is **insertion order (FIFO)**, not
 * least-recently-used: a hit does not move an entry, because recording an access
 * on every hit would cost every lookup something to buy a policy this cache has no
 * stated need for, since nothing here claims "recently used" predicts "will be
 * asked again" better than "recently completed" does. The order is a native
 * `Set`'s, which iterates in insertion order, and eviction leaves from its front.
 *
 * `capacity`, when given, must be a non-negative integer. Eviction leaves entries
 * while more than `capacity` are held, and a `capacity` that is negative or `NaN`
 * would satisfy that after every settle, so it would evict every entry as it
 * settled, a cache that silently retains nothing. The check here rejects both at
 * construction, before eviction can run, rather than leaving them to go wrong at
 * the first one.
 *
 * A bad `capacity` is a defect and not a typed error, unlike a port's
 * `…Bounded(permits)` (`InvalidBoundedPermits`): the `…Bounded` wrappers are
 * derived for every port by `PortDerivation.ts`, whose layers already carry an
 * error channel, whereas this checks a constant the caller wrote, which no
 * caller recovers from (BEH-QD-166). `makeDecisionLog` does the same.
 */
export const decisionCacheLayer = (options?: {
  /**
   * The most completed entries `entries` holds at once. Once exceeded, the
   * oldest completed entry is evicted — never an entry with a walk still in
   * flight, since eviction only ever runs after a walk settles.
   */
  readonly capacity?: number;
}): Layer.Layer<DecisionCache> =>
  Layer.effect(
    DecisionCache,
    Effect.sync(() => {
      if (
        options?.capacity !== undefined &&
        !(Number.isInteger(options.capacity) && options.capacity >= 0)
      ) {
        throw new Error(
          `decisionCacheLayer: capacity must be a non-negative integer, got ${options.capacity}`,
        );
      }

      // Two levels, so a lookup never hashes the whole key to find a stored
      // answer: the outer map is keyed by the policy's token (one string object
      // per policy, whose hash the engine keeps) and the inner by the rest of the
      // question's key, which holds the subject and the resource. Native maps over
      // strings compare by value, so no stored question is ever compared.
      const entries = new Map<string, Map<string, Trace>>();
      // Insertion order of the completed entries, kept only when `capacity` was
      // given — the unbounded default (the common case, per this file's own doc
      // comment) has nothing that will ever read it. A `Set` iterates in insertion
      // order, and a deletion during iteration is safe. One handle per entry, so its
      // size is the number of entries held.
      const order = new Set<Held>();
      const capacity = options?.capacity;

      const remember = (parts: QuestionKeyParts, trace: Trace): void => {
        const inner = entries.get(parts.policy) ?? new Map<string, Trace>();
        inner.set(parts.rest, trace);
        entries.set(parts.policy, inner);
        if (capacity === undefined) return;
        order.add({ policy: parts.policy, rest: parts.rest, inner });
        // FIFO eviction: the oldest entries beyond `capacity` leave together, in
        // the step that inserted the newest. A key is claimed by one fiber at a
        // time and a hit never claims, so each handle has exactly one entry.
        for (const oldest of order) {
          if (order.size <= capacity) break;
          order.delete(oldest);
          oldest.inner.delete(oldest.rest);
          if (oldest.inner.size === 0) entries.delete(oldest.policy);
        }
      };

      // Single-flight (claim, join, hit, every waiter settled, last-leaver
      // interrupt) and its staleness rule (a reset supersedes every in-flight
      // claim) live in `SharedComputation.ts`, with their own comments. What
      // stays here is what a settled answer does to this cache, handed to each
      // ask as its memory because its address is the question's two pieces.
      const shared = makeSharedComputation<string, Trace, EvaluationError>({
        onOutcome: (outcome) => Metric.update(decisionCacheLookupsTotal, outcome),
      });

      const getOrCompute: DecisionCacheShape["getOrCompute"] = (question, options) =>
        // The key is taken when the lookup runs, not when this effect is built, so
        // an effect run twice reads the question as it stands each time.
        Effect.suspend(() => {
          const parts = questionKeyParts(question);
          if (Result.isFailure(parts)) {
            // Not claimed, joined or stored: a question the key cannot tell apart
            // from another must not share an answer with it.
            return Metric.update(decisionCacheLookupsTotal, "miss").pipe(
              Effect.andThen(walk(question, options?.concurrency)),
              Effect.map((trace): CacheLookup => ({ trace, outcome: "miss" })),
            );
          }
          const { success } = parts;
          return Effect.map(
            shared.run(success.key, walk(question, options?.concurrency), {
              cached: () => Option.fromUndefinedOr(entries.get(success.policy)?.get(success.rest)),
              settle: (exit) => {
                if (exit._tag === "Success") remember(success, exit.value);
              },
            }),
            (found): CacheLookup => ({ trace: found.value, outcome: found.outcome }),
          );
        });

      return {
        getOrCompute,
        size: Effect.sync(() => {
          let held = 0;
          for (const inner of entries.values()) held += inner.size;
          return held;
        }),
        clear: Effect.sync(() => {
          entries.clear();
          order.clear();
          // Resetting the in-flight claims supersedes every walk already
          // running, so none of them writes into the emptied cache and an ask
          // after this claims afresh instead of coalescing onto a walk that
          // started before the flush. That rule is `SharedComputation`'s.
          shared.reset();
        }),
      };
    }),
  );
