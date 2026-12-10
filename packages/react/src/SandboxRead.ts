/**
 * How a suspending read answers while a sandbox override is set (ADR-QD-248).
 *
 * `useDecisionSuspense` suspends through the library's `useAtomSuspense`, which reads the context's registry, and while an
 * override is set the answer lives in the override's own. So the override's outcome, the one read of a result, decides here:
 * a verdict is handed back, a failure is thrown as the host's would be, and a question still being answered suspends until it
 * is, or until the override ends, because a render suspended on a registry that is then disposed would never wake. The promise
 * it suspends on is the question's own, kept until it settles, so a retried render does not start another.
 *
 * Package-private and out of the barrel.
 */
import type { ClientDecision, DecisionOutcome, Policy, Resource } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { SandboxOverride } from "./SandboxSeam.ts";

/** The promise each question of each override is suspended on, so a retried render waits on the one it first threw. */
const suspended = new WeakMap<AtomRegistry.AtomRegistry, WeakMap<Atom.Atom<unknown>, Promise<unknown>>>();

/**
 * A promise that settles once the override has answered `policy` and `resource`, or has ended.
 *
 * Cached per registry and atom until it settles, and the atom is held mounted for a second after it answers, as
 * `@effect/atom-react`'s own suspending read does: a suspended render holds no subscription, and an atom nothing reads is
 * dropped a tick after its last reader goes, so a retry that found it gone would ask the question again and, with an
 * answer that takes time, suspend again for ever (WR-C-02).
 */
const whenAnswered = (over: SandboxOverride, policy: Policy, resource: Resource | undefined): Promise<unknown> => {
  const atom = over.atoms.decision(policy, resource);
  const byAtom = suspended.get(over.registry) ?? new WeakMap<Atom.Atom<unknown>, Promise<unknown>>();
  suspended.set(over.registry, byAtom);
  const waiting = byAtom.get(atom);
  if (waiting !== undefined) return waiting;
  const release = over.registry.mount(atom);
  const run = { settled: false };
  const settled = Effect.raceFirst(
    AtomRegistry.getResult(over.registry, atom, { suspendOnWaiting: true }).pipe(Effect.ignore),
    Deferred.await(over.ended),
  ).pipe(
    Effect.tap(() =>
      Effect.sync(() => {
        run.settled = true;
        byAtom.delete(atom);
        Effect.runFork(Effect.sleep("1 second").pipe(Effect.andThen(Effect.sync(release))));
      }),
    ),
  );
  const promise = Effect.runPromise(settled);
  // An answer already in hand settles the run before `runPromise` returns, and its own cleanup has run: caching the promise then
  // would hand a later re-check an answered one, which React would render against at once, for ever.
  if (!run.settled) byAtom.set(atom, promise);
  return promise;
};

/**
 * The override's decision for the question, or a throw React reads: a promise while it is being answered, the failure's
 * squashed cause when it could not be.
 */
export const sandboxedDecision = (
  over: SandboxOverride,
  policy: Policy,
  resource: Resource | undefined,
  outcome: DecisionOutcome,
): ClientDecision =>
  Match.value(outcome).pipe(
    Match.tagsExhaustive({
      Allowed: ({ decision }): ClientDecision => decision,
      Denied: ({ decision }): ClientDecision => decision,
      Failed: ({ cause }): ClientDecision => {
        throw Cause.squash(cause);
      },
      Pending: (): ClientDecision => {
        throw whenAnswered(over, policy, resource);
      },
      Rechecking: (): ClientDecision => {
        throw whenAnswered(over, policy, resource);
      },
    }),
  );
