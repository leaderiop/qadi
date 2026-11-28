/**
 * The atom set's subject atom, and the record of every subject each registry has held.
 *
 * A seed is spent by every subject its registry has held, whether or not its
 * question was read at the time (ADR-QD-217, BEH-QD-845). Only the subject atom
 * sees every write, and a question's reader is removed when nothing reads the
 * question, which is exactly when a change would otherwise go unseen. So the
 * record is written here: at every write (every `registry.set`, `update` and
 * `modify`, and a `registry.set` is what every provider commit and recycle makes)
 * and at every build. A node given one initial value records it at its first
 * build, which is its first read. A hand-built registry given two entries for
 * the subject atom marks the node valid with no build, so a read records nothing
 * and the subject is recorded at its first write; the provider gives one entry
 * (`RegistryOwner.ts`).
 *
 * The record is one `WeakMap` keyed by the registry and shared by every atom
 * set, so a subject held through one atom set spends a seed hydrated through
 * another in the same registry, a `reset` (which clears every node) keeps it,
 * and the registry's collection drops it. Two atom sets in one registry that
 * hold different subjects spend each other's seeds, which fails closed. A write
 * over a node a `reset` emptied takes the record's one id as the previous
 * subject, so a sign-out written there is still a departure. The
 * write context carries no registry, so a kept-alive atom whose value is its own
 * registry gives the write one. The build returns the node's own last value, so a
 * host `registry.refresh` keeps the subject instead of signing it out with no
 * write to announce it.
 *
 * Residual: a subject a registry was built with that nothing reads or writes
 * before a `reset` is never recorded, and neither is one given as a second entry
 * that nothing writes before a `reset`; no provider takes either path, because
 * the provider gives one entry and every provider commit writes the subject
 * (ADR-QD-217).
 *
 * Package-private and out of the barrel (AGENTS.md §9).
 */
import type { AuthSubject, SubjectId } from "@qadi/core";
import { subjectEquivalence } from "@qadi/core";
import * as Equivalence from "effect/Equivalence";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { SubjectsHeld } from "./SeedStanding.ts";
import { heldNone, holdSubject } from "./SeedStanding.ts";

/** The subject atom and what each registry has held. */
export interface SubjectAtom {
  readonly atom: Atom.Writable<AuthSubject | undefined>;
  /** What the registry has held: `heldNone` for one no subject atom saw, and no entry is created. */
  readonly heldIn: (registry: AtomRegistry.AtomRegistry) => SubjectsHeld;
}

/** The one id a record holds, and `undefined` for none or more than one. */
const heldId = Match.type<SubjectsHeld>().pipe(
  Match.tagsExhaustive({
    None: () => undefined,
    One: (held) => held.id,
    Changed: () => undefined,
  }),
);

// Per registry, never per atom set: the rule is what a registry has held (ADR-QD-217).
const held = new WeakMap<AtomRegistry.AtomRegistry, SubjectsHeld>();

const heldIn = (registry: AtomRegistry.AtomRegistry): SubjectsHeld =>
  held.get(registry) ?? heldNone;

const fold = (
  registry: AtomRegistry.AtomRegistry,
  previous: SubjectId | undefined,
  next: SubjectId | undefined,
): void => {
  held.set(registry, holdSubject(heldIn(registry), previous, next));
};

/**
 * Equality for subjects: {@link subjectEquivalence}, tolerating `undefined`.
 *
 * `makeSubject`/`fromRoles` (`AuthSubject.ts`) return a fresh plain object on
 * every call, by design. `AtomRegistry`'s write path treats *any* referentially
 * distinct write as a real change and invalidates every dependent, and every
 * decision atom reads the subject. A host that constructs its subject inline —
 * `<QadiProvider subject={makeSubject({ id: user.id, roles: user.roles })} />`
 * in a component that re-renders — would otherwise re-run every mounted
 * decision on every render, though who is asking never changed (RC-01).
 *
 * The comparison is `@qadi/core`'s own `subjectEquivalence`, which `DecisionCache`'s
 * key agrees with on every subject it can read, so a nested attribute object that
 * is equal by structure does not count as a change either; lifted over `Option`
 * so that an `undefined` subject equals only another.
 *
 * One definition for both readers of "the same subject": the subject atom's equality
 * and `subjectPending` (`DecisionOutcome.ts`, ADR-QD-218). A second copy that drifted
 * would read a change the atom ignores as pending forever, or one it accepts as not
 * pending.
 */
export const subjectsEqual: (
  self: AuthSubject | undefined,
  that: AuthSubject | undefined,
) => boolean = Equivalence.mapInput(
  Option.makeEquivalence(subjectEquivalence),
  Option.fromUndefinedOr<AuthSubject | undefined>,
);

/** Builds one atom set's subject atom, which writes its registry's record. */
export const makeSubjectAtom = (): SubjectAtom => {
  const registryOf = Atom.readable((get) => get.registry).pipe(Atom.keepAlive);
  // Kept alive: the registry removes a node nothing reads one macrotask after it is
  // written, and the provider writes the subject before any gate reads it. It holds
  // one value per atom set.
  const atom: Atom.Writable<AuthSubject | undefined> = Atom.writable(
    (get) => {
      const own = Option.getOrUndefined(get.self<AuthSubject | undefined>());
      fold(get.registry, undefined, own?.id);
      return own;
    },
    (ctx, next: AuthSubject | undefined) => {
      const registry = ctx.get(registryOf);
      // A node a reset emptied reads `undefined`, but the record still names the one
      // subject it held, so a sign-out written there is still a departure.
      fold(registry, ctx.get(atom)?.id ?? heldId(heldIn(registry)), next?.id);
      ctx.setSelf(next);
    },
  ).pipe(Atom.withEquality(subjectsEqual), Atom.keepAlive);
  return { atom, heldIn };
};
