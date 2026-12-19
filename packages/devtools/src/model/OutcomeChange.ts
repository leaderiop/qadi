/**
 * How two outcomes of one question differ, in the three classes a change can run between: the
 * verdict, the fields a caller may see, and the duties it owes (ADR-QD-246, ADR-QD-247).
 *
 * The timeline diff compares two logged decisions and the policy diff compares two evaluations of
 * a loaded and a draft policy; both read this one comparison, so the Changes tab and the Diff view
 * cannot come to disagree about what counts as a change (INV-QD-006). The policy diff also needs a
 * direction per class, which `changesOf` states: which way each change runs, for the reader who
 * asks whether the second outcome lets more in.
 *
 * Package-private except the types the barrel lists through `TimelineDiff.ts` (ADR-QD-099).
 */
import * as Arr from "effect/Array";
import * as Equivalence from "effect/Equivalence";
import * as Match from "effect/Match";
import * as Order from "effect/Order";
import * as Result from "effect/Result";
import { intersectFields, isAllowed, sameVisibleFields } from "@qadi/core";
import type { Allow, DecisionRecordOutcome, Obligation } from "@qadi/core";

/** What a decision record says, in the four classes a change can run between (INV-QD-006). */
export type DiffVerdict = "Allow" | "Deny" | "Error" | "Withheld";

/** What differs: the verdict, or, for two allows, the fields a caller may see or the duties it owes. */
export type ChangeKind = "verdict" | "visibleFields" | "obligations";

/**
 * One class in which two outcomes differ, and the way it runs from the first to the second.
 *
 * `widens` says the second outcome gives something the first did not (a verdict turned to allow, a
 * field or the absence of a duty), `narrows` the mirror. Both can hold: two incomparable field
 * sets, or a duty dropped and another added. Neither holds for a verdict that involves an error or
 * a withheld record, which is no widening and no narrowing (INV-QD-006).
 */
export interface ClassChange {
  readonly kind: ChangeKind;
  readonly widens: boolean;
  readonly narrows: boolean;
}

/**
 * Text that is the same for two values a reader would call equal: object keys sorted, `undefined`
 * members left out, numbers finite. Throws for what has no such text (a cycle, a function, a
 * bigint, a non-finite number, a class instance), and its callers read that as "no key".
 *
 * Local rather than core's `canonicalKey`, which is package-private to `@qadi/core`: a resource
 * and an obligation here are wire data, so JSON's own shapes are all it has to read.
 */
const canonicalText = (value: unknown): string => {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return JSON.stringify(value);
  }
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalText).join(",")}]`;
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype === Object.prototype || prototype === null) {
      const members = Arr.sort(
        Object.entries(value).filter(([, member]) => member !== undefined),
        Order.mapInput(Order.String, ([name]: readonly [string, unknown]) => name),
      );
      return `{${members.map(([name, member]) => `${JSON.stringify(name)}:${canonicalText(member)}`).join(",")}}`;
    }
  }
  throw new Error("no canonical text");
};

/** A value's canonical text, or `Unkeyable` when it has none. */
export const canonical = (value: unknown): Result.Result<string, "Unkeyable"> =>
  Result.try({ try: () => canonicalText(value), catch: () => "Unkeyable" as const });

/** The verdict class an outcome is in; an error and a withheld record are classes of their own. */
export const diffVerdictOfOutcome: (outcome: DecisionRecordOutcome) => DiffVerdict = Match.type<
  DecisionRecordOutcome
>().pipe(
  Match.tagsExhaustive({
    Decided: ({ decision }) => (isAllowed(decision) ? ("Allow" as const) : ("Deny" as const)),
    Failed: () => "Error" as const,
    Withheld: () => "Withheld" as const,
  }),
);

/** The decision of an outcome, when it is an allow whose fields and duties are held. */
const allowOf = (outcome: DecisionRecordOutcome): Allow | undefined =>
  outcome._tag === "Decided" && isAllowed(outcome.decision) ? outcome.decision : undefined;

const sameKeys = Equivalence.Array(Equivalence.String);

/** An allow's duties as sorted canonical texts, or `undefined` when one has none. */
const obligationKeys = (obligations: ReadonlyArray<Obligation>): ReadonlyArray<string> | undefined => {
  const keys = obligations.map(canonical);
  return keys.every(Result.isSuccess)
    ? Arr.sort(
        keys.map((key) => key.success),
        Order.String,
      )
    : undefined;
};

/**
 * Whether two duty sets are the same, in any order.
 *
 * A duty that has no canonical text cannot be shown equal to anything, so a set holding one reads
 * as changed: a change that cannot be ruled out is shown, never dropped.
 */
export const sameObligations = (a: ReadonlyArray<Obligation>, b: ReadonlyArray<Obligation>): boolean => {
  const keysA = obligationKeys(a);
  const keysB = obligationKeys(b);
  return keysA !== undefined && keysB !== undefined && sameKeys(keysA, keysB);
};

/** How many times each text occurs. */
const countsOf = (keys: ReadonlyArray<string>): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
};

/** Whether `of` holds some text more often than `than` does. */
const holdsMoreThan = (of: ReadonlyMap<string, number>, than: ReadonlyMap<string, number>): boolean =>
  [...of].some(([key, count]) => count > (than.get(key) ?? 0));

const fieldsChange = (before: Allow, after: Allow): ClassChange | undefined => {
  if (sameVisibleFields(before.visibleFields, after.visibleFields)) return undefined;
  const common = intersectFields(after.visibleFields, before.visibleFields);
  const widens = !sameVisibleFields(common, after.visibleFields);
  const narrows = !sameVisibleFields(common, before.visibleFields);
  // The two sets differ yet neither holds more: the lattice cannot say which way, so both.
  const unknown = !widens && !narrows;
  return { kind: "visibleFields", widens: widens || unknown, narrows: narrows || unknown };
};

const obligationsChange = (before: Allow, after: Allow): ClassChange | undefined => {
  if (sameObligations(before.obligations, after.obligations)) return undefined;
  const keysBefore = obligationKeys(before.obligations);
  const keysAfter = obligationKeys(after.obligations);
  // A duty with no canonical text: the change is shown, and which way it runs cannot be told.
  if (keysBefore === undefined || keysAfter === undefined) {
    return { kind: "obligations", widens: true, narrows: true };
  }
  const countsBefore = countsOf(keysBefore);
  const countsAfter = countsOf(keysAfter);
  return {
    kind: "obligations",
    // Dropping a duty the first allow carried owes less: wider. Adding one owes more: narrower.
    widens: holdsMoreThan(countsBefore, countsAfter),
    narrows: holdsMoreThan(countsAfter, countsBefore),
  };
};

/**
 * Every class in which two outcomes of one question differ, with its direction, `before` to `after`.
 *
 * The verdict class alone when the verdicts differ (an error against a deny is a change, INV-QD-006);
 * for two allows, the fields and then the duties, either or both; none when nothing differs. A
 * verdict change runs wider only from a deny to an allow and narrower only from an allow to a deny.
 */
export const changesOf = (
  before: DecisionRecordOutcome,
  after: DecisionRecordOutcome,
): ReadonlyArray<ClassChange> => {
  const verdictBefore = diffVerdictOfOutcome(before);
  const verdictAfter = diffVerdictOfOutcome(after);
  if (verdictBefore !== verdictAfter) {
    return [
      {
        kind: "verdict",
        widens: verdictBefore === "Deny" && verdictAfter === "Allow",
        narrows: verdictBefore === "Allow" && verdictAfter === "Deny",
      },
    ];
  }
  const allowBefore = allowOf(before);
  const allowAfter = allowOf(after);
  if (allowBefore === undefined || allowAfter === undefined) return [];
  return [fieldsChange(allowBefore, allowAfter), obligationsChange(allowBefore, allowAfter)].filter(
    (change) => change !== undefined,
  );
};

/** The first class in which two outcomes differ, or `undefined` when they do not. */
export const changeOf = (
  before: DecisionRecordOutcome,
  after: DecisionRecordOutcome,
): ChangeKind | undefined => changesOf(before, after)[0]?.kind;
