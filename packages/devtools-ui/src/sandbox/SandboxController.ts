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
 * Commands run one at a time, so a rebuild begun by a fault change cannot interleave with a command.
 */
import {
  CandidateSubject,
  Hold,
  applyFaults,
  candidateSubjectOf,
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
  SandboxInputs,
  SandboxRefusal,
} from "./SandboxService.ts";

const done: SandboxCommandResult = { _tag: "Done" };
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

/** A controller without its build marker, which `SandboxLive.ts` adds. */
export const makeSandboxController = Effect.fn("qadi.devtools-ui.sandboxController")(function* (
  inputs: SandboxInputs,
): Effect.fn.Return<Omit<SandboxController, "build">, never, Scope.Scope> {
  const { model, seam } = inputs;
  const lock = Semaphore.makeUnsafe(1);
  const latches = new Map<string, Latch.Latch>();
  let state: Sandbox | undefined = undefined;
  let stops: Array<() => void> = [];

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
        layer: sandboxLayer(next, { lane: model.sandboxLane, latches, answered }),
        subject: candidateSubjectOf(next.subject),
      }),
    ).pipe(
      Effect.match({
        onFailure: (reason) => {
          state = previous;
          return refused(reason);
        },
        onSuccess: () => done,
      }),
    );
  };

  /** Every way out: nothing is left held, armed or entered, and a controller never started has nothing to end. */
  const endNow = (): void => {
    const was = state;
    state = undefined;
    for (const stop of stops.splice(0)) stop();
    if (was !== undefined) {
      seam?.leave();
      model.faults.reset();
    }
    for (const latch of latches.values()) latch.openUnsafe();
    latches.clear();
    answered.clear();
  };
  const end: Effect.Effect<void> = lock.withPermits(1)(Effect.sync(endNow));
  yield* Effect.addFinalizer(() => end);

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

  const start = lock.withPermits(1)(
    Effect.gen(function* () {
      if (seam === undefined) return refused("NoBinding");
      if (state !== undefined) return done;
      const yourself = seam.yourself();
      if (Result.isFailure(yourself)) return refused(yourself.failure);
      const faults = model.faults.getSnapshot();
      const source: SandboxSource = { _tag: "Fixtures" };
      if (Result.isFailure(applyFaults(source._tag, faults))) return refused("FaultsRefused");
      const entered = yield* enter({
        subject: CandidateSubject.Typed({ subject: yourself.success }),
        asYourself: true,
        source,
        faults,
        holds: HashMap.empty(),
        activatedAt: yield* Clock.currentTimeMillis,
      });
      if (entered._tag === "Done") {
        // A change of the binding's override that this controller did not make ends the sandbox; a rebuild keeps it active.
        stops.push(
          seam.subscribe(() => {
            if (state !== undefined && !seam.active()) Effect.runFork(end);
          }),
          model.faults.subscribe(() => Effect.runFork(refit)),
        );
      }
      return entered;
    }),
  );

  return {
    start: () => start,
    reset: () => end.pipe(Effect.as(done)),
    setSubject: (subject) =>
      whenStarted((current) => enter({ ...current, subject, asYourself: false })),
    setSource: (source) =>
      whenStarted((current) =>
        Result.isFailure(applyFaults(source._tag, current.faults))
          ? Effect.succeed(refused("FaultsRefused"))
          : enter({ ...current, source }),
      ),
    hold: (key, hold) =>
      whenStarted((current) => {
        // A `Rechecking` hold answers the first ask after it, so the key is forgotten before the rebuild.
        answered.delete(key);
        return enter({ ...current, holds: HashMap.set(current.holds, key, hold) });
      }),
    release: (key) =>
      whenStarted((current) =>
        Effect.sync(() => {
          // No rebuild: opening the latch settles the waiting ask, and the held keys are the next rebuild's.
          latches.get(key)?.openUnsafe();
          state = { ...current, holds: HashMap.remove(current.holds, key) };
          return done;
        }),
      ),
  };
});
