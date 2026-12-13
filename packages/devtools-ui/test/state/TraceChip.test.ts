/**
 * The trace-id chip as state (ADR-QD-249, BEH-QD-1073, INV-QD-516, DVJOIN-01): whether a record has one, the words it is
 * drawn in, and what each copy result adds. The chip's words are `dockText.joins`', worded once for the dock, the
 * terminal and an agent, and none of them claims the chip opens anything.
 */
import { describe, expect, it } from "vitest";
import { dockText, emptyTimeline, ingestAll } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";
import type { CopyResult } from "../../src/Clipboard.ts";
import { joins as live } from "../../src/joins/JoinsLive.ts";
import { joins as off } from "../../src/joins/JoinsOff.ts";
import { traceChipOf, traceCopySentence } from "../../src/state/TraceChip.ts";
import { decisionRecord, obligationRecord } from "../support/records.ts";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

const entryOf = (record: ReturnType<typeof decisionRecord>): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [record]).entries;
  if (entry === undefined) throw new Error("expected an entry");
  return entry;
};

const traced = entryOf(decisionRecord({ traceId: TRACE_ID }));
const RESULTS: ReadonlyArray<CopyResult> = ["Copied", "Unavailable", "Refused"];

describe("the trace-id chip as state (BEH-QD-1073)", () => {
  it("is made for a record with a trace id under the live joins, carrying the full id and the action's words", () => {
    expect(traceChipOf(live, traced, undefined)).toEqual({
      traceId: TRACE_ID,
      action: "Copy for Effect DevTools",
      description: dockText.joins.copyTraceDescription,
      result: undefined,
      fallback: undefined,
    });
  });

  it("is made for an orphan that carries a trace id", () => {
    const orphan = entryOf(obligationRecord({ traceId: TRACE_ID }));
    expect(traceChipOf(live, orphan, undefined)?.traceId).toBe(TRACE_ID);
  });

  it("is absent for a record with no trace id, whatever the last result was", () => {
    for (const entry of [entryOf(decisionRecord()), entryOf(obligationRecord())]) {
      for (const result of [undefined, ...RESULTS]) expect(traceChipOf(live, entry, result)).toBeUndefined();
    }
  });

  it("is absent under the off join, whatever the record and the last result were", () => {
    for (const result of [undefined, ...RESULTS]) expect(traceChipOf(off, traced, result)).toBeUndefined();
    expect(traceChipOf({ chip: false }, traced, "Copied")).toBeUndefined();
  });

  it("says Copied in the muted ink and offers no fallback", () => {
    const chip = traceChipOf(live, traced, "Copied");
    expect(chip?.result).toEqual({ sentence: dockText.joins.copy.copied, tone: "muted" });
    expect(chip?.fallback).toBeUndefined();
  });

  it("says Unavailable and Refused in the warn ink, each with `Select trace id`", () => {
    const unavailable = traceChipOf(live, traced, "Unavailable");
    const refused = traceChipOf(live, traced, "Refused");
    expect(unavailable?.result).toEqual({ sentence: dockText.joins.copy.unavailable, tone: "warn" });
    expect(refused?.result).toEqual({ sentence: dockText.joins.copy.refused, tone: "warn" });
    expect(unavailable?.fallback).toBe("Select trace id");
    expect(refused?.fallback).toBe("Select trace id");
  });

  it("words each result once, so the announcement and the visible sentence are one string", () => {
    for (const result of RESULTS) expect(traceCopySentence(result)).toBe(traceChipOf(live, traced, result)?.result?.sentence);
    expect(new Set(RESULTS.map(traceCopySentence)).size).toBe(3);
  });

  it("keeps the action and its description the same across results, and the id the record's own", () => {
    for (const result of RESULTS) {
      const chip = traceChipOf(live, traced, result);
      expect(chip?.action).toBe(dockText.joins.copyTrace);
      expect(chip?.description).toBe(dockText.joins.copyTraceDescription);
      expect(chip?.traceId).toBe(TRACE_ID);
    }
  });

  it("has words that never claim the chip opens anything: `open` appears only in the copied sentence's instruction", () => {
    const chip = traceChipOf(live, traced, undefined);
    const claims = [chip?.action, chip?.description, dockText.joins.selectTrace, dockText.joins.copy.unavailable, dockText.joins.copy.refused];
    for (const text of claims) expect(text).not.toMatch(/\bopen/i);
    expect(dockText.joins.copy.copied.match(/\bopen\b[^.]*/gi)).toEqual(["open the Tracer and find the trace with this id"]);
    expect(dockText.joins.copy.copied).toBe("Trace id copied. In Effect DevTools, open the Tracer and find the trace with this id.");
  });
});
