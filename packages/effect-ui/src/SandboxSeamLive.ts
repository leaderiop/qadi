/**
 * The decision layer's sandbox seam: an override of the subject every gate reads, decided locally and sealed,
 * development only (ADR-QD-248, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under `development`. `decisionLayer({ gates })` in the client role builds
 * {@link sandboxSeamLayer}, which registers one seam for the gate registry it was handed (a module-scope `const`
 * `WeakMap`, so a registry holds no module's state) and provides the {@link SandboxOverrides} service the fetcher
 * reads. While an override is set, the host's registry holds a second atom, written by `Subject.ts`'s
 * `setSandboxSubject`, that every gate and the fetcher read before the real subject, and the fetcher answers from a
 * local sealed evaluation against the client's catalog with the override's layer, whatever `evaluate` the host
 * configured. So no request reaches `remoteEvaluation`'s decisions route, `SetSubject` is never dispatched and the
 * shared subject value is never written (T-126-91).
 *
 * **The sandbox key is minted per activation**: `subjectKeyOf(subject, key)` under a fresh `Mac.key(Mac.hmacSha256,
 * bytes)` with the bytes from `SecureRandom`, so a seed a server keyed for the same subject is never read for it
 * and two activations differ (INV-QD-503, T-126-90). `SecureRandom` is `@stability unstable` at effect 4.2.0
 * (ADR-QD-248 states it); a key that cannot be minted is a typed {@link SandboxKeyUnavailable} and never a fall
 * back to the real subject's key. A `SecureRandom` in the layer's own context is used in place of the web crypto
 * one, so a test supplies its own.
 *
 * The override ends on `leave`, on a change of the registry's real subject to another key and when the decision
 * layer's scope closes, and each of the three clears the atom, closes the evaluator's scope and tells the
 * listeners. Its evaluation is not a re-check of a seed, so none of core's hydration counters moves (T-126-92).
 *
 * **The host is asked nothing, during or after.** While an override is set every gate asks under the sandbox's key, so
 * the entries the host's own evaluation answered would have no watcher and expire after the query's idle time. The seam
 * keeps a watcher on each of them in the override's scope, and answers the query's own refetch of one with what the host
 * last answered, so a leave finds them as they were whatever the sandbox's duration (WR-C-03, BEH-QD-1034).
 *
 * `build` is the sentinel `qadi-sandbox-live:effect-ui`, carried on the override service the layer provides, so it is
 * reached from the live seam's own code path: a minifier keeps it in a development build and no production build holds
 * it, and the example bundle scans and gate 14 find a live seam where none belongs (IN-C-04).
 */
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as CryptoError from "effect/crypto/CryptoError";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import type { Query } from "effect/ui";
import { GatePolicy, encodeAuthSubject, gateKeyOf, makeSubject, outcomeOf, subjectKeyOf } from "@qadi/core";
import type { AuthSubject, DecisionResult, DecisionUnavailable, GateRegistry, SeededDecision, SubjectKey } from "@qadi/core";
import { QadiDecision } from "./DecisionQuery.ts";
import type { DecisionArgs } from "./DecisionQuery.ts";
import { localEvaluation } from "./Evaluation.ts";
import { SandboxKeyUnavailable, SandboxOverrides } from "./SandboxSeam.ts";
import type {
  SandboxEntry,
  SandboxOverride,
  SandboxSeam,
  SandboxSeamBuild,
  SandboxSeamLayerOf,
  SandboxSeamOf,
  YourselfUnavailable,
} from "./SandboxSeam.ts";
import { onRealSubjectChange, realSubjectState, setSandboxSubject } from "./Subject.ts";

/** Which module this is. */
export const build: SandboxSeamBuild = "qadi-sandbox-live:effect-ui";

/** What a fetch of a decision runs in: the query's cache and its own service, which a watcher of the entry needs. */
type QueryContext = Context.Context<Query.Cache | QadiDecision>;

/** The seam each gate registry's client-role decision layer registered, while that layer's scope is open. */
const seams = new WeakMap<GateRegistry, SandboxSeam>();

/** An override while it is set, with what ending it must release. */
interface Active {
  readonly override: SandboxOverride;
  /** The scope the override's evaluator was built in. */
  readonly scope: Scope.Closeable;
  /** The real subject's key when the sandbox was entered: the end by a subject change compares against it. */
  readonly realKey: SubjectKey | undefined;
}

/** Whether a result holds an answer for `subject`: anything but a first ask or a re-check still running. */
const answered = (result: DecisionResult<DecisionUnavailable>, subject: SubjectKey): boolean => {
  const outcome = outcomeOf(result, subject)._tag;
  return outcome !== "Pending" && outcome !== "Rechecking";
};

/** Closes `scope` now, and runs what is left of its finalizers in the background when they did not all finish at once. */
const closeInBackground = (scope: Scope.Closeable): void => {
  const rest = Scope.closeUnsafe(scope, Exit.void);
  if (rest !== undefined) Effect.runFork(rest);
};

/**
 * One activation's subject key: `subjectKeyOf(subject, key)` under a key of its own.
 *
 * Fails with {@link SandboxKeyUnavailable}: `SubjectRefused` for a subject the key refuses, `KeyNotMinted` for
 * anything `SecureRandom` or `Mac` could not do, a defect included, since an `unstable` module may die where it
 * once failed.
 */
const mintKey = (subject: AuthSubject, random: Layer.Layer<SecureRandom.SecureRandom>) =>
  Effect.gen(function* () {
    const { randomBytes } = yield* SecureRandom.SecureRandom;
    const key = yield* Mac.key(Mac.hmacSha256, yield* randomBytes(32)).pipe(
      Effect.mapError(() => new SandboxKeyUnavailable({ reason: "KeyNotMinted" })),
    );
    return yield* subjectKeyOf(subject, key).pipe(
      Effect.mapError((error) =>
        CryptoError.isCryptoError(error)
          ? new SandboxKeyUnavailable({ reason: "KeyNotMinted" })
          : new SandboxKeyUnavailable({ reason: "SubjectRefused" }),
      ),
      Effect.provide(Mac.layerWebCrypto),
    );
  }).pipe(
    Effect.provide(random),
    Effect.catchDefect(() => Effect.fail(new SandboxKeyUnavailable({ reason: "KeyNotMinted" }))),
  );

/**
 * The layer `decisionLayer({ gates })` builds in a client role: one seam for `gates`, and the override service.
 *
 * The seam is registered while the layer's scope is open and removed, and its override ended, when the scope
 * closes. A second layer over the same registry replaces the first's registration and leaves the first's alone on
 * release.
 */
export const sandboxSeamLayer: SandboxSeamLayerOf = (gates) =>
  Layer.effect(
    SandboxOverrides,
    Effect.gen(function* () {
      const registry = yield* AtomRegistry.AtomRegistry;
      const random = Option.match(yield* Effect.serviceOption(SecureRandom.SecureRandom), {
        onNone: () => SecureRandom.layerWebCrypto,
        onSome: (service) => Layer.succeed(SecureRandom.SecureRandom, service),
      });
      // Forked in the layer's own context, so a clock or supervisor it was built under governs what the seam forks.
      const runFork = Effect.runForkWith(yield* Effect.context<never>());
      const listeners = new Set<() => void>();
      let active: Active | undefined = undefined;
      // Every key an `enter` minted while this layer is open, so a host key that arrives after a later command is still the sandbox's own.
      const minted = new Set<string>();
      // What the fetcher decided under the override now set, by gate key, with the cache each was asked through; an end drops it.
      const asked = new Map<string, Map<string, { readonly args: DecisionArgs; readonly context: QueryContext }>>();

      // The atom is cleared before the listeners hear of it, and the scope closes even if a listener throws.
      const swap = (next: Active | undefined): void => {
        const previous = active;
        active = next;
        asked.clear();
        setSandboxSubject(registry, next?.override.state);
        try {
          for (const listener of Array.from(listeners)) listener();
        } finally {
          if (previous !== undefined) closeInBackground(previous.scope);
        }
      };

      // Set when the decision layer's scope closes: the seam's `enter` is refused from then on, and one that was still
      // working when it closed builds nothing and sets nothing (WR-C-06).
      let closed = false;
      const refuseClosed = Effect.fail(new SandboxKeyUnavailable({ reason: "NoBinding" }));

      const enter = ({ layer, subject }: SandboxEntry): Effect.Effect<void, SandboxKeyUnavailable> =>
        Effect.gen(function* () {
          if (closed) return yield* refuseClosed;
          const wire = yield* Effect.fromResult(encodeAuthSubject(subject)).pipe(
            Effect.mapError(() => new SandboxKeyUnavailable({ reason: "SubjectRefused" })),
          );
          const key = yield* mintKey(subject, random);
          minted.add(key);
          if (closed) return yield* refuseClosed;
          // The scope is closed again unless the swap took it over, so an interrupt or a failure between its making and
          // the swap leaves no evaluator layer built (IN-C-05).
          let handedOver = false;
          yield* Effect.acquireUseRelease(
            Scope.make(),
            (scope) =>
              Effect.gen(function* () {
                const evaluate = yield* localEvaluation(layer).pipe(Scope.provide(scope));
                // Before the swap moves the gates to the sandbox's key, so no host entry is left unwatched for an instant.
                yield* keepHosted(scope);
                if (closed) return yield* refuseClosed;
                yield* Effect.sync(() => {
                  handedOver = true;
                  swap({
                    override: { state: { key, subject: Option.some(Redacted.make(wire)) }, evaluate },
                    scope,
                    realKey: realSubjectState(registry)?.key,
                  });
                });
              }),
            (scope, exit) => (handedOver ? Effect.void : Scope.close(scope, exit)),
          );
        });

      const yourself = (): Result.Result<AuthSubject, YourselfUnavailable> => {
        const real = realSubjectState(registry);
        if (real === undefined) return Result.fail("SubjectUnknown");
        return Option.match(real.subject, {
          onNone: () => Result.fail("KeyOnly"),
          onSome: (wire) => Result.succeed(makeSubject(Redacted.value(wire))),
        });
      };

      // What the host's own evaluation answered for the real subject, by args: the entries a sandbox keeps watched while it lasts.
      let hostedFor: SubjectKey | undefined = undefined;
      const hosted = new Map<
        string,
        { readonly args: DecisionArgs; readonly context: QueryContext; readonly answer: SeededDecision }
      >();
      const remember = (args: DecisionArgs, context: QueryContext, answer: SeededDecision): void => {
        if (args.subject !== hostedFor) hosted.clear();
        hostedFor = args.subject;
        hosted.set(JSON.stringify(args), { args, context, answer });
      };
      const hostAnswer = (args: DecisionArgs): SeededDecision | undefined =>
        args.subject === hostedFor ? hosted.get(JSON.stringify(args))?.answer : undefined;

      // While the sandbox lasts every gate asks under the sandbox's key, so nothing watches the host's entries and each would
      // expire after its idle time, and a leave would ask the host again (WR-C-03). A watcher per entry the cache still holds,
      // forked in the override's scope, keeps them; ending the override interrupts the fiber and releases the watcher.
      const keepHosted = (scope: Scope.Scope): Effect.Effect<void> =>
        Effect.forEach(
          Array.from(hosted.values()),
          ({ args, context }) =>
            Effect.gen(function* () {
              // An entry the host has not answered yet has nothing to keep.
              if (outcomeOf(yield* QadiDecision.peek(args))._tag === "Pending") return;
              yield* Effect.forkIn(Stream.runDrain(QadiDecision.changes(args)), scope, { startImmediately: true });
            }).pipe(Effect.provideContext(context)),
          { discard: true },
        );

      const track = (args: DecisionArgs, context: QueryContext): void => {
        const key = Option.getOrUndefined(gateKeyOf(GatePolicy.Ref({ ref: args.policy }), args.resource));
        if (key === undefined) return;
        const entries = asked.get(key) ?? new Map();
        entries.set(JSON.stringify(args), { args, context });
        asked.set(key, entries);
      };

      // Each entry is invalidated once it holds an answer (a failure is one, as in the React binding): before that, the
      // invalidation would restart the first ask and leave a re-check with no verdict to read over. The wait is the entry's own
      // change stream, forked in the override's scope, so ending the override interrupts it and releases its watcher.
      const reask = (key: string): void => {
        const under = active;
        if (under === undefined) return;
        for (const { args, context } of asked.get(key)?.values() ?? []) {
          runFork(
            Effect.forkIn(
              QadiDecision.changes(args).pipe(
                Stream.filter((result) => answered(result, args.subject)),
                Stream.take(1),
                Stream.runDrain,
                Effect.andThen(QadiDecision.invalidate(args)),
                Effect.provideContext(context),
              ),
              under.scope,
            ),
          );
        }
      };

      const seam: SandboxSeam = {
        enter,
        leave: () => {
          if (active !== undefined) swap(undefined);
        },
        active: () => active !== undefined,
        yourself,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        reask,
        owns: (key) => minted.has(key),
      };

      yield* Effect.acquireRelease(
        Effect.sync(() => {
          seams.set(gates, seam);
          const unsubscribe = onRealSubjectChange(registry, (state) => {
            if (active !== undefined && state?.key !== active.realKey) swap(undefined);
          });
          return unsubscribe;
        }),
        (unsubscribe) =>
          Effect.sync(() => {
            closed = true;
            unsubscribe();
            if (seams.get(gates) === seam) seams.delete(gates);
            if (active !== undefined) swap(undefined);
          }),
      );

      return { build, current: () => active?.override, track, remember, hostAnswer };
    }),
  );

/** The seam this module registered for `gates`, or `undefined` when no client-role layer over it is open. */
export const sandboxSeamOf: SandboxSeamOf = (gates) => seams.get(gates);
