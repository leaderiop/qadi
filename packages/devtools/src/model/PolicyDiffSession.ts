/**
 * The policy diff as a session: the explorer's draft (or two revisions of one name), the questions the
 * dock already knows, and a stated, cancellable run of `policyDiff` over them, as one store the dock
 * model holds (ADR-QD-247, BEH-QD-1009, INV-QD-494).
 *
 * **What is compared** is read, never chosen here. A draft the explorer holds is compared with the policy
 * the explorer showed before it (its base, kept as `PinSession` keeps it). With no draft, a policy that has
 * a name (a declared one, or a `labeled` root) and an earlier revision of that name among the sightings is
 * compared with that revision, the older being the loaded policy; `compareWith` picks which earlier one.
 * Anything else is `Unavailable`, and two equal policies are `Identical` with nothing to run.
 *
 * **A result never outlives what it was measured on.** The run is held against its loaded policy, its
 * draft and whether the remedies grant was held; a change to any of them, to the base or to the revision
 * choice drops the result and interrupts a run in flight, so a stale diff is never shown for an edited draft
 * and a diff holding synthesised witnesses never outlives the grant (T-125-57, INV-QD-494). A change to the
 * questions themselves (the Simulator's, the pins', the timeline's records) keeps a finished result, which
 * states how many questions it evaluated, and marks it `stale` with how many questions changed since, so the
 * view can offer a re-run instead of dropping what was measured.
 *
 * **A cancelled run is partial, and says so.** `policyDiff` tells the session each question's pair as it
 * finishes, so a stop classifies the finished prefix at once, with no second run, into `Cancelled.partial`,
 * whose limits state the candidates the run was meant to cover. A stop before any pair finished holds no rows,
 * never empty lists. A failed run is `RunFailed` and never a result.
 *
 * **Plans are built on demand.** The state store computes only while something listens or reads it, so a
 * timeline tick with the Diff view closed builds no plan; the records' seeds are asked one at a time, a frame
 * apart. Package-private apart from the names the barrel lists (ADR-QD-099).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as FiberSet from "effect/FiberSet";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Order from "effect/Order";
import type * as Scope from "effect/Scope";
import * as MutableHashSet from "effect/MutableHashSet";
import { policyHashOf } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { policyNameOf, type PolicySighting } from "./Catalogue.ts";
import { diffQuestions, recordsOf } from "./DiffQuestions.ts";
import type { DiffQuestionSet } from "./DiffQuestions.ts";
import type { DraftOrigin, ExplorerSnapshot } from "./ExplorerSession.ts";
import { makeDerivedStore, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import type { PinSession } from "./PinSession.ts";
import type { Pin } from "./Pins.ts";
import { DIFF_CHUNK, diffOfPairs, policyDiff, policyDiffPlan } from "./PolicyDiff.ts";
import type { DiffLimit, DiffPair, DiffQuestion, PolicyDiff, PolicyDiffPlan } from "./PolicyDiff.ts";
import type { Grant, Grants } from "./Grants.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import type { SimulationSession } from "./SimulationSession.ts";
import { replaySeed } from "./ReplaySeed.ts";
import { makeStatedRun } from "./StatedRun.ts";
import type { Timeline, TimelineDecision } from "./Timeline.ts";

/**
 * What is compared: a draft with the policy it was made from, or two revisions of one name.
 *
 * A `Draft` names its base only when the base has a name and a hash (`name` and `hash` absent for an
 * inline one), and says how the draft came to be. `Revisions` holds hashes: `newer` is the policy the
 * explorer shows, `older` the earlier revision it is compared with, and `earlier` every revision the
 * `compareWith` choice may pick, newest first.
 */
export type DiffBase = Data.TaggedEnum<{
  Draft: { readonly name: string | undefined; readonly hash: string | undefined; readonly how: DraftOrigin };
  Revisions: {
    readonly name: string;
    readonly older: string;
    readonly newer: string;
    readonly earlier: ReadonlyArray<string>;
  };
}>;

export const DiffBase = Data.taggedEnum<DiffBase>();

/** How many of the questions that will run each part of the dock asked, and whether any were synthesised. */
export interface QuestionSources {
  readonly simulator: number;
  readonly pins: number;
  readonly recorded: number;
  /** True with the remedies grant: questions synthesised from both policies are part of the set. */
  readonly synthesised: boolean;
}

/** The result of a complete run: `policyDiff`'s own `Diffed`, since two equal policies never run. */
export type DiffResult = Extract<PolicyDiff, { readonly _tag: "Diffed" }>;

/**
 * What the session shows.
 *
 * `Planned` states the cost before the run and where its questions come from; `Running` keeps the plan
 * beside the progress. `Cancelled.partial` is the rows of the questions that finished, absent when none had
 * and `done` and `total` are questions. `Done` and `Cancelled` are the only states that hold rows, and only
 * `Done` holds a complete reading. `stale` on those two is how many questions changed since the run was
 * started (the Simulator's, a pin's or a recorded one's): zero while the result still answers every question
 * the dock would ask now.
 */
export type PolicyDiffState = Data.TaggedEnum<{
  Unavailable: {};
  Identical: { readonly base: DiffBase };
  Planned: { readonly base: DiffBase; readonly plan: PolicyDiffPlan; readonly questions: QuestionSources };
  Running: { readonly base: DiffBase; readonly plan: PolicyDiffPlan; readonly done: number; readonly total: number };
  Cancelled: {
    readonly base: DiffBase;
    readonly partial: DiffResult | undefined;
    readonly done: number;
    readonly total: number;
    readonly stale: number;
  };
  Done: { readonly base: DiffBase; readonly diff: DiffResult; readonly stale: number };
  RunFailed: { readonly base: DiffBase; readonly error: string };
}>;

export const PolicyDiffState = Data.taggedEnum<PolicyDiffState>();

/** The commands over the state; the store is read through `subscribe` and `getSnapshot`. */
export interface PolicyDiffSession extends ReadableStore<PolicyDiffState> {
  /** Runs the diff; does nothing while there is nothing to compare, the policies are identical or a run is in flight. */
  readonly run: () => void;
  /** Interrupts the run in flight and states what had finished; does nothing when none is. */
  readonly stop: () => void;
  /** Compares with the earlier revision of this hash; a hash that is not among the earlier ones changes nothing. */
  readonly compareWith: (hash: string) => void;
  /**
   * The two policies the state describes, the loaded one and the draft, so a view can read each side's own trace
   * against its own policy; `undefined` while nothing is compared. They are the ones a held result was measured on.
   */
  readonly policies: () => { readonly loaded: Policy; readonly draft: Policy } | undefined;
}

/** What the session reads. */
export interface PolicyDiffDeps {
  readonly explorer: ReadableStore<ExplorerSnapshot>;
  readonly sightings: ReadableStore<ReadonlyArray<PolicySighting>>;
  readonly simulation: Pick<SimulationSession, "subscribe" | "getSnapshot">;
  readonly pins: Pick<PinSession, "subscribe" | "getSnapshot">;
  readonly timeline: ReadableStore<Timeline>;
  readonly grants: ReadableStore<Grants>;
  /** The policies the host's catalogue declares, by name; a policy one of them names has that name. */
  readonly declared?: () => Readonly<Record<string, Policy>> | undefined;
  /** What to yield between chunks: the model's injected frame, else the runner's own. */
  readonly frame?: Effect.Effect<void> | undefined;
}

interface Target {
  readonly base: DiffBase;
  readonly loaded: Policy;
  readonly draft: Policy;
}

/** What a run was started on: both policies, whether the remedies grant was held, and the questions it ran. */
interface Held {
  readonly loaded: Policy;
  readonly draft: Policy;
  readonly granted: boolean;
  readonly questions: ReadonlyArray<DiffQuestion>;
}

type Stage =
  | {
      readonly _tag: "Running";
      readonly plan: PolicyDiffPlan;
      readonly done: number;
      readonly total: number;
      /** The pairs finished so far, in question order, and the limits the question set carried: what a stop reads. */
      readonly pairs: ReadonlyArray<DiffPair>;
      readonly limits: ReadonlyArray<DiffLimit>;
    }
  | { readonly _tag: "Cancelled"; readonly partial: DiffResult | undefined; readonly done: number; readonly total: number }
  | { readonly _tag: "Done"; readonly diff: DiffResult }
  | { readonly _tag: "RunFailed"; readonly error: string };

interface Flow {
  readonly held: Held;
  readonly stage: Stage;
}

/** The set of questions a target would run now, and what states it. */
interface Planning {
  readonly set: DiffQuestionSet;
  readonly plan: PolicyDiffPlan;
  readonly sources: QuestionSources;
}

interface Key {
  readonly explorer: ExplorerSnapshot;
  readonly sightings: ReadonlyArray<PolicySighting>;
  readonly simulation: ReturnType<SimulationSession["getSnapshot"]>;
  readonly pins: ReturnType<PinSession["getSnapshot"]>;
  readonly timeline: Timeline;
  readonly grant: Grant;
  readonly base: Policy | undefined;
  readonly choice: string | undefined;
  readonly flow: Flow | undefined;
  /** How many times the seeds of the records have settled: a seed that lands moves the questions built on it. */
  readonly seeds: number;
}

const hashOf = (policy: Policy): string | undefined => Option.getOrUndefined(policyHashOf(policy));

const same = (a: Policy, b: Policy): boolean => a === b || Equal.equals(a, b);

const matches = (held: Held, target: Target, granted: boolean): boolean =>
  held.granted === granted && same(held.loaded, target.loaded) && same(held.draft, target.draft);

const sameList = <A>(a: ReadonlyArray<A>, b: ReadonlyArray<A>): boolean =>
  a.length === b.length && a.every((one, index) => one === b[index]);

/** How many questions differ between two runs of questions, by what they ask: the larger of those gone and those new. */
const changedQuestions = (before: ReadonlyArray<DiffQuestion>, now: ReadonlyArray<DiffQuestion>): number => {
  const inputsOf = (questions: ReadonlyArray<DiffQuestion>) => {
    const inputs = MutableHashSet.empty<SimulationInput>();
    for (const { input } of questions) MutableHashSet.add(inputs, input);
    return inputs;
  };
  const was = inputsOf(before);
  const is = inputsOf(now);
  return Math.max(
    before.filter(({ input }) => !MutableHashSet.has(is, input)).length,
    now.filter(({ input }) => !MutableHashSet.has(was, input)).length,
  );
};

/** How many questions a state holds: the plan's while it waits or runs, those a reading covers once it has one. */
const occupancyOf = (stage: Stage | undefined, planned: number): number =>
  stage === undefined
    ? planned
    : Match.value(stage).pipe(
        Match.tagsExhaustive({
          Running: ({ plan }) => plan.candidates,
          Cancelled: ({ partial, done }) => partial?.evaluated ?? done,
          Done: ({ diff }) => diff.evaluated,
          RunFailed: () => 0,
        }),
      );

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makePolicyDiffSession = Effect.fn("qadi.devtools.makePolicyDiffSession")(function* (
  deps: PolicyDiffDeps,
): Effect.fn.Return<PolicyDiffSession & { readonly occupancy: ReadableStore<number> }, never, Scope.Scope> {
  /** The policy the explorer showed before its draft, as the last read of the explorer left it. */
  let base: Policy | undefined;
  let choice: string | undefined;
  let flow: Flow | undefined;

  const trackBase = (): void => {
    const explored = deps.explorer.getSnapshot();
    if (explored._tag !== "Showing") base = undefined;
    else if (explored.shown._tag !== "Draft") base = explored.policy;
  };
  trackBase();

  const nameOf = (policy: Policy): string | undefined => policyNameOf(deps.declared?.(), policy);

  /**
   * The sightings that are revisions of one name, newest first, one per hash. "Newest" is the revision first seen
   * last, never the one decided last, so revisions that decide alternately keep their order; a declared revision no
   * record has decided yet has no first sighting and is the newest (BEH-QD-1009).
   */
  const revisionsOf = (name: string): ReadonlyArray<{ readonly hash: string; readonly policy: Policy }> => {
    const seen = new Set<string>();
    return deps.sightings
      .getSnapshot()
      .flatMap((sighting) => {
        const hash = nameOf(sighting.policy) === name ? hashOf(sighting.policy) : undefined;
        if (hash === undefined || seen.has(hash)) return [];
        seen.add(hash);
        return [{ hash, policy: sighting.policy, firstAt: sighting.firstAt ?? Infinity }];
      })
      .sort((a, b) => Order.Number(b.firstAt, a.firstAt));
  };

  const targetOf = (): Target | undefined => {
    const explored = deps.explorer.getSnapshot();
    if (explored._tag !== "Showing") return undefined;
    if (explored.shown._tag === "Draft") {
      return base === undefined
        ? undefined
        : {
            base: DiffBase.Draft({ name: nameOf(base), hash: hashOf(base), how: explored.shown.origin }),
            loaded: base,
            draft: explored.shown.policy,
          };
    }
    const shown = explored.policy;
    const name = nameOf(shown);
    const newer = hashOf(shown);
    if (name === undefined || newer === undefined) return undefined;
    const revisions = revisionsOf(name);
    const earlier = revisions.slice(revisions.findIndex(({ hash }) => hash === newer) + 1);
    const older = earlier.find(({ hash }) => hash === choice) ?? earlier[0];
    return older === undefined
      ? undefined
      : {
          base: DiffBase.Revisions({ name, older: older.hash, newer, earlier: earlier.map(({ hash }) => hash) }),
          loaded: older.policy,
          draft: shown,
        };
  };

  const grantedNow = (): boolean => deps.grants.getSnapshot().remedies._tag === "Granted";

  /** The Simulator's question, when it holds a policy and the question names an action: one without cannot run. */
  const simulatorQuestion = (): SimulationInput | undefined => {
    const now = deps.simulation.getSnapshot();
    return now.policy._tag === "Empty" || now.draft.action === undefined ? undefined : now.draft;
  };

  // The seed each record of a loaded policy calibrated to (`undefined`: it has none), once the worker has answered.
  const seedByRecord = new WeakMap<TimelineDecision, SimulationInput | undefined>();
  const seedRequested = new WeakSet<TimelineDecision>();
  const seedFibers = yield* FiberSet.make<void>();
  const forkSeed = yield* FiberSet.runtime(seedFibers)<never>();
  const seedQueue: Array<TimelineDecision> = [];
  let seedsPending = 0;
  let seedGeneration = 0;
  let seedWorking = false;

  /** Asks the queued records' seeds a chunk at a time, a frame apart; the state refreshes once, when the batch has landed. */
  const seedWorker = Effect.gen(function* () {
    // A frame first: this is reached while the store is being built, and the store is what the landing refreshes.
    yield* deps.frame ?? Effect.yieldNow;
    while (seedQueue.length > 0) {
      for (const entry of seedQueue.splice(0, DIFF_CHUNK)) {
        const input = yield* replaySeed(entry).pipe(
          Effect.map((seed) => (seed._tag === "Calibrated" ? seed.input : undefined)),
          // A defect leaves the record on the replay's input, which is what it would be asked on without a seed.
          Effect.catchCause(() => Effect.succeed(undefined)),
        );
        seedByRecord.set(entry, input);
        seedsPending -= 1;
      }
      if (seedsPending === 0) {
        seedGeneration += 1;
        publishOccupancy();
        state.refresh();
      }
      yield* deps.frame ?? Effect.yieldNow;
    }
  }).pipe(Effect.ensuring(Effect.sync(() => void (seedWorking = false))));

  /** Queues the seed of each record of `loaded` not asked yet. */
  const requestSeeds = (entries: Timeline["entries"], loaded: Policy): void => {
    for (const entry of recordsOf(entries, loaded)) {
      if (seedRequested.has(entry)) continue;
      seedRequested.add(entry);
      seedsPending += 1;
      seedQueue.push(entry);
    }
    if (seedWorking || seedQueue.length === 0) return;
    seedWorking = true;
    forkSeed(seedWorker);
  };

  let planned:
    | {
        readonly loaded: Policy;
        readonly draft: Policy;
        readonly simulator: SimulationInput | undefined;
        readonly pins: ReadonlyArray<Pin>;
        readonly entries: Timeline["entries"];
        readonly grant: Grant;
        readonly seeds: number;
        readonly value: Planning;
      }
    | undefined;

  /** The plan built for exactly the inputs `target` has now, or none when something it is built from moved since. */
  const builtFor = (target: Target): Planning | undefined =>
    planned !== undefined &&
    planned.seeds === seedGeneration &&
    planned.loaded === target.loaded &&
    planned.draft === target.draft &&
    planned.simulator === simulatorQuestion() &&
    planned.entries === deps.timeline.getSnapshot().entries &&
    planned.grant._tag === deps.grants.getSnapshot().remedies._tag &&
    sameList(planned.pins, deps.pins.getSnapshot().rows.map(({ pin }) => pin))
      ? planned.value
      : undefined;

  /** The questions a target would run now, recomputed only when something they are built from moved. */
  const planning = (target: Target): Planning => {
    const built = builtFor(target);
    if (built !== undefined) return built;
    const simulator = simulatorQuestion();
    const pins = deps.pins.getSnapshot().rows.map(({ pin }) => pin);
    const { entries } = deps.timeline.getSnapshot();
    const grant = deps.grants.getSnapshot().remedies;
    // Only on a miss: a hit means the entries are the ones whose records were already asked.
    requestSeeds(entries, target.loaded);
    const set = diffQuestions({
      simulator,
      pins,
      records: entries,
      loaded: target.loaded,
      draft: target.draft,
      grant,
      seedOf: (record) => seedByRecord.get(record),
    });
    const plan = policyDiffPlan(set.questions);
    const running = set.questions.slice(0, plan.candidates);
    const from = (origin: DiffQuestion["from"]): number => running.filter((question) => question.from === origin).length;
    const value: Planning = {
      set,
      plan,
      sources: { simulator: from("Simulator"), pins: from("Pin"), recorded: from("Recorded"), synthesised: grant._tag === "Granted" },
    };
    planned = { loaded: target.loaded, draft: target.draft, simulator, pins, entries, grant, seeds: seedGeneration, value };
    publishOccupancy();
    return value;
  };

  const compute = (): PolicyDiffState => {
    const target = targetOf();
    if (target === undefined) return PolicyDiffState.Unavailable();
    const { base: described } = target;
    if (same(target.loaded, target.draft)) return PolicyDiffState.Identical({ base: described });
    const kept = flow !== undefined && matches(flow.held, target, grantedNow()) ? flow : undefined;
    if (kept === undefined) {
      const { plan, sources } = planning(target);
      return PolicyDiffState.Planned({ base: described, plan, questions: sources });
    }
    // A finished result is read against the questions the dock would ask now; a run in flight is not.
    const staleOf = (): number => {
      const { set, plan } = planning(target);
      return changedQuestions(kept.held.questions, set.questions.slice(0, plan.candidates));
    };
    return Match.value(kept.stage).pipe(
      Match.tagsExhaustive({
        Running: ({ plan, done, total }) => PolicyDiffState.Running({ base: described, plan, done, total }),
        Cancelled: ({ partial, done, total }) =>
          PolicyDiffState.Cancelled({ base: described, partial, done, total, stale: staleOf() }),
        Done: ({ diff }) => PolicyDiffState.Done({ base: described, diff, stale: staleOf() }),
        RunFailed: ({ error }) => PolicyDiffState.RunFailed({ base: described, error }),
      }),
    );
  };

  let shown: PolicyDiffState = PolicyDiffState.Unavailable();

  const runs = yield* makeStatedRun(() => {
    // A run that ended on a defect states nothing but that it did not finish: its reason is the host's own.
    if (flow?.stage._tag === "Running") setFlow({ held: flow.held, stage: { _tag: "RunFailed", error: "Defect" } });
  });

  /**
   * How many questions the session holds now, read without computing the state: a held result or run, else the plan
   * built for the inputs as they stand, and none when an input has moved since the last build (a timeline tick builds
   * nothing, and the next read of the state builds it again). It is never a count the inputs have left behind.
   */
  const occupied = makeExternalStore(0);
  const publishOccupancy = (): void => {
    const target = flow === undefined ? targetOf() : undefined;
    occupied.set(occupancyOf(flow?.stage, (target === undefined ? undefined : builtFor(target))?.plan.candidates ?? 0));
  };

  /**
   * Drops a result or a run that no longer describes what is compared: another draft, base, revision or
   * grant. The state is read through `flow`'s match as well, so a result is never shown for the wrong pair
   * even before this has moved.
   */
  const sync = (): void => {
    trackBase();
    if (flow === undefined) {
      publishOccupancy();
      return;
    }
    const target = targetOf();
    if (target !== undefined && matches(flow.held, target, grantedNow())) return;
    runs.stop();
    flow = undefined;
    publishOccupancy();
  };
  // Subscribed before the derived store, so it moves first and the store reads the flow it left.
  deps.explorer.subscribe(sync);
  deps.sightings.subscribe(sync);
  deps.grants.subscribe(sync);

  for (const parent of [deps.explorer, deps.sightings, deps.simulation, deps.pins, deps.timeline, deps.grants]) {
    parent.subscribe(publishOccupancy);
  }

  const state = yield* makeDerivedStore({
    parents: [deps.explorer, deps.sightings, deps.simulation, deps.pins, deps.timeline, deps.grants],
    key: (): Key => ({
      explorer: deps.explorer.getSnapshot(),
      sightings: deps.sightings.getSnapshot(),
      simulation: deps.simulation.getSnapshot(),
      pins: deps.pins.getSnapshot(),
      timeline: deps.timeline.getSnapshot(),
      grant: deps.grants.getSnapshot().remedies,
      base,
      choice,
      flow,
      seeds: seedGeneration,
    }),
    compute: () => {
      const next = compute();
      if (Equal.equals(next, shown)) return shown;
      shown = next;
      return next;
    },
    lazy: true,
  });

  function setFlow(next: Flow | undefined): void {
    flow = next;
    publishOccupancy();
    state.refresh();
  }

  return {
    subscribe: state.subscribe,
    getSnapshot: state.getSnapshot,
    occupancy: occupied,
    run: () => {
      const current = state.getSnapshot();
      if (current._tag === "Unavailable" || current._tag === "Identical" || current._tag === "Running") return;
      const target = targetOf();
      if (target === undefined) return;
      const { set, plan } = planning(target);
      const total = plan.candidates;
      const held: Held = {
        loaded: target.loaded,
        draft: target.draft,
        granted: grantedNow(),
        questions: set.questions.slice(0, total),
      };
      const pairs: Array<DiffPair> = [];
      runs.start({
        starting: () => setFlow({ held, stage: { _tag: "Running", plan, done: 0, total, pairs, limits: set.limits } }),
        engine: (live) => {
          const step = live.guard((done: number) => {
            const current = flow;
            if (current !== undefined && current.stage._tag === "Running") {
              setFlow({ held, stage: { ...current.stage, done } });
            }
          });
          return policyDiff(target.loaded, target.draft, set.questions, {
            frame: deps.frame,
            limits: set.limits,
            progress: (done) => step(done),
            onPair: (pair) => void pairs.push(pair),
          }).pipe(
            Effect.map(
              live.guard((diff) =>
                // `Identical` cannot come back: equal policies were refused above, so it ends the run with no result.
                setFlow(diff._tag === "Diffed" ? { held, stage: { _tag: "Done", diff } } : undefined),
              ),
            ),
          );
        },
      });
    },
    stop: () => {
      runs.stop();
      const current = flow;
      if (current === undefined || current.stage._tag !== "Running") return;
      const { held } = current;
      const { plan, limits, total } = current.stage;
      // The pairs that finished are read as they stand: interrupting the run lost nothing, and nothing is run again.
      const pairs = [...current.stage.pairs];
      const partial = pairs.length === 0 ? undefined : diffOfPairs(held.loaded, held.draft, pairs, { plan, limits });
      setFlow({ held, stage: { _tag: "Cancelled", partial, done: pairs.length, total } });
    },
    compareWith: (hash) => {
      if (hash === choice) return;
      choice = hash;
      sync();
      state.refresh();
    },
    policies: () => {
      const target = targetOf();
      return target === undefined ? undefined : { loaded: target.loaded, draft: target.draft };
    },
  };
});
