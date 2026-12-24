/**
 * One question's seed, the atom that computes its decision, and the atom a consumer reads.
 *
 * The seed-to-evaluation link lives here whole (ADR-QD-155): the slot a question
 * keeps its server seeds in and the grant a registry holds to one (ADR-QD-149),
 * the computing atom that carries a seed's evaluation id into the client's own
 * evaluation (BEH-QD-186), and the derivation that gives the client's answer
 * precedence over the seed ([INV-QD-028](../../../spec/invariants.md)).
 * `HydrationEngine.ts` is the payload codec that fills the slot; `QadiAtoms.ts`
 * opens one question per book entry and hands it the runtime, the subject atom
 * and the book's `live`.
 *
 * Private, and out of the barrel on purpose (AGENTS.md §9, ADR-QD-099), for
 * [ADR-QD-039](../../../spec/decisions/039-a-seed-is-not-an-authority.md)'s
 * reason: a consumer that could reach a seed slot could write an authorization
 * decision straight into the registry, bypassing the subject check and the
 * evaluator. A seed is read only by its own subject: `read` spends it when its
 * registry's subject is another, or leaves, and never reads it again
 * (`SeedStanding.ts`, ADR-QD-217); the registry's record of the subjects it has
 * held spends it too, whether or not this question was read when the subject
 * changed. This file imports nothing from `HydrationEngine.ts`, `QadiAtoms.ts` or
 * `QadiProvider.tsx`, so no cycle (counting `import type` edges, ADR-QD-037)
 * can form through it.
 *
 * No `"use client"`: this must also run under a server render.
 */
import type {
  AuthSubject,
  ClientDecision,
  Decision,
  EvaluationError,
  Policy,
  Resource,
  SeededDecision,
  StandingEvaluationServices,
} from "@qadi/core";
import { CurrentSubject, GatePolicy, evaluate, gateKeyOf, isAllowed, permits } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { HydrationMismatchReporter } from "./HydrationEvent.ts";
import { RecheckEvent, emitRecheck } from "./HydrationEvent.ts";
import { noteAnswered } from "./HydrationRepeats.ts";
import type { SeedStanding, SubjectsHeld } from "./SeedStanding.ts";
import { stepSeedIn } from "./SeedStanding.ts";
import type { AskedQuestion } from "./QuestionBook.ts";

/**
 * Whether the two answers disagree.
 *
 * The **verdict** only. Two allows differing in `visibleFields` or obligations
 * are not a mismatch: what a developer sees, and what this exists to explain,
 * is a control appearing and then disappearing. Field-set differences would
 * report every projection difference as a wiring problem.
 */
const isMismatch = (seeded: SeededDecision, decided: Decision): boolean =>
  permits(seeded) !== isAllowed(decided);

/**
 * Where one question keeps the seeds it was handed, and how it gives one to a registry.
 *
 * Closure-private to an atom set. `hold` keeps the decision in the question and
 * returns the `initialValues` pair that gives a registry a grant to it: the
 * decision itself never enters a registry, so a registry that was not given the
 * grant cannot read it (ADR-QD-149).
 * What the pair's atom and value are is the slot's own business.
 */
export interface SeedSlot {
  readonly hold: (decision: SeededDecision) => readonly [Atom.Atom<unknown>, unknown];
}

/**
 * Finds the slot standing behind one question, as the book keys it. Closure-private to an atom set.
 *
 * It takes the question a hydration plan names, so the planner never holds a seed itself.
 */
export type HydrationSeedLookup = (question: AskedQuestion) => SeedSlot;

/**
 * What a registry holds in place of a seed.
 *
 * Opaque, and a class so that `instanceof` tells one from the `undefined` an
 * unseeded registry holds. The question keeps the decision it stands for.
 */
class SeedGrant {
  readonly kind = "SeedGrant";
}

/**
 * What one registry has done with one question's seed, kept **per registry**.
 *
 * Two providers over the same atom set — two tabs, or a server render followed
 * by the client's own registry — each get their own first answer, and each must
 * report its own first disagreement and spend its own seed. One state shared
 * across every registry that ever reads this atom would let only the first
 * registry's first answer be announced or counted, and would let one registry's
 * spent seed hide another's. Held in a `WeakMap<AtomRegistry, …>` rather than a
 * bare closure variable, scoped to one question because nothing outside it needs
 * the map.
 */
interface SeedState {
  /**
   * Where the seed stands in this registry. The re-check is announced once per
   * question **per registry**, on the step that spends the seed by this
   * client's own first answer — absorbing StrictMode's double render, which a
   * value comparison would report twice.
   */
  standing: SeedStanding;
}

/** The reactivity key every decision atom is registered under. */
export const DECISIONS_KEY = "qadi/decisions";

/**
 * The reactivity key one question's decision atom is also registered under, or `undefined` for a question that has no gate key.
 *
 * Invalidating it re-asks that question alone, where {@link DECISIONS_KEY} re-asks every question of the atom set. It is built
 * from `gateKeyOf` so a holder of a gate's key (the sandbox's holds) can name the question it means.
 */
export const questionReactivityKey = (policy: Policy, resource: Resource | undefined): string | undefined => {
  const key = gateKeyOf(GatePolicy.Body({ policy }), resource);
  return Option.isSome(key) ? `${DECISIONS_KEY}/${key.value}` : undefined;
};

/** A question's seed slot, and the atom a consumer reads the decision through. */
export interface SeededQuestion {
  /** Where `hydrate` keeps a server decision. Never reachable from outside. */
  readonly seed: SeedSlot;
  /** The decision atom: the client's answer, or the seed until it has one. */
  readonly read: Atom.Atom<AsyncResult.AsyncResult<ClientDecision, EvaluationError>>;
}

/**
 * Builds one question's seed slot, the atom that computes its decision, and the
 * atom that reads through both.
 *
 * A decision and the seed that covers its first frames are **separate atoms**,
 * and that separation is the whole of INV-QD-028. A seed written directly into
 * the decision atom is *preserved over the value that atom computes*:
 * `AtomRegistry` sets `preserveInitialValueOnBuild` for a seeded node and, when
 * the build finishes with the node still awaiting a value, keeps the seed and
 * throws the computed value away. An effect that settles asynchronously escapes
 * that, because it publishes through `setSelf` on a later turn — but one that
 * settles **synchronously** returns its value straight out of the read, and the
 * seed wins permanently. Every policy that needs no resolver settles
 * synchronously, so that was the common case, and it left a subject holding a
 * server-issued allow they no longer qualified for. Keeping the two apart makes
 * the precedence explicit and one-directional instead of a consequence of when
 * an effect happens to settle.
 *
 * The seeds live in the question, not in a registry. A registry removes a node
 * nothing holds one macrotask after it is created, so a seed written into one
 * was lost to a gate that mounted later, hid and showed, or remounted. The
 * question keeps each decision under an opaque {@link SeedGrant}; a registry
 * holds only the grant, in one node that stays alive, and reads a seed only
 * through a grant node that is already there, never creating one, never
 * after its own client has answered, and never once its subject has been
 * another or has left. So a registry that was not seeded reads
 * none, an unseeded question leaves no node, and the seed is forgotten with the
 * question's handle (ADR-QD-149).
 *
 * Exactly one `Atom.readable` per question, as before: the grant atom is
 * never read through a registry's `get`, so it adds no dependency, no
 * notification and no batching, and with them no change to the render sequences
 * `QadiProvider.test.tsx` pins. The reader also reads the subject atom itself,
 * so a subject change rebuilds it twice, once through the computing atom and
 * once directly, with no change to those sequences.
 *
 * The reader follows the question book's liveness rule, stated once at
 * `BookOptions.build` in `QuestionBook.ts`.
 */
export const makeSeededQuestion = (input: {
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  /** The runtime the computation evaluates in. */
  readonly runtime: Atom.AtomRuntime<StandingEvaluationServices>;
  /** The atom set's own subject atom, the kept-alive one every question reads. */
  readonly subject: Atom.Atom<AuthSubject | undefined>;
  /**
   * What a registry has held through the atom set's subject atom (`SubjectAtom.ts`),
   * read so a change made while nothing read this question still spends its seed.
   */
  readonly heldIn: (registry: AtomRegistry.AtomRegistry) => SubjectsHeld;
  readonly report: HydrationMismatchReporter | undefined;
  /** The question book's liveness count for this question (`BookOptions.build`). */
  readonly live: () => () => void;
}): SeededQuestion => {
  const { policy, resource, runtime, subject, heldIn, report, live } = input;
  // Kept alive, so a registry given the grant keeps it however long no gate reads it.
  const grantAtom = Atom.make<SeedGrant | undefined>(undefined).pipe(Atom.keepAlive);
  const seeds = new WeakMap<SeedGrant, SeededDecision>();
  // `getNodes`, never `get`: a read that created the node would leave one for every
  // question asked, seeded or not. No node means this registry was not given a seed.
  const seededIn = (registry: AtomRegistry.AtomRegistry): SeededDecision | undefined => {
    const node = registry.getNodes().get(grantAtom);
    if (node === undefined) return undefined;
    const held = node.valueOption();
    return Option.isSome(held) && held.value instanceof SeedGrant ? seeds.get(held.value) : undefined;
  };
  const computed = runtime
    .atom((get): Effect.Effect<Decision, EvaluationError, StandingEvaluationServices> => {
      const current = get(subject);
      // No subject yet is not a denial — it is an unanswerable question. An
      // effect that never settles leaves the atom `Initial`, which is exactly
      // "still loading". Returning a Deny here would render every guarded
      // control as forbidden for the first frame after a page load.
      if (current === undefined) return Effect.never;
      // A re-check continues the server's evaluation rather than starting an
      // unrelated one, so it carries that evaluation's id. Without this the
      // two halves of a hydrated decision cannot be joined by anything: the
      // payload carries an id, the client minted a fresh one, and nothing
      // related them (BEH-QD-186).
      //
      // Read from the registry's grant without subscribing, so a seed given
      // later cannot re-run a computation whose answer it does not change. The
      // id is correlation metadata, not an input to the decision.
      const seeded = seededIn(get.registry);
      return evaluate(policy, {
        ...(resource === undefined ? {} : { resource }),
        ...(seeded === undefined ? {} : { evaluationId: seeded.evaluationId }),
      }).pipe(Effect.provideService(CurrentSubject, current));
    })
    .pipe(
      runtime.factory.withReactivity(
        ((own) => (own === undefined ? [DECISIONS_KEY] : [DECISIONS_KEY, own]))(questionReactivityKey(policy, resource)),
      ),
    );

  const seedState = new WeakMap<AtomRegistry.AtomRegistry, SeedState>();
  const seedStateFor = (registry: AtomRegistry.AtomRegistry): SeedState => {
    const existing = seedState.get(registry);
    if (existing !== undefined) return existing;
    const created: SeedState = { standing: "Unclaimed" };
    seedState.set(registry, created);
    return created;
  };

  const read = Atom.readable((get): AsyncResult.AsyncResult<ClientDecision, EvaluationError> => {
    get.addFinalizer(live());

    // Subscribed, so a subject change rebuilds this reader even while the
    // computation stays `Initial` (an equal `Initial` notifies nobody).
    const current = get(subject);
    // After the subject and before the answer: a change seen at this build spends first.
    const held = heldIn(get.registry);
    const state = seedStateFor(get.registry);
    const result = get(computed);
    // `Initial` is the only state in which this client has never answered for
    // itself. The moment it has — allow, deny or failure — that answer is
    // authoritative and the seed is spent. That includes while a *later*
    // re-check is in flight: a re-checking result already carries its own
    // previous decision, and falling back to the seed there would resurrect
    // something older still.
    const answered = !AsyncResult.isInitial(result);
    // The lookup registers no dependency, so an atom set without a reporter
    // still "reads exactly the atoms it read before — no reporter, no added
    // dependency, no change".
    const seeded = seededIn(get.registry);
    const step = stepSeedIn(held, state.standing, {
      subjectId: current?.id,
      seededFor: seeded?.subjectId,
      answered,
    });
    state.standing = step.next;
    // Counting must happen whether or not a reporter is wired.
    const announced = step.announce ? seeded : undefined;
    if (announced !== undefined) {
      // From here a hydration of the same payload is a new one, and counts.
      noteAnswered(announced);
      // A failure is not a disagreement. The client could not answer, so
      // there is nothing for the server's answer to disagree with, and
      // reporting one would be INV-QD-006 in reverse. It is still a
      // re-check: the question was seeded and has now been asked again.
      const mismatch =
        AsyncResult.isSuccess(result) && isMismatch(announced, result.value)
          ? { policy, resource, seeded: announced, decided: result.value }
          : undefined;
      emitRecheck(RecheckEvent.Rechecked({ mismatch }), { mismatch: report });
    }
    // Served only while the seed is not spent: never after this registry's
    // client has answered (even when a later `Initial`, the subject cleared,
    // asks again), nor after its subject was another or left (BEH-QD-151,
    // BEH-QD-845).
    return step.next !== "Spent" && seeded !== undefined ? AsyncResult.success(seeded) : result;
  });

  const seed: SeedSlot = {
    hold: (decision) => {
      const grant = new SeedGrant();
      seeds.set(grant, decision);
      return [grantAtom, grant];
    },
  };

  return { seed, read };
};

/**
 * Opens the decision of a question for a named subject, outside the registry's subject.
 *
 * What a suspending reader reads while a subject change is pending. The computing
 * atom answers for the subject the registry holds, which a changed `subject` prop
 * reaches only in the provider's commit effect, and React runs that effect neither
 * for a transition whose revealed boundary suspends nor for a tree whose suspended
 * boundary sits above the provider. A reader waiting for it would hold a render
 * nothing else releases; an evaluation for the asked subject settles on its own.
 *
 * Keyed structurally, so React's retry after a suspension reads the atom whose
 * promise it was given. Each keyed atom carries the decision key's reactivity and
 * no seed: a seed's evaluation id belongs to the registry's subject (ADR-QD-217).
 * Weakly held and not tracked by the question book, so an entry lives while a
 * reader or a registry node holds it (ADR-QD-218). No subject is the one exception
 * to the keying: every question reads the same never-settling atom, which nothing
 * releases, so it must not be one per question. One family per runtime, held by
 * the provider; this file is budgeted at exactly two counted decision reads, and
 * nothing here reads the waiting flag or a result's tag.
 */
export const makeSubjectDecisions = (
  runtime: Atom.AtomRuntime<StandingEvaluationServices>,
): ((
  question: AskedQuestion,
  subject: AuthSubject | undefined,
) => Atom.Atom<AsyncResult.AsyncResult<ClientDecision, EvaluationError>>) => {
  const family = Atom.family(
    (key: {
      readonly policy: Policy;
      readonly resource: Resource | undefined;
      readonly subject: AuthSubject;
    }) =>
      runtime
        .atom(
          (): Effect.Effect<Decision, EvaluationError, StandingEvaluationServices> =>
            evaluate(key.policy, key.resource === undefined ? {} : { resource: key.resource }).pipe(
              Effect.provideService(CurrentSubject, key.subject),
            ),
        )
        .pipe(runtime.factory.withReactivity([DECISIONS_KEY])),
  );
  // One for every question: a question with no subject never answers, and a read that
  // never settles is never released, so one per question would hold a node and a key
  // for every distinct question asked after a sign-out.
  const noSubject = runtime.atom((): Effect.Effect<never> => Effect.never);
  return (question, subject) =>
    subject === undefined
      ? noSubject
      : family({ policy: question.policy, resource: question.resource, subject });
};
