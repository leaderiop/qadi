/**
 * Impact replay: run a draft policy over the recorded decisions of the policy it would replace, and say
 * what it would have decided differently (ADR-QD-247, BEH-QD-1012 to BEH-QD-1014, INV-QD-491, INV-QD-495).
 *
 * Two passes, each through `runChunked`. Pass one seeds and calibrates every record of the base
 * revision (`replaySeed`), so a viewer learns "x of y reproduce" before any draft runs; pass two runs the
 * draft over the calibrated records only. Interrupting pass one runs no draft, and an interruption yields
 * no report: the session that owns the run keeps the partial counts it was told by `progress`.
 *
 * **A draft is answered only for what the record answered.** The draft's run is `Unreplayable
 * { UnrecordedLeaf }` when it evaluated a leaf the recorded trace did not, other than a `HasAction` leaf
 * (the record's action is the question's own) or a `HasResourceAttribute` leaf (the record's resource was
 * kept whole, since an erased one was refused), because its answer under the seed would be a guess. A run
 * that fails is `Failed`: never `Same`, and never a denial (INV-QD-006). Every evaluation is `simulate`
 * under fixtures and the deterministic clock, so a replay reaches no host port, sink or cache.
 *
 * The draft rule and the answers are the measured candidate's, moved without change (ADR-QD-247
 * "Measured"). This module counts no policy walk (`POLICY_WALK_BUDGET`).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import { policyHashOf } from "@qadi/core";
import type { Decided, EvaluationError, Policy } from "@qadi/core";
import { policyLabel, policyNameOf } from "./Catalogue.ts";
import { runChunked } from "./ChunkedRun.ts";
import { inspect } from "./Inspect.ts";
import { changesOf } from "./OutcomeChange.ts";
import type { ChangeKind } from "./OutcomeChange.ts";
import { leavesWhere, recordedLeavesOf, REPLAY_OPTIONS, replaySeed, UnreplayableReason } from "./ReplaySeed.ts";
import type { CalibratedSeed } from "./ReplaySeed.ts";
import { simulate } from "./Simulation.ts";
import type { TimelineDecision, TimelineEntry } from "./Timeline.ts";

/** Most flips an `ImpactReplayReport` lists; the rest are counted in `omittedFlips` (the counts stay exact). */
export const REPLAY_FLIP_BOUND = 200;

/**
 * Records per chunk in either pass: the value the replay-source spike measured (ADR-QD-247 "Measured":
 * 25, 50 and 100 were measured once each and the smallest kept; the slowest chunk took 2.26 ms against a
 * bound of 50). Package-private.
 */
export const REPLAY_CHUNK = 25;

/**
 * What replaying one draft against one recorded decision came to, with the record's evaluation id.
 *
 * `Failed` is neither `Same` nor a denial: a draft that breaks on a record has not been shown to decide
 * anything about it.
 */
export type ReplayResult = Data.TaggedEnum<{
  Same: { readonly evaluationId: string };
  Changed: {
    readonly evaluationId: string;
    readonly kind: ChangeKind;
    readonly before: Decided;
    readonly after: Decided;
  };
  Unreplayable: { readonly evaluationId: string; readonly reason: UnreplayableReason };
  Failed: { readonly evaluationId: string; readonly error: EvaluationError };
}>;

export const ReplayResult = Data.taggedEnum<ReplayResult>();

/** The policy a draft would replace, and the catalogue that names it. */
export interface ReplayBase {
  readonly policy: Policy;
  /** The catalogue's declared policies, which give the base and its other revisions a name. */
  readonly declared?: Readonly<Record<string, Policy>> | undefined;
}

/**
 * What a replay would do, said before it runs, and the records it would do it over.
 *
 * `records` is Y: the timeline's decisions of the base revision. `otherRevisions` counts decisions of the
 * same name under another hash, which are counted and not replayed, so a flip is the draft's and not an
 * earlier deploy's. `entries` are the Y decisions themselves, which `impactReplay` runs.
 */
export interface ImpactReplayPlan {
  /** The base's declared name, else its label: a display string, never an identity. */
  readonly name: string;
  /** The base's `policyHashOf`, `undefined` for a policy it has no key for. */
  readonly hash: string | undefined;
  readonly records: number;
  readonly otherRevisions: number;
  /** At most twice Y: one calibration run per record and one draft run per calibrated record. */
  readonly maxEvaluations: number;
  /** Always `false`: every run is under fixtures, so no host port is reached. */
  readonly causesIO: false;
  readonly entries: ReadonlyArray<TimelineDecision>;
}

const hashOf = (policy: Policy): string | undefined => Option.getOrUndefined(policyHashOf(policy));

/**
 * Y and the other revisions, from the timeline as it is now, with no I/O.
 *
 * A record is of the base revision when its policy's hash is the base's (else, when either has no
 * hash, when the policies are `Equal`). Obligation records and orphans are not decisions and are in
 * neither count.
 */
export const impactReplayPlan = (base: ReplayBase, entries: ReadonlyArray<TimelineEntry>): ImpactReplayPlan => {
  const hash = hashOf(base.policy);
  const name = policyNameOf(base.declared, base.policy);
  const isBase = (policy: Policy): boolean => {
    const one = hashOf(policy);
    return hash !== undefined && one !== undefined ? one === hash : Equal.equals(policy, base.policy);
  };
  const decisions = entries.flatMap((entry) => (entry._tag === "TimelineDecision" ? [entry] : []));
  const mine = decisions.filter((entry) => isBase(entry.decision.policy));
  const others =
    name === undefined
      ? 0
      : decisions.filter(
          (entry) =>
            !isBase(entry.decision.policy) && policyNameOf(base.declared, entry.decision.policy) === name,
        ).length;
  return {
    name: name ?? policyLabel(base.policy),
    hash,
    records: mine.length,
    otherRevisions: others,
    maxEvaluations: 2 * mine.length,
    causesIO: false,
    entries: mine,
  };
};

/** Which of the two passes a progress report is about. */
export type ReplayPass = "Calibration" | "Replay";

export interface ImpactReplayOptions {
  /** Records per chunk; default {@link REPLAY_CHUNK}. */
  readonly chunk?: number;
  /** What to yield after each chunk: the model's injected frame, else `Effect.yieldNow`. */
  readonly frame?: Effect.Effect<void> | undefined;
  /** Called after each chunk with its pass and how many records of that pass have run of how many. */
  readonly progress?: ((pass: ReplayPass, done: number, total: number) => void) | undefined;
}

/** The records' own clocks, first and last, and the environments that stamped them. */
export interface ReplayWindow {
  readonly first: number;
  readonly last: number;
  readonly environments: ReadonlyArray<string>;
}

/**
 * One environment's share of the plan's records: how many the timeline held of it, how many were
 * compared under the draft (`Same` or `Changed`, never one the draft could not run on), and the window of
 * those on that environment's own clock, which is why there is one per
 * environment and not one for all (two environments' clocks are not one clock).
 */
export interface ReplayEnvironment {
  readonly environment: string;
  /** Its records among the plan's. */
  readonly of: number;
  readonly replayed: number;
  /** `undefined` when none of its records was replayed. */
  readonly first: number | undefined;
  readonly last: number | undefined;
}

type Changed = Extract<ReplayResult, { readonly _tag: "Changed" }>;

export interface ImpactReplayReport {
  readonly plan: ImpactReplayPlan;
  /** Records whose seed reproduced them, the ones the draft ran over: the `x` of "x of y reproduce". */
  readonly calibrated: number;
  readonly same: number;
  readonly changed: number;
  /** Evaluation ids per reason, in a fixed reason order; a reason no record had is absent. */
  readonly unreplayable: ReadonlyArray<{
    readonly reason: UnreplayableReason["_tag"];
    readonly evaluationIds: ReadonlyArray<string>;
  }>;
  /** Evaluation ids of the records whose draft run failed. */
  readonly failed: ReadonlyArray<string>;
  /** The `Changed` results, at most {@link REPLAY_FLIP_BOUND}, in record order. */
  readonly flips: ReadonlyArray<Changed>;
  readonly omittedFlips: number;
  /** Over the records the draft was compared on; `undefined` when none was. */
  readonly window: ReplayWindow | undefined;
  /** The same, one row per environment of the plan's records, by environment name. */
  readonly byEnvironment: ReadonlyArray<ReplayEnvironment>;
}

/**
 * One draft against one calibrated record. Package-private: the run goes through {@link impactReplay},
 * and a test reads a record's own result here.
 *
 * `simulate` of the draft under the seed. A run that fails is `Failed`. Every leaf the draft's trace
 * evaluated must be `Equal` to a leaf the record's trace evaluated, or be a `HasAction` leaf or a
 * `HasResourceAttribute` leaf, otherwise the answer is a guess and the draft is `UnrecordedLeaf`. Else
 * `Same` or `Changed` by the first class in which the two outcomes differ.
 */
export const replayAgainst = (calibrated: CalibratedSeed, draft: Policy): Effect.Effect<ReplayResult> =>
  Effect.gen(function* () {
    const evaluationId = calibrated.entry.evaluationId;
    const run = yield* simulate(draft, calibrated.input, REPLAY_OPTIONS);
    if (run._tag === "Failed") return ReplayResult.Failed({ evaluationId, error: run.error });

    const recorded = recordedLeavesOf(calibrated);
    const unrecorded = leavesWhere(
      draft,
      inspect(draft, run.decision.trace),
      (node) => node.status !== "NeverResolved",
    ).filter(
      (leaf) =>
        leaf._tag !== "HasAction" &&
        leaf._tag !== "HasResourceAttribute" &&
        !recorded.some((one) => Equal.equals(one, leaf)),
    ).length;
    if (unrecorded > 0) {
      return ReplayResult.Unreplayable({ evaluationId, reason: UnreplayableReason.UnrecordedLeaf({ count: unrecorded }) });
    }

    const [change] = changesOf(calibrated.recorded, run);
    return change === undefined
      ? ReplayResult.Same({ evaluationId })
      : ReplayResult.Changed({ evaluationId, kind: change.kind, before: calibrated.recorded, after: run });
  });

/** The order reasons are listed in; a missing row is a compile error, so a new reason is placed. */
const REASON_ORDER = {
  Withheld: 0,
  RecordedFailure: 1,
  Erased: 2,
  DoesNotReproduce: 3,
  UnrecordedLeaf: 4,
} satisfies Record<UnreplayableReason["_tag"], number>;

const windowOf = (entries: ReadonlyArray<TimelineDecision>): ReplayWindow | undefined => {
  if (entries.length === 0) return undefined;
  const times = entries.map((entry) => entry.at);
  return {
    first: Math.min(...times),
    last: Math.max(...times),
    environments: [...new Set(entries.map((entry) => entry.environment))].sort(),
  };
};

const environmentsOf = (
  all: ReadonlyArray<TimelineDecision>,
  replayed: ReadonlyArray<TimelineDecision>,
): ReadonlyArray<ReplayEnvironment> =>
  [...new Set(all.map((entry) => entry.environment))].sort().map((environment) => {
    const mine = replayed.filter((entry) => entry.environment === environment);
    const window = windowOf(mine);
    return {
      environment,
      of: all.filter((entry) => entry.environment === environment).length,
      replayed: mine.length,
      first: window?.first,
      last: window?.last,
    };
  });

/**
 * Replays `draft` over the plan's records and reports what changed.
 *
 * Pass one calibrates every record, pass two runs the draft over the calibrated ones, each chunked and
 * followed by the frame, reporting progress per chunk with its pass. The counts are exact whatever the
 * number of flips; only the listed flips are bounded.
 */
export const impactReplay = Effect.fn("qadi.devtools.replay.run")(function* (
  draft: Policy,
  plan: ImpactReplayPlan,
  options?: ImpactReplayOptions,
) {
  const run = (pass: ReplayPass) => ({
    chunk: options?.chunk ?? REPLAY_CHUNK,
    frame: options?.frame,
    progress: (done: number, total: number) => options?.progress?.(pass, done, total),
  });

  const seeds = yield* runChunked(plan.entries, run("Calibration"), (entry) =>
    replaySeed(entry).pipe(Effect.map((seed) => ({ entry, seed }))),
  );
  const calibrated = seeds.flatMap(({ seed }) => (seed._tag === "Calibrated" ? [seed] : []));
  const answers = yield* runChunked(calibrated, run("Replay"), (seed) => replayAgainst(seed, draft));

  // The records the draft was compared on: a calibrated record the draft could not run on (it asked something the
  // record did not answer, or it failed) is not replayed, whatever its seed did.
  const compared = calibrated.flatMap(({ entry }, index) => {
    const answer = answers[index];
    return answer !== undefined && (answer._tag === "Same" || answer._tag === "Changed") ? [entry] : [];
  });

  const results: ReadonlyArray<ReplayResult> = [
    ...seeds.flatMap(({ entry, seed }) =>
      seed._tag === "Unreplayable"
        ? [ReplayResult.Unreplayable({ evaluationId: entry.evaluationId, reason: seed.reason })]
        : [],
    ),
    ...answers,
  ];

  const flips = results.filter((result): result is Changed => result._tag === "Changed");
  const byReason = new Map<UnreplayableReason["_tag"], Array<string>>();
  for (const result of results) {
    if (result._tag === "Unreplayable") {
      byReason.set(result.reason._tag, [...(byReason.get(result.reason._tag) ?? []), result.evaluationId]);
    }
  }
  return {
    plan,
    calibrated: calibrated.length,
    same: results.filter((result) => result._tag === "Same").length,
    changed: flips.length,
    unreplayable: [...byReason]
      .sort(([a], [b]) => REASON_ORDER[a] - REASON_ORDER[b])
      .map(([reason, evaluationIds]) => ({ reason, evaluationIds })),
    failed: results.flatMap((result) => (result._tag === "Failed" ? [result.evaluationId] : [])),
    flips: flips.slice(0, REPLAY_FLIP_BOUND),
    omittedFlips: Math.max(0, flips.length - REPLAY_FLIP_BOUND),
    window: windowOf(compared),
    byEnvironment: environmentsOf(plan.entries, compared),
  } satisfies ImpactReplayReport;
});
