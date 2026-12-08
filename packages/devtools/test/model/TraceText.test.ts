/**
 * The trace's sentences (ADR-QD-246): UI-SPEC's Trace table, verbatim, so the island, the CLI and the
 * MCP server read one set of words.
 */
import { assert, describe, it } from "@effect/vitest";
import { PortCallOutcome } from "../../src/model/PortCalls.ts";
import { traceText } from "../../src/model/TraceText.ts";
import { SequenceMessage } from "../../src/model/TraceView.ts";
import type { TimedTrace, TraceCall } from "../../src/model/TraceView.ts";

const answered = PortCallOutcome.Answered();
const failed = (kind: "Error" | "Defect" | "Interrupted") => PortCallOutcome.Failed({ kind });

const timed = (
  calls: ReadonlyArray<TraceCall>,
  evaluate?: Partial<TimedTrace["evaluate"]>,
): TimedTrace => ({
  _tag: "Timed",
  environment: "page",
  evaluate: { durationMillis: 25, outcome: "Failed", cache: "miss", ...evaluate },
  calls,
});

const attribute: TraceCall = {
  port: "AttributeResolver",
  offsetMillis: 0,
  durationMillis: 20,
  outcome: answered,
  fields: { attribute: "tier" },
};
const relationship: TraceCall = {
  port: "RelationshipResolver",
  offsetMillis: 20,
  durationMillis: 5,
  outcome: failed("Error"),
  fields: { relation: "owner", resourceId: "doc-1" },
};

describe("the summary line", () => {
  it("names the evaluation's time, the cache, the port calls and how many failed", () => {
    assert.strictEqual(
      traceText.summary(timed([attribute, relationship])),
      "evaluate 25 ms · cache miss · 2 port calls · 1 failed",
    );
  });

  it("says one port call in the singular and leaves out a failed count of none", () => {
    assert.strictEqual(traceText.summary(timed([attribute])), "evaluate 25 ms · cache miss · 1 port call");
  });

  it("says none for an evaluation that asked no port", () => {
    assert.strictEqual(traceText.summary(timed([])), "evaluate 25 ms · cache miss · 0 port calls");
  });

  it("leaves the time out when no span measured it", () => {
    assert.strictEqual(
      traceText.summary(timed([attribute], { durationMillis: undefined })),
      "evaluate · cache miss · 1 port call",
    );
  });

  it("counts an interrupted call apart from a failed one, as its row words it", () => {
    const interrupted: TraceCall = { ...relationship, outcome: failed("Interrupted") };
    assert.strictEqual(
      traceText.summary(timed([attribute, interrupted, relationship])),
      "evaluate 25 ms · cache miss · 3 port calls · 1 failed · 1 interrupted",
    );
    assert.strictEqual(
      traceText.summary(timed([attribute, interrupted])),
      "evaluate 25 ms · cache miss · 2 port calls · 1 interrupted",
    );
  });

  it("rounds a measured time to one decimal and drops a trailing zero", () => {
    assert.strictEqual(
      traceText.summary(timed([], { durationMillis: 0.1234 })),
      "evaluate 0.1 ms · cache miss · 0 port calls",
    );
  });
});

describe("the cache words and the clock note", () => {
  it("words the four cache answers, an absent one as no cache consulted", () => {
    assert.strictEqual(traceText.cacheWord("miss"), "cache miss");
    assert.strictEqual(traceText.cacheWord("hit"), "cache hit");
    assert.strictEqual(traceText.cacheWord("coalesced"), "coalesced");
    assert.strictEqual(traceText.cacheWord("none"), "no cache consulted");
  });

  it("names the environment whose clock the numbers are on", () => {
    assert.strictEqual(
      traceText.clockNote("server"),
      "Times are milliseconds on the server's clock, from the start of this evaluation.",
    );
  });
});

describe("the waterfall rows", () => {
  it("reads the evaluate row", () => {
    assert.deepStrictEqual(traceText.evaluateRow(timed([])), {
      step: "evaluate",
      starts: "+0 ms",
      takes: "25 ms",
      outcome: "failed",
    });
    assert.strictEqual(traceText.evaluateRow(timed([], { outcome: "Decided" })).outcome, "decided");
  });

  it("leaves the evaluate row's time blank when no span measured it", () => {
    assert.strictEqual(traceText.evaluateRow(timed([], { durationMillis: undefined })).takes, "");
  });

  it("reads an answered call with its question fields in key order", () => {
    assert.deepStrictEqual(traceText.callRow(attribute), {
      step: "AttributeResolver · attribute=tier",
      starts: "+0 ms",
      takes: "20 ms",
      outcome: "answered",
    });
  });

  it("reads a failed call, and each kind of failure", () => {
    assert.deepStrictEqual(traceText.callRow(relationship), {
      step: "RelationshipResolver · relation=owner, resourceId=doc-1",
      starts: "+20 ms",
      takes: "5 ms",
      outcome: "failed: error",
    });
    assert.strictEqual(traceText.callRow({ ...relationship, outcome: failed("Defect") }).outcome, "failed: defect");
    assert.strictEqual(traceText.callRow({ ...relationship, outcome: failed("Interrupted") }).outcome, "interrupted");
  });

  it("reads a call still in flight with no time and no outcome", () => {
    const row = traceText.callRow({ port: "AttributeResolver", offsetMillis: 3, fields: {} });
    assert.strictEqual(row.step, "AttributeResolver");
    assert.strictEqual(row.starts, "+3 ms");
    assert.strictEqual(row.takes, "in flight");
    assert.strictEqual(row.outcome, "");
  });

  it("appends the attempts only above one", () => {
    assert.strictEqual(traceText.callRow({ ...attribute, attempts: 3 }).outcome, "answered · 3 attempts");
    assert.strictEqual(traceText.callRow({ ...attribute, attempts: 1 }).outcome, "answered");
    assert.strictEqual(
      traceText.callRow({ port: "AttributeResolver", offsetMillis: 0, attempts: 2, fields: {} }).outcome,
      "2 attempts",
    );
  });
});

describe("the sequence messages", () => {
  it("reads a call going out", () => {
    assert.strictEqual(
      traceText.message(SequenceMessage.Call({ port: "AttributeResolver", atMillis: 0 })),
      "evaluate → AttributeResolver: call at +0 ms",
    );
  });

  it("reads a return, answered or failed, with its time and how long it took", () => {
    assert.strictEqual(
      traceText.message(
        SequenceMessage.Return({ port: "AttributeResolver", atMillis: 20, durationMillis: 20, outcome: answered }),
      ),
      "AttributeResolver → evaluate: answered at +20 ms, took 20 ms",
    );
    assert.strictEqual(
      traceText.message(
        SequenceMessage.Return({ port: "RelationshipResolver", atMillis: 25, durationMillis: 5, outcome: failed("Error") }),
      ),
      "RelationshipResolver → evaluate: failed: error at +25 ms, took 5 ms",
    );
    assert.strictEqual(
      traceText.message(
        SequenceMessage.Return({ port: "CustomPredicate", atMillis: 9, durationMillis: 4, outcome: failed("Defect") }),
      ),
      "CustomPredicate → evaluate: failed: defect at +9 ms, took 4 ms",
    );
    assert.strictEqual(
      traceText.message(
        SequenceMessage.Return({ port: "CustomPredicate", atMillis: 9, durationMillis: 4, outcome: failed("Interrupted") }),
      ),
      "CustomPredicate → evaluate: interrupted at +9 ms, took 4 ms",
    );
  });

  it("reads a call that has not returned", () => {
    assert.strictEqual(
      traceText.message(SequenceMessage.InFlight({ port: "RelationshipResolver" })),
      "RelationshipResolver: still in flight",
    );
  });
});

describe("the sentences for a trace that cannot be drawn", () => {
  it("says why the calls are not retained, one sentence per reason", () => {
    assert.strictEqual(
      traceText.notRetained("CacheHit"),
      "Calls not retained: this decision was answered from the cache, so no port was called for it.",
    );
    assert.strictEqual(
      traceText.notRetained("Coalesced"),
      "Calls not retained: this decision waited on an identical evaluation already in flight and shares its answer. That evaluation's row holds the calls.",
    );
    assert.strictEqual(
      traceText.notRetained("Evicted"),
      "Calls not retained: the port-call log is bounded and dropped this decision's calls to make room.",
    );
    assert.strictEqual(
      traceText.notRetained("NotCollected"),
      "Calls not retained: no port-call collector saw this evaluation. For a server record, calls appear once the server's diagnostics reading includes them.",
    );
  });

  it("says an obligation outcome alone has no evaluation to trace", () => {
    assert.strictEqual(
      traceText.noEvaluation(),
      "No evaluation to trace: only an obligation outcome arrived for this row.",
    );
  });
});
