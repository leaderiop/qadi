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
import { DropTotal, TimelineStatus, describeDrops, dropTotal } from "@qadi/devtools";
import type { ConnectionView, DropLedger, SourceState, WiringReport } from "@qadi/devtools";

/** How an item reads at a glance: a filled green, amber or red dot, or one of two hollow muted ones. */
export type StripTone = "Healthy" | "Warn" | "Absent" | "NotHanded" | "Muted";

/** Which fact an item states. */
export type StripItemId = "source" | "sink" | "portCalls" | "guards" | "erases" | "drops";

export interface StripItem {
  readonly id: StripItemId;
  readonly text: string;
  readonly tone: StripTone;
}

/**
 * What the strip is made from. A part the host did not hand is `undefined` and reads as
 * unknown, which is not the same as absent.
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

const sinkItem = (wiring: WiringReport | undefined): StripItem => {
  const row = wiring?.ports.find(({ port }) => port === "DecisionSink");
  if (row === undefined) return item("sink", "sink unknown", "NotHanded");
  return row.present ? item("sink", "sink present", "Healthy") : item("sink", "sink absent", "Absent");
};

const portCallsItem = (collected: boolean | undefined): StripItem =>
  collected === undefined
    ? item("portCalls", "port calls unknown", "NotHanded")
    : collected
      ? item("portCalls", "port calls collected", "Healthy")
      : item("portCalls", "port calls not collected", "Absent");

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

const dropsItem = (ledger: DropLedger): StripItem => {
  const total = dropTotal(ledger);
  const nothing = DropTotal.$is("Exact")(total) && total.count === 0;
  return item("drops", describeDrops(ledger), nothing ? "Muted" : "Warn");
};

/** The strip's items in the order it shows them: source, sink, port calls, guards, erases, drops. */
export const stripItems = (input: StripInput): ReadonlyArray<StripItem> => [
  sourceItem(input.connection, input.timeline),
  sinkItem(input.wiring),
  portCallsItem(input.portCallsCollected),
  guardsItem(input.guards),
  erasesItem(input.erased),
  dropsItem(input.drops),
];
