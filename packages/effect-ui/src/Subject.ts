/**
 * The subject the binding asks decisions for: one read-only shared value and its one write.
 *
 * Every decision the binding asks for is built from this one value, so there is one
 * schema for it and one place that says what "not yet known" is (ADR-QD-230,
 * BEH-QD-890). Components read it through {@link QadiSubject}, which has no `set`; the
 * only write is {@link SetSubject}, whose args hold the subject redacted so the message
 * log never prints a grant or an attribute.
 *
 * No `"use client"`: a server render reads it too.
 */
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, UiAtom } from "effect/ui";
import { AuthSubjectWire, SubjectKey } from "@qadi/core";

/**
 * The state a binding keeps for the subject: `undefined` until it is known, then the
 * subject's key and the subject itself, redacted.
 *
 * `subject` is an `Option` because a key can be known before the subject behind it
 * arrives, and `Redacted` because the state is logged and inspected and a subject's
 * grants and attributes must not print. Logged out is not `undefined`: it is core's
 * `anonymous` subject under its own key, a known state.
 */
export const SubjectState = Schema.UndefinedOr(
  Schema.Struct({
    key: SubjectKey,
    subject: Schema.Option(Schema.Redacted(AuthSubjectWire)),
  }),
);
export type SubjectState = typeof SubjectState.Type;

/**
 * The writable atom behind the subject. Module-private and kept alive: nothing outside this
 * file can write it, and sharing it would mint a public `qadi/Subject.set` Command whose
 * args the log records structurally (BEH-QD-890).
 */
const subjectAtom = Atom.make<SubjectState>(undefined).pipe(Atom.keepAlive);

/**
 * The subject a development sandbox decides as, while one is set: `undefined` outside one.
 *
 * Module-private like {@link subjectAtom}, and written only by {@link setSandboxSubject}, which the sandbox seam
 * calls. It is a second atom beside the subject, never a write of it, so a sandbox changes what every gate and the
 * fetcher read without touching the session's value or dispatching {@link SetSubject} (ADR-QD-248, INV-QD-502).
 * Kept alive: its value is the whole of the override, and a node dropped for want of a reader would end it.
 */
const sandboxSubjectAtom = Atom.make<NonNullable<SubjectState> | undefined>(undefined).pipe(Atom.keepAlive);

/**
 * The read-only projection of the real subject alone: what host code reads as {@link QadiSubject}, and what a sandbox's
 * "as yourself" and its end-by-subject-change read.
 */
const realSubject = Atom.readable((get) => get(subjectAtom));

/**
 * The read-only projection the binding's own entries and the fetcher read: the sandbox's subject while one is set,
 * else the real one.
 *
 * Private to the binding: `UiAtom.share` of it is {@link QadiAskingSubject}, which `decision`, `decisions` and the
 * headless gates read and a component never lists on its own.
 */
const askingSubject = Atom.readable((get) => get(sandboxSubjectAtom) ?? get(subjectAtom));

/**
 * The subject as a value shared with every component that lists it in `reads`, read-only.
 *
 * It is the page's real subject for the whole of a development sandbox (CR-C-01, BEH-QD-1034): a host query keyed on it
 * is not asked again because a sandbox started, switched or ended. The shared value's key is what a host query's args are
 * built from; a subject switch is one {@link SetSubject}, after which every decision keyed on the old subject is for
 * someone else.
 */
export const QadiSubject = UiAtom.share(realSubject, { name: "qadi/Subject", schema: SubjectState });

/**
 * The subject the binding's own entries are asked for, read-only: the sandbox's while one is set, else {@link QadiSubject}.
 *
 * Package-private: out of the barrel, reached through {@link qadiReads}. Outside a sandbox it holds what
 * {@link QadiSubject} holds.
 */
export const QadiAskingSubject = UiAtom.share(askingSubject, { name: "qadi/AskingSubject", schema: SubjectState });

/**
 * The `reads` a component lists to read the subject and to ask decisions: `reads: qadiReads`.
 *
 * `qadiSubject` is the page's subject, for host code. `qadiAsking` is what `decision`, `decisions` and the gates build
 * their args from and what a development sandbox replaces, so a component that asks a decision lists this and a host
 * query that must not follow a sandbox reads `qadiSubject`.
 */
export const qadiReads = { qadiSubject: QadiSubject, qadiAsking: QadiAskingSubject };

/**
 * An `AtomRegistry.layerOptions({ initialValues })` entry that seeds the subject's state.
 *
 * Typed as a plain `Atom`, so the entry does not hand a caller the writable atom's type.
 */
export const subjectInitialValue = (
  state: SubjectState,
): readonly [Atom.Atom<SubjectState>, SubjectState] => [subjectAtom, state];

/**
 * Switches the subject: the key comes from the caller, the subject travels redacted.
 *
 * A `Command.Service`, because the effect/ui factory refuses a body that needs a service such as the registry.
 * Its args hold `Schema.Redacted`, so the message log shows the placeholder and never an
 * attribute (BEH-QD-890). Its layer is {@link setSubjectLayer}, a top-level constant (AGENTS.md §3).
 */
export class SetSubject extends Command.Service<SetSubject>()("qadi/SetSubject", {
  args: {
    key: SubjectKey,
    subject: Schema.Option(Schema.Redacted(AuthSubjectWire)),
  },
}) {}

/**
 * The one write of the subject, capturing the `AtomRegistry` at build.
 *
 * Package-private: out of the barrel, reached by the decision layer. Built per request on
 * the server, so a request's subject never reaches another's registry.
 */
export const setSubjectLayer = SetSubject.toLayer(
  Effect.gen(function* () {
    const registry = yield* AtomRegistry.AtomRegistry;
    return (args) => Effect.sync(() => registry.set(subjectAtom, args));
  }),
);

/**
 * The registry's current subject state, which the decision fetcher compares keys against: the sandbox's while one
 * is set, else the real one.
 *
 * Package-private: out of the barrel.
 */
export const currentSubjectState: Effect.Effect<SubjectState, never, AtomRegistry.AtomRegistry> = Effect.gen(
  function* () {
    const registry = yield* AtomRegistry.AtomRegistry;
    return registry.get(askingSubject);
  },
);

/**
 * The registry's real subject state, whatever a sandbox is set: a sandbox's "as yourself" and its end by a subject
 * change read it.
 *
 * Package-private: out of the barrel.
 */
export const realSubjectState = (registry: AtomRegistry.AtomRegistry): SubjectState => registry.get(realSubject);

/**
 * Calls `listener` with the real subject state whenever it changes.
 *
 * Returns the unsubscription. Package-private: out of the barrel.
 */
export const onRealSubjectChange = (
  registry: AtomRegistry.AtomRegistry,
  listener: (state: SubjectState) => void,
): (() => void) => registry.subscribe(realSubject, listener);

/**
 * Sets, or with `undefined` clears, the subject every gate and the fetcher read in `registry`.
 *
 * The one write of {@link sandboxSubjectAtom}, called only by the development sandbox seam. It never writes the
 * real subject. Package-private: out of the barrel.
 */
export const setSandboxSubject = (
  registry: AtomRegistry.AtomRegistry,
  state: NonNullable<SubjectState> | undefined,
): void => registry.set(sandboxSubjectAtom, state);
