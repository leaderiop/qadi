/**
 * The one read of a decision result: a {@link DecisionResult} becomes one of
 * five {@link DecisionOutcome}s, and nothing else in this package reads its
 * `AsyncResult` state.
 *
 * Four rules are written here, once, and every surface (`Can`, `Cannot`,
 * `useCan`, `useProjected`, the gate registry, and the public
 * {@link currentDecision}) is a projection of what they produce:
 *
 * - **A decision being re-checked is not a decision**
 *   ([ADR-QD-017](../../../spec/decisions/017-stale-decisions-are-not-decisions.md)).
 *   A `waiting` result reads `Rechecking`, whatever it held before, and
 *   `Rechecking` has no field to hold it in.
 * - **A failure is not a denial** (INV-QD-006). An evaluation that could not
 *   finish reads `Failed`, carrying its `Cause`, never `Denied`.
 * - **A seeded decision is a decision** (BEH-QD-149). A server seed reads
 *   `Allowed`/`Denied` like this client's own answer; which one it is stays a
 *   property of the decision inside, answered by `isSeeded`.
 * - **A result is marked as a re-check while a subject change is pending**
 *   ([ADR-QD-218](../../../spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md)).
 *   Until the registry holds the subject the provider was asked for, a settled
 *   result is the previous subject's answer, so {@link awaitingSubject} marks it
 *   and {@link outcomeOf} reads it `Rechecking`.
 *
 * `waiting` is not the only place a stale answer hides. An `AsyncResult.Failure`
 * keeps the last success as `previousSuccess`, and `AsyncResult.value`,
 * `getOrElse` and `getOrThrow` return it — after a re-check of an allow fails,
 * those accessors still say "allowed". This module never reads it, and `Failed`
 * carries only the cause, so no outcome can leak it.
 *
 * One read is delegated rather than written here: `useDecisionSuspense` suspends
 * through `@effect/atom-react`'s `useAtomSuspense(atom, { suspendOnWaiting: true })`,
 * whose suspend / throw / return partition is exactly `{Pending, Rechecking}` /
 * `{Failed}` / `{Allowed, Denied}`. Reimplementing it over {@link outcomeOf} would
 * need either a derived atom per question or a hand-rolled suspense promise, and
 * the second is where COMPAT-01's race came from (CCR-QD-150).
 *
 * A leaf: it imports nothing local but `SeededDecision.ts`, so nothing here
 * closes an import cycle through `QadiAtoms.ts` (ADR-QD-037). No `"use client"`:
 * a server render reads it too.
 */
import type { Allow, AuthSubject, Deny, EvaluationError } from "@qadi/core";
import { subjectEquivalence } from "@qadi/core";
import type * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Equivalence from "effect/Equivalence";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { ClientDecision, SeededAllow, SeededDeny } from "./SeededDecision.ts";

/**
 * The observable state of one decision, as a decision atom holds it.
 *
 * `Initial` means the decision is not known yet — distinct from a `Deny`, and
 * distinct again from a `Failure`, which means the question could not be
 * answered at all. Collapsing those three into a boolean is what makes an
 * attribute-store outage look like a permissions problem.
 *
 * A success holds a {@link ClientDecision}: this client's own evaluation, or —
 * for the first frames of a server-rendered page — the server's seed, which is a
 * projection and not an evaluation. Read it with {@link outcomeOf}.
 */
export type DecisionResult = AsyncResult.AsyncResult<ClientDecision, EvaluationError>;

/**
 * What a decision result means, in five cases, of which only `Allowed` grants.
 *
 * `Pending` has never had an answer; `Rechecking` had one and no longer trusts
 * it. They are separate because the gate registry reports them separately
 * (ADR-QD-053), and neither carries the answer it may have held. `Failed`
 * carries the evaluation's `Cause`, for logging or `Cause.squash`, and nothing
 * else. Closed: a sixth case is a compile error in every `$match` and
 * `Match.tagsExhaustive` over it, and `DecisionOutcome.tst.ts` pins its tags to
 * core's `GateState` both ways.
 */
export type DecisionOutcome = Data.TaggedEnum<{
  Pending: {};
  Rechecking: {};
  Allowed: { readonly decision: Allow | SeededAllow };
  Denied: { readonly decision: Deny | SeededDeny };
  Failed: { readonly cause: Cause.Cause<EvaluationError> };
}>;

/** Constructors, guards and `$match` for {@link DecisionOutcome}. */
export const DecisionOutcome = Data.taggedEnum<DecisionOutcome>();

/** Shared, so the two common non-answers allocate nothing per render. */
const PENDING: DecisionOutcome = DecisionOutcome.Pending();
const RECHECKING: DecisionOutcome = DecisionOutcome.Rechecking();

/** The verdict of every client decision, exhaustively: a fifth tag is a compile error. */
const verdict: (decision: ClientDecision) => DecisionOutcome = Match.type<ClientDecision>().pipe(
  Match.tagsExhaustive({
    Allow: (decision) => DecisionOutcome.Allowed({ decision }),
    SeededAllow: (decision) => DecisionOutcome.Allowed({ decision }),
    Deny: (decision) => DecisionOutcome.Denied({ decision }),
    SeededDeny: (decision) => DecisionOutcome.Denied({ decision }),
  }),
);

/**
 * A result that is not waiting, by its tag.
 *
 * `Initial` is answered by {@link outcomeOf} before this runs; its arm is here
 * because exhaustiveness is checked over the whole union, not because it is
 * reached. `Failure` reads its `cause` and never its `previousSuccess`.
 */
const settled: (result: DecisionResult) => DecisionOutcome = Match.type<DecisionResult>().pipe(
  Match.tagsExhaustive({
    Initial: () => PENDING,
    Failure: (failure) => DecisionOutcome.Failed({ cause: failure.cause }),
    Success: (success) => verdict(success.value),
  }),
);

/**
 * What a decision result means: `Pending`, `Rechecking`, `Allowed`, `Denied`
 * or `Failed`.
 *
 * The order is the substance. `Initial` first, so a first ask — which a
 * decision atom reports as `Initial` with `waiting: true` — reads `Pending`,
 * not `Rechecking`. `waiting` before anything else that remains, so a success
 * *or a failure* being re-checked reads `Rechecking` rather than its previous
 * state (ADR-QD-017). This is the only read of the waiting flag in
 * `@qadi/react`, and {@link awaitingSubject}, beside it, is the only place that
 * sets it; `DECISION_READ_BUDGET` (`scripts/check-house-style.mjs`) keeps both so.
 */
export const outcomeOf = (result: DecisionResult): DecisionOutcome =>
  AsyncResult.isInitial(result) ? PENDING : result.waiting ? RECHECKING : settled(result);

/** Equality of two subjects as `SubjectAtom.ts` holds them: structural, and `undefined` equals only itself. */
const sameSubject = Equivalence.mapInput(
  Option.makeEquivalence(subjectEquivalence),
  Option.fromUndefinedOr<AuthSubject | undefined>,
);

/**
 * Whether the subject the provider was asked for is not yet the one the registry holds.
 *
 * Structural equality, not identity and not the id alone: a rebuilt subject equal by
 * structure is not pending, and a same-id subject whose roles or attributes changed is.
 * `undefined` equals only `undefined`.
 *
 * The provider writes the subject from an effect and never from render (ticket 34), so
 * for one render the registry still holds the previous subject while its children read
 * decisions computed for it. ADR-QD-218 reads that window as a re-check.
 */
export const subjectPending = (
  asked: AuthSubject | undefined,
  held: AuthSubject | undefined,
): boolean => !sameSubject(asked, held);

/**
 * The result, marked as a re-check while a subject change is `pending`.
 *
 * While the registry still holds the previous subject, a settled result is that
 * subject's answer, so it is marked as a re-check and {@link outcomeOf} reads it
 * `Rechecking`. `Pending` stays `Pending`, because the `Initial` branch of
 * {@link outcomeOf} comes first. An unpending result comes back as the same object.
 */
export const awaitingSubject = (result: DecisionResult, pending: boolean): DecisionResult =>
  pending ? AsyncResult.waiting(result) : result;

/**
 * The decision, or `undefined` when there is not a current one.
 *
 * A projection of {@link outcomeOf} for a caller that wants a settled decision
 * or nothing: `Allowed` and `Denied` give their decision; `Pending`,
 * `Rechecking` and `Failed` all give `undefined`. A result that is `waiting`
 * carries the *previous* decision while a new one is computed — for most data
 * a feature, for authorization an over-permission, however brief — and a
 * failure carries the last success as `previousSuccess`; neither reaches here.
 * Use {@link outcomeOf} when "not yet" and "could not" must render differently.
 */
export const currentDecision = (result: DecisionResult): ClientDecision | undefined =>
  DecisionOutcome.$match(outcomeOf(result), {
    Pending: () => undefined,
    Rechecking: () => undefined,
    Failed: () => undefined,
    Allowed: ({ decision }) => decision,
    Denied: ({ decision }) => decision,
  });
