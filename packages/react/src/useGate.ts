"use client";
/**
 * The one hook every gate kind reads, identifies and registers through, and its
 * one-question door.
 *
 * Above `QadiAtoms.ts`, so {@link GateAtoms} is taken from it and cannot drift.
 * Out of the barrel (AGENTS.md §9): the kind is not a caller's to choose, and a
 * consumer able to pass one could register a `<Can>` that does not exist.
 * {@link GateScopeContext} is internal, so the writer never reaches the public
 * `QadiContextValue` (ADR-QD-111).
 *
 * `useGate` is the one-question door into {@link useGates}: every single-question
 * surface (`Can`, `Cannot`, `useCan`, `useDecision`, `useDecisionSuspense`,
 * `useProjected`) calls it naming itself, so one instance registers once, as
 * itself. That matters because the surfaces nest: `Can` used to call
 * `useDecision`, and `useCan` still would, so registering inside `useDecision`
 * and again inside its callers would report one `<Can>` as two instances, one of
 * them mislabelled. `useDecision` is simply the case whose name is `"useDecision"`.
 *
 * The read, the identity, the kind's facts and the registration all live in this
 * module's `useGates`, which reads the result once with `outcomeOf` and registers
 * through the write side's `reconcile`; the one object it returns is both what
 * the registry records and what the surface renders from, so the panel and the
 * guard cannot disagree about what is on screen.
 */
import type {
  AuthSubject,
  DecisionOutcome,
  DecisionResult,
  GateKind,
  GateWriter,
  Policy,
  Resource,
} from "@qadi/core";
import { bindingObligations, decisionIdOf, outcomeOf } from "@qadi/core";
import { useAtomValue } from "@effect/atom-react/Hooks";
import * as Record from "effect/Record";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { RefObject } from "react";
import { awaitingSubject, subjectPending } from "./SubjectPending.ts";
import { KIND_FACTS, reconcile } from "./GateWriter.ts";
import type { GateWanted, Registered } from "./GateWriter.ts";
import { MissingQadiProviderError } from "./MissingQadiProviderError.ts";
import type { QadiAtoms } from "./QadiAtoms.ts";
import type { AskedQuestion } from "./QuestionBook.ts";
import type { SandboxOverride, SandboxSeam } from "./SandboxSeam.ts";

/**
 * Whether an outcome is an allow with no binding (non-advisory) obligation left to discharge.
 *
 * The one reading of "allowed" that `useCan`, `Can` and `useProjected` share (BEH-QD-068,
 * BEH-QD-893): a guard cannot discharge a duty, so an obligated allow is never shown as a
 * plain one, as `@qadi/effect-ui`'s `gate` reads it. An advisory-only allow is still an allow.
 */
export const isUnencumberedAllow = (
  outcome: DecisionOutcome,
): outcome is Extract<DecisionOutcome, { readonly _tag: "Allowed" }> =>
  outcome._tag === "Allowed" && bindingObligations(outcome.decision.obligations).length === 0;

/**
 * Registers a guard's wanted registrations with `writer` while it is mounted.
 *
 * `wanted` is keyed by gate id, so an id is stated once and cannot repeat. One hook
 * asking several questions (`usePolicies`, `useQuestions`) registers one instance per
 * question, each under its own id; a single-question guard passes a map of one, so
 * there is one lifecycle implementation and not two.
 *
 * The registration effect runs after every commit with that commit's own `wanted`, and
 * `reconcile` registers what is new, unregisters what is gone or changed, and tells each
 * kept handle its state: an unchanged identity and an unchanged state make no notifying
 * call, because the handle decides equality. The teardown keyed on `writer`
 * is declared first and is the one place registrations end on unmount or a writer
 * change, because an effect's cleanup is React's only unmount signal and also runs
 * before every re-run, so folding it into the registration effect would re-register on
 * every commit.
 *
 * `writer` is `undefined` when instrumentation is off, and then every effect
 * returns immediately: the hooks run unconditionally because the rules of hooks
 * do not bend for a debug feature, and what the flag changes is what they do.
 *
 * The hook keeps one ref, `registered`, which holds its registrations (each carrying
 * the identity it was made for) and nothing beyond them. Tests pin what registers and
 * when it ends; that the ref holds nothing beyond its registrations is kept by review
 * and not by a test or a gate.
 */
export const useGateRegistrations = (
  writer: GateWriter | undefined,
  wanted: ReadonlyMap<string, GateWanted>,
): void => {
  const registered = useRef<ReadonlyMap<string, Registered>>(new Map());

  // The writer going away, or the hook unmounting, ends every registration.
  useEffect(() => {
    if (writer === undefined) return;
    // Read when the cleanup runs, not when the effect does: `reconcile` replaces
    // the map in the ref, so one captured here would never hold a handle.
    return () => {
      for (const { handle } of registered.current.values()) handle.unregister();
      registered.current = new Map();
    };
  }, [writer]);

  // After every commit, with no dependency list: what to register, update or end is
  // decided by `reconcile` from this commit's `wanted` and the registrations held.
  useEffect(() => {
    if (writer === undefined) return;
    registered.current = reconcile(writer, registered.current, wanted);
  });
};

/**
 * The two openers a gate reads through, and the subject atom it compares the
 * asked subject with, taken from {@link QadiAtoms} so they cannot drift (ARCH-76).
 */
export type GateAtoms = Pick<QadiAtoms, "decision" | "decisions" | "subject">;

/**
 * What a gate needs from its provider: the atoms to read through and the writer
 * to register with.
 *
 * `writer` is `undefined` whenever the provider is not instrumented, or when its
 * registry was not built by `makeGateRegistry`; either way nothing registers and
 * no marker renders (ADR-QD-111, AGENTS.md §13).
 */
export interface GateScope {
  readonly atoms: GateAtoms;
  readonly writer: GateWriter | undefined;
  /**
   * The subject the provider was asked for, held by equivalence; compared with
   * the registry's to tell a pending change.
   */
  readonly subject: AuthSubject | undefined;
  /**
   * Opens the decision of a question for a subject the registry may not hold yet:
   * the suspending reader's read while a subject change is pending (ADR-QD-218).
   */
  readonly subjectDecision: (
    question: AskedQuestion,
    subject: AuthSubject | undefined,
  ) => Atom.Atom<DecisionResult>;
  /**
   * The sandbox override while one is set, development only (ADR-QD-248).
   *
   * A gate then renders this atom set's answer, read from this registry, and still reads the host's
   * so the host's question stays mounted and leaving asks nothing again. Always `undefined` outside
   * development, where the provider has no slot.
   */
  readonly override: SandboxOverride | undefined;
  /** The seam the provider's feed hands the island; `undefined` outside development. */
  readonly sandbox: SandboxSeam | undefined;
}

/**
 * The context `QadiProvider` provides a {@link GateScope} through.
 *
 * Only `QadiProvider` provides it, and it is internal: the writer must never
 * reach `QadiContextValue`, which is public through `useQadiContext`, because a
 * consumer able to reach the writer could register a `<Can>` that does not exist
 * (ADR-QD-080, ADR-QD-099).
 */
export const GateScopeContext = createContext<GateScope | null>(null);

/** What one question's gate gives the surface that asked it. */
export interface GateRead {
  /**
   * This question's decision atom. A surface that must suspend on it
   * (`useDecisionSuspense`) suspends on this one and opens none of its own.
   */
  readonly atom: Atom.Atom<DecisionResult>;
  /** The raw result, for `useDecision`, which hands it on unread (ADR-QD-017's opt-in). */
  readonly result: DecisionResult;
  /** What the result means: the one read every other surface renders from. */
  readonly outcome: DecisionOutcome;
  /** React's own id for this instance, so a marker can be labelled with it. */
  readonly id: string;
  /**
   * Attached to the marker element, or `undefined` when uninstrumented.
   *
   * `undefined` rather than an unused ref, so a component can tell whether to
   * render a marker at all by asking one question, and so an uninstrumented
   * tree renders byte for byte what it rendered before.
   */
  readonly ref: RefObject<HTMLSpanElement | null> | undefined;
}

/** What {@link useGates} returns: the group's raw record, and one read per question. */
export interface Gates<K extends string> {
  /** The group's raw results, which the grouped hooks hand back unread (ADR-QD-093(d)). */
  readonly results: Readonly<Record<string, DecisionResult>>;
  readonly entries: Readonly<Record<K, GateRead>>;
}

/**
 * A result not yet in the group.
 *
 * Fail-closed: `outcomeOf` reads an `Initial` as `Pending`, never `Allowed`, so
 * a question the group does not yet hold is treated as not known yet.
 */
const NOT_YET: DecisionResult = AsyncResult.initial();

/** What an override's group reads before its registry has answered: every question not yet there. */
const NO_RESULTS: Readonly<Record<string, DecisionResult>> = {};

const noUnsubscribe = (): void => {};

/**
 * Reads an atom from a registry that is not the context's, or `undefined` while there is none.
 *
 * Only a sandbox override reads this way: the library's `useAtomValue` reads the context's registry,
 * which stays the host's. It is an external-store read of one atom, holds nothing of its own, and
 * is called on every render so the hook order never depends on whether an override is set.
 */
const useRegistryValue = <A>(
  registry: AtomRegistry.AtomRegistry | undefined,
  atom: Atom.Atom<A> | undefined,
): A | undefined => {
  const subscribe = useCallback(
    (notify: () => void) =>
      registry === undefined || atom === undefined ? noUnsubscribe : registry.subscribe(atom, notify),
    [registry, atom],
  );
  const read = useCallback(
    () => (registry === undefined || atom === undefined ? undefined : registry.get(atom)),
    [registry, atom],
  );
  return useSyncExternalStore(subscribe, read, read);
};

/** The enclosing scope, or `MissingQadiProviderError` naming `kind` outside a provider. */
export const useGateScope = (kind: GateKind): GateScope => {
  const scope = useContext(GateScopeContext);
  if (scope === null) throw new MissingQadiProviderError(kind);
  return scope;
};

/**
 * Reads a set of questions, identifies each as a gate, and registers them while
 * instrumentation is on.
 *
 * The one hook every gate kind goes through: the grouped read, the per-entry
 * atom lookup, {@link GateIdentity} construction, the kind's facts, the marker
 * ref, and registration. A one-question surface passes a record of one. Every
 * hook runs unconditionally, because the rules of hooks do not bend for a debug
 * feature; what the flag changes is what the effects *do*, which is nothing when
 * the writer is `undefined`.
 *
 * Each entry's result is read once, with `outcomeOf`, and that one object is both
 * what the registry records (`outcome._tag`) and what the surface renders from,
 * so the panel and the guard cannot disagree about what is on screen. The results
 * are read as a re-check while the provider's subject is not yet the registry's
 * (ADR-QD-218).
 */
export const useGates = <K extends string>(
  kind: GateKind,
  questions: Readonly<Record<K, AskedQuestion>>,
): Gates<K> => {
  const scope = useGateScope(kind);
  const { wraps, grouped } = KIND_FACTS[kind];
  // A performance hoist, not the source of correctness: the atom set's `decisions`
  // family keys structurally, so a fresh call every render returns the same atom.
  const group = useMemo(() => scope.atoms.decisions(questions), [scope.atoms, questions]);
  // The host's read stays mounted whatever renders, so a sandbox leaves the host's questions answered
  // and leaving it re-asks none (ADR-QD-248).
  const hostResults = useAtomValue(group);
  const hostHeld = useAtomValue(scope.atoms.subject);
  const over = scope.override;
  const overGroup = useMemo(() => over?.atoms.decisions(questions), [over, questions]);
  const overResults = useRegistryValue(over?.registry, overGroup);
  const overHeld = useRegistryValue(over?.registry, over?.atoms.subject);
  const results = over === undefined ? hostResults : (overResults ?? NO_RESULTS);
  const pending =
    over === undefined
      ? subjectPending(scope.subject, hostHeld)
      : subjectPending(over.subject, overHeld);
  // Memoised, so a re-render that changes nothing keeps the record it handed out: a
  // consumer keying an effect on it must not loop while the window lasts.
  const marked = useMemo(
    () => (pending ? Record.map(results, (result) => awaitingSubject(result, pending)) : results),
    [results, pending],
  );
  // `id` stays React's raw `useId`: it is hydration-stable and is what
  // `data-qadi-gate` renders. Only the registry rewrites an id, and only on a
  // collision (ADR-QD-080).
  const base = useId();
  const marker = useRef<HTMLSpanElement | null>(null);
  // Keyed on `group`, not `questions`, so an equal re-render, which yields the
  // same group, looks nothing up. This is the identity `sameIdentity` compares,
  // and the group atom stands for the structural question set.
  const atomOf = useMemo(
    () =>
      Record.map(questions, (question) =>
        scope.atoms.decision(question.policy, question.resource),
      ),
    [scope.atoms, group],
  );

  // One pass over the questions: each name yields what the surface reads and what the
  // registry is asked to hold, both built from the same values.
  const asked = Record.map(
    questions,
    (question, name): { readonly entry: GateRead; readonly want: GateWanted } => {
      const result = marked[name] ?? NOT_YET;
      const outcome = outcomeOf(result);
      const id = grouped ? `${base}/${name}` : base;
      return {
        entry: {
          atom: atomOf[name],
          result,
          outcome,
          id,
          ref: scope.writer !== undefined && wraps ? marker : undefined,
        },
        want: {
          identity: {
            kind,
            atom: atomOf[name],
            policy: question.policy,
            resource: question.resource,
            marker,
          },
          state: outcome._tag,
          decisionId: decisionIdOf(outcome),
        },
      };
    },
  );
  const entries = Record.map(asked, (gate) => gate.entry);
  const wanted = new Map(
    Record.collect(asked, (_name, gate): readonly [string, GateWanted] => [
      gate.entry.id,
      gate.want,
    ]),
  );
  useGateRegistrations(scope.writer, wanted);

  return { results: marked, entries };
};

/** Reads one question's decision, and registers the reader while instrumentation is on. */
export const useGate = (kind: GateKind, policy: Policy, resource?: Resource): GateRead => {
  // Memoised on the policy and resource, so a hoisted policy keeps one record and
  // therefore one group.
  const questions = useMemo(() => ({ question: { policy, resource } }), [policy, resource]);
  return useGates(kind, questions).entries.question;
};
