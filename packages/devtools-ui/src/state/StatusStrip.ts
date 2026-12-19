/**
 * The status strip as a pure view: one ordered list of items, each with words and a tone
 * (ADR-QD-242, DVISL-06).
 *
 * The words state an unhealthy state (`sink absent`), so the tone is never the only cue. The
 * drops item is `describeDrops`' text unchanged. Every word is a fixed string or a number the
 * model counted: no subject, resource, path or cause text from an input reaches an item.
 * Reads public `@qadi/devtools` names only.
 */
import * as Match from "effect/Match";
import type { DecisionRecord } from "@qadi/core";
import {
  DiagnosticsStatus,
  DropTotal,
  GatesView,
  TimelineStatus,
  WiringRead,
  cliText,
  describeDrops,
  dockText,
  dropTotal,
  faultsText,
  pinsText,
  sandboxText,
} from "@qadi/devtools";
import type {
  ConnectionView,
  DiagnosticsSnapshot,
  DropLedger,
  FaultSet,
  PinTally,
  PinsSnapshot,
  SourceState,
  TimelineEntry,
  WiringReport,
} from "@qadi/devtools";
import type { SandboxState } from "../sandbox/Sandbox.ts";
import { PauseState, fallbackSentence, pageTime } from "./PageSession.ts";

/** How an item reads at a glance: a filled green, amber or red dot, or one of two hollow muted ones. */
export type StripTone = "Healthy" | "Warn" | "Absent" | "NotHanded" | "Muted";

/** Which fact an item states. */
export type StripItemId = "sandbox" | "faults" | "pause" | "pauseFallbacks" | "source" | "upstreams" | "sink" | "portCalls" | "guards" | "erases" | "drops" | "pins";

export interface StripItem {
  readonly id: StripItemId;
  readonly text: string;
  readonly tone: StripTone;
  /** What the item is about, read by a screen reader and shown as its `title`; absent for an item whose words say it all. */
  readonly description?: string;
}

/**
 * What the strip is made from. A part the host did not hand is `undefined` and its item is left out,
 * which is not the same as absent.
 */
export interface StripInput {
  readonly connection: ConnectionView;
  readonly timeline: TimelineStatus;
  readonly wiring: WiringReport | undefined;
  /** Whether port calls are being collected; `undefined` when nothing was handed. */
  readonly portCallsCollected: boolean | undefined;
  /** The registry's guard count; `undefined` when the page has no registry. */
  readonly guards: number | undefined;
  /** The latest record's erased classes; `undefined` when there is no record or it states none. */
  readonly erased: DecisionRecord["erased"];
  readonly drops: DropLedger;
  /** Where the page is; absent for a dock with no page pause, which reads as live. */
  readonly page?: PauseState | undefined;
  /** The pins' tallies, present only while a pin has an expectation; absent leaves the item out. */
  readonly pins?: PinsStripInput | undefined;
  /** The port faults armed; absent or empty leaves the item out. */
  readonly faults?: FaultSet | undefined;
  /** The sandbox now; absent or off leaves the item out. */
  readonly sandbox?: SandboxState | undefined;
  /** The labels of the upstreams a served dock reads; fewer than two leaves the item out. */
  readonly upstreams?: ReadonlyArray<string> | undefined;
}

/** What the pins item is made from: the model's tally, and the tally of the draft badges while one exists. */
export interface PinsStripInput {
  readonly tally: PinTally;
  readonly draftTally: PinTally | undefined;
  /** Whether a pin with an expectation, current or draft, is unresolved: an assertion that cannot run is not one that holds. */
  readonly unresolvedAsserted: boolean;
}

const item = (id: StripItemId, text: string, tone: StripTone): StripItem => ({ id, text, tone });

const streamOf: (state: SourceState) => StripItem = (state) =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Connecting: () => item("source", dockText.strip.stream.connecting, "Warn"),
      Connected: () => item("source", dockText.strip.stream.connected, "Healthy"),
      Refused: ({ status }) => item("source", dockText.strip.stream.refused(status), "Absent"),
      Disconnected: () => item("source", dockText.strip.stream.reconnecting, "Warn"),
    }),
  );

const STOPPED = (label: string): StripItem => item("source", dockText.views.strip.stopped(label), "Absent");

/** A refusal keeps its own words, being terminal and more specific; a stopped timeline otherwise outranks a state that reads as live. */
const sourceItem = (connection: ConnectionView, timeline: TimelineStatus): StripItem => {
  const stopped = TimelineStatus.$is("Stopped")(timeline);
  return Match.value(connection).pipe(
    Match.tagsExhaustive({
      NoSource: () => item("source", dockText.views.strip.noSource, "NotHanded"),
      InProcess: () => (stopped ? STOPPED(dockText.views.strip.inProcess) : item("source", dockText.views.strip.inProcess, "Healthy")),
      Stream: ({ state }) => (stopped && state._tag !== "Refused" ? STOPPED(dockText.views.strip.stream) : streamOf(state)),
    }),
  );
};

/** No item at all when no wiring report states the sink: a dock handed no layer says nothing rather than "unknown". */
const sinkItem = (wiring: WiringReport | undefined): ReadonlyArray<StripItem> => {
  const row = wiring?.ports.find(({ port }) => port === "DecisionSink");
  if (row === undefined) return [];
  return [row.present ? item("sink", dockText.views.strip.sinkPresent, "Healthy") : item("sink", dockText.views.strip.sinkAbsent, "Absent")];
};

/** No item at all when nothing was handed to say whether port calls are collected. */
const portCallsItem = (collected: boolean | undefined): ReadonlyArray<StripItem> =>
  collected === undefined
    ? []
    : [collected ? item("portCalls", dockText.views.strip.portCallsCollected, "Healthy") : item("portCalls", dockText.views.strip.portCallsNotCollected, "Absent")];

const guardsItem = (guards: number | undefined): StripItem =>
  guards === undefined ? item("guards", dockText.views.strip.noGuardRegistry, "Absent") : item("guards", dockText.views.strip.guards(guards), "Healthy");

/** The classes a record's redaction took out, in a fixed order; a count of zero is none. */
const erasedClasses = (erased: DecisionRecord["erased"]): ReadonlyArray<string> =>
  erased === undefined
    ? []
    : [
        ...(erased.total === true ? [dockText.views.strip.wholeRecord] : []),
        ...((erased.resourceFields ?? 0) > 0 ? [dockText.views.strip.resourceFields] : []),
        ...((erased.resourceId ?? 0) > 0 ? [dockText.views.strip.resourceId] : []),
        ...((erased.text ?? 0) > 0 ? [dockText.views.strip.text] : []),
      ];

const erasesItem = (erased: DecisionRecord["erased"]): StripItem => {
  const classes = erasedClasses(erased);
  return classes.length === 0
    ? item("erases", dockText.views.strip.noRedaction, "Muted")
    : item("erases", dockText.views.strip.erases(classes), "Warn");
};

/**
 * The faults item: the model's sentence, always `Warn`. It leads the strip, because it says the dock's answers are not what the
 * page would give, and the strip is never all green while a fault is armed (T-126-10, DVEXR-04). The other items keep their own
 * tones: they state the host's wiring, which a fault never touches.
 */
const faultsItem = (faults: FaultSet | undefined): ReadonlyArray<StripItem> => {
  const sentence = faults === undefined ? undefined : faultsText.strip(faults);
  return sentence === undefined ? [] : [item("faults", sentence, "Warn")];
};

/**
 * The sandbox item: the model's sentence, always `Warn`, and first of all, because the page is not deciding for itself while it
 * is on, which the dock's other items would otherwise read around (T-126-10, DVEXR-03).
 */
const sandboxItem = (state: SandboxState | undefined): ReadonlyArray<StripItem> =>
  state?.sandbox === undefined ? [] : [item("sandbox", sandboxText.strip(state.sandbox, state.capturedAt), "Warn")];

/** The two items of a paused page, first in the strip: when it was paused, and what could not be shown as it was. */
const pausedItems = (page: PauseState | undefined): ReadonlyArray<StripItem> =>
  page === undefined || !PauseState.$is("Paused")(page)
    ? []
    : [
        item("pause", dockText.views.strip.pagePaused(pageTime(page.at)), "Warn"),
        ...(page.unshown > 0 ? [item("pauseFallbacks", fallbackSentence(page.unshown), "Warn")] : []),
      ];

const dropsItem = (ledger: DropLedger): StripItem => {
  const total = dropTotal(ledger);
  const nothing = DropTotal.$is("Exact")(total) && total.count === 0;
  return item("drops", describeDrops(ledger), nothing ? "Muted" : "Warn");
};

/**
 * The pins item: the model's sentence, `Warn` for any current or draft fail, `Healthy` once something asserted holds
 * and no asserted pin is unresolved, `Muted` while nothing asserted has settled or an assertion cannot run. Absent
 * without an asserted pin.
 */
const pinsItem = (pins: PinsStripInput | undefined): ReadonlyArray<StripItem> => {
  if (pins === undefined) return [];
  const { tally, draftTally, unresolvedAsserted } = pins;
  const failing = tally.failed > 0 || (draftTally?.failed ?? 0) > 0;
  const tone: StripTone = failing ? "Warn" : tally.passed > 0 && !unresolvedAsserted ? "Healthy" : "Muted";
  return [item("pins", pinsText.strip(tally, draftTally), tone)];
};

/**
 * The upstreams item: the words and the labels are `cliText`'s, `Muted`, and present only for a dock reading two or more
 * upstreams, so every host page and a one-upstream dock keep today's strip (DVCLI-03, ADR-QD-249).
 */
const upstreamsItem = (upstreams: ReadonlyArray<string> | undefined): ReadonlyArray<StripItem> =>
  upstreams === undefined || upstreams.length < 2
    ? []
    : [{ ...item("upstreams", cliText.upstreamsStrip(upstreams.length), "Muted"), description: cliText.upstreamsDescription(upstreams) }];

/** What the model holds that the strip reads. */
export interface StripSources {
  readonly connection: ConnectionView;
  readonly timeline: TimelineStatus;
  readonly drops: DropLedger;
  readonly gates: GatesView;
  readonly guardCount: number;
  readonly diagnostics: DiagnosticsSnapshot;
  readonly entries: ReadonlyArray<TimelineEntry>;
  /** Where the page is; absent for a dock with no page pause. */
  readonly page?: PauseState | undefined;
  /** The pin list; absent for a model that holds none. */
  readonly pins?: PinsSnapshot | undefined;
  /** The armed port faults; absent for a model that holds none. */
  readonly faults?: FaultSet | undefined;
  /** The run's sandbox; absent for a dock that has none to show. */
  readonly sandbox?: SandboxState | undefined;
  /** The labels of the upstreams the dock reads; absent for a dock that is not served by the CLI. */
  readonly upstreams?: ReadonlyArray<string> | undefined;
}

/** The newest decision record's erased classes: the record the strip's redaction item speaks of. */
const newestErased = (entries: ReadonlyArray<TimelineEntry>): DecisionRecord["erased"] => {
  const newest = entries.findLast((one) => one._tag === "TimelineDecision");
  return newest?._tag === "TimelineDecision" ? newest.decision.erased : undefined;
};

/** A pin is asserted once it has an expectation, whatever its badge says yet: the item then reads `Muted` until one settles. */
const pinsInputOf = (pins: PinsSnapshot | undefined): PinsStripInput | undefined => {
  if (pins === undefined || !pins.rows.some(({ pin }) => pin.expectation !== undefined)) return undefined;
  // `tally.unresolved` also counts pins with no expectation, so the rows say which unresolved pin asserts something.
  const unresolvedAsserted = pins.rows.some(
    ({ pin, badge, draft }) => pin.expectation !== undefined && (badge._tag === "Unresolved" || draft?.badge._tag === "Unresolved"),
  );
  return { tally: pins.tally, draftTally: pins.draftTally, unresolvedAsserted };
};

/**
 * The strip's input from what the model holds.
 *
 * The wiring and the port-call flag are read from the shown diagnostics, which say nothing until a layer or a
 * collector was handed, so a dock given neither shows no sink and no port-call item; a registry that threw has no count to state,
 * so it reads as no registry, and the Guards tab says why.
 */
export const stripInputOf = (sources: StripSources): StripInput => {
  const { reading, status } = sources.diagnostics;
  return {
    connection: sources.connection,
    timeline: sources.timeline,
    wiring: WiringRead.$is("Read")(reading.wiring) ? reading.wiring.report : undefined,
    portCallsCollected: DiagnosticsStatus.$is("Live")(status) ? reading.portCalls !== undefined : undefined,
    guards: GatesView.$is("Listed")(sources.gates) || GatesView.$is("Empty")(sources.gates) ? sources.guardCount : undefined,
    erased: newestErased(sources.entries),
    drops: sources.drops,
    page: sources.page,
    pins: pinsInputOf(sources.pins),
    faults: sources.faults,
    sandbox: sources.sandbox,
    upstreams: sources.upstreams,
  };
};

/**
 * The strip's items in the order it shows them: source, the upstreams (two or more only), sink, port calls, guards, erases, drops, then pins. The sink
 * and the port calls appear only when the model was handed what says them, so a dock given neither shows four, and the
 * pins item, the author's own, only while a pin is asserted and always last.
 *
 * A paused page leads with `page paused at {time}` and, when components fell back, the fallback item, ahead of the
 * rest: the most consequential state comes first. While any port fault is armed the `faults` item leads even that, because it
 * says the dock's answers are not real, and an active sandbox leads those two: the page itself is decided by the dock. A live
 * page with no fault and no sandbox has none of them, so the order above is the whole strip.
 */
export const stripItems = (input: StripInput): ReadonlyArray<StripItem> => [
  ...sandboxItem(input.sandbox),
  ...faultsItem(input.faults),
  ...pausedItems(input.page),
  sourceItem(input.connection, input.timeline),
  ...upstreamsItem(input.upstreams),
  ...sinkItem(input.wiring),
  ...portCallsItem(input.portCallsCollected),
  guardsItem(input.guards),
  erasesItem(input.erased),
  dropsItem(input.drops),
  ...pinsItem(input.pins),
];
