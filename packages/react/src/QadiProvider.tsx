"use client";
/**
 * The React binding.
 *
 * Built on `@effect/atom-react`: the subscription primitive is that
 * library's own `useAtomValue`, read through its `RegistryContext` rather
 * than the hand-rolled `useSyncExternalStore` call it replaced
 * ([ADR-QD-014](../../../spec/decisions/014-react-via-atoms.md)).
 *
 * **The registry below passes neither `scheduleTask` nor `defaultIdleTTL`,
 * and that is deliberate, not leftover.** Wiring idle-atom cleanup to
 * `@effect/atom-react`'s own `scheduleTask`/`defaultIdleTTL` — matching
 * `RegistryContext.ts`'s own default — was tried on the `spike/effect-atom-react`
 * branch and reverted: `scheduleTask` is not scoped to idle cleanup, it also
 * reroutes the registry's core sync/async dispatch through React's
 * low-priority scheduler, and doing so silently coalesced away a required
 * intermediate render under real network timing in
 * `examples/nextjs-newsroom`'s e2e suite (ADR-QD-014, AGENTS.md §13). That
 * gap is not closed. Idle-atom growth is instead bounded by the atom set's own
 * sweep (`QadiAtoms.ts`, [ADR-QD-148](../../../spec/decisions/148-the-atom-set-owns-its-eviction-sweep.md)),
 * which never touches dispatch, notification or the scheduler at all, and this
 * provider forks none.
 *
 * **The registry's lifetime is decided in `RegistryOwner.ts` and `RegistryLease.ts`.**
 * The owner builds, seeds, commits to and recycles the registry and imports no React;
 * the lease decides when; the provider builds one owner and forwards its commits,
 * holds and releases (ADR-QD-195, ADR-QD-199). The registry is kept for the provider's
 * life; when every effect of the provider has been cleaned up and none re-runs within a
 * macrotask (an unmount, or an `<Activity>` hidden for longer), it is recycled in place
 * with `reset()` rather than disposed or replaced, so a consumer revealed later still
 * reads a live one.
 * A recycle detaches any subscription a host holds directly on the registry
 * (`registry.subscribe`, or `mount`, reached through `RegistryContext`); this
 * package's own hooks have unsubscribed before it runs.
 */
import type { AuthSubject, GateRegistry } from "@qadi/core";
import { useAtomValue as useLibraryAtomValue } from "@effect/atom-react/Hooks";
import { RegistryContext } from "@effect/atom-react/RegistryContext";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { sandboxSlot as resolvedSandboxSlot } from "#sandbox";
import type { InitialValues } from "./HydrationEngine.ts";
import {
  instrumentedWriter,
  tellsInstrumentedInProduction,
  tellsUnwritableGateRegistry,
} from "./InstrumentationPlan.ts";
import {
  holdsHere,
  providerSignalReporter,
  providerSignals,
  SIGNALS,
} from "./DeveloperSignals.ts";
import type { ProviderSignal, ProviderSignalReporter } from "./DeveloperSignals.ts";
import { MissingQadiProviderError } from "./MissingQadiProviderError.ts";
import type { QadiAtoms } from "./QadiAtoms.ts";
import { makeRegistryOwner } from "./RegistryOwner.ts";
import type { RegistryOwner } from "./RegistryOwner.ts";
import type { SandboxOverride, SandboxSlotOf } from "./SandboxSeam.ts";
import { makeSubjectDecisions } from "./SeededQuestion.ts";
import { subjectsEqual } from "./SubjectAtom.ts";
import { GateScopeContext } from "./useGate.ts";

export interface QadiContextValue {
  readonly atoms: QadiAtoms;
  readonly registry: AtomRegistry.AtomRegistry;
  /**
   * The registry this subtree's guards write to: the provider's `gates` prop if
   * given, else `atoms.gates`.
   */
  readonly gates: GateRegistry;
}

const QadiContext = createContext<QadiContextValue | null>(null);

/**
 * The slot a provider builds, chosen by this package's `imports` map: the development-only override slot
 * under `development`, and none under every other condition (ADR-QD-248, INV-QD-501). This is the one file
 * that names the specifier, and the binding is annotated with the shared type so no emitted declaration does.
 */
const sandboxSlot: SandboxSlotOf = resolvedSandboxSlot;

/** What a provider without a slot subscribes to, and reads. */
const noListening = (): (() => void) => () => {};
const noOverride = (): SandboxOverride | undefined => undefined;

/**
 * Reads the enclosing guard context.
 *
 * Exported because the hooks live in a separate module; not part of the
 * package's public surface.
 */
export const useQadiContext = (hookName: string): QadiContextValue => {
  const value = useContext(QadiContext);
  if (value === null) throw new MissingQadiProviderError(hookName);
  return value;
};

/**
 * Reads the enclosing guard context, or `null` outside a provider.
 *
 * Package-private, for the one read that must work with and without a provider
 * (`useProvidedDevtoolsFeed`); every other hook throws through {@link useQadiContext}.
 */
export const useOptionalQadiContext = (): QadiContextValue | null => useContext(QadiContext);

/**
 * Subscribes to an atom in this context's registry and returns its current
 * value.
 *
 * A direct re-export of `@effect/atom-react`'s own `useAtomValue`, which
 * reads the registry from `RegistryContext` rather than an explicit
 * argument — every other call site in this package reads the registry
 * through `useQadiContext` only for other fields (`atoms`, `gates`), not
 * to pass it here.
 *
 * **Outside a `QadiProvider`, this is not `MissingQadiProviderError` the way
 * `useSubject`/`useGate`/`useDecisionSuspense` are.** Unlike those hooks, this
 * one never reads `QadiContext`, so it does not throw; it falls back to
 * `@effect/atom-react`'s module-scope default registry
 * (`RegistryContext.ts`), which — unlike the one `QadiProvider` builds below —
 * *is* constructed with `scheduleTask`/`defaultIdleTTL`, the exact scheduler
 * wiring this file's header explains was tried for this package's own
 * registry and reverted for dropping a required render under real timing. A
 * atom read this way outside a provider is therefore dispatched through
 * React's low-priority scheduler, not through whichever registry a
 * `QadiProvider` in the tree owns. This is intentional upstream behavior —
 * `@effect/atom-react`'s own default for any atom used without a provider —
 * not a bug in this re-export; call it only for atoms unrelated to a Qadi
 * registry, or from inside a `QadiProvider`.
 */
export const useAtomValue: <A>(atom: Atom.Atom<A>) => A = useLibraryAtomValue;

// Declared in `HydrationEngine.ts` so the engine imports nothing from this
// file (a type-only import still counts as a madge cycle, ADR-QD-037); its
// public home is unchanged.
export type { InitialValues } from "./HydrationEngine.ts";

// Declared in `MissingQadiProviderError.ts` so `useGate.ts` can throw it
// without importing this file (ADR-QD-037); its public home is unchanged.
export { MissingQadiProviderError } from "./MissingQadiProviderError.ts";

// Declared in `DeveloperSignals.ts`, the one module that writes to the console;
// its public types are named here, which is the form gate 13 reads.
export type { ProviderSignal, ProviderSignalReporter } from "./DeveloperSignals.ts";

export interface QadiProviderProps {
  /** The atom set for this authorization context, from `makeQadiAtoms`. */
  readonly atoms: QadiAtoms;
  /** The authenticated subject, or `undefined` while it is still loading. */
  readonly subject: AuthSubject | undefined;
  /**
   * Extra atom values to seed. Rarely needed; useful for server-rendered
   * decisions and for tests that want to assert on a settled state.
   *
   * They seed the registry at construction only. After a hide longer than a
   * macrotask the registry is recycled and they return to their defaults: a
   * hydration seed is not shown again, because a server seed is not an authority
   * and showing it again could paint an allow this client has since replaced. A
   * gate whose client cannot answer (no subject, or a resolver that never settles)
   * stays pending until it does.
   */
  readonly initialValues?: InitialValues;
  /**
   * Let `@qadi/devtools` enumerate and locate the guards in this subtree.
   *
   * **Off by default, and off means absent**: no guard registers, no marker
   * element is rendered, and the DOM is byte for byte what it was. A production
   * bundle that never passes this ships nothing extra.
   *
   * On, each `<Can>` and `<Cannot>` wraps its children in a `display: contents`
   * span — which generates no box, so it changes no layout — and every guard
   * records its policy, its resource and what it rendered. That is what the
   * React panel's per-instance list and its highlight lens read
   * ([ADR-QD-053](../../../spec/decisions/053-a-gate-can-be-found.md)).
   *
   * Guard it the way you guard the dock itself. It is a debug affordance, and
   * on a production page it hands any script a list of what the current user
   * may and may not do.
   *
   * It is a prop of each provider rather than a global, so it is per authorization
   * context — a multi-tenant application can instrument one provider without
   * instrumenting the others — and a test can turn it on without touching process
   * state. It is not a field of the context value: the provider resolves it once into
   * the writer its guards use, so toggling it hands consumers no new context value.
   */
  readonly instrument?: boolean;
  /**
   * The registry this subtree's guards write to, instead of `atoms.gates`.
   *
   * For one registry over several atom sets, such as a micro-frontend shell or a
   * multi-tenant debug page. `atoms.asked()` and this registry are then no longer
   * co-located, so the host owns that join. It must come from `makeGateRegistry()`:
   * a hand-built object cannot be written to, so its guards register nothing and
   * render no marker (a development warning says so). Build it once, at module
   * scope, like `makeQadiAtoms`; a registry rebuilt every render re-registers
   * every guard every render.
   */
  readonly gates?: GateRegistry;
  /**
   * Told what this provider detects, in place of its console warnings.
   *
   * Three situations: `InstrumentedInProduction` (`instrument` is `true`
   * outside development), `AtomsReplaced` (the `atoms` prop changed identity
   * after mount) and `UnwritableGateRegistry` (`instrument` is on and `gates`
   * was not built by `makeGateRegistry()`). Each arrives as `{ _tag }`.
   *
   * Supplying this replaces the development-mode console default for all three
   * and runs in production, exactly as `onHydrationMismatch` and
   * `onGateIdCollision` do, so a host can route them to telemetry. It is read
   * through a ref, so an inline callback does not re-run anything.
   *
   * `InstrumentedInProduction` is told once per provider mount. Without a
   * reporter its console line appears once per process, however many providers
   * mount.
   */
  readonly onDeveloperSignal?: ProviderSignalReporter;
  readonly children: ReactNode;
}

/**
 * Provides an authorization context to a subtree.
 *
 * Each provider owns its own registry, so two providers with different atoms
 * cannot see each other's decisions. That is what makes a multi-tenant
 * application safe by construction rather than by convention.
 */
export const QadiProvider = ({
  atoms,
  subject,
  initialValues,
  instrument = false,
  gates: gatesProp,
  onDeveloperSignal,
  children,
}: QadiProviderProps): ReactNode => {
  const gates = gatesProp ?? atoms.gates;
  // The one place a registry's writer is resolved (ARCH-49; ADR-QD-080's private
  // slot is unchanged). `undefined` when instrumentation is off, or when `gates`
  // is a registry this package did not build: either way nothing registers and no
  // marker renders.
  const writer = useMemo(() => instrumentedWriter(instrument, gates), [instrument, gates]);
  // Read through a ref, never a dependency: a reporter written inline changes
  // identity every render, and none of the effects below should re-run for it.
  const signalRef = useRef(onDeveloperSignal);
  signalRef.current = onDeveloperSignal;
  const report = (signal: ProviderSignal): void => {
    providerSignalReporter(signalRef.current)(signal);
  };
  // The subject is seeded at registry construction rather than written in an
  // effect, so the first render already has it. Writing it afterwards would
  // show every guarded control in its pending state for one frame. The owner is
  // built once per provider and kept for its life; a release recycles its registry
  // in place rather than replacing it, so `ownerRef` is never cleared.
  const ownerRef = useRef<RegistryOwner | undefined>(undefined);
  const owner = (ownerRef.current ??= makeRegistryOwner({ atoms, subject, initialValues }));
  const registry = owner.registry;

  // `makeQadiAtoms`'s own doc comment says to call it once per context, at
  // module scope — the owner above, and the registry it holds, are built once,
  // at mount, and never rebuilt for a later `atoms` prop. A caller who breaks that rule (an
  // inline `makeQadiAtoms(...)` call, or a genuine tenant switch) gets a
  // context silently holding the NEW atoms inside the OLD registry: the new
  // `initialValues` are never seeded, and decisions evaluated against the
  // previous atom set stay cached until this provider unmounts or its registry
  // is recycled. Warned in
  // development only — this is an invariant announced, not an assumption
  // remembered, matching the instrumentation signal's precedent for a rule
  // nothing else here enforces (DA-06). Detected in any environment and
  // reported through `DeveloperSignals.ts`, whose default speaks only in
  // development while a supplied reporter hears it in production too.
  //
  // Reverted from a render-phase write (ticket 34): that version reproducibly
  // hung an in-flight re-check forever on a page where `subject` never
  // changes at all — `settled()`'s listener never delivered the final answer
  // even though the underlying port request completed — confirmed by
  // bisecting `examples/nextjs-newsroom`'s "a seeded allow is replaced by
  // this client's own denial" e2e test down to this exact commit and
  // reproducing it with a clean rebuild in both directions. The render-phase
  // write's own guard (`previousSubject.current !== subject`) never even
  // fired in the failing case, so the regression is in some effect of
  // reading/writing the registry during render that this investigation did
  // not fully isolate before time ran out — recorded rather than silently
  // worked around. The previous subject's verdicts no longer show in that
  // window, because every gate reads its result as a re-check until the registry
  // holds the new subject (ADR-QD-218).
  useEffect(() => {
    owner.commit(atoms, subject, () => report(providerSignals.atomsReplaced()));
  }, [owner, atoms, subject]);

  // Told once per mount: the ref keeps a re-render, or `instrument` toggling off
  // and on, from telling a reporter twice. The console default is latched once
  // per process by `DeveloperSignals.ts`, which also says where the situation
  // exists: the signal's own row, not a check written here.
  const reportedInstrumented = useRef(false);
  useEffect(() => {
    if (
      tellsInstrumentedInProduction(
        instrument,
        holdsHere(SIGNALS.InstrumentedInProduction),
        reportedInstrumented.current,
      )
    ) {
      reportedInstrumented.current = true;
      report(providerSignals.instrumentedInProduction());
    }
  }, [instrument]);

  useEffect(() => {
    if (tellsUnwritableGateRegistry(instrument, writer)) {
      report(providerSignals.unwritableGateRegistry());
    }
  }, [instrument, gates]);

  // The last effect of the provider, so on a reveal it runs after every consumer
  // has subscribed. React runs the cleanup on a StrictMode double effect, on every
  // hide of an `<Activity>` and on unmount, and gives no sign which: the owner's
  // lease waits one macrotask, and a hold in between cancels the recycle.
  useEffect(() => {
    owner.hold();
    return () => owner.release();
  }, [owner]);

  // A ref, so a rebuilt equal subject keeps the scope's identity. It holds only what
  // was asked, never what was committed, so a render React discards cannot leave a
  // subject the next render reads as committed: that render compares against the
  // registry again.
  const asked = useRef(subject);
  if (!subjectsEqual(asked.current, subject)) asked.current = subject;
  const askedSubject = asked.current;

  // A ref, so the family and its atoms outlive a suspended render's retry. It holds a
  // factory keyed by the runtime, never a decision or a subject, so a render React
  // discards leaves nothing the next render reads as committed.
  const subjectDecisions = useRef<
    | {
        readonly runtime: QadiAtoms["runtime"];
        readonly open: ReturnType<typeof makeSubjectDecisions>;
      }
    | undefined
  >(undefined);
  if (subjectDecisions.current?.runtime !== atoms.runtime) {
    subjectDecisions.current = {
      runtime: atoms.runtime,
      open: makeSubjectDecisions(atoms.runtime),
    };
  }
  const subjectDecision = subjectDecisions.current.open;

  // One slot per provider, `undefined` outside development. Building it opens nothing, so a render
  // React discards leaves nothing behind. The override it holds is an atom set and a registry, never a
  // decision (ADR-QD-248).
  const slotRef = useRef<{ readonly slot: ReturnType<SandboxSlotOf> } | undefined>(undefined);
  const { slot } = (slotRef.current ??= { slot: sandboxSlot(() => asked.current) });
  const override = useSyncExternalStore(
    slot?.subscribe ?? noListening,
    slot?.current ?? noOverride,
    slot?.current ?? noOverride,
  );
  // An override ends with the subject it was entered beside: the cleanup runs when the provider's subject
  // id changes (the same id with other attributes keeps it) and when the provider unmounts.
  const subjectId = askedSubject?.id;
  useEffect(() => () => slot?.seam.leave(), [slot, subjectId]);
  // The slot is open while the provider is mounted and closed after it: a seam a script kept past the unmount takes no
  // override. Paired, so StrictMode's second setup of the same instance opens it again.
  useEffect(() => {
    slot?.open();
    return () => slot?.close();
  }, [slot]);

  // Memoised, or every render of the provider gives every consumer a new
  // context value and re-renders the whole guarded subtree.
  const value = useMemo(
    () => ({ atoms, registry, gates }),
    [atoms, registry, gates],
  );

  // What gates read through: the atoms and the once-resolved writer, on a context
  // of their own so the writer never reaches the public `value` above.
  const gateScope = useMemo(
    () => ({
      atoms,
      writer,
      subject: askedSubject,
      subjectDecision,
      override,
      sandbox: slot?.seam,
    }),
    [atoms, writer, askedSubject, subjectDecision, override, slot],
  );

  return (
    <RegistryContext.Provider value={registry}>
      <QadiContext.Provider value={value}>
        <GateScopeContext.Provider value={gateScope}>{children}</GateScopeContext.Provider>
      </QadiContext.Provider>
    </RegistryContext.Provider>
  );
};
