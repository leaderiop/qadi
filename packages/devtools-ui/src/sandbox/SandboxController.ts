/**
 * The sandbox's commands: start, reset, subject, source, holds, over one binding's seam.
 *
 * One controller per run of a mount, in the run's scope. It owns what outlives a rebuild of the sandbox's layer, the
 * latches of the held questions and the keys whose first ask was answered, and rebuilds the layer through
 * `sandboxLayer` on every change, handing it and the subject to the seam. It never decides a guard: a verdict is the
 * binding's, asked in the sandbox's environment (ADR-QD-248, BEH-QD-1033, INV-QD-478).
 *
 * Every way out of the sandbox is the one `end`: a reset, the scope closing (an unmount, a change of the subject key,
 * a closing mount), and the binding announcing that its override ended by itself. It opens every latch before the
 * seam is left, so a held guard settles to its live verdict, and it disarms the faults the sandbox shared with the
 * Simulator. The controller holds no storage module: nothing it does survives a reload (T-126-93, T-126-94).
 *
 * The controller is also the one holder of what the sandbox is now: `state` publishes the sandbox and the time its snapshot
 * was first held, and `events` tells the mount's announcer which moment was just reached, so the Sandbox tab, the strip and
 * the tablist read one value and a sentence is said once however the command was pressed. It holds no words.
 *
 * A directory subject is a real subject, so choosing one needs the who-can grant, and the grant's withdrawal ends a sandbox that
 * decides as one, announced once (BEH-QD-1041, INV-QD-498). Every layer the controller builds carries the build's own number, so no
 * two lane entries of one run share an evaluation id across a switch, a hold or a fault.
 *
 * Commands run one at a time, so a rebuild begun by a fault change cannot interleave with a command.
 */
import {
  CandidateSubject,
  Grant,
  Hold,
  applyFaults,
  candidateSubjectOf,
  makeExternalStore,
  sandboxLayer,
} from "@qadi/devtools";
import type { Sandbox, SandboxSource } from "@qadi/devtools";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import type * as Latch from "effect/Latch";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Semaphore from "effect/Semaphore";
import type * as Scope from "effect/Scope";
import type {
  SandboxCommandResult,
  SandboxController,
  SandboxEvent,
  SandboxInputs,
  SandboxRefusal,
  SandboxStart,
  SandboxState,
} from "./SandboxService.ts";

const done: SandboxCommandResult = { _tag: "Done" };
const NO_SANDBOX: SandboxState = { sandbox: undefined, capturedAt: undefined };
const refused = (reason: SandboxRefusal): SandboxCommandResult => ({ _tag: "Refused", reason });

/** The questions whose first ask has begun, which tells the controller when to ask a `Rechecking` hold's question again. */
class AnsweredKeys extends Set<string> {
  private readonly onFirst: (key: string) => void;
  constructor(onFirst: (key: string) => void) {
    super();
    this.onFirst = onFirst;
  }
  override add(key: string): this {
    const known = this.has(key);
    super.add(key);
    if (!known) this.onFirst(key);
    return this;
  }
}

/** A controller without its build marker and its fault arming, which `SandboxLive.ts` adds. */
export const makeSandboxController = Effect.fn("qadi.devtools-ui.sandboxController")(function* (
  inputs: SandboxInputs,
): Effect.fn.Return<Omit<SandboxController, "build" | "faults">, never, Scope.Scope> {
  const { model, seam, operator } = inputs;
  const lock = Semaphore.makeUnsafe(1);
  const latches = new Map<string, Latch.Latch>();
  let state: Sandbox | undefined = undefined;
  // How many layers this run has built, so an evaluation id is never repeated by a rebuild (a switch, a hold, a fault).
  let builds = 0;
  let stops: Array<() => void> = [];
  const store = makeExternalStore<SandboxState>(NO_SANDBOX);
  const listeners = new Set<(event: SandboxEvent) => void>();
  // The capture the sandbox's snapshot answers from, and when the dock first held it; the stamp is kept while it is the same capture.
  let stampedFor: object | undefined = undefined;
  let stampedAt: number | undefined = undefined;

  const emit = (event: SandboxEvent): void => {
    for (const listener of Array.from(listeners)) listener(event);
  };
  const capturedAtNow = (): number | undefined => (state?.source._tag === "Snapshot" ? stampedAt : undefined);
  /** Publishes what the sandbox is now, a new value only when it moved. */
  const publish = (): void => store.set(state === undefined ? NO_SANDBOX : { sandbox: state, capturedAt: capturedAtNow() });
  /** The time `source`'s capture was first held: now for a capture not yet stamped, `undefined` for fixtures. */
  const stamp = (source: SandboxSource): Effect.Effect<void> =>
    source._tag !== "Snapshot" || (source.answers === stampedFor && stampedAt !== undefined)
      ? Effect.void
      : Effect.map(Clock.currentTimeMillis, (now) => {
          stampedFor = source.answers;
          stampedAt = now;
        });

  const answered = new AnsweredKeys((key) => {
    const hold = state === undefined ? Option.none() : HashMap.get(state.holds, key);
    if (Option.isSome(hold) && Hold.$is("Rechecking")(hold.value)) seam?.reask(key);
  });

  /**
   * Enters `next` and keeps it when the binding takes it; the sandbox is as it was when it does not.
   *
   * `next` is held before the binding is handed its layer, because a guard may ask the moment the override is set and the
   * first ask of a `Rechecking` hold looks the hold up in what is held now.
   */
  const enter = (next: Sandbox): Effect.Effect<SandboxCommandResult> => {
    if (seam === undefined) return Effect.succeed(refused("NoBinding"));
    const previous = state;
    state = next;
    return Effect.suspend(() =>
      seam.enter({
        layer: sandboxLayer(next, { lane: model.sandboxLane, latches, answered, operator, build: (builds += 1) }),
        subject: candidateSubjectOf(next.subject),
      }),
    ).pipe(
      Effect.match({
        onFailure: (reason) => {
          state = previous;
          return refused(reason);
        },
        onSuccess: () => {
          publish();
          return done;
        },
      }),
    );
  };

  /** Every way out: nothing is left held, armed or entered, and a controller never started has nothing to end. Answers whether one was. */
  const endNow = (): boolean => {
    const was = state;
    state = undefined;
    for (const stop of stops.splice(0)) stop();
    // Every latch opens before the seam is left: the binding closes the override's evaluator when it is left, and a held ask
    // released after that would resume against a scope that is closing (IN-B-01).
    for (const latch of latches.values()) latch.openUnsafe();
    latches.clear();
    answered.clear();
    if (was !== undefined) {
      seam?.leave();
      model.faults.reset();
    }
    publish();
    return was !== undefined;
  };
  /** The one end, telling the announcer which end it was when one happened: `undefined` is the scope closing, which has no one left to tell. */
  const endTelling = (said: "Reset" | "Ended" | "Withdrawn" | undefined): Effect.Effect<void> =>
    lock.withPermits(1)(
      Effect.sync(() => {
        if (endNow() && said !== undefined) emit({ _tag: said });
      }),
    );
  const end = endTelling(undefined);
  yield* Effect.addFinalizer(() => end);

  /** Whether the viewer holds the who-can grant, which a directory subject needs (INV-QD-498). */
  const whoCanGranted = (): boolean => Grant.$is("Granted")(model.grants.getSnapshot().whoCan);
  /** Ends the sandbox when it decides as a directory subject the grant no longer allows; read inside the lock, so a switch in flight is seen. */
  const endIfWithdrawn = lock.withPermits(1)(
    Effect.sync(() => {
      if (state?.subject._tag === "Directory" && !whoCanGranted() && endNow()) emit({ _tag: "Withdrawn" });
    }),
  );

  /** Rebuilds the entered sandbox from the faults armed now, unless the source cannot take them. */
  const refit = lock.withPermits(1)(
    Effect.suspend(() => {
      const current = state;
      if (current === undefined) return Effect.void;
      const faults = model.faults.getSnapshot();
      return Result.isFailure(applyFaults(current.source._tag, faults))
        ? Effect.void
        : Effect.asVoid(enter({ ...current, faults }));
    }),
  );

  const whenStarted = (
    change: (current: Sandbox) => Effect.Effect<SandboxCommandResult>,
  ): Effect.Effect<SandboxCommandResult> =>
    lock.withPermits(1)(
      Effect.suspend(() => (state === undefined ? Effect.succeed(refused("NotStarted")) : change(state))),
    );

  const start = (settings?: SandboxStart) =>
    lock.withPermits(1)(
    Effect.gen(function* () {
      if (seam === undefined) return refused("NoBinding");
      if (state !== undefined) return done;
      const chosen = settings?.subject;
      if (chosen === undefined && settings?.decide === "Another") return refused("NoSubjectChosen");
      if (chosen?._tag === "Directory" && !whoCanGranted()) return refused("DirectoryNotGranted");
      const decided =
        chosen === undefined
          ? Result.map(seam.yourself(), (subject) => ({ subject: CandidateSubject.Typed({ subject }), asYourself: true, pin: undefined }))
          : Result.succeed({ subject: chosen, asYourself: false, pin: settings?.pin });
      if (Result.isFailure(decided)) return refused(decided.failure);
      const faults = model.faults.getSnapshot();
      const source: SandboxSource = settings?.source ?? { _tag: "Fixtures" };
      if (Result.isFailure(applyFaults(source._tag, faults))) return refused("FaultsRefused");
      yield* stamp(source);
      const entered = yield* enter({
        ...decided.success,
        source,
        faults,
        holds: HashMap.empty(),
        activatedAt: yield* Clock.currentTimeMillis,
      });
      if (entered._tag === "Done") {
        // A change of the binding's override that this controller did not make ends the sandbox; a rebuild keeps it active.
        stops.push(
          seam.subscribe(() => {
            if (state !== undefined && !seam.active()) Effect.runFork(endTelling("Ended"));
          }),
          model.faults.subscribe(() => Effect.runFork(refit)),
          model.grants.subscribe(() => Effect.runFork(endIfWithdrawn)),
        );
        if (state !== undefined) emit({ _tag: "Started", sandbox: state });
      }
      return entered;
    }),
    );

  /** Tells the announcer a command that changed the sandbox took, and answers what the command answered. */
  const saying =
    (said: () => SandboxEvent | undefined) =>
    (result: SandboxCommandResult): SandboxCommandResult => {
      const event = result._tag === "Done" ? said() : undefined;
      if (event !== undefined) emit(event);
      return result;
    };
  const switched = (): SandboxEvent | undefined =>
    state === undefined ? undefined : { _tag: "Switched", sandbox: state, capturedAt: capturedAtNow() };

  return {
    state: { subscribe: store.subscribe, getSnapshot: store.getSnapshot },
    events: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    yourself: () => (seam === undefined ? Result.fail("NoBinding") : seam.yourself()),
    start,
    reset: () => endTelling("Reset").pipe(Effect.as(done)),
    setSubject: (subject, pin) =>
      whenStarted((current) =>
        subject._tag === "Directory" && !whoCanGranted()
          ? Effect.succeed(refused("DirectoryNotGranted"))
          : enter({ ...current, subject, asYourself: false, pin }).pipe(Effect.map(saying(switched))),
      ),
    decideAsYourself: () =>
      whenStarted((current) => {
        if (seam === undefined) return Effect.succeed(refused("NoBinding"));
        const yourself = seam.yourself();
        if (Result.isFailure(yourself)) return Effect.succeed(refused(yourself.failure));
        return current.asYourself
          ? Effect.succeed(done)
          : enter({ ...current, subject: CandidateSubject.Typed({ subject: yourself.success }), asYourself: true, pin: undefined }).pipe(
              Effect.map(saying(switched)),
            );
      }),
    setSource: (source) =>
      whenStarted((current) =>
        Result.isFailure(applyFaults(source._tag, current.faults))
          ? Effect.succeed(refused("FaultsRefused"))
          : stamp(source).pipe(
              Effect.andThen(enter({ ...current, source })),
              Effect.map(saying(switched)),
            ),
      ),
    hold: (key, hold) =>
      whenStarted((current) => {
        // A `Rechecking` hold answers the first ask after it, so the key is forgotten before the rebuild.
        answered.delete(key);
        return enter({ ...current, holds: HashMap.set(current.holds, key, hold) }).pipe(
          Effect.map(saying(() => ({ _tag: "Held", key, hold }))),
        );
      }),
    release: (key) =>
      whenStarted((current) =>
        Effect.sync(() => {
          // No rebuild: opening the latch settles the waiting ask, and the held keys are the next rebuild's.
          latches.get(key)?.openUnsafe();
          const held = HashMap.has(current.holds, key);
          state = { ...current, holds: HashMap.remove(current.holds, key) };
          publish();
          if (held) emit({ _tag: "Released", key });
          return done;
        }),
      ),
  };
});
