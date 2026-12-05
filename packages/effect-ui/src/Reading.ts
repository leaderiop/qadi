/**
 * The readers a view uses to turn a decision result into what it renders: {@link gate},
 * {@link isAllowed}, {@link visibleOf}, {@link isVisible} and, for a list's rows, {@link decisionAt}.
 *
 * Every reader is pure and reads a result through core's `outcomeOf` with the current subject's
 * key and no other way (ADR-QD-228, INV-QD-463, BEH-QD-893), so the rule "a decision being
 * re-checked is not a decision" is core's and is stated once. Nothing here reads an `AsyncResult`
 * field, and `DECISION_READ_BUDGET` refuses it by scope.
 *
 * Each takes the subject state as its **last parameter**, the one the component reads from
 * `reads.qadiSubject`. A hydrated seed is `waiting` from adoption until the client's startup
 * re-check commits, and `outcomeOf` reads a waiting seed as its verdict only for the key it was
 * decided for. A reader without the key would read every seed as `Pending` for that stretch, a
 * visible flash, and would leave "no frame shows another subject's allow" to `dropPrevious`
 * alone. The key is never read off the seed itself: that would make the check a tautology. An
 * `undefined` subject state reads `Pending` whatever the result holds: no decision is asked for a
 * subject that is not known, so a result held while it is unknown is not one to show.
 *
 * No `"use client"`: a server render reads it too.
 */
import type * as Cause from "effect/Cause";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import type { Component } from "effect/ui";
import { DecisionOutcome, bindingObligations, outcomeOf } from "@qadi/core";
import type { Allow, DecisionResult, DecisionUnavailable, PolicyRefWire, SeededAllow, SubjectKey } from "@qadi/core";
import type { ProjectedResource } from "./Asking.ts";
import type { QadiDecision } from "./DecisionQuery.ts";
import type { SubjectState } from "./Subject.ts";

/**
 * The outcome the `denied` arm stands in for when it is not a plain denial: a failed evaluation
 * with no `failed` arm, or an allow carrying a binding obligation with no `obligated` arm.
 *
 * A closed union of the three outcomes that can reach `denied`, so a caller that wants to tell a
 * refusal from an outage from an undischarged duty can, by `_tag`.
 */
export type DeniedOutcome = Extract<
  DecisionOutcome<DecisionUnavailable>,
  { readonly _tag: "Denied" | "Failed" | "Allowed" }
>;

/**
 * What {@link gate} renders for each way a decision can read. Only `allowed` is required: a view
 * must say what an allow looks like, and may leave every other case to render nothing.
 *
 * Each arm takes its outcome's payload and returns the caller's view value `V`.
 */
export interface GateArms<V> {
  /** An allow with no binding obligation. */
  readonly allowed: (decision: Allow | SeededAllow) => V;
  /** A denial; also a failed evaluation with no `failed` arm, and an obligated allow with no `obligated` arm. */
  readonly denied?: (outcome: DeniedOutcome) => V;
  /** An allow carrying a binding (non-advisory) obligation, which the view has not discharged. */
  readonly obligated?: (decision: Allow | SeededAllow) => V;
  /** Not known yet: a first ask, a re-check, or a waiting seed read for another subject's key. */
  readonly pending?: () => V;
  /** An evaluation that could not finish. */
  readonly failed?: (cause: Cause.Cause<DecisionUnavailable>) => V;
}

/**
 * What a result reads as for the subject key the component holds: `Pending` for an unknown one,
 * else core's `outcomeOf` with the key. The one read behind every reader here, and behind the
 * state a gate registers, so the registry and the render cannot disagree.
 */
export const readKeyed = (
  result: DecisionResult<DecisionUnavailable>,
  key: SubjectKey | undefined,
): DecisionOutcome<DecisionUnavailable> => (key === undefined ? DecisionOutcome.Pending() : outcomeOf(result, key));

/** {@link readKeyed} for the subject state a component reads from `reads.qadiSubject`. */
const read = (result: DecisionResult<DecisionUnavailable>, subject: SubjectState): DecisionOutcome<DecisionUnavailable> =>
  readKeyed(result, subject?.key);

/** What one outcome renders once the caller's arms are known: the arm it selects, or `undefined`. */
type Selected = <V>(arms: GateArms<V>) => V | undefined;

/**
 * The arm each outcome selects, exhaustively: a sixth outcome is a compile error.
 *
 * Hoisted and generic only in the arms it is handed (the `foldMatcherCases` shape), because a
 * `Match` over a generic return cannot state its result type.
 */
const select: (outcome: DecisionOutcome<DecisionUnavailable>) => Selected = Match.type<
  DecisionOutcome<DecisionUnavailable>
>().pipe(
  Match.tagsExhaustive({
    Pending: (): Selected => (arms) => arms.pending?.(),
    Rechecking: (): Selected => (arms) => arms.pending?.(),
    Failed:
      (failed): Selected =>
      (arms) =>
        arms.failed === undefined ? arms.denied?.(failed) : arms.failed(failed.cause),
    Denied:
      (denied): Selected =>
      (arms) =>
        arms.denied?.(denied),
    Allowed:
      (allowed): Selected =>
      (arms) =>
        bindingObligations(allowed.decision.obligations).length === 0
          ? arms.allowed(allowed.decision)
          : arms.obligated === undefined
            ? arms.denied?.(allowed)
            : arms.obligated(allowed.decision),
  }),
);

/**
 * Renders the arm a decision result selects, or `undefined` when that arm is omitted.
 *
 * The table: `Pending` and `Rechecking` are `pending`. `Failed` is `failed`, else `denied`, else
 * nothing (a failure is never shown as an allow, INV-QD-006, and never silently as nothing when a
 * `denied` arm can say no). `Denied` is `denied`. `Allowed` with any non-advisory obligation is
 * `obligated`, else `denied`: an obligated allow is never shown as a plain allow, because the view
 * cannot discharge the duty. `Allowed` otherwise is `allowed`.
 *
 * `subject` is the state read from `reads.qadiSubject`; see the module doc for why it is there.
 */
export const gate = <V>(
  result: DecisionResult<DecisionUnavailable>,
  arms: GateArms<V>,
  subject: SubjectState,
): V | undefined => select(read(result, subject))(arms);

/**
 * Whether the result is an allow with nothing binding left to discharge.
 *
 * `false` for an obligated allow, a denial, a failure, a re-check and an unknown subject.
 */
export const isAllowed = (result: DecisionResult<DecisionUnavailable>, subject: SubjectState): boolean =>
  gate(result, { allowed: () => true }, subject) === true;

/**
 * The fields an allow lets the view show, or `undefined` for every other outcome.
 *
 * `undefined` is also what an allow that names no restriction holds (it shows every field), so use
 * {@link isVisible} for a yes or no about one field. An empty list is a restriction to no field.
 *
 * An allow carrying a binding (non-advisory) obligation shows nothing, as {@link gate} reads it:
 * the view cannot discharge the duty, so its fields are not visible (BEH-QD-893, T-118-33).
 */
export const visibleOf = (
  result: DecisionResult<DecisionUnavailable>,
  subject: SubjectState,
): ReadonlyArray<string> | undefined =>
  DecisionOutcome.$match(read(result, subject), {
    Pending: () => undefined,
    Rechecking: () => undefined,
    Failed: () => undefined,
    Denied: () => undefined,
    Allowed: ({ decision }) =>
      bindingObligations(decision.obligations).length === 0 ? decision.visibleFields : undefined,
  });

/**
 * Whether the view may show `field`: an allow whose visible fields name it or name no restriction.
 *
 * `false` for every other outcome, a re-check and an unknown subject included, and for an allow
 * carrying a binding obligation (BEH-QD-893).
 */
export const isVisible = (
  result: DecisionResult<DecisionUnavailable>,
  field: string,
  subject: SubjectState,
): boolean =>
  DecisionOutcome.$match(read(result, subject), {
    Pending: () => false,
    Rechecking: () => false,
    Failed: () => false,
    Denied: () => false,
    Allowed: ({ decision }) =>
      bindingObligations(decision.obligations).length === 0 &&
      (decision.visibleFields === undefined || decision.visibleFields.includes(field)),
  });

/**
 * What one row of a `decisions(ref, { resources })` list reads as: the decision asked for `row`
 * under `ref` for the current subject.
 *
 * The row's arguments are recomputed from the subject state, `ref` and `row` (the shape
 * `decisions` builds), and the entry is found by those arguments, never by its position, so the
 * order the resources were given in does not matter. An entry the list does not hold, which is
 * every key of the last subject after a switch and any row not asked, reads `Pending`, as does an
 * `Initial` one (core's `outcomeOf` reads a first ask as `Pending`); any other entry is read
 * through `outcomeOf` with the subject's key. An `undefined` subject state reads `Pending`.
 */
export const decisionAt = <Ref extends PolicyRefWire>(
  results: Component.KeyedResults<typeof QadiDecision>,
  ref: Ref,
  row: ProjectedResource<NoInfer<Ref>>,
  subject: SubjectState,
): DecisionOutcome<DecisionUnavailable> =>
  subject === undefined
    ? DecisionOutcome.Pending()
    : Option.match(results.get({ subject: subject.key, policy: ref, resource: row }), {
        onNone: () => DecisionOutcome.Pending(),
        onSome: (entry) => read(entry.result, subject),
      });
