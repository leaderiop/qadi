/**
 * The sandbox lane as the dock reads it: the Log's source choice and the segment that offers it, the lane's rows and its own
 * grid session, how an entry is found by its key, and what the lens popover says and offers about a sandboxed guard
 * (ADR-QD-248, BEH-QD-1035, INV-QD-480, INV-QD-505).
 *
 * The lane is the model's `sandboxLane` store and nothing here copies it into the page's timeline: a lane row is shown only
 * through the Log's lane source, the Inspector's lane entry and the lens popover, each of which reads the lane by name. The
 * lane's grid is the page grid's own session over a timeline made of the lane's entries, so its columns, keys and focus are
 * the page's and its selection is the dock's held key. A lane entry's key is `entryKey`, whose environment is the sandbox's own
 * label, so a lane key never names a page row and a page key never names a lane one.
 *
 * This module imports neither React nor Effect UI and writes no word: the labels are `dockText.lane` and
 * `dockText.sandbox`, the sentences `sandboxText` (INV-QD-478).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import { gateKeyOf } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { Hold, dockText, entryKey, makeExternalStore, noFilters, sandboxText } from "@qadi/devtools";
import type { Filters, PairedEntry, ReadableStore, Sandbox, SandboxLaneEntry, Timeline } from "@qadi/devtools";
import { makeGridSession } from "./GridSession.ts";
import type { GridSession } from "./GridSession.ts";

/** Which stream of decisions the Log shows: the page's own, or the sandbox lane's. */
export type LogSource = "page" | "lane";

/** One button of the source segment. */
export interface SourceButton {
  readonly text: string;
  readonly pressed: boolean;
}

/** The Log toolbar's `Log source` segment: a group label and its two buttons, the lane's with the lane's count. */
export interface SourceSegment {
  readonly group: string;
  readonly page: SourceButton;
  readonly lane: SourceButton & { readonly count: number };
}

/**
 * The segment the Log toolbar draws, or `undefined` while there is nothing to choose.
 *
 * It is present only while the lane holds an entry, so a page that never sandboxes keeps today's toolbar. It also stays while
 * the lane is the source shown, so the one way back to the page's rows never vanishes under a reader whose lane emptied.
 */
export const sourceSegmentOf = (source: LogSource, count: number): SourceSegment | undefined =>
  count === 0 && source === "page"
    ? undefined
    : {
        group: dockText.lane.group,
        page: { text: dockText.lane.page, pressed: source === "page" },
        lane: { text: dockText.lane.lane, pressed: source === "lane", count },
      };

/** The lane's rows as the grid draws them: each entry alone, in the lane's own order, which is the page's (oldest first). */
export const laneRowsOf = (lane: ReadonlyArray<SandboxLaneEntry>): ReadonlyArray<PairedEntry> =>
  lane.map((row) => ({ entry: row.entry, role: "Alone", partners: [], disagrees: false }));

/** The lane's entries as a timeline, which is what the grid session and a guard's decision link read. */
export const laneTimelineOf = (lane: ReadonlyArray<SandboxLaneEntry>): Timeline => ({
  entries: lane.map((row) => row.entry),
  // The lane's bound belongs to the lane; no reader of this view asks a timeline how much it keeps.
  capacity: lane.length,
});

/** The lane entry held under `key`, or `undefined` when the lane holds none: a page row's key finds nothing here. */
export const laneEntryOf = (lane: ReadonlyArray<SandboxLaneEntry>, key: string | undefined): SandboxLaneEntry | undefined =>
  key === undefined ? undefined : lane.find((row) => entryKey(row.entry) === key);

/** Which words the Log says above the lane's grid: its caption, and the empty line while the lane holds nothing. */
export interface LaneCaption {
  readonly caption: string;
  /** `undefined` while the lane holds an entry. */
  readonly empty: string | undefined;
}

export const laneCaptionOf = (count: number): LaneCaption => ({
  caption: sandboxText.laneCaption,
  empty: count === 0 ? sandboxText.laneEmpty : undefined,
});

/** What the Log reads and commands about its source and the lane's grid. */
export interface LaneSession {
  /** The source shown; it starts on the page's own rows. */
  readonly source: ReadableStore<LogSource>;
  readonly show: (source: LogSource) => void;
  readonly rows: ReadableStore<ReadonlyArray<PairedEntry>>;
  /** The page grid's own session, over the lane's entries and no filter. */
  readonly grid: GridSession;
}

/**
 * Builds the lane's session in the caller's scope: closing the scope removes its subscription.
 *
 * The source and the grid's focus live here, built by the renderer beside the page's, so they outlive a visit to another tab.
 */
export const makeLaneSession = Effect.fn("qadi.devtoolsUi.makeLaneSession")(function* (lane: ReadableStore<ReadonlyArray<SandboxLaneEntry>>) {
  const source = makeExternalStore<LogSource>("page");
  const timeline = makeExternalStore<Timeline>(laneTimelineOf(lane.getSnapshot()));
  const rows = makeExternalStore<ReadonlyArray<PairedEntry>>(laneRowsOf(lane.getSnapshot()));
  const release = lane.subscribe(() => {
    const entries = lane.getSnapshot();
    timeline.set(laneTimelineOf(entries));
    rows.set(laneRowsOf(entries));
  });
  yield* Effect.addFinalizer(() => Effect.sync(release));
  const grid = yield* makeGridSession(timeline, makeExternalStore<Filters>(noFilters));
  const session: LaneSession = {
    source: { subscribe: source.subscribe, getSnapshot: source.getSnapshot },
    show: (next) => source.set(next),
    rows: { subscribe: rows.subscribe, getSnapshot: rows.getSnapshot },
    grid,
  };
  return session;
});

/** What a held question's controls are in the popover. */
export type HoldControl = Data.TaggedEnum<{
  /** Not held: the two ways to hold it, each with the label it carries and the hold it sets. */
  NotHeld: {
    readonly key: string;
    readonly pending: { readonly label: string; readonly hold: Hold };
    readonly rechecking: { readonly label: string; readonly hold: Hold };
  };
  /** Held: one button that releases it and the line that says how. */
  Held: { readonly key: string; readonly line: string; readonly release: string };
}>;

export const HoldControl = Data.taggedEnum<HoldControl>();

/** What the popover adds while the sandbox is on: the note, its tag, and the hold control when the guard's question has a key. */
export interface PopoverSandbox {
  readonly tag: string;
  readonly note: string;
  /** `undefined` for a guard whose question has no key, which no hold can name. */
  readonly control: HoldControl | undefined;
}

/**
 * What the popover says and offers for `instance` under `sandbox`, or `undefined` while no sandbox is on, which is no note and no
 * hold control at all: a hold acts only inside the sandbox, so the button is absent rather than inert (124's rule).
 */
export const popoverSandboxOf = (instance: GateInstance, sandbox: Sandbox | undefined): PopoverSandbox | undefined => {
  if (sandbox === undefined) return undefined;
  const key = gateKeyOf(instance.policy, instance.resource);
  const control = Option.match(key, {
    onNone: () => undefined,
    onSome: (name): HoldControl =>
      Option.match(HashMap.get(sandbox.holds, name), {
        onNone: () =>
          HoldControl.NotHeld({
            key: name,
            pending: { label: dockText.sandbox.holdPending, hold: Hold.Pending() },
            rechecking: { label: dockText.sandbox.holdRechecking, hold: Hold.Rechecking() },
          }),
        onSome: (hold) => HoldControl.Held({ key: name, line: sandboxText.heldLine(hold), release: dockText.sandbox.releaseHold }),
      }),
  });
  return { tag: dockText.sandbox.tag, note: sandboxText.popoverNote, control };
};
