/**
 * The sandbox: the page's guards decided by the dock, from fixtures or a snapshot, in a sealed environment.
 *
 * A guard in the sandbox is asked of the dock's own evaluation and never of the host's layer, so the dock can show a page as
 * another subject would see it, under a fault it armed, with a question held where the viewer wants to look at it (ADR-QD-248,
 * BEH-QD-1033 to BEH-QD-1037). {@link sandboxLayer} is the whole of it: a subject, the sealed environment over the source's ports
 * and faults, the lane's sink in place of the sealed environment's discarding one, and a cache that holds the questions the
 * viewer held. Nothing in it reaches the host's sink, cache, registry, tracer or logger, and no `Live` source exists to reach
 * its ports (T-126-79).
 *
 * **A sandbox value is the whole of its input, and the layer is rebuilt when it changes.** Holds are read when the layer is built;
 * what outlives a rebuild is in the caller's own `latches` and `answered`, so a rebuilt layer keeps the questions the viewer already
 * saw answered and the latches the viewer has not released.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import {
  currentSubjectLayer,
  DecisionCache,
  decisionCacheLayer,
  DecisionSink,
  evaluationEnvironment,
  GatePolicy,
  gateKeyOf,
} from "@qadi/core";
import type { DecisionCacheShape, Question } from "@qadi/core";
import { subjectOf as authSubjectOf } from "./Candidates.ts";
import type { CandidateSubject } from "./Candidates.ts";
import { dockText } from "./DockText.ts";
import { matrixText } from "./MatrixText.ts";
import type { FaultSet } from "./PortFaults.ts";
import { Hold } from "./SandboxHolds.ts";
import type { Holds } from "./SandboxHolds.ts";
import { SandboxOrigin, sandboxLaneSink } from "./SandboxLane.ts";
import type { SandboxLane } from "./SandboxLane.ts";
import { simulatedOf } from "./SimulationInput.ts";
import { portsOf } from "./SimulationSource.ts";
import type { FixtureSource, SnapshotSource } from "./SimulationSource.ts";

/**
 * Where a sandbox's answers come from: typed fixtures or a captured snapshot.
 *
 * There is no `Live` member, so the sandbox cannot reach the host's ports by construction, which the seal test pins with a
 * counting live layer (T-126-79).
 */
export type SandboxSource = FixtureSource | SnapshotSource;

/** What the dock pretends: who is asking, from what answers, under which faults and holds, and since when. */
export interface Sandbox {
  readonly subject: CandidateSubject;
  /** Whether the subject is the page's own, so the dock says `yourself` and not the subject's phrase. */
  readonly asYourself: boolean;
  /** The label of the pin the subject was chosen from, so the dock says `{id} (pin: {label})`; a pin's subject is a `Typed` candidate. */
  readonly pin?: string | undefined;
  readonly source: SandboxSource;
  readonly faults: FaultSet;
  readonly holds: Holds;
  /** The time the sandbox was activated, from `Clock`. */
  readonly activatedAt: number;
}

/** What a sandbox layer needs from its caller, who owns every piece of state that outlives a rebuild of the layer. */
export interface SandboxLayerOptions {
  /** Where the decisions land. */
  readonly lane: SandboxLane;
  /** One latch per held key. A hold is closed when the layer is built; a latch the caller opens releases it. */
  readonly latches: Map<string, Latch.Latch>;
  /** The held keys whose first ask has been answered, which a `Rechecking` hold keeps across a rebuild. */
  readonly answered?: Set<string>;
  /** Who activated the sandbox, as the origin line says it: `this page` when absent. */
  readonly operator?: string | undefined;
  /**
   * Which build of the layer this is, counted by the caller across rebuilds, so the evaluation ids of a rebuilt layer never
   * repeat an earlier one's: a lane entry of one subject must not share its id with another's after a switch. Absent, the ids
   * are `sandbox-1`, `sandbox-2` and so on from the layer's own counter.
   */
  readonly build?: number | undefined;
}

/** The phrase for the sandbox's subject, which the lane's origin and the banner both read. */
export const subjectPhraseOf = (sandbox: Pick<Sandbox, "subject" | "asYourself" | "pin">): string =>
  sandbox.asYourself
    ? `yourself (${String(authSubjectOf(sandbox.subject).id)})`
    : sandbox.pin === undefined
      ? matrixText.candidate(sandbox.subject)
      : dockText.sandbox.pinned(String(authSubjectOf(sandbox.subject).id), sandbox.pin);

/** The key a hold is set on: the guard's key (`gateKeyOf`), absent for a question that cannot be keyed and so cannot be held. */
const holdKeyOf = (question: Question): Option.Option<string> =>
  gateKeyOf(GatePolicy.Body({ policy: question.policy }), question.resource);

/** Whether a hold keeps the first ask waiting; `Rechecking` lets it answer and holds the ones after it. */
const holdsFirstAsk: (hold: Hold) => boolean = Match.type<Hold>().pipe(
  Match.tagsExhaustive({ Pending: () => true, Rechecking: () => false }),
);

/**
 * The cache that holds the questions the viewer held, over a private cache of its own.
 *
 * A held question waits on its latch before the inner cache is asked, so it neither settles nor leaves an entry while held.
 * The key is the guard's: a hold set from a `Ref` guard's key and one from its body's name the same question.
 */
const holdingCache = (holds: Holds, options: SandboxLayerOptions): Layer.Layer<DecisionCache> =>
  Layer.effect(
    DecisionCache,
    Effect.gen(function* () {
      const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
      const answered = options.answered ?? new Set<string>();
      for (const key of HashMap.keys(holds)) {
        const latch = options.latches.get(key);
        if (latch === undefined) options.latches.set(key, Latch.makeUnsafe(false));
        else latch.closeUnsafe();
      }
      const getOrCompute: DecisionCacheShape["getOrCompute"] = (question, askOptions) =>
        Effect.suspend(() => {
          const key = Option.getOrUndefined(holdKeyOf(question));
          const hold = key === undefined ? undefined : Option.getOrUndefined(HashMap.get(holds, key));
          if (key === undefined || hold === undefined) return inner.getOrCompute(question, askOptions);
          const waits = holdsFirstAsk(hold) || answered.has(key);
          answered.add(key);
          const latch = options.latches.get(key);
          return (waits && latch !== undefined ? latch.await : Effect.void).pipe(
            Effect.andThen(inner.getOrCompute(question, askOptions)),
          );
        });
      return { ...inner, getOrCompute };
    }),
  );

/**
 * The environment a guard is decided in while the sandbox is on.
 *
 * The sealed environment shadows the host's sink, cache, registry, tracer and logger, and the two layers after it replace what
 * the seal put in their place: the lane's sink, so a record reaches the lane and nothing else, and the holding cache, so a
 * question can wait. The ports are the source's with the faults applied, built by the one function the Simulator, the matrix
 * and who-can build theirs by (INV-QD-500).
 */
export const sandboxLayer = (sandbox: Sandbox, options: SandboxLayerOptions) => {
  const subject = authSubjectOf(sandbox.subject);
  const origin = new SandboxOrigin({
    subjectPhrase: subjectPhraseOf(sandbox),
    faults: sandbox.faults,
    holds: sandbox.holds,
    activatedAt: sandbox.activatedAt,
    operator: options.operator ?? "this page",
  });
  return Layer.mergeAll(
    currentSubjectLayer(subject),
    evaluationEnvironment({
      ports: portsOf(sandbox.source, { subject: simulatedOf(subject) }, sandbox.faults),
      idPrefix: options.build === undefined ? "sandbox" : `sandbox-${String(options.build)}`,
      clock: Layer.empty,
      shadow: "sealed",
    }),
    Layer.succeed(DecisionSink, sandboxLaneSink(options.lane, origin)),
    holdingCache(sandbox.holds, options),
  );
};
