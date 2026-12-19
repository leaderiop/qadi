/**
 * Every record the viewer lost, counted by the stage that lost it.
 *
 * A viewer judges whether what it shows is complete by this ledger, so it must never read as
 * a reassuring zero when a stage could not count. Each stage is core's `GapCount`: a count the
 * stage knows, or the fact that it cannot say (DVDATA-07). Core's `DroppedRecords` stays the
 * two source-side stages; the two stages that live in the model's own buffers are added here
 * and never to core's value, which cannot see them (ADR-QD-241, ADR-QD-237).
 *
 * **What is not a drop.** A retention eviction (an entry a published snapshot held, pushed out by
 * a newer one) is the bound working, and a duplicate slot is a replay the timeline folds, so
 * neither is counted anywhere.
 *
 * Package-private except `DropLedger`, `DropTotal`, `dropTotal` and `describeDrops` (ADR-QD-099).
 */
import * as Data from "effect/Data";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import { GapCount } from "@qadi/core";
import type { DroppedRecords } from "@qadi/core";

/**
 * The four places a record can be lost on its way to a screen, each a count or an unknown.
 *
 * `serverQueue` and `disconnectGap` come from the source's own `dropped` reading. `clientRing`
 * counts records a batch handed to the timeline that the timeline it produced does not hold:
 * evicted inside the batch that delivered them, or sorted below a full ring's window. `backgrounded`
 * counts records the pending batch dropped while it waited for a frame. The last two are always
 * `Exact`.
 */
export interface DropLedger {
  readonly serverQueue: GapCount;
  readonly disconnectGap: GapCount;
  readonly clientRing: GapCount;
  readonly backgrounded: GapCount;
}

/** The two stages a source's `dropped` reading answers. */
export type SourceStages = Pick<DropLedger, "serverQueue" | "disconnectGap">;

const NONE: GapCount = Object.freeze(GapCount.Exact({ count: 0 }));

/** A read that has lost nothing so far: every stage exactly zero. One value, so a new read is no change. */
export const NO_LEDGER: DropLedger = Object.freeze({
  serverQueue: NONE,
  disconnectGap: NONE,
  clientRing: NONE,
  backgrounded: NONE,
});

/**
 * What a source's reading says of the two source stages.
 *
 * A source that gave no `dropped` counts nothing, which is unknown for both stages and never
 * nothing lost (INV-QD-470), as `mergeSources` treats a part that counts nothing.
 */
export const fromSource = (dropped: DroppedRecords | undefined): SourceStages =>
  dropped === undefined
    ? { serverQueue: GapCount.Unknown(), disconnectGap: GapCount.Unknown() }
    : { serverQueue: GapCount.Exact({ count: dropped.serverQueue }), disconnectGap: dropped.disconnectGap };

/** The ledger of a source's stages and the two client counts. */
export const ledgerOf = (source: SourceStages, clientRing: number, backgrounded: number): DropLedger => ({
  ...source,
  clientRing: GapCount.Exact({ count: clientRing }),
  backgrounded: GapCount.Exact({ count: backgrounded }),
});

/** Whether two ledgers say the same thing in every stage, by value. */
export const sameLedger = (a: DropLedger, b: DropLedger): boolean =>
  Equal.equals(a.serverQueue, b.serverQueue) &&
  Equal.equals(a.disconnectGap, b.disconnectGap) &&
  Equal.equals(a.clientRing, b.clientRing) &&
  Equal.equals(a.backgrounded, b.backgrounded);

/**
 * How many records were lost, as a count that says whether it is the whole story.
 *
 * `Exact` when every stage is exact. `AtLeast` otherwise, carrying the sum of the exact stages:
 * an unrecoverable gap makes the true total unknowable, so a plain number could only understate
 * it or claim a zero (ADR-QD-241, INV-QD-470).
 */
export type DropTotal = Data.TaggedEnum<{
  Exact: { readonly count: number };
  AtLeast: { readonly count: number };
}>;

/** Constructors and guards for {@link DropTotal}. */
export const DropTotal = Data.taggedEnum<DropTotal>();

interface Stage {
  readonly name: string;
  readonly count: GapCount;
}

/** The ledger's stages in the order a reader meets them, each with the name the words use. */
const stagesOf = (ledger: DropLedger): ReadonlyArray<Stage> => [
  { name: "server queue", count: ledger.serverQueue },
  { name: "disconnect gap", count: ledger.disconnectGap },
  { name: "client ring", count: ledger.clientRing },
  { name: "backgrounded batch", count: ledger.backgrounded },
];

/** The count of a stage that knows it, and `undefined` for one that cannot say. */
const knownCount = (stage: Stage): number | undefined =>
  GapCount.$is("Exact")(stage.count) ? stage.count.count : undefined;

/** The ledger's total: exact only when no stage is unknown. */
export const dropTotal = (ledger: DropLedger): DropTotal => {
  const counts = stagesOf(ledger).map(knownCount);
  const known = counts.reduce<number>((sum, count) => sum + (count ?? 0), 0);
  return counts.every((count) => count !== undefined)
    ? DropTotal.Exact({ count: known })
    : DropTotal.AtLeast({ count: known });
};

const records = (count: number): string => `${count} ${count === 1 ? "record" : "records"}`;

/**
 * The ledger in words.
 *
 * `Exact { 0 }` is "no records lost". An unknown total of nothing known is "unknown", never a
 * zero; an unknown total with a known part is "at least n, and a gap of unknown size". Each
 * stage that lost something is named, an unknown one without a number, and a stage that lost
 * nothing is left out, so no word of a ledger that cannot say reads as a zero.
 */
export const describeDrops = (ledger: DropLedger): string => {
  const stages = stagesOf(ledger);
  const lost = stages.flatMap((stage) => {
    const count = knownCount(stage);
    return count === undefined || count === 0 ? [] : [`${stage.name} ${count}`];
  });
  const unknown = stages.filter((stage) => knownCount(stage) === undefined).map((stage) => stage.name);
  return Match.value(dropTotal(ledger)).pipe(
    Match.tagsExhaustive({
      Exact: ({ count }) => (count === 0 ? "no records lost" : `${records(count)} lost (${lost.join(", ")})`),
      AtLeast: ({ count }) =>
        count === 0
          ? `records lost: unknown (a gap of unknown size: ${unknown.join(", ")})`
          : `at least ${records(count)} lost, and a gap of unknown size (${[
              ...lost,
              ...unknown.map((name) => `${name} unknown`),
            ].join(", ")})`,
    }),
  );
};
