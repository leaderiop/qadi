/**
 * Whether a hydration repeats one already counted.
 *
 * `hydrateDecisions` runs in a client's first render, and React runs a first render's state
 * initialiser more than once: twice in Strict Mode, and again whenever it starts a render over. Each
 * run hydrates the same payload object, so counting runs counted one payload several times, in a
 * production build too (ADR-QD-256). A run is a repeat while no seed of that payload has been answered
 * by a client; a hydration after that, a page shown again from a router's cache, is a new one and
 * counts, so the re-checks it leads to have a seed beside them.
 *
 * Keyed by the payload object and the subject, never by its content: two equal payloads are two
 * payloads. At module scope and not in an atom set, because a render that starts over may build
 * another atom set. Weak, so nothing here outlives the payload or the seed.
 *
 * Package-private: it decides what is counted, never what is seeded or reported.
 */
import type { SeededDecision, SubjectId } from "@qadi/core";
import * as Predicate from "effect/Predicate";

/** The seeds every run of one payload planned since it was last counted, by subject. */
const planned = new WeakMap<object, Map<SubjectId, Array<SeededDecision>>>();

/** The seeds a client has answered for itself. */
const answered = new WeakSet<SeededDecision>();

/** Records that a client answered `seed`'s question for itself. */
export const noteAnswered = (seed: SeededDecision): void => {
  answered.add(seed);
};

/**
 * Whether `payload` was already counted for this subject and none of its seeds has been answered since.
 *
 * Records this run's seeds, so ask it once per hydration. A payload that is not an object has no
 * identity to compare and never repeats.
 */
export const isRepeatedHydration = (
  payload: unknown,
  subjectId: SubjectId,
  seeds: ReadonlyArray<SeededDecision>,
): boolean => {
  if (!Predicate.isObjectKeyword(payload)) return false;
  const bySubject = planned.get(payload) ?? new Map<SubjectId, Array<SeededDecision>>();
  planned.set(payload, bySubject);
  const earlier = bySubject.get(subjectId);
  if (earlier !== undefined && !earlier.some((seed) => answered.has(seed))) {
    earlier.push(...seeds);
    return true;
  }
  bySubject.set(subjectId, [...seeds]);
  return false;
};
