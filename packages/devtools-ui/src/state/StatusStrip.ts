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
import { DiagnosticsStatus, DropTotal, GatesView, TimelineStatus, WiringRead, describeDrops, dropTotal } from "@qadi/devtools";
import type { ConnectionView, DiagnosticsSnapshot, DropLedger, SourceState, TimelineEntry, WiringReport } from "@qadi/devtools";
import { PauseState, fallbackSentence, pageTime } from "./PageSession.ts";

/** How an item reads at a glance: a filled green, amber or red dot, or one of two hollow muted ones. */
export type StripTone = "Healthy" | "Warn" | "Absent" | "NotHanded" | "Muted";

/** Which fact an item states. */
export type StripItemId = "pause" | "pauseFallbacks" | "source" | "sink" | "portCalls" | "guards" | "erases" | "drops";

export interface StripItem {
  readonly id: StripItemId;
  readonly text: string;
  readonly tone: StripTone;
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
}

const item = (id: StripItemId, text: string, tone: StripTone): StripItem => ({ id, text, tone });

const streamOf: (state: SourceState) => StripItem = (state) =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Connecting: () => item("source", "stream · connecting", "Warn"),
      Connected: () => item("source", "stream · connected", "Healthy"),
      Refused: ({ status }) => item("source", `stream · refused ${status}`, "Absent"),
      Disconnected: () => item("source", "stream · reconnecting", "Warn"),
    }),
  );

const STOPPED = (label: string): StripItem => item("source", `${label} · stopped`, "Absent");

/** A refusal keeps its own words, being terminal and more specific; a stopped timeline otherwise outranks a state that reads as live. */
const sourceItem = (connection: ConnectionView, timeline: TimelineStatus): StripItem => {
  const stopped = TimelineStatus.$is("Stopped")(timeline);
  return Match.value(connection).pipe(
    Match.tagsExhaustive({
      NoSource: () => item("source", "no source", "NotHanded"),
      InProcess: () => (stopped ? STOPPED("in-process") : item("source", "in-process", "Healthy")),
      Stream: ({ state }) => (stopped && state._tag !== "Refused" ? STOPPED("stream") : streamOf(state)),
    }),
  );
};

/** No item at all when no wiring report states the sink: a dock handed no layer says nothing rather than "unknown". */
const sinkItem = (wiring: WiringReport | undefined): ReadonlyArray<StripItem> => {
  const row = wiring?.ports.find(({ port }) => port === "DecisionSink");
  if (row === undefined) return [];
  return [row.present ? item("sink", "sink present", "Healthy") : item("sink", "sink absent", "Absent")];
};

/** No item at all when nothing was handed to say whether port calls are collected. */
const portCallsItem = (collected: boolean | undefined): ReadonlyArray<StripItem> =>
  collected === undefined
    ? []
    : [collected ? item("portCalls", "port calls collected", "Healthy") : item("portCalls", "port calls not collected", "Absent")];

const guardsItem = (guards: number | undefined): StripItem =>
  guards === undefined ? item("guards", "no guard registry", "Absent") : item("guards", `guards ${guards}`, "Healthy");

/** The classes a record's redaction took out, in a fixed order; a count of zero is none. */
const erasedClasses = (erased: DecisionRecord["erased"]): ReadonlyArray<string> =>
  erased === undefined
    ? []
    : [
        ...(erased.total === true ? ["whole record"] : []),
        ...((erased.resourceFields ?? 0) > 0 ? ["resource fields"] : []),
        ...((erased.resourceId ?? 0) > 0 ? ["resource id"] : []),
        ...((erased.text ?? 0) > 0 ? ["text"] : []),
      ];

const erasesItem = (erased: DecisionRecord["erased"]): StripItem => {
  const classes = erasedClasses(erased);
  return classes.length === 0
    ? item("erases", "no redaction stated", "Muted")
    : item("erases", `erases: ${classes.join(", ")}`, "Warn");
};

/** The two items of a paused page, first in the strip: when it was paused, and what could not be shown as it was. */
const pausedItems = (page: PauseState | undefined): ReadonlyArray<StripItem> =>
  page === undefined || !PauseState.$is("Paused")(page)
    ? []
    : [
        item("pause", `page paused at ${pageTime(page.at)}`, "Warn"),
        ...(page.unshown > 0 ? [item("pauseFallbacks", fallbackSentence(page.unshown), "Warn")] : []),
      ];

const dropsItem = (ledger: DropLedger): StripItem => {
  const total = dropTotal(ledger);
  const nothing = DropTotal.$is("Exact")(total) && total.count === 0;
  return item("drops", describeDrops(ledger), nothing ? "Muted" : "Warn");
};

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
}

/** The newest decision record's erased classes: the record the strip's redaction item speaks of. */
const newestErased = (entries: ReadonlyArray<TimelineEntry>): DecisionRecord["erased"] => {
  const newest = entries.findLast((one) => one._tag === "TimelineDecision");
  return newest?._tag === "TimelineDecision" ? newest.decision.erased : undefined;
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
  };
};

/**
 * The strip's items in the order it shows them: source, sink, port calls, guards, erases, drops. The sink and the
 * port calls appear only when the model was handed what says them, so a dock given neither shows four.
 *
 * A paused page leads with `page paused at {time}` and, when components fell back, the fallback item, ahead of the
 * rest: the most consequential state comes first. A live page has neither, so the order above is the whole strip.
 */
export const stripItems = (input: StripInput): ReadonlyArray<StripItem> => [
  ...pausedItems(input.page),
  sourceItem(input.connection, input.timeline),
  ...sinkItem(input.wiring),
  ...portCallsItem(input.portCallsCollected),
  guardsItem(input.guards),
  erasesItem(input.erased),
  dropsItem(input.drops),
];
