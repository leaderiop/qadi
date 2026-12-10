"use client";
/**
 * Qadi state as Effect atoms.
 *
 * An authorization decision is asynchronous, shared between components, and
 * invalidated by events outside React — a login, a role change, a revoked
 * grant. That is a reactive graph, and `effect/reactivity` already
 * models one, so this package is a binding over it rather than a bespoke cache.
 *
 * The atoms defined here have no React dependency at all. React enters only in
 * `QadiProvider.tsx`, which subscribes to them. That split is deliberate: it
 * keeps the caching and lifetime rules testable without rendering anything, and
 * it is what makes one shared evaluation per policy possible — the predecessor
 * re-ran the whole evaluation in every component that asked the same question.
 */
import type {
  AuthSubject,
  DecisionResult,
  GateRegistry,
  Policy,
  Resource,
  StandingEvaluationServices,
} from "@qadi/core";
import { DecisionCache, makeGateRegistry } from "@qadi/core";
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { type HydrationTarget, hydrateWith } from "./HydrationEngine.ts";
import type { HydrationMismatchReporter } from "./HydrationEvent.ts";
import { gateIdCollisionReporter, reporterFor, SIGNALS } from "./DeveloperSignals.ts";
import type { AskedQuestion } from "./QuestionBook.ts";
import { isBookCapacity, makeQuestionBook } from "./QuestionBook.ts";
import { type SeededQuestion, DECISIONS_KEY, makeSeededQuestion } from "./SeededQuestion.ts";
import { makeSubjectAtom } from "./SubjectAtom.ts";
import { makeSweepScheduler, sweepForkOf } from "./SweepScheduler.ts";

// Declared in `QuestionBook.ts`, which imports nothing local (ADR-QD-037).
export type { AskedQuestion } from "./QuestionBook.ts";

/**
 * The services a Qadi runtime layer supplies.
 *
 * `CurrentSubject` is excluded on purpose. It changes per user, so it is
 * provided per evaluation from {@link QadiAtoms.subject} rather than baked
 * into the runtime — a login must not rebuild the attribute resolver.
 */
export type QadiRuntimeServices = StandingEvaluationServices;

/**
 * The layer a Qadi runtime is built from.
 *
 * Construction must not fail. A resolver that cannot be built is a wiring
 * defect, and turning it into an error on every subsequent decision would
 * report a startup problem as an authorization problem for the life of the
 * process. Callers with a fallible layer resolve it at startup, or use
 * `Layer.orDie`.
 */
export type QadiLayer = Layer.Layer<
  QadiRuntimeServices,
  never,
  AtomRegistry.AtomRegistry | Reactivity.Reactivity
>;

/**
 * Clears the decision cache and then invalidates `keys`, so a question re-asked is asked of the ports and not answered from memory.
 *
 * The ordering is the whole of `QadiAtoms.invalidate`'s fix (see there). `serviceOption`, because `DecisionCache` is optional.
 */
const invalidateKeys = (keys: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const cache = yield* Effect.serviceOption(DecisionCache);
    if (Option.isSome(cache)) yield* cache.value.clear;
    yield* Reactivity.invalidate(keys);
  });

/**
 * A write-only atom that re-asks the questions registered under one reactivity key, for `atoms`' runtime.
 *
 * The sandbox seam's way to re-ask one held question without re-asking the others: the key is
 * {@link questionReactivityKey}'s. Package-private: out of the barrel.
 */
export const makeQuestionInvalidator = (runtime: QadiAtoms["runtime"]): Atom.AtomResultFn<string, void> =>
  runtime.fn<string>()((key) => invalidateKeys([key]));

/**
 * An atom set: the runtime, the subject and every question one provider tree asks.
 *
 * It states `hydrate` through {@link HydrationTarget}, so the signature is written
 * once. `hydrate` lives on the atom set because the seed atoms do: each is private
 * to the closure `makeQadiAtoms` builds, reachable by neither reflection nor import,
 * which is what ADR-QD-039 requires (a consumer holding a seed atom could write an
 * authorization decision straight into a registry, bypassing the subject check and
 * the evaluator).
 */
export interface QadiAtoms extends HydrationTarget {
  /** The runtime the decision atoms evaluate in. */
  readonly runtime: Atom.AtomRuntime<QadiRuntimeServices>;
  /** The subject under authorization. `undefined` means "not known yet". */
  readonly subject: Atom.Writable<AuthSubject | undefined>;
  /**
   * The decision for a policy, against one resource or with none in scope.
   *
   * The same atom for an equal question for as long as this atom set tracks it,
   * regardless of garbage collection (BEH-QD-065): the atom set's question book
   * holds it strongly, and forgets it only when the atom set's own sweep drops
   * the question while no reader holds it open.
   *
   * **A `resource` is a key, and a key must not be mutated after its first use
   * (BL-05).** Equality is structural and its comparison is cached per object
   * pair, so a caller who mutates a `resource` in place after asking keeps
   * hitting the entry made against the pre-mutation shape. `useInvalidate` does
   * not help: it recomputes the cached decision behind an existing key, it does
   * not give a mutated object a new one. Treat a `resource` as immutable for as
   * long as any component might still be asking about it.
   */
  readonly decision: (policy: Policy, resource?: Resource) => Atom.Atom<DecisionResult>;
  /**
   * Several questions, read as one record.
   *
   * Each entry is still the shared {@link QadiAtoms.decision} atom; grouping only
   * means a reader re-renders once rather than once per question. The same atom
   * for an equal record. Not tracked or seeded itself, so a collected group costs
   * only a re-derivation.
   */
  readonly decisions: (
    questions: Readonly<Record<string, AskedQuestion>>,
  ) => Atom.Atom<Readonly<Record<string, DecisionResult>>>;
  /** Writing to this discards every decision and re-evaluates the mounted ones. */
  readonly invalidate: Atom.AtomResultFn<void, void>;
  /**
   * Every question this atom set has been asked, in the order first asked.
   *
   * Keyed by **question**, not by component instance, because `Atom.family` keys
   * structurally: ten `<Can policy={isAdmin}>` in different places in the tree
   * are one atom, and the atom layer cannot tell them apart. What is *asking* is
   * {@link QadiAtoms.gates}, beside this
   * ([ADR-QD-080](../../../spec/decisions/080-a-gate-registry-belongs-to-its-atom-set.md),
   * superseding the module-scope registry of ADR-QD-053). The devtools panel
   * joins the two structurally, with `Equal.equals`, because `@qadi/devtools`
   * does not depend on this package.
   *
   * Read the verdict for each with `decision`, which is what keeps a
   * stale entry rendering as re-checking rather than as its old answer
   * ([ADR-QD-017](../../../spec/decisions/017-stale-decisions-are-not-decisions.md)).
   *
   * Bounded: the atom set's own sweep drops the oldest questions no reader is
   * holding once `maxTrackedQuestions` is exceeded, and never one a mounted gate
   * still has open — see `QuestionBook.ts`.
   */
  readonly asked: () => ReadonlyArray<AskedQuestion>;
  /**
   * Every live guard under this atom set: the "asking" half of the panel.
   *
   * Owned by the same atom set as {@link QadiAtoms.asked}, so the two share one
   * scope and one lifetime. Every instrumented `QadiProvider` over this atom set
   * writes here unless it was handed its own `gates`. Read it with `instances()`
   * and `subscribe()`, or with `useGateInstances()` inside a provider. Empty for
   * the atom set's life when nothing is instrumented.
   */
  readonly gates: GateRegistry;
}

/**
 * The default for {@link QadiAtomsOptions.maxTrackedQuestions}.
 *
 * Generous enough that no application built against pre-eviction `@qadi/react`
 * should notice it, while still being an actual bound: unlike
 * `decisionCacheLayer`'s deliberately unbounded default (`DecisionCache.ts`'s
 * own doc comment — safe because that cache is meant to be scoped to one
 * request), this package's atoms are the long-lived case: a single-page
 * session that asks many distinct (policy, resource) combinations over
 * hours has nothing else bounding `asked()` or the question book's handles,
 * which is exactly the audited leak this default closes.
 */
const DEFAULT_MAX_TRACKED_QUESTIONS = 500;

export interface QadiAtomsOptions {
  /**
   * Called when this client's own answer disagrees with the server's seed.
   *
   * Supplying this replaces the development-mode console warning. It runs in
   * production too, which is the point of exposing it: a server and a client
   * disagreeing about an authorization question is signal worth reporting, and
   * it usually means one of the two is wired differently from the other.
   *
   * Called at most once per question, when this client first answers it. It
   * observes; it cannot change the outcome — the client's answer is already the
   * one in effect by the time this runs ([INV-QD-028](../../../spec/invariants.md)).
   */
  readonly onHydrationMismatch?: HydrationMismatchReporter;
  /**
   * Called once per id when two live guards under this atom set minted the same
   * React `useId` (two hydrated roots do).
   *
   * Supplying this replaces the development-mode console warning, and runs in
   * production too. Both guards stay listed; the second under a disambiguated
   * `id`. The fix at the source is a distinct `identifierPrefix` per root.
   */
  readonly onGateIdCollision?: (id: string) => void;
  /**
   * Called once, with what was thrown, the first time a listener of this atom set's
   * gate registry throws.
   *
   * Every other listener is still told and the guard's registration stands.
   * Supplying this replaces the development-mode console warning, and runs in
   * production too.
   */
  readonly onGateListenerThrew?: (error: unknown) => void;
  /**
   * The most distinct questions this atom set keeps in `asked()` and its own
   * question book at once.
   *
   * Once exceeded, the atom set sweeps itself back to the bound within a few
   * macrotasks, dropping the oldest questions with no reader currently holding
   * them — never one a mounted gate still has open. No provider is needed. Must
   * be a positive integer; defaults to `DEFAULT_MAX_TRACKED_QUESTIONS`.
   */
  readonly maxTrackedQuestions?: number;
}

/**
 * Builds the atom set for one authorization context.
 *
 * Call this once per context, at module scope. An application that serves
 * several tenants in one process calls it once per tenant; the atoms are
 * distinct objects, so their decisions cannot be confused for one another.
 */
export const makeQadiAtoms = (
  layer: QadiLayer,
  options?: QadiAtomsOptions,
): QadiAtoms => {
  const capacity = options?.maxTrackedQuestions ?? DEFAULT_MAX_TRACKED_QUESTIONS;
  // Refused here, before anything is built, so the message names this option rather than the book's parameter.
  if (!isBookCapacity(capacity)) {
    throw new Error(`makeQadiAtoms: maxTrackedQuestions must be a positive integer, got ${capacity}`);
  }
  const runtime = Atom.runtime(layer);
  // Kept alive and equal by structure, and it records every subject written to it and
  // every subject a build reads; a registry given two initial values for it records its
  // subject at the first write, not the first read (`SubjectAtom.ts`, ADR-QD-217).
  const { atom: subject, heldIn } = makeSubjectAtom();
  // Resolved once per atom set and handed to every question, so the
  // development-mode default is decided at construction.
  const report = reporterFor(
    SIGNALS.SeedSuperseded,
    "makeQadiAtoms",
    options?.onHydrationMismatch,
  );
  // Core's options leave a reporter out rather than naming it `undefined` (`exactOptionalPropertyTypes`),
  // and an absent reporter there reports nothing, so a signal that does not speak is left out.
  const onIdCollision = gateIdCollisionReporter(options?.onGateIdCollision);
  const onListenerThrew = reporterFor(SIGNALS.GateListenerThrew, "makeQadiAtoms", options?.onGateListenerThrew);
  const gates = makeGateRegistry({
    ...(onIdCollision === undefined ? {} : { onIdCollision }),
    ...(onListenerThrew === undefined ? {} : { onListenerThrew }),
  });

  // One pending sweep per atom set; the book signals it and the sweep reads the book.
  const scheduler = makeSweepScheduler(() => book.sweep(), sweepForkOf(options));

  // **What this closure owns, and who may reach it.** Everything per-atom-set
  // lives here and nowhere at module scope: the question book (one
  // `SeededQuestion` per question, from `SeededQuestion.ts`, holding its
  // seed slot and the one atom a consumer reads, and the liveness the eviction
  // sweep needs), the grouped-read family, and the `hydrate` capability that
  // closes over the book. Nothing outside `makeQadiAtoms` can reach a seed slot —
  // that is ADR-QD-039's requirement, met by scope rather than by a side table
  // keyed on this object. Anything else that needs to be scoped to one atom set
  // (a gate registry, say) belongs in this closure and on the `QadiAtoms`
  // interface, in the same shape.
  //
  // The book keys **structurally** (a `MutableHashMap`, which compares with
  // `Equal.equals`), so two separately constructed but equal policies share one
  // atom and sharing survives a policy built inline in render. Hoisting is still
  // worth doing, for hashing cost rather than correctness: the hash is cached per
  // object, so a fresh object each render re-walks the whole policy tree.
  // `v4-reactivity-smoke.test.ts` pins this; a bump to reference keying would
  // silently stop inline policies sharing.
  const book = makeQuestionBook<SeededQuestion>({
    signal: scheduler.request,
    capacity,
    build: (question, live) =>
      makeSeededQuestion({
        policy: question.policy,
        resource: question.resource,
        runtime,
        subject,
        heldIn,
        report,
        live,
      }),
  });

  const decision = (policy: Policy, resource?: Resource): Atom.Atom<DecisionResult> =>
    book.open({ policy, resource }).read;

  // Keyed structurally by the record, like every other family here. Its values
  // are weakly held, which only costs a re-derivation: a group is neither tracked
  // nor seeded, and each entry it reads is the book's strongly held atom.
  const decisions = Atom.family((questions: Readonly<Record<string, AskedQuestion>>) =>
    Atom.make((get) => {
      const out: Record<string, DecisionResult> = {};
      for (const [key, question] of Object.entries(questions)) {
        out[key] = get(decision(question.policy, question.resource));
      }
      return out;
    }),
  );

  /**
   * Discards every decision, and every cached answer behind one.
   *
   * **The cache is cleared first, and that ordering is the whole fix.**
   * `Reactivity.invalidate` makes the mounted atoms recompute immediately, and a
   * `DecisionCache` still holding the previous answer serves it straight back —
   * so the ports are never re-asked, the verdict cannot change, and the button
   * that exists to notice a revoked grant is the one thing guaranteed not to.
   *
   * It was silent, which is what made it dangerous. Nothing failed and nothing
   * logged; the atoms really were discarded and really were recomputed, and the
   * recomputation was answered from memory. An application without a cache in
   * its layer worked, so every test of this passed
   * ([BEH-QD-070](../../../spec/behaviors/09-react.md)) until one was written
   * with a cache in it.
   *
   * `serviceOption`, because `DecisionCache` is optional — an atom set without
   * one must not fail here, and most do not have one.
   */
  const invalidate = runtime.fn<void>()(() => invalidateKeys([DECISIONS_KEY]));

  const atoms: QadiAtoms = {
    runtime,
    subject,
    decision,
    decisions,
    invalidate,
    // A fresh array of the questions, so a reader cannot mutate the atom set's own
    // record of what it has been asked (or reach a question's liveness count,
    // which is not part of the public `AskedQuestion` shape).
    asked: book.asked,
    gates,
    // The one place a seed atom is looked up, and it never leaves this closure:
    // `hydrateWith` is handed the lookup, not the atoms, and it alone uses it.
    hydrate: (dehydrated, hydrateSubject, hydrateOptions) =>
      hydrateWith(
        (question) => book.open(question).seed,
        dehydrated,
        hydrateSubject,
        hydrateOptions,
      ),
  };

  return atoms;
};
