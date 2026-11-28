/**
 * Whether a registry may still read a seed: one step over a closed standing.
 *
 * A seed is read only by its own subject ([ADR-QD-217](../../../spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md),
 * BEH-QD-151, BEH-QD-845). A seed is made for one subject id; a registry that
 * holds another subject, or whose subject has left, must not show it, and one
 * that has spent it must never show it again. The step is a pure function so
 * that rule is one place with one table, and `SeededQuestion.ts`'s `read` only
 * applies its answer.
 *
 * The standing is per registry and per question:
 *
 * - `Unclaimed`: no defined subject has been seen in this registry yet. A
 *   subject unknown from mount still sees the seed, which is the first frame it
 *   exists for.
 * - `Held`: the last defined subject seen is the seed's.
 * - `Spent`: for good. Nothing returns from it.
 *
 * The subject is checked before the answer. A policy that needs no resolver
 * answers in the same build as a subject change, and an answer given for another
 * subject must neither be compared with this seed nor announced.
 *
 * The standing is stepped only when a question is read, and a question nothing
 * reads is not stepped. So a registry also keeps a record of the subjects it has
 * held, `SubjectsHeld`, which spends a seed whether or not its question was read
 * when the subject changed (ADR-QD-217, BEH-QD-845). The subject atom keeps the
 * record (`SubjectAtom.ts`); this file holds its pure fold and the step that
 * consults it.
 *
 * A table indexed by the standing, because the key is one this code wrote
 * (AGENTS.md §5a's third form, CCR-QD-458): a missing row is a compile error and
 * no fail-closed row is needed. Package-private and out of the barrel
 * (AGENTS.md §9).
 */
import type { SubjectId } from "@qadi/core";
import * as Match from "effect/Match";

/** What a registry has done with a question's seed. */
export type SeedStanding = "Unclaimed" | "Held" | "Spent";

/** What one build of the reading atom saw. */
export interface SeedObservation {
  /** The id of the registry's current subject, `undefined` while it has none. */
  readonly subjectId: SubjectId | undefined;
  /** The id of the seed this registry holds, `undefined` when it holds none. */
  readonly seededFor: SubjectId | undefined;
  /** This client has answered the question itself: the computed result is not `Initial`. */
  readonly answered: boolean;
}

/** The next standing, and whether the step is this client's first own answer to a seed. */
export interface SeedStep {
  readonly next: SeedStanding;
  readonly announce: boolean;
}

const spentSilently: SeedStep = { next: "Spent", announce: false };

/**
 * One step from an `Unclaimed` or a `Held` standing. They differ in one cell
 * only: a subject that is `undefined` has not left when nothing was seen yet.
 */
const open =
  (standing: "Unclaimed" | "Held") =>
  (observation: SeedObservation): SeedStep => {
    const { subjectId, seededFor, answered } = observation;
    // No seed here: an answer only closes the question, and there is nothing to announce.
    if (seededFor === undefined) {
      return answered ? spentSilently : { next: standing, announce: false };
    }
    // Another subject, or a held one that left: spent before the answer is looked at.
    if (subjectId === undefined) {
      if (standing === "Held") return spentSilently;
    } else if (subjectId !== seededFor) {
      return spentSilently;
    }
    if (answered) return { next: "Spent", announce: true };
    return { next: subjectId === undefined ? standing : "Held", announce: false };
  };

const fromStanding: Readonly<Record<SeedStanding, (observation: SeedObservation) => SeedStep>> = {
  Unclaimed: open("Unclaimed"),
  Held: open("Held"),
  Spent: () => spentSilently,
};

/** Steps a registry's standing for one question over one observation. */
export const stepSeed = (standing: SeedStanding, observation: SeedObservation): SeedStep =>
  fromStanding[standing](observation);

/**
 * Every subject a registry has held, as far as a seed is concerned: none, one id, or more than that.
 *
 * Three shapes are all a seed's rule needs. A registry that has held one id, and
 * only that one, may still serve a seed made for it; one that has held another id,
 * or from which a defined subject has left, never may again.
 */
export type SubjectsHeld =
  | { readonly _tag: "None" }
  | { readonly _tag: "One"; readonly id: SubjectId }
  | { readonly _tag: "Changed" };

/** A registry that has held no subject. */
export const heldNone: SubjectsHeld = { _tag: "None" };

const heldChanged: SubjectsHeld = { _tag: "Changed" };

// Built once at module scope; the arms return a function of the id, which only runs later.
const learned = Match.type<SubjectsHeld>().pipe(
  Match.tagsExhaustive({
    None: () => (id: SubjectId): SubjectsHeld => ({ _tag: "One", id }),
    One: (held) => (id: SubjectId): SubjectsHeld => (id === held.id ? held : heldChanged),
    Changed: (held) => (): SubjectsHeld => held,
  }),
);

const learn = (held: SubjectsHeld, id: SubjectId | undefined): SubjectsHeld =>
  id === undefined ? held : learned(held)(id);

/**
 * The record after a subject went from `previous` to `next`.
 *
 * A defined subject followed by none is a departure, and `Changed`. Otherwise the
 * previous id and then the next one are learned: `undefined` learns nothing, an id
 * is the first one held, the same id changes nothing, and another is `Changed`.
 * `Changed` stays `Changed`: nothing returns from it.
 */
export const holdSubject = (
  held: SubjectsHeld,
  previous: SubjectId | undefined,
  next: SubjectId | undefined,
): SubjectsHeld =>
  previous !== undefined && next === undefined ? heldChanged : learn(learn(held, previous), next);

const spends = Match.type<SubjectsHeld>().pipe(
  Match.tagsExhaustive({
    None: () => (): boolean => false,
    One: (held) => (seededFor: SubjectId): boolean => held.id !== seededFor,
    Changed: () => (): boolean => true,
  }),
);

/** Whether a registry that has held these subjects must never serve a seed made for `seededFor`. */
export const spendsSeed = (held: SubjectsHeld, seededFor: SubjectId): boolean =>
  spends(held)(seededFor);

/**
 * {@link stepSeed}, after the record of the subjects the registry has held.
 *
 * A seed the record spends is spent silently, however the standing and the
 * observation read: its question may not have been read when the subject changed.
 */
export const stepSeedIn = (
  held: SubjectsHeld,
  standing: SeedStanding,
  observation: SeedObservation,
): SeedStep =>
  observation.seededFor !== undefined && spendsSeed(held, observation.seededFor)
    ? spentSilently
    : stepSeed(standing, observation);
