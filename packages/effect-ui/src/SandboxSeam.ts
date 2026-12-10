/**
 * The types of the decision layer's sandbox seam: what the island enters, and what the fetcher reads back.
 *
 * Out of the barrel except through {@link SandboxSeamOf}'s one public name, `sandboxSeamOf` (ADR-QD-248
 * section h). `SandboxReach.ts` resolves the live or the off module from this package's `imports` map, the
 * same way `@qadi/devtools-ui` resolves its sandbox controller: `SandboxSeamLive.ts` under `development`, and
 * `SandboxSeamOff.ts` under every other condition, so a production page registers no seam and `sandboxSeamOf`
 * answers `undefined` there (INV-QD-501, T-126-14).
 *
 * This module holds the two values both modules and the decision layer share, the refusal and the service the
 * fetcher reads, and nothing of the live build: the off module imports it and carries none of the live code.
 */
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import type * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import type * as Result from "effect/Result";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { AuthSubject, GateRegistry, SeededDecision, StandingEvaluationServices } from "@qadi/core";
import type { Query } from "effect/ui";
import type { DecisionArgs, QadiDecision } from "./DecisionQuery.ts";
import type { DecisionEvaluator } from "./Evaluation.ts";
import type { SubjectState } from "./Subject.ts";

/**
 * Why a sandbox could not be entered: its subject could not be keyed, or the seam is closed.
 *
 * `SubjectRefused` for a subject the key refuses (an attribute the wire cannot carry, or a subject past the
 * bound), `KeyNotMinted` for a per-activation key that `SecureRandom` or `Mac` could not make. A sandbox
 * entered without its own key would be keyed like the real subject, and a server's seed could answer for it,
 * so a failed mint is this refusal and never a fallback (INV-QD-503). `NoBinding` is the controller's word for a page
 * with no seam: the decision layer's scope has closed, so an `enter` after it, or one whose key was still being minted when
 * it closed, is refused and sets nothing (WR-C-06).
 */
export class SandboxKeyUnavailable extends Data.TaggedError("SandboxKeyUnavailable")<{
  readonly reason: "SubjectRefused" | "KeyNotMinted" | "NoBinding";
}> {}

/** What the island asks for: this subject's guards decided in this sealed layer. */
export interface SandboxEntry {
  readonly layer: Layer.Layer<StandingEvaluationServices>;
  readonly subject: AuthSubject;
}

/**
 * Why "as yourself" is not available: the page's subject is not known yet, or the shared value holds its key only.
 *
 * A closed union and no words: the dock states the reason in its own text (INV-QD-478).
 */
export type YourselfUnavailable = "SubjectUnknown" | "KeyOnly";

/**
 * The decision layer's override as the island reaches it, through `sandboxSeamOf(gates)`.
 *
 * `enter` replaces any override already set and fails with {@link SandboxKeyUnavailable} before it changes
 * anything; `leave` ends it and does nothing when none is set; `yourself` reads the real subject, never the
 * sandbox's. The override also ends, by itself, when the registry's subject changes to another key and when the
 * decision layer's scope closes, and `subscribe` tells a listener of every change, those two included.
 */
export interface SandboxSeam {
  readonly enter: (entry: SandboxEntry) => Effect.Effect<void, SandboxKeyUnavailable>;
  readonly leave: () => void;
  readonly active: () => boolean;
  readonly yourself: () => Result.Result<AuthSubject, YourselfUnavailable>;
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * Asks the entries decided under the hold's `key` (a `gateKeyOf` key) again, each once it holds its first answer, a
   * failure being one as it is in the React binding.
   *
   * A `Rechecking` hold answers the first ask and holds the next, and an entry only asks again when it is invalidated,
   * so the island calls this once the first ask has begun: the invalidation lands on a settled entry, restarts its
   * fetch, and that second ask is the one that waits. An entry the override has not decided is left alone. The wait for
   * the first answer is a fiber of the override's own scope, so ending the override interrupts it.
   */
  readonly reask: (key: string) => void;
  /**
   * Whether `key` is one this seam minted for an override, in the life of its layer: the current one's or an earlier one's.
   *
   * The island reads a subject key it is handed back as its own sandbox's, not a change of subject, when this says so, however
   * late the host's key reaches it (WR-B-02). One short string is kept per `enter`; a fresh secret's key cannot be a real one.
   */
  readonly owns: (key: string) => boolean;
}

/**
 * An override while it is set: the subject state every gate and the fetcher read, and the evaluator that answers.
 *
 * The state's key is minted per activation under a key of its own, so no seed a server keyed can cover it.
 */
export interface SandboxOverride {
  readonly state: NonNullable<SubjectState>;
  readonly evaluate: DecisionEvaluator;
}

/** What the override service holds: the override now set, or `undefined`. */
export interface SandboxOverridesShape {
  /** The live module's marker, carried here so a bundle that holds the live service holds the marker (IN-C-04). */
  readonly build: SandboxSeamBuild;
  readonly current: () => SandboxOverride | undefined;
  /**
   * Tells the seam the fetcher is deciding `args` under the override, with the context it was asked through (the query's cache
   * and its fetcher), so `reask` can watch and invalidate the entry.
   */
  readonly track: (args: DecisionArgs, context: Context.Context<Query.Cache | QadiDecision>) => void;
  /**
   * Tells the seam the host's own evaluation answered `args` for the real subject with `answer`, and the context it was asked
   * through, so a sandbox entered later can keep the entry watched for as long as it lasts (WR-C-03).
   */
  readonly remember: (args: DecisionArgs, context: Context.Context<Query.Cache | QadiDecision>, answer: SeededDecision) => void;
  /**
   * What the host last answered for `args`, or `undefined`: the answer the fetcher gives the query's own refetch of an entry the
   * sandbox keeps watched, so the host is asked nothing while the sandbox is set.
   */
  readonly hostAnswer: (args: DecisionArgs) => SeededDecision | undefined;
}

/**
 * The service the fetcher reads with `Effect.serviceOption`, provided only by the live module.
 *
 * Package-private. It is absent, not empty, outside development and for a layer with no `gates`, so a reader
 * must treat its absence as the normal case, as it does {@link GateRegistration}.
 */
export class SandboxOverrides extends Context.Service<SandboxOverrides, SandboxOverridesShape>()(
  "qadi/effect-ui/SandboxOverrides",
) {}

/**
 * Which module made a seam: `"off"` outside development, the live module's own marker under it.
 *
 * The live marker names this binding and keeps `qadi-sandbox-live` as its prefix, so every scan for the island's own marker
 * finds it too, and a scan that wants this binding's seam looks for the whole of it.
 */
export type SandboxSeamBuild = "off" | "qadi-sandbox-live:effect-ui";

/** The function both modules export for `decisionLayer`: registers a seam for `gates` and the service, or nothing. */
export type SandboxSeamLayerOf = (gates: GateRegistry) => Layer.Layer<never, never, AtomRegistry.AtomRegistry>;

/** The function both modules export and `sandboxSeamOf` is: the seam of `gates`, or `undefined`. */
export type SandboxSeamOf = (gates: GateRegistry) => SandboxSeam | undefined;
