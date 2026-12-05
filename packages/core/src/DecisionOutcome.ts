/**
 * The one read of a decision result: a {@link DecisionResult} becomes one of
 * five {@link DecisionOutcome}s, and no binding reads its `AsyncResult` state
 * any other way.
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
 *   `Allowed`/`Denied` like a client's own answer; which one it is stays a
 *   property of the decision inside, answered by `isSeeded`.
 * - **A waiting seed is a decision only for its own subject** (INV-QD-463). A
 *   seed that is `waiting` reads as its verdict when the caller names the
 *   {@link SubjectKey} it was decided for, and `Pending` otherwise.
 *
 * `waiting` is not the only place a stale answer hides. An `AsyncResult.Failure`
 * keeps the last success as `previousSuccess`, and `AsyncResult.value`,
 * `getOrElse` and `getOrThrow` return it — after a re-check of an allow fails,
 * those accessors still say "allowed". This module never reads it, and `Failed`
 * carries only the cause, so no outcome can leak it.
 *
 * The readers live in `@qadi/core` so every binding reads one copy and the
 * error a binding carries is its own: {@link DecisionOutcome} and
 * {@link DecisionResult} are generic in it, defaulting to `EvaluationError`
 * ([ADR-QD-228](../../../spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md),
 * which moved them here from `@qadi/react`; ADR-QD-093 made the read one).
 *
 * A near leaf: it imports only the seed names and the error type, so nothing
 * here closes an import cycle through it (ADR-QD-037). No `"use client"`: a
 * server render reads it too.
 */
import type * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { Allow, Deny } from "./Decision.ts";
import type { EvaluationError } from "./Errors.ts";
import type { ClientDecision, SeededAllow, SeededDeny } from "./SeededDecision.ts";
import type { SubjectKey } from "./SubjectKey.ts";

/**
 * The observable state of one decision, as a decision atom holds it.
 *
 * `Initial` means the decision is not known yet — distinct from a `Deny`, and
 * distinct again from a `Failure`, which means the question could not be
 * answered at all. Collapsing those three into a boolean is what makes an
 * attribute-store outage look like a permissions problem.
 *
 * A success holds a {@link ClientDecision}: a client's own evaluation, or —
 * for the first frames of a server-rendered page — the server's seed, which is a
 * projection and not an evaluation. Read it with {@link outcomeOf}.
 */
export type DecisionResult<E = EvaluationError> = AsyncResult.AsyncResult<ClientDecision, E>;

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
export type DecisionOutcome<E = EvaluationError> = Data.TaggedEnum<{
  Pending: {};
  Rechecking: {};
  Allowed: { readonly decision: Allow | SeededAllow };
  Denied: { readonly decision: Deny | SeededDeny };
  Failed: { readonly cause: Cause.Cause<E> };
}>;

/** Generic-in-the-error definition of {@link DecisionOutcome}, which `Data.taggedEnum` instantiates. */
export interface DecisionOutcomeDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: DecisionOutcome<this["A"]>;
}

/** Constructors, guards and `$match` for {@link DecisionOutcome}. */
export const DecisionOutcome = Data.taggedEnum<DecisionOutcomeDefinition>();

/** Shared, so the two common non-answers allocate nothing per render; neither carries an error. */
const PENDING: DecisionOutcome<never> = DecisionOutcome.Pending();
const RECHECKING: DecisionOutcome<never> = DecisionOutcome.Rechecking();

/** The verdict of every client decision, exhaustively: a fifth tag is a compile error. */
const verdict: (decision: ClientDecision) => DecisionOutcome<never> = Match.type<ClientDecision>().pipe(
  Match.tagsExhaustive({
    Allow: (decision) => DecisionOutcome.Allowed({ decision }),
    SeededAllow: (decision) => DecisionOutcome.Allowed({ decision }),
    Deny: (decision) => DecisionOutcome.Denied({ decision }),
    SeededDeny: (decision) => DecisionOutcome.Denied({ decision }),
  }),
);

/** Whether a seed was decided for the subject the caller is asking about: both keys present and equal. */
const covers = (seed: SubjectKey | undefined, current: SubjectKey | undefined): boolean =>
  seed !== undefined && current !== undefined && seed === current;

/**
 * What a waiting success holds, by its decision's tag.
 *
 * An evaluated decision being re-checked is `Rechecking` (ADR-QD-017). A seed
 * was never this client's evaluation, so while it waits it reads as its verdict
 * only for the key it carries and `Pending` for anything else, a keyless seed
 * included (INV-QD-463). Hoisted: it dispatches on the decision's tag once per
 * read and closes over nothing.
 */
const waitingVerdict: (
  decision: ClientDecision,
) => (current: SubjectKey | undefined) => DecisionOutcome<never> = Match.type<ClientDecision>().pipe(
  Match.tagsExhaustive({
    Allow: () => () => RECHECKING,
    Deny: () => () => RECHECKING,
    SeededAllow: (seed) => (current: SubjectKey | undefined) => (covers(seed.subjectKey, current) ? verdict(seed) : PENDING),
    SeededDeny: (seed) => (current: SubjectKey | undefined) => (covers(seed.subjectKey, current) ? verdict(seed) : PENDING),
  }),
);

/**
 * A result that is waiting, by its tag.
 *
 * A `Failure` being re-checked is `Rechecking`: it is never a seed, and its
 * `previousSuccess` is not read. `Initial` is answered by {@link outcomeOf}
 * before this runs; its arm is here because exhaustiveness is checked over the
 * whole union, not because it is reached.
 */
const waiting = <E>(result: DecisionResult<E>, current: SubjectKey | undefined): DecisionOutcome<E> =>
  Match.value(result).pipe(
    Match.tagsExhaustive({
      Initial: () => PENDING,
      Failure: () => RECHECKING,
      Success: (success) => waitingVerdict(success.value)(current),
    }),
  );

/**
 * A result that is not waiting, by its tag.
 *
 * `Initial` is answered by {@link outcomeOf} before this runs; its arm is here
 * because exhaustiveness is checked over the whole union, not because it is
 * reached. `Failure` reads its `cause` and never its `previousSuccess`. The
 * matcher is built per call because its `Failed` arm carries the caller's error;
 * it runs once per read, not once per policy node.
 */
const settled = <E>(result: DecisionResult<E>): DecisionOutcome<E> =>
  Match.value(result).pipe(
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
 * *or a failure* being re-checked reads its re-check rather than its previous
 * state (ADR-QD-017): `Rechecking` for an evaluated decision or a failure, and
 * for a seed its verdict only when its `subjectKey` and `current` are both
 * present and equal, `Pending` otherwise (INV-QD-463, ADR-QD-228). A binding
 * that holds no subject key passes none, so every waiting seed reads `Pending`.
 * This is the only read of the waiting flag in the library's decision readers,
 * and `awaitingSubject` in `@qadi/react`, beside the gate, is the only place
 * that sets it; `DECISION_READ_BUDGET` (`scripts/check-house-style.mjs`) keeps
 * both so.
 */
export const outcomeOf = <E = EvaluationError>(
  result: DecisionResult<E>,
  current?: SubjectKey,
): DecisionOutcome<E> =>
  AsyncResult.isInitial(result)
    ? PENDING
    : result.waiting
      ? waiting(result, current)
      : settled(result);

/**
 * The decision, or `undefined` when there is not a current one.
 *
 * A projection of {@link outcomeOf} for a caller that wants a settled decision
 * or nothing: `Allowed` and `Denied` give their decision; `Pending`,
 * `Rechecking` and `Failed` all give `undefined`. A result that is `waiting`
 * carries the *previous* decision while a new one is computed — for most data
 * a feature, for authorization an over-permission, however brief — and a
 * failure carries the last success as `previousSuccess`; neither reaches here,
 * and a waiting seed reaches here only for its own `current` key, as it does
 * through {@link outcomeOf}.
 * Use {@link outcomeOf} when "not yet" and "could not" must render differently.
 */
export const currentDecision = <E = EvaluationError>(
  result: DecisionResult<E>,
  current?: SubjectKey,
): ClientDecision | undefined =>
  DecisionOutcome.$match(outcomeOf(result, current), {
    Pending: () => undefined,
    Rechecking: () => undefined,
    Failed: () => undefined,
    Allowed: ({ decision }) => decision,
    Denied: ({ decision }) => decision,
  });

/**
 * The `evaluationId` of the decision an outcome holds, or `undefined`.
 *
 * `Allowed` and `Denied` answer the id of a client's own evaluation. A seeded verdict
 * is a server projection and carries no evaluation id, and `Pending`, `Rechecking` and
 * `Failed` hold no decision, so all of those answer `undefined`. It is an identity for a
 * link, never a verdict to reuse (ADR-QD-017), and it is one rule: the gate registry's
 * writers in `@qadi/react` and `@qadi/effect-ui` both call it on the outcome their render
 * already read (ADR-QD-243).
 */
export const decisionIdOf: (outcome: DecisionOutcome<unknown>) => string | undefined = Match.type<DecisionOutcome<unknown>>().pipe(
  Match.tagsExhaustive({
    Pending: () => undefined,
    Rechecking: () => undefined,
    Failed: () => undefined,
    Allowed: ({ decision }) => (decision._tag === "Allow" ? decision.evaluationId : undefined),
    Denied: ({ decision }) => (decision._tag === "Deny" ? decision.evaluationId : undefined),
  }),
);
