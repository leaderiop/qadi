/**
 * The impact replay as a session: the explorer's held draft, the policy it was made from, the decisions the
 * timeline recorded of that policy, and a stated run of `impactReplay` over them, as one store the dock model
 * holds (ADR-QD-247, BEH-QD-1013, BEH-QD-1014, INV-QD-495).
 *
 * **What is replayed** is read, never chosen here: the draft the explorer holds, over the decisions of the
 * policy the explorer showed before it (its base, kept as the diff session keeps it). With no draft, or no
 * base to compare it with, the state is `Unavailable`; a draft with no recorded decision of its base is
 * `Empty`, which still carries its scope. Every other state before a run is `Planned`, which states what the
 * run would cost.
 *
 * **A result never outlives what it was measured on.** The run is held against its base and its draft; a
 * change to either interrupts a run in flight and returns the state to its plan, so a replay is never shown
 * for an edited draft. The timeline moving does not touch a result: the report states how many records it
 * replayed, which is what it measured. Its scope (the records the viewer lost, and how many the timeline
 * keeps) is read when the run starts and kept with the result, because those were the conditions of the
 * answer; a plan before a run reads them live. A run that ends on a defect is `RunFailed` and never a
 * result. Package-private apart from the names the barrel lists (ADR-QD-099).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import type * as Scope from "effect/Scope";
import type { Policy } from "@qadi/core";
import { dropTotal } from "./DropLedger.ts";
import type { DropLedger, DropTotal } from "./DropLedger.ts";
import type { ExplorerSnapshot } from "./ExplorerSession.ts";
import { makeDerivedStore, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { impactReplay, impactReplayPlan } from "./ImpactReplay.ts";
import type { ImpactReplayPlan, ImpactReplayReport } from "./ImpactReplay.ts";
import { makeStatedRun } from "./StatedRun.ts";
import type { Timeline } from "./Timeline.ts";

/**
 * What a replay's report must say beside its counts, so it never reads as the whole truth (T-125-15): the
 * records the viewer lost, and how many records the timeline keeps.
 */
export interface ReplayScope {
  readonly drops: DropTotal;
  /** The timeline's capacity: the newest this many records are all it holds. */
  readonly retained: number;
}

/** The pass a stop came in. */
export type ReplayPassName = "calibration" | "replay";

/**
 * What a cancelled run knew: the records that reproduce, once the replay pass had begun (`undefined` in the
 * calibration pass, which has not finished counting them), and how many it had replayed through the draft.
 * A stop in the calibration pass runs no draft, so `replayed` is zero there.
 */
export interface ReplayPartial {
  readonly calibrated: number | undefined;
  readonly replayed: number;
}

/**
 * What the session shows.
 *
 * `Planned` and `Empty` state the cost before the run. `Calibrating` and `Replaying` keep the plan beside the
 * progress: `Replaying.calibrated` is the records that reproduce (the `x` of "x of y reproduce") and is the
 * pass's own total. Only `Done` holds a report. `Cancelled` holds the pass the stop came in and how far that pass
 * had got, with the counts it knows in `partial`: an interrupted run yields no report, so these come from the
 * progress it reported and never from a result.
 */
export type ImpactReplayState = Data.TaggedEnum<{
  Unavailable: {};
  Empty: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope };
  Planned: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope };
  Calibrating: {
    readonly plan: ImpactReplayPlan;
    readonly scope: ReplayScope;
    readonly done: number;
    readonly total: number;
  };
  Replaying: {
    readonly plan: ImpactReplayPlan;
    readonly scope: ReplayScope;
    readonly calibrated: number;
    readonly done: number;
    readonly total: number;
  };
  Cancelled: {
    readonly plan: ImpactReplayPlan;
    readonly scope: ReplayScope;
    readonly pass: ReplayPassName;
    readonly done: number;
    readonly total: number;
    readonly partial: ReplayPartial;
  };
  Done: { readonly report: ImpactReplayReport; readonly scope: ReplayScope };
  RunFailed: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope; readonly error: string };
}>;

export const ImpactReplayState = Data.taggedEnum<ImpactReplayState>();

/** The commands over the state; the store is read through `subscribe` and `getSnapshot`. */
export interface ImpactReplaySession extends ReadableStore<ImpactReplayState> {
  /** Runs the replay; does nothing while there is no draft or nothing to replay, or while a run is in flight. */
  readonly run: () => void;
  /**
   * Interrupts the run in flight and states how far it got; does nothing when none is. Between the two passes
   * (calibration finished, no replay chunk reported yet) it reads as the calibration pass done.
   */
  readonly stop: () => void;
}

/** What the session reads. */
export interface ImpactReplayDeps {
  readonly explorer: ReadableStore<ExplorerSnapshot>;
  readonly timeline: ReadableStore<Timeline>;
  readonly drops: ReadableStore<DropLedger>;
  /** The policies the host's catalogue declares, by name: they give the base and its other revisions a name. */
  readonly declared?: () => Readonly<Record<string, Policy>> | undefined;
  /** What to yield between chunks: the model's injected frame, else the runner's own. */
  readonly frame?: Effect.Effect<void> | undefined;
}

interface Target {
  readonly base: Policy;
  readonly draft: Policy;
}

type Stage =
  | { readonly _tag: "Calibrating"; readonly plan: ImpactReplayPlan; readonly done: number; readonly total: number }
  | {
      readonly _tag: "Replaying";
      readonly plan: ImpactReplayPlan;
      readonly done: number;
      readonly total: number;
    }
  | {
      readonly _tag: "Cancelled";
      readonly plan: ImpactReplayPlan;
      readonly pass: ReplayPassName;
      readonly done: number;
      readonly total: number;
      readonly partial: ReplayPartial;
    }
  | { readonly _tag: "Done"; readonly report: ImpactReplayReport }
  | { readonly _tag: "RunFailed"; readonly plan: ImpactReplayPlan };

/** A run, held against what it was started on, with the scope of that moment. */
interface Flow {
  readonly held: Target;
  readonly scope: ReplayScope;
  readonly stage: Stage;
}

interface Key {
  readonly explorer: ExplorerSnapshot;
  readonly timeline: Timeline;
  readonly drops: DropLedger;
  readonly declared: Readonly<Record<string, Policy>> | undefined;
  readonly base: Policy | undefined;
  readonly flow: Flow | undefined;
}

const same = (a: Policy, b: Policy): boolean => a === b || Equal.equals(a, b);

const matches = (held: Target, target: Target): boolean => same(held.base, target.base) && same(held.draft, target.draft);

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makeImpactReplaySession = Effect.fn("qadi.devtools.makeImpactReplaySession")(function* (
  deps: ImpactReplayDeps,
): Effect.fn.Return<ImpactReplaySession & { readonly occupancy: ReadableStore<number> }, never, Scope.Scope> {
  /** The policy the explorer showed before its draft, as the last read of the explorer left it. */
  let base: Policy | undefined;
  let flow: Flow | undefined;

  const trackBase = (): void => {
    const explored = deps.explorer.getSnapshot();
    if (explored._tag !== "Showing") base = undefined;
    else if (explored.shown._tag !== "Draft") base = explored.policy;
  };
  trackBase();

  const targetOf = (): Target | undefined => {
    const explored = deps.explorer.getSnapshot();
    return explored._tag === "Showing" && explored.shown._tag === "Draft" && base !== undefined
      ? { base, draft: explored.shown.policy }
      : undefined;
  };

  // The plan is built when the state is read or listened to, never on a timeline tick alone (the store is lazy).
  let planned:
    | {
        readonly base: Policy;
        readonly entries: Timeline["entries"];
        readonly declared: Key["declared"];
        readonly plan: ImpactReplayPlan;
      }
    | undefined;

  const planning = (target: Target): ImpactReplayPlan => {
    const { entries } = deps.timeline.getSnapshot();
    const declared = deps.declared?.();
    if (planned?.base === target.base && planned.entries === entries && planned.declared === declared) {
      return planned.plan;
    }
    const plan = impactReplayPlan({ policy: target.base, declared }, entries);
    planned = { base: target.base, entries, declared, plan };
    return plan;
  };

  let scoped: ReplayScope | undefined;

  /** The scope as it is now; one object while it says the same, so an unmoved ledger moves nothing. */
  const scopeNow = (): ReplayScope => {
    const drops = dropTotal(deps.drops.getSnapshot());
    const retained = deps.timeline.getSnapshot().capacity;
    if (scoped === undefined || scoped.retained !== retained || !Equal.equals(scoped.drops, drops)) {
      scoped = { drops, retained };
    }
    return scoped;
  };

  const compute = (): ImpactReplayState => {
    const target = targetOf();
    if (target === undefined) return ImpactReplayState.Unavailable();
    const held = flow !== undefined && matches(flow.held, target) ? flow : undefined;
    if (held === undefined) {
      const plan = planning(target);
      const scope = scopeNow();
      return plan.records === 0 ? ImpactReplayState.Empty({ plan, scope }) : ImpactReplayState.Planned({ plan, scope });
    }
    const { scope } = held;
    return Match.value(held.stage).pipe(
      Match.tagsExhaustive({
        Calibrating: ({ plan, done, total }) => ImpactReplayState.Calibrating({ plan, scope, done, total }),
        Replaying: ({ plan, done, total }) =>
          ImpactReplayState.Replaying({ plan, scope, calibrated: total, done, total }),
        Cancelled: ({ plan, pass, done, total, partial }) =>
          ImpactReplayState.Cancelled({ plan, scope, pass, done, total, partial }),
        Done: ({ report }) => ImpactReplayState.Done({ report, scope }),
        RunFailed: ({ plan }) => ImpactReplayState.RunFailed({ plan, scope, error: "Defect" }),
      }),
    );
  };

  let shown: ImpactReplayState = ImpactReplayState.Unavailable();

  /** How many changed decisions the replay lists: those its report holds, else none; read without computing the state. */
  const occupied = makeExternalStore(0);
  function publishOccupancy(): void {
    occupied.set(flow?.stage._tag === "Done" ? flow.stage.report.flips.length : 0);
  }

  const runs = yield* makeStatedRun(() => {
    // A run that ended on a defect states nothing but that it did not finish: its reason is the host's own.
    const current = flow;
    if (current !== undefined && (current.stage._tag === "Calibrating" || current.stage._tag === "Replaying")) {
      setFlow({ ...current, stage: { _tag: "RunFailed", plan: current.stage.plan } });
    }
  });

  /**
   * Drops a result or a run that no longer describes what is replayed: another draft or base. The state is
   * read through `flow`'s match as well, so a result is never shown for the wrong pair even before this has moved.
   */
  const sync = (): void => {
    trackBase();
    if (flow === undefined) return;
    const target = targetOf();
    if (target !== undefined && matches(flow.held, target)) return;
    runs.stop();
    flow = undefined;
    publishOccupancy();
  };
  // Subscribed before the derived store, so it moves first and the store reads the flow it left.
  deps.explorer.subscribe(sync);

  const state = yield* makeDerivedStore({
    parents: [deps.explorer, deps.timeline, deps.drops],
    key: (): Key => ({
      explorer: deps.explorer.getSnapshot(),
      timeline: deps.timeline.getSnapshot(),
      drops: deps.drops.getSnapshot(),
      declared: deps.declared?.(),
      base,
      flow,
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
      if (
        current._tag === "Unavailable" ||
        current._tag === "Empty" ||
        current._tag === "Calibrating" ||
        current._tag === "Replaying"
      ) {
        return;
      }
      const target = targetOf();
      if (target === undefined) return;
      const plan = planning(target);
      const scope = scopeNow();
      const held: Target = { base: target.base, draft: target.draft };
      runs.start({
        starting: () => setFlow({ held, scope, stage: { _tag: "Calibrating", plan, done: 0, total: plan.records } }),
        engine: (live) => {
          const step = live.guard((progress: { readonly pass: "Calibration" | "Replay"; readonly done: number; readonly total: number }) => {
            const now = flow;
            if (now === undefined || now.held !== held) return;
            const { done, total } = progress;
            setFlow({
              ...now,
              stage: { _tag: progress.pass === "Calibration" ? "Calibrating" : "Replaying", plan, done, total },
            });
          });
          return impactReplay(held.draft, plan, {
            frame: deps.frame,
            progress: (pass, done, total) => step({ pass, done, total }),
          }).pipe(Effect.map(live.guard((report) => setFlow({ held, scope, stage: { _tag: "Done", report } }))));
        },
      });
    },
    stop: () => {
      runs.stop();
      const current = flow;
      if (current === undefined) return;
      const { stage } = current;
      if (stage._tag !== "Calibrating" && stage._tag !== "Replaying") return;
      const { plan, done, total } = stage;
      setFlow({
        ...current,
        stage:
          stage._tag === "Calibrating"
            ? { _tag: "Cancelled", plan, pass: "calibration", done, total, partial: { calibrated: undefined, replayed: 0 } }
            : { _tag: "Cancelled", plan, pass: "replay", done, total, partial: { calibrated: total, replayed: done } },
      });
    },
  };
});
