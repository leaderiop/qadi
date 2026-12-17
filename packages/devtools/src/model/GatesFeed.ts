/**
 * The dock's gate-registry watch and questions thunk, owned by a scope, with one failure policy.
 *
 * ADR-QD-162's watch left `DockModel` and the thunk left the diagnostics poll, where a
 * throw stopped every tab (ADR-QD-169). Both are host code, so both are guarded and a
 * throw is a statement in the snapshot, never a stop: nothing the host throws from the
 * registry or the thunk leaves `makeGatesFeed`, `configure`, a registry listener or a tick.
 * Every listener on the feed's own `subscribe` is called, even when one throws. The
 * listeners are the caller's, so what they threw is not stated but rethrown afterwards out
 * of whatever published (`configure`, a tick, or the host registry's own notification
 * through the registry listener), one value as itself and several as one `AggregateError`.
 * The rest of that call does not run, so one thrown on a tick ends the questions cadence
 * without a statement.
 *
 * The thunk has a cadence of its own because `asked()` has no change signal. Its first
 * tick is one interval after it starts, since each `configure` that hands a new thunk
 * reads it itself. A tick whose answer equals the last, or whose failure has the same key,
 * reads nothing else and publishes nothing. Two failures compare by a key (an error's name
 * and message, else its rendering), because one throw reads the same from any call path
 * where its rendered stack does not.
 *
 * Exported from the package root (ADR-QD-173): a shell builds it in a scope it owns.
 */
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Result from "effect/Result";
import * as Schedule from "effect/Schedule";
import type * as Scope from "effect/Scope";
import { causeMessage } from "@qadi/core";
import type { GateRegistry } from "@qadi/core";
import { makeConfigure } from "./ConfigurePrologue.ts";
import { makeExternalStore, makePairWriter, sameFields } from "./ExternalStore.ts";
import {
  AskedRead,
  RegistryRead,
  type AskedQuestionLike,
  type GatesSnapshot,
} from "./Gates.ts";
import { checkedIntervalMillis } from "./IntervalBound.ts";
import { makeSupersedingRun } from "./SupersedingRun.ts";

/**
 * How often the gates feed reads a questions thunk when the host names no interval, in milliseconds.
 *
 * Its own constant, not the diagnostics poll's: the questions and the diagnostics are two sources
 * with two cadences, and the gates feed owes the poll nothing.
 */
export const DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000;

/**
 * What a host hands over: a registry to watch, and questions either as a list or as a thunk to read.
 *
 * Each field is compared by identity, so a host that configures on every render memoises it
 * (ADR-QD-192): a list or thunk rebuilt each render is a move each render.
 */
export interface GatesFeedInputs {
  readonly gates?: GateRegistry | undefined;
  readonly questions?: (() => ReadonlyArray<AskedQuestionLike>) | undefined;
  /**
   * Questions asked elsewhere, usually a reading's.
   *
   * They win over `questions`, whose thunk is then neither read nor ticked: a list that is
   * handed leaves nothing to poll. The list is kept by identity, since the host's own array is
   * what the join shows.
   */
  readonly supplied?: ReadonlyArray<AskedQuestionLike> | undefined;
  /**
   * The thunk's cadence, an integer in `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]` that `configure`
   * refuses outside it. Defaults to `DEFAULT_QUESTIONS_INTERVAL_MILLIS`.
   */
  readonly intervalMillis?: number | undefined;
}

/**
 * The one normaliser of the gates feed's inputs.
 *
 * An omitted field and one holding `undefined` become one field, so the feed holds a complete
 * record and compares it field by field. The declared return type makes a new input a compile
 * error until it is listed here (ADR-QD-192). An interval outside `IntervalBound.ts`'s range throws
 * here, before anything moves (DVMOD-07).
 */
export const completeGatesInputs = (inputs: GatesFeedInputs): Required<GatesFeedInputs> => {
  checkedIntervalMillis("makeGatesFeed", "intervalMillis", inputs.intervalMillis, DEFAULT_QUESTIONS_INTERVAL_MILLIS);
  return {
    gates: inputs.gates,
    questions: inputs.questions,
    supplied: inputs.supplied,
    intervalMillis: inputs.intervalMillis,
  };
};

export interface GatesFeed {
  /**
   * Registers a listener, and returns the function that removes it. Every listener is
   * called, and then what they threw is rethrown out of whatever published: one value as
   * itself, several as one `AggregateError`; the rest of that call does not run (see the
   * module doc).
   */
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => GatesSnapshot;
  /**
   * Re-reads the registry, re-subscribes when its identity moved or the last watch failed, reads a
   * new thunk; publishes at most once. A configure in which no input moved and no watch failed
   * reads nothing.
   */
  readonly configure: (next: GatesFeedInputs) => void;
}

/**
 * What two throws are compared by when reading the key of one throws.
 *
 * A compare key, never shown: each source compares only its own throws, so one value serves both.
 */
const UNREADABLE_KEY = "unreadable";

interface Stated {
  readonly reason: string;
  readonly key: string;
}

/**
 * What a throw is stated as, and what two throws are compared by. Total.
 *
 * The reason is `causeMessage`'s text of the throw, which never throws. The key is the
 * error's `name: message`, else the reason, and `UNREADABLE_KEY` only when reading the
 * key throws, so two throws that cannot be read still compare equal.
 */
const stated = (thrown: unknown): Stated => {
  const reason = causeMessage(Cause.die(thrown));
  try {
    return { reason, key: thrown instanceof Error ? `${thrown.name}: ${thrown.message}` : reason };
  } catch {
    return { reason, key: UNREADABLE_KEY };
  }
};

const UNWATCHED = RegistryRead.Unwatched();
const UNHANDED = AskedRead.Unhanded();

const snapshotOf = (registry: RegistryRead, asked: AskedRead): GatesSnapshot => ({ registry, asked });

/**
 * Keeps a source's previous `Failed` while each new failure has the same key.
 *
 * The key decides and the reason never does: the reason is the throw's text with its stack, and
 * two throws of one failure from two call paths differ there. Keeping the previous reference lets
 * the store notify nothing. Each `Failed` this memo builds is associated with the key that decided
 * it, so the key a read compares with is the one of the `Failed` it was handed, however many reads
 * the host code made in between. A read that is handed anything else has no key to compare, so a
 * failure, a success and the same failure again build a new `Failed`. The association stays in this
 * memo, and no public `Failed` carries the key.
 */
const makeFailureMemo = <R extends object>(isFailed: (read: R) => boolean, failedOf: (reason: string) => R) => {
  const keyOfFailed = new WeakMap<R, string>();
  return (previous: R, read: () => Result.Result<R, Stated>): R => {
    const outcome = read();
    if (Result.isSuccess(outcome)) return outcome.success;
    const key = outcome.failure.key;
    if (isFailed(previous) && keyOfFailed.get(previous) === key) return previous;
    const failed = failedOf(outcome.failure.reason);
    keyOfFailed.set(failed, key);
    return failed;
  };
};

/**
 * Builds the feed bare in the caller's scope; closing it releases the subscription and
 * interrupts the cadence.
 *
 * The feed takes its inputs only through `configure` (ADR-QD-192), so a bare feed reads
 * as unwatched and unhanded until it is handed something.
 */
export const makeGatesFeed = Effect.fn("qadi.devtools.makeGatesFeed")(function* (): Effect.fn.Return<
  GatesFeed,
  never,
  Scope.Scope
> {
  let registryNow: GateRegistry | undefined;
  let release = () => {};
  // Why `subscribe` threw, if it did: the registry's changes then may not reach the feed, until `configure` watches again.
  let watchFailure: Stated | undefined;
  // The token of the configure whose steps ran last: a read that host code overtook with another publishes nothing.
  let latest: object = {};
  const store = makeExternalStore<GatesSnapshot>(snapshotOf(UNWATCHED, UNHANDED));

  // Registered before the run, so on close the run's finalizer (interrupt, `closed()` true) runs first.
  yield* Effect.addFinalizer(() =>
    Effect.sync(() => {
      const held = release;
      release = () => {};
      try {
        held();
      } catch {
        // A closing feed has nowhere to state it.
      }
    }),
  );
  const runs = yield* makeSupersedingRun();

  const registryFailures = makeFailureMemo<RegistryRead>(RegistryRead.$is("Failed"), (reason) =>
    RegistryRead.Failed({ reason }),
  );
  const askedFailures = makeFailureMemo<AskedRead>(AskedRead.$is("Failed"), (reason) =>
    AskedRead.Failed({ reason }),
  );

  const registryOutcome = (previous: RegistryRead): Result.Result<RegistryRead, Stated> => {
    // A watch failure always names a registry, so with none handed there is none to read.
    if (watchFailure !== undefined) return Result.fail(watchFailure);
    if (registryNow === undefined) return Result.succeed(UNWATCHED);
    try {
      const instances = registryNow.instances();
      return Result.succeed(
        RegistryRead.$is("Read")(previous) && previous.instances === instances
          ? previous
          : RegistryRead.Read({ instances }),
      );
    } catch (thrown) {
      return Result.fail(stated(thrown));
    }
  };

  const askedOutcome = (previous: AskedRead): Result.Result<AskedRead, Stated> => {
    const { supplied, questions: thunk } = inputs.held();
    if (supplied !== undefined) {
      // The list is the host's own value and the join shows the array it was handed, so only the same array keeps the read.
      return Result.succeed(
        AskedRead.$is("Read")(previous) && previous.questions === supplied
          ? previous
          : AskedRead.Read({ questions: supplied }),
      );
    }
    if (thunk === undefined) return Result.succeed(UNHANDED);
    try {
      const questions = thunk();
      return Result.succeed(
        AskedRead.$is("Read")(previous) && Equal.equals(previous.questions, questions)
          ? previous
          : AskedRead.Read({ questions }),
      );
    } catch (thrown) {
      return Result.fail(stated(thrown));
    }
  };

  const readRegistry = (): RegistryRead => {
    const previous = store.getSnapshot().registry;
    return registryFailures(previous, () => registryOutcome(previous));
  };

  const readAsked = (): AskedRead => {
    const previous = store.getSnapshot().asked;
    return askedFailures(previous, () => askedOutcome(previous));
  };

  // An unchanged pair builds and publishes nothing, by the writer's rule.
  const publish = makePairWriter(store, "registry", "asked", snapshotOf);

  // A closed feed runs no host code: a notification after close reads no registry.
  const onRegistry = () => {
    if (runs.closed()) return;
    const seen = latest;
    const registry = readRegistry();
    if (seen === latest) publish(registry, store.getSnapshot().asked);
  };

  // Releases the held subscription and takes the new one; both are host code and both are guarded.
  // The handle leaves the feed's state before it is called, so a release that throws neither skips the
  // new subscription nor runs again on the next `configure` or in the finalizer. A release that throws
  // is not stated: it belongs to a registry the feed no longer reads, and has nowhere honest to be shown.
  const watch = (registry: GateRegistry | undefined) => {
    const held = release;
    release = () => {};
    watchFailure = undefined;
    try {
      held();
    } catch {
      // The registry left behind may keep a listener, which only calls `onRegistry`.
    }
    if (runs.closed() || registry === undefined) return;
    try {
      release = registry.subscribe(onRegistry);
    } catch (thrown) {
      watchFailure = stated(thrown);
    }
  };

  // Only the cadence's run calls it, and closing the scope interrupts that run: a closed feed never ticks.
  const tick = () => {
    const seen = latest;
    const asked = readAsked();
    if (asked === store.getSnapshot().asked) return;
    const registry = readRegistry();
    if (seen === latest) publish(registry, asked);
  };

  const cadence = () => {
    const now = inputs.held();
    // A supplied list leaves nothing to poll.
    if (now.supplied !== undefined || now.questions === undefined) {
      runs.stop();
      return;
    }
    const interval = now.intervalMillis ?? DEFAULT_QUESTIONS_INTERVAL_MILLIS;
    runs.fork(
      runs.begin(),
      Effect.sleep(interval).pipe(
        Effect.andThen(Effect.repeat(Effect.sync(tick), Schedule.spaced(interval))),
        Effect.asVoid,
      ),
    );
  };

  const inputs = makeConfigure(
    runs,
    {
      initial: completeGatesInputs({}),
      complete: completeGatesInputs,
      // A failed watch is retried by any configure: the rule's one stated exception.
      same: (a, b) => sameFields(a, b) && watchFailure === undefined,
    },
    (wanted, before) => {
      const seen = {};
      latest = seen;
      if (wanted.gates !== registryNow || watchFailure !== undefined) {
        registryNow = wanted.gates;
        watch(registryNow);
      }
      let asked = store.getSnapshot().asked;
      if (
        wanted.questions !== before.questions ||
        wanted.supplied !== before.supplied ||
        wanted.intervalMillis !== before.intervalMillis
      ) {
        asked = readAsked();
        cadence();
      }
      const registry = readRegistry();
      if (seen === latest) publish(registry, asked);
    },
  );

  return { subscribe: store.subscribe, getSnapshot: store.getSnapshot, configure: inputs.configure };
});
