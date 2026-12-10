/**
 * How a suspending read answers while a sandbox override is set (ADR-QD-248).
 *
 * `useDecisionSuspense` suspends through the library's `useAtomSuspense`, which reads the context's registry, and while an
 * override is set the answer lives in the override's own. So the override's outcome, the one read of a result, decides here:
 * a verdict is handed back, a failure is thrown as the host's would be, and a question still being answered suspends until it
 * is, or until the override ends, because a render suspended on a registry that is then disposed would never wake.
 *
 * Package-private and out of the barrel.
 */
import type { ClientDecision, DecisionOutcome, Policy, Resource } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { SandboxOverride } from "./SandboxSeam.ts";

/** A promise that settles once the override has answered `policy` and `resource`, or has ended. */
const whenAnswered = (over: SandboxOverride, policy: Policy, resource: Resource | undefined): Promise<unknown> =>
  Effect.runPromise(
    Effect.raceFirst(
      AtomRegistry.getResult(over.registry, over.atoms.decision(policy, resource), { suspendOnWaiting: true }).pipe(Effect.ignore),
      Deferred.await(over.ended),
    ),
  );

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
