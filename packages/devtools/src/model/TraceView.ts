/**
 * The trace of one record, read out of the spans that served it.
 *
 * Declared here so the tracer's first test fails on its assertions rather than on a missing
 * module; the body arrives with the GREEN commit.
 */
import * as Data from "effect/Data";
import type { SpanValue } from "@qadi/core";
import type { NotRetainedReason, PortCallLog, PortCallOutcome, PortCallPort } from "./PortCalls.ts";
import type { TimelineEntry } from "./Timeline.ts";

export type TraceCache = "hit" | "coalesced" | "miss" | "none";

export interface TraceCall {
  readonly port: PortCallPort;
  readonly offsetMillis: number;
  readonly durationMillis?: number | undefined;
  readonly outcome?: PortCallOutcome | undefined;
  readonly attempts?: number | undefined;
  readonly fields: Readonly<Record<string, SpanValue>>;
}

export type TraceView = Data.TaggedEnum<{
  Timed: {
    readonly environment: string;
    readonly evaluate: {
      readonly durationMillis: number | undefined;
      readonly outcome: "Decided" | "Failed";
      readonly cache: TraceCache;
    };
    readonly calls: ReadonlyArray<TraceCall>;
  };
  NotRetained: { readonly reason: NotRetainedReason; readonly cache: TraceCache };
  NoEvaluation: {};
}>;

export const TraceView = Data.taggedEnum<TraceView>();

export const traceView = (_entry: TimelineEntry, _log: PortCallLog): TraceView =>
  TraceView.NoEvaluation();
