/**
 * The query a decision is: `QadiDecision`, one entry per question asked of the session's subject.
 *
 * An entry is keyed by the subject's key, a policy reference and an optional resource, never by a
 * policy tree (ADR-QD-231), so two components asking the same question share one entry and one
 * fetch. Its success is core's wire seed, so every entry dehydrates; the layer that answers it is
 * `decisionLayer` (BEH-QD-891).
 *
 * No `"use client"`: a server render reads it too.
 */
import * as Cause from "effect/Cause";
import type * as Duration from "effect/Duration";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import { Query } from "effect/ui";
import { ClientDecisionWire, DecisionUnavailable, PolicyRefWire, ResourceWire, SubjectKey } from "@qadi/core";
import type { SeededDecision } from "@qadi/core";

/** The arguments of {@link QadiDecision}: who is asked about, which policy, and an optional resource. */
const decisionArgs = {
  subject: SubjectKey,
  policy: PolicyRefWire,
  resource: Schema.optionalKey(ResourceWire),
};

/** What a decision entry is asked with. */
export type DecisionArgs = Schema.Struct<typeof decisionArgs>["Type"];

/**
 * The schema of {@link DecisionArgs}, which `readPageState` decodes an entry's args key with.
 *
 * Exported for that reader and kept out of the barrel.
 */
export const DecisionArgsSchema = Schema.Struct(decisionArgs);

/** What the fetcher produced: a decision or a failure, never a result still being fetched. */
type Settled = AsyncResult.Success<SeededDecision, DecisionUnavailable> | AsyncResult.Failure<SeededDecision, DecisionUnavailable>;

/** How long after a failed evaluation the entry is asked again; an unknown policy is never asked again. */
const afterUnavailable: (reason: DecisionUnavailable["reason"]) => Duration.Input | undefined = Match.type<
  DecisionUnavailable["reason"]
>().pipe(
  Match.when("Evaluation", (): Duration.Input | undefined => "5 seconds"),
  Match.when("UnknownPolicy", (): Duration.Input | undefined => undefined),
  Match.exhaustive,
);

/**
 * When a settled entry is fetched again.
 *
 * A decision is asked again after 5 minutes and a failed evaluation after 5 seconds. An unknown
 * policy is never asked again, because catalog drift heals only on a reload and a poll of it is a
 * retry storm. Any other failure (a defect) is not polled either: nothing here can tell it heals.
 * Reads the result by its tag and never a field of a decision that is being re-checked, so no
 * stale answer escapes through it.
 *
 * Exported for its tests and kept out of the barrel.
 */
export const decisionRefetchInterval: (result: Settled) => Duration.Input | undefined = Match.type<Settled>().pipe(
  Match.tagsExhaustive({
    Success: (): Duration.Input | undefined => "5 minutes",
    Failure: (failure): Duration.Input | undefined =>
      Option.match(Cause.findErrorOption(failure.cause), {
        onNone: () => undefined,
        onSome: (error) => afterUnavailable(error.reason),
      }),
  }),
);

/**
 * The decision query: a wire seed for one subject key, policy reference and optional resource.
 *
 * Fresh for 5 minutes and kept 1 minute after its last reader leaves. Nothing in its arguments,
 * success or error is secret, so every entry may leave the server. The query sets only the options
 * below: no `effect/ui` host provides `Reactivity`, so a re-check is asked for by the binding's own
 * readers (BEH-QD-891).
 */
export class QadiDecision extends Query.Service<QadiDecision>()("qadi/Decision", {
  args: decisionArgs,
  success: ClientDecisionWire,
  error: DecisionUnavailable,
  staleTime: "5 minutes",
  idleTimeToLive: "1 minute",
  refetchInterval: decisionRefetchInterval,
}) {}
