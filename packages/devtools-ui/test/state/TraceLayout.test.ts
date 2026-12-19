import { describe, expect, it } from "vitest";
import { PortCallOutcome, SequenceMessage, TraceView, sequenceOf } from "@qadi/devtools";
import type { TimedTrace, TraceCall } from "@qadi/devtools";
import { arrowOf, barsOf, lanesOf, traceModeFor } from "../../src/state/TraceLayout.ts";

const timed = (duration: number | undefined, calls: ReadonlyArray<TraceCall>): TimedTrace => {
  const view = TraceView.Timed({
    environment: "page",
    evaluate: { durationMillis: duration, outcome: "Decided", cache: "miss" },
    calls,
  });
  if (!TraceView.$is("Timed")(view)) throw new Error("expected Timed");
  return view;
};

const answered = (port: TraceCall["port"], offsetMillis: number, durationMillis: number): TraceCall => ({
  port,
  offsetMillis,
  durationMillis,
  outcome: PortCallOutcome.Answered(),
  fields: {},
});

describe("barsOf (DVEXP-03)", () => {
  it("starts the evaluate row at 0% and places calls over the larger of the evaluation and the last call's end", () => {
    const bars = barsOf(timed(25, [answered("AttributeResolver", 0, 20), answered("RelationshipResolver", 20, 5)]));
    expect(bars).toEqual([
      { start: "0%", width: "100%" },
      { start: "0%", width: "80%" },
      { start: "80%", width: "20%" },
    ]);
  });

  it("uses the last call's end when it passes the evaluation's own duration", () => {
    expect(barsOf(timed(10, [answered("AttributeResolver", 0, 40)]))).toEqual([
      { start: "0%", width: "25%" },
      { start: "0%", width: "100%" },
    ]);
  });

  it("gives a zero-length call width 0%, which the stylesheet's minimum makes visible", () => {
    expect(barsOf(timed(10, [answered("AttributeResolver", 5, 0)]))[1]).toEqual({ start: "50%", width: "0%" });
  });

  it("runs an in-flight call to the end of the track", () => {
    const flying: TraceCall = { port: "AttributeResolver", offsetMillis: 8, fields: {} };
    expect(barsOf(timed(10, [flying]))[1]).toEqual({ start: "80%", width: "20%" });
  });

  it("gives every bar no width when nothing was measured", () => {
    expect(barsOf(timed(undefined, []))).toEqual([{ start: "0%", width: "0%" }]);
  });
});

describe("lanesOf and arrowOf (DVEXP-04)", () => {
  const sequence = sequenceOf(timed(25, [answered("AttributeResolver", 0, 20), answered("RelationshipResolver", 20, 5)]));

  it("names the lanes in order and counts them for --qd-lanes", () => {
    expect(lanesOf(sequence)).toEqual({ names: ["evaluate", "AttributeResolver", "RelationshipResolver"], columns: "3" });
  });

  it("runs a call from the evaluate lane to the port's lane, and its return back, reversed", () => {
    const { lanes } = sequence;
    expect(arrowOf(SequenceMessage.Call({ port: "RelationshipResolver", atMillis: 20 }), lanes)).toEqual({ from: 1, to: 3, kind: "call" });
    const back = (outcome: PortCallOutcome) =>
      arrowOf(SequenceMessage.Return({ port: "AttributeResolver", atMillis: 20, durationMillis: 20, outcome }), lanes);
    expect(back(PortCallOutcome.Answered())).toEqual({ from: 2, to: 1, kind: "answered" });
    expect(back(PortCallOutcome.Failed({ kind: "Error" }))).toEqual({ from: 2, to: 1, kind: "failed" });
    expect(back(PortCallOutcome.Failed({ kind: "Interrupted" }))).toEqual({ from: 2, to: 1, kind: "failed" });
  });

  it("keeps an in-flight message in its port's lane, with no span to draw", () => {
    expect(arrowOf(SequenceMessage.InFlight({ port: "AttributeResolver" }), sequence.lanes)).toEqual({ from: 2, to: 2, kind: "inFlight" });
  });
});

describe("traceModeFor (DVEXP-04)", () => {
  it("starts on the waterfall, is one store per owner, and keeps a choice for that owner only", () => {
    const owner = {};
    const other = {};
    expect(traceModeFor(owner).getSnapshot()).toBe("waterfall");
    expect(traceModeFor(owner)).toBe(traceModeFor(owner));
    traceModeFor(owner).set("sequence");
    expect(traceModeFor(owner).getSnapshot()).toBe("sequence");
    expect(traceModeFor(other).getSnapshot()).toBe("waterfall");
  });
});
