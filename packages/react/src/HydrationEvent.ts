/**
 * A hydration outcome as one value, counted and reported once, per side.
 *
 * Hydration has three sides, each with its own closed union of events and its
 * own emitter. `dehydrateDecisions` raises a {@link DehydrateEvent} (entries put
 * into a payload, entries left out) and {@link emitDehydrate} emits them;
 * `hydrateDecisions` raises a {@link HydrateEvent} (a payload refused whole,
 * entries dropped, entries seeded) and {@link emitHydrate} emits them; and a
 * seeded question answered again by this client raises a {@link RecheckEvent},
 * which {@link emitRecheck} emits. {@link HydrationEvent} is only the name for
 * all three together and has no constructor. `HydrationEngine.ts` and
 * `SeededQuestion.ts` build the events a call implies, and the three emitters are
 * the only things that write a hydration counter or call a hydration reporter:
 * one table per side, one arm per tag, so a new exit is one compile error in one
 * place, and an event of another side cannot reach a side's emitter.
 *
 * Why (ARCH-60, a port of the lost commit `f27d049`): each exit used to write a counter
 * through `HydrationCounts.ts` and call a reporter resolved in
 * `DeveloperSignals.ts`, and every pair decided its own count rule and its own
 * order against the work it reported. Two of those pairs had drifted — a payload
 * refused for naming another subject with no entries counted zero, against
 * INV-QD-045 — and a reporter called before the work it reported could stop the
 * work.
 *
 * Part-public (AGENTS.md §9): the root names five types from here, the hydration
 * vocabulary a consumer holds (`DecisionEntry`, `HydrationDrop`,
 * `HydrationDropReporter`, `HydrationMismatch` and `HydrationMismatchReporter`).
 * They live here because the events speak about them; `DeveloperSignals.ts`
 * imports them from here and this file imports nothing from it or from the
 * engine. The write side, the events and their emitters, stays internal: it
 * is the write side of an internal metric, not something a consumer should be
 * updating directly.
 *
 * Every function here is **synchronous and total**, because its callers are.
 * `dehydrateDecisions` and `hydrateDecisions` are documented as pure and
 * synchronous and their callers are a server rendering a page and a client's
 * first render — neither of which has an Effect runtime, so `Metric.update`,
 * which is an `Effect`, is not available to them. `updateUnsafe` is, and it
 * takes the context explicitly.
 *
 * **`Context.empty()` is the whole subtlety, so it lives in one file.** A
 * `Context.Reference` resolves to its default when the context does not carry
 * it, and `MetricRegistry`'s default is the reference's default — so an
 * off-fiber write with an empty context lands in the **default registry**, which
 * is where `@qadi/devtools`' reader looks (it names `Context.empty()` too).
 * `packages/core/test/HydrationMetrics.test.ts` pins that.
 *
 * A `Context.Context` passed here is **not** a way to scope these counts, and
 * that is worth knowing before someone tries it: at effect 4.0.0 a `Metric`
 * looks its registry up on **every** update, so a different context writes a
 * different registry's series, which the reader would never see. Writer and
 * reader agree because both name the default registry, not because the metric
 * remembers one (ADR-QD-052, amended). A host exporting hydration counts from
 * its own registry must export them from the default one.
 *
 * Confined to one named file for the reason `DeveloperSignals.ts` confines
 * `console` and `process.env`: a boundary in a file with a name stays visible,
 * where one spread across three call sites dissolves into convention.
 */
import type {
  ClientHydrationDropReason,
  Decision,
  DehydrationDropReason,
  HydrationDropReason,
  HydrationDropReasonOf,
  Policy,
  Resource,
  SeededDecision,
} from "@qadi/core";
import {
  hydrationDehydratedTotal,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
} from "@qadi/core";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Match from "effect/Match";

/** One decision the server made, ready to be dehydrated. */
export interface DecisionEntry {
  readonly policy: Policy;
  /** Present when the decision was made against a resource. */
  readonly resource?: Resource | undefined;
  readonly decision: Decision;
}

/** A server seed and this client's own answer, disagreeing about one question. */
export interface HydrationMismatch {
  readonly policy: Policy;
  /** The resource the question was asked about, if any. */
  readonly resource: Resource | undefined;
  /** What the server said, as hydrated — a projection, not an evaluation. */
  readonly seeded: SeededDecision;
  /** What this client decided — the answer now in effect. */
  readonly decided: Decision;
}

export type HydrationMismatchReporter = (mismatch: HydrationMismatch) => void;

/**
 * Entries a payload discarded, and why: the one drop shape both ends report.
 *
 * Generic in the entry, and in the reason, so the dehydrate side's hook says
 * `DehydrationDropReason` and the hydrate side's says `ClientHydrationDropReason`
 * — the default, so `HydrationDrop<A>` still means the hydrate side. One function
 * typed over the whole `HydrationDropReason` union serves both (ARCH-60).
 *
 * The reason is carried because each case has a different cause and a different
 * fix, and a bare count cannot tell them apart. The payload-level ones
 * (`PayloadSubjectMismatch`, `UnsupportedPayloadVersion`, `MalformedPayload`,
 * `PayloadTooDeep`) reject the payload whole, so `entries` is then every entry in
 * it. The dehydrate side builds a payload and never refuses one whole, so its
 * `wholePayload` is always `false`.
 */
export interface HydrationDrop<A, R extends HydrationDropReason = ClientHydrationDropReason> {
  readonly reason: R;
  readonly entries: ReadonlyArray<A>;
  /**
   * Whether the payload was refused whole rather than entry by entry.
   *
   * `entries` is then every entry the payload carried (possibly none, where the
   * value was not an envelope at all), and a count of them says nothing about
   * what was lost: the refusal is the event.
   */
  readonly wholePayload: boolean;
}

export type HydrationDropReporter<A, R extends HydrationDropReason = ClientHydrationDropReason> = (
  drop: HydrationDrop<A, R>,
) => void;

/**
 * The reasons that refuse a payload **whole**.
 *
 * The subject id and the version are properties of the payload, and a value that
 * is not an envelope has no entries to speak of, so there is nothing to seed.
 * Read off core's drop-reason table by kind, so with {@link EntryDropReason} it
 * partitions `ClientHydrationDropReason`, and a new payload reason joins this
 * group from its row. It does not compile until `HydrationEngine.ts`'s producer
 * record states what raises it (ADR-QD-183).
 *
 * Except two rows: `StaticPayload` and `PayloadWithFailure` are `@qadi/effect-ui`'s page-state
 * refusals, and this package's payload has no `static` flag and no failure entry, so it never
 * receives either. Naming a producer for them would be one nothing can raise, the unconformable
 * row ADR-QD-183 removed, so they are excluded here, once and by name: a third payload reason
 * this package can receive still does not compile until it has a producer (ADR-QD-240, which
 * amends ADR-QD-183).
 */
export type PayloadRefusalReason = Exclude<
  HydrationDropReasonOf<"payload">,
  "StaticPayload" | "PayloadWithFailure"
>;

/**
 * The reasons that drop some entries of a payload and seed the rest.
 *
 * Read off core's table by kind; the engine collects refused entries in the
 * record `HydrationBuckets.ts` builds, keyed by every one of these reasons, so a
 * new entry reason does not compile until it has a bucket there and is reported
 * from it (ADR-QD-152, ADR-QD-183).
 */
export type EntryDropReason = HydrationDropReasonOf<"entry">;

/**
 * What a call to `dehydrateDecisions` can tell the world.
 *
 * Closed, with the reason narrowed per tag so that a reason of another kind does
 * not compile. Each side is declared as its own union rather than narrowed from
 * the three together, so a foreign tag is not in it to begin with.
 */
export type DehydrateEvent = Data.TaggedEnum<{
  /** Entries a server put into a payload. */
  Dehydrated: { readonly count: number };
  /** Entries a server left out of one. */
  LeftOut: {
    readonly reason: DehydrationDropReason;
    readonly entries: ReadonlyArray<DecisionEntry>;
  };
}>;

/** The constructors of {@link DehydrateEvent}, raised by `dehydrateDecisions`. */
export const DehydrateEvent = Data.taggedEnum<DehydrateEvent>();

/**
 * What a call to `hydrateDecisions` can tell the world.
 *
 * Closed, with the reason narrowed per tag so that "a whole-payload reason
 * reported as a partial drop" does not compile, and `wholePayload` is derived
 * by the projection instead of stored beside a reason that already decides it.
 */
export type HydrateEvent = Data.TaggedEnum<{
  /** A payload this client refused whole; `entries` is every entry it carried. */
  PayloadRefused: {
    readonly reason: PayloadRefusalReason;
    readonly entries: ReadonlyArray<unknown>;
  };
  /** Entries of a payload this client did not seed, for one reason. */
  EntriesDropped: {
    readonly reason: EntryDropReason;
    readonly entries: ReadonlyArray<unknown>;
  };
  /** Entries a client seeded. */
  Seeded: { readonly count: number };
}>;

/** The constructors of {@link HydrateEvent}, raised by `hydrateDecisions`. */
export const HydrateEvent = Data.taggedEnum<HydrateEvent>();

/**
 * What the re-check of a seeded question can tell the world.
 *
 * One tag today, and a union of its own so that the re-check's emitter takes
 * nothing the other two sides raise.
 */
export type RecheckEvent = Data.TaggedEnum<{
  /** A seeded question this client answered for itself, and where it disagreed. */
  Rechecked: { readonly mismatch: HydrationMismatch | undefined };
}>;

/** The constructors of {@link RecheckEvent}, raised by the re-check of a seeded question. */
export const RecheckEvent = Data.taggedEnum<RecheckEvent>();

/**
 * Everything hydration can tell the world, across its three sides.
 *
 * The vocabulary name for every hydration outcome, a type only: an event is
 * built by its side's constructors and emitted by its side's emitter, so there
 * is no value of this name to build one from.
 */
export type HydrationEvent = DehydrateEvent | HydrateEvent | RecheckEvent;

/**
 * The reporter a {@link DehydrateEvent} is announced to, already resolved by
 * `DeveloperSignals.ts`: the development default, the host's own reporter, or
 * `undefined` for none.
 *
 * `LeftOut` is announced to `leftOut`, whose default says `DehydrationDropped`.
 * The slot is required, so a call that omits it does not compile; `undefined`
 * means no reporter.
 */
export interface DehydrateHooks {
  readonly leftOut: HydrationDropReporter<DecisionEntry, DehydrationDropReason> | undefined;
}

/**
 * The reporter a {@link HydrateEvent} is announced to, already resolved by
 * `DeveloperSignals.ts`: the development default, the host's own reporter, or
 * `undefined` for none.
 *
 * `PayloadRefused` and `EntriesDropped` are announced to `dropped`, whose default
 * says `HydrationDropped`. The slot is required; `undefined` means no reporter.
 */
export interface HydrateHooks {
  readonly dropped: HydrationDropReporter<unknown> | undefined;
}

/**
 * The reporter a {@link RecheckEvent} is announced to, already resolved by
 * `DeveloperSignals.ts`: the development default, the host's own reporter, or
 * `undefined` for none.
 *
 * `Rechecked` is announced to `mismatch` when the two answers disagree. The slot
 * is required; `undefined` means no reporter.
 */
export interface RecheckHooks {
  readonly mismatch: HydrationMismatchReporter | undefined;
}

/** The empty context, built once. Resolves every reference to its default. */
const registry = Context.empty();

/**
 * Records `count` entries lost for one reason.
 *
 * A frequency increments by one per call, so this loops — bounded by the number
 * of entries already going in the bin, on a path that only runs when a payload
 * is malformed. Zero iterations write nothing, and the reason still appears in
 * the snapshot at zero because the metric pre-registers its whole key set.
 */
const drop = (reason: HydrationDropReason, count: number): void => {
  for (let index = 0; index < count; index += 1) {
    hydrationDroppedTotal.updateUnsafe(reason, registry);
  }
};

/**
 * What each dehydrate event counts and says.
 *
 * Built once at module scope (AGENTS.md §5a) and exhaustive over its own union,
 * so an event without an arm is a compile error. Each arm counts first and
 * announces second, so whatever a reporter does the count is already written.
 */
const projectDehydrate: (event: DehydrateEvent) => (hooks: DehydrateHooks) => void =
  Match.type<DehydrateEvent>().pipe(
    Match.tagsExhaustive({
      Dehydrated:
        ({ count }) =>
        () => {
          hydrationDehydratedTotal.updateUnsafe(count, registry);
        },
      LeftOut:
        ({ reason, entries }) =>
        (hooks: DehydrateHooks) => {
          drop(reason, entries.length);
          hooks.leftOut?.({ reason, entries, wholePayload: false });
        },
    }),
  );

/**
 * What each hydrate event counts and says.
 *
 * Built once at module scope and exhaustive over its own union. Each arm counts
 * first and announces second, so whatever a reporter does the count is already
 * written. The count rule lives in the arm: a payload refused whole is **at least
 * one** drop, so a counter moves even when the payload held no entries and a
 * dashboard sees the refusal at all. A `repeated` event announces and does not count.
 */
const projectHydrate: (event: HydrateEvent) => (hooks: HydrateHooks, repeated: boolean) => void = Match.type<HydrateEvent>().pipe(
  Match.tagsExhaustive({
    PayloadRefused:
      ({ reason, entries }) =>
      (hooks: HydrateHooks, repeated: boolean) => {
        if (!repeated) drop(reason, Math.max(1, entries.length));
        hooks.dropped?.({ reason, entries, wholePayload: true });
      },
    EntriesDropped:
      ({ reason, entries }) =>
      (hooks: HydrateHooks, repeated: boolean) => {
        if (!repeated) drop(reason, entries.length);
        hooks.dropped?.({ reason, entries, wholePayload: false });
      },
    Seeded:
      ({ count }) =>
      (_hooks: HydrateHooks, repeated: boolean) => {
        if (!repeated) hydrationSeededTotal.updateUnsafe(count, registry);
      },
  }),
);

/**
 * What the re-check event counts and says.
 *
 * Built once at module scope and exhaustive over its own union. Both re-check
 * counters move together on a disagreement, so `hydrationMismatchesTotal` is a
 * strict subset of `hydrationRechecksTotal` and the pair reads as a rate rather
 * than as two unrelated numbers. The counts are written before the reporter is
 * called.
 */
const projectRecheck: (event: RecheckEvent) => (hooks: RecheckHooks) => void = Match.type<RecheckEvent>().pipe(
  Match.tagsExhaustive({
    Rechecked:
      ({ mismatch }) =>
      (hooks: RecheckHooks) => {
        hydrationRechecksTotal.updateUnsafe(1, registry);
        if (mismatch === undefined) return;
        hydrationMismatchesTotal.updateUnsafe(1, registry);
        hooks.mismatch?.(mismatch);
      },
  }),
);

/**
 * Counts a dehydration's events in order, announcing each to `hooks`.
 *
 * The plan is emitted after it is built, never interleaved with it, so a
 * reporter that throws cannot stop an entry being written or counted.
 */
export const emitDehydrate = (events: ReadonlyArray<DehydrateEvent>, hooks: DehydrateHooks): void => {
  for (const event of events) projectDehydrate(event)(hooks);
};

/**
 * Counts a hydration's events in order, announcing each to `hooks`.
 *
 * The plan is emitted after it is built, never interleaved with it, so a
 * reporter that throws cannot stop an entry being seeded or counted.
 *
 * `repeated` says this hydration repeats one already counted (`HydrationRepeats.ts`): its events are announced again,
 * because the caller of this run is owed its report, and counted no second time.
 */
export const emitHydrate = (events: ReadonlyArray<HydrateEvent>, hooks: HydrateHooks, repeated = false): void => {
  for (const event of events) projectHydrate(event)(hooks, repeated);
};

/** Counts one re-check, then announces its disagreement, if any, to `hooks`. */
export const emitRecheck = (event: RecheckEvent, hooks: RecheckHooks): void => projectRecheck(event)(hooks);
