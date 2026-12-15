/**
 * The words and counts the panels share, as pure functions (ADR-QD-242, INV-QD-478).
 *
 * A component in `src/dock/` paints these strings and decides nothing, so a plural, a count's format
 * and an abbreviation's length are here, under the mutation run that holds `state/`, and a second
 * renderer reads the same ones. Every count is fixed to en-US, so a host's locale never moves it.
 */
import * as Option from "effect/Option";
import { policyHashOf } from "@qadi/core";
import type { EvaluationClock, EvaluationOutcome } from "@qadi/core";
import { dockText } from "@qadi/devtools";
import type { PolicySighting } from "@qadi/devtools";

/** `one` for exactly one, else `many`. */
export const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

/** A count as the pill, the announcement and the tablist show it: `0`, `1`, `5,000`. */
export const formatCount = (count: number): string => count.toLocaleString("en-US");

/**
 * The members of a closed union, in the order `table` positions them.
 *
 * `table` is a `Record` over the union, so a member added to it is a compile error until the table places it,
 * where a literal `ReadonlyArray<Union>` would compile and offer no control for the new member.
 */
export const inOrder = <T extends string>(table: Readonly<Record<T, number>>): ReadonlyArray<T> =>
  Object.freeze(
    Object.keys(table)
      .filter((key): key is T => Object.hasOwn(table, key))
      .sort((a, b) => table[a] - table[b]),
  );

/** How many characters of an evaluation id the popover's button names; the full id is its tooltip. */
export const EVALUATION_ID_SHORT = 8;

/** The start of an evaluation id, as the popover's decision button names it. */
export const shortEvaluationId = (evaluationId: string): string => evaluationId.slice(0, EVALUATION_ID_SHORT);

/** A resource as the panels name it: the model's rule, which the terminal reads too. */
export const resourceText = dockText.resourceText;

/** A policy rail item's count line. */
export const decisionCountText = (count: number): string =>
  count === 0 ? "never evaluated" : `${count} ${plural(count, "decision", "decisions")}`;

/**
 * Each policy rail row's revision line: the policy's short hash, `#146df264`, only when another row shares its label, so two
 * revisions of one name (or a declared one beside its seen revision) never read as the same row (NEW-15). `undefined` for a
 * label the rail shows once, and for a policy with no key, which has no hash to show.
 */
export const railRevisions = (sightings: ReadonlyArray<PolicySighting>): ReadonlyArray<string | undefined> => {
  const seen = new Map<string, number>();
  for (const { label } of sightings) seen.set(label, (seen.get(label) ?? 0) + 1);
  return sightings.map(({ label, policy }) => {
    if ((seen.get(label) ?? 0) < 2) return undefined;
    const hash = Option.getOrUndefined(policyHashOf(policy));
    return hash === undefined ? undefined : `#${hash}`;
  });
};

/** The Roles tab's warning that parents were dropped, naming them. */
export const droppedParentsText = (dropped: ReadonlyArray<string>): string =>
  `⚠ dropped unknown ${plural(dropped.length, "parent", "parents")}: ${dropped.join(", ")} — those roles grant less than their author wrote.`;

/**
 * What the simulator's duration says, or `undefined` when the run decided nothing.
 *
 * The clock is labelled, never inferred: a live run of a trivial policy reports zero too.
 */
export const durationText = (outcome: EvaluationOutcome, clock: EvaluationClock): string | undefined => {
  if (outcome._tag !== "Decided") return undefined;
  return clock === "deterministic"
    ? "not measured — the deterministic clock does not advance"
    : `${String(outcome.decision.durationMillis)} ms in this browser, not in the deployment that logged the row`;
};
