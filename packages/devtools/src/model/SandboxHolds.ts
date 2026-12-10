/**
 * What a sandbox holds back: a question kept waiting until the viewer lets it go (ADR-QD-248, BEH-QD-1036).
 *
 * A hold is a latch in the sandbox's cache and nothing else: it keeps an ask from settling, so a guard renders its pending or
 * re-checking state for as long as the viewer wants to look at it, and it never writes a decision or a result of its own
 * (T-126-81). This leaf holds the closed state and the order holds are listed in, so the lane and the layer can both name them
 * without importing each other.
 */
import * as Data from "effect/Data";
import * as HashMap from "effect/HashMap";

/**
 * How a held question waits: `Pending` never lets its first ask settle, `Rechecking` lets the first answer and holds every
 * later ask of the same question, the state a guard shows while it re-checks an answer it already has.
 */
export type Hold = Data.TaggedEnum<{
  Pending: {};
  Rechecking: {};
}>;

export const Hold = Data.taggedEnum<Hold>();

/** The holds of a sandbox, by the question's key (`gateKeyOf`): one hold per question, the later `set` replacing the earlier. */
export type Holds = HashMap.HashMap<string, Hold>;

/**
 * The held keys in registration order: the keys of `registered` that hold one, in that order, then any held key the registry
 * does not list, by key.
 *
 * Public (`@qadi/devtools` exports it, `spec/overview.md` lists it). A `HashMap` has no order of its own, so the registry's order (the order the guards registered) is what
 * a list of holds reads in, and a hold on a question no guard has registered yet is never lost from the list.
 */
export const listHolds = (holds: Holds, registered: ReadonlyArray<string>): ReadonlyArray<string> => {
  const known = registered.filter((key, index) => HashMap.has(holds, key) && registered.indexOf(key) === index);
  const rest = [...HashMap.keys(holds)].filter((key) => !registered.includes(key)).sort();
  return [...known, ...rest];
};
