/**
 * Whether the registry still holds the previous subject, and the mark that
 * reads a settled result as a re-check while it does.
 *
 * `subjectPending` answers the question and `awaitingSubject` applies the
 * answer to a decision result; `outcomeOf` in `@qadi/core` then reads the
 * marked result `Rechecking`. `awaitingSubject` is the only place in this
 * package that sets the waiting flag, and `DECISION_READ_BUDGET`
 * (`scripts/check-house-style.mjs`) keeps it so.
 *
 * Kept in react, and out of `@qadi/core` with the readers, because the
 * subject registry that makes a change pending is react's
 * ([ADR-QD-218](../../../spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md)).
 * A near leaf: it imports `SubjectAtom.ts` for the one subject equality, which
 * does not reach `QadiAtoms.ts`, so nothing here closes an import cycle
 * (ADR-QD-037). No `"use client"`: a server render reads it too.
 */
import type { AuthSubject, DecisionResult } from "@qadi/core";
import { currentDecision, isSeeded } from "@qadi/core";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { subjectsEqual } from "./SubjectAtom.ts";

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
): boolean => !subjectsEqual(asked, held);

/**
 * The result, marked as a re-check while a subject change is `pending`.
 *
 * While the registry still holds the previous subject, a settled result is that
 * subject's answer, so it is marked as a re-check and `outcomeOf` reads it
 * `Rechecking`. A held seed is the exception: it was decided for the previous
 * subject, so it becomes a first ask and reads `Pending`, never as an answer
 * (ADR-QD-218, ADR-QD-228). `Pending` stays `Pending`, because the `Initial`
 * branch of `outcomeOf` comes first. An unpending result comes back as the same
 * object, and one already waiting as well.
 */
export const awaitingSubject = (result: DecisionResult, pending: boolean): DecisionResult => {
  if (!pending) return result;
  const held = currentDecision(result);
  return held !== undefined && isSeeded(held) ? AsyncResult.initial(true) : AsyncResult.waiting(result);
};
