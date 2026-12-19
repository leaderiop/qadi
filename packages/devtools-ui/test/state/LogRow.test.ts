import { DockExplanation, StoppedFeed, explanationFix, explanationText, pairedEntries } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { LogBody, VERDICT_OPTIONS, countsLine, idDescription, isStripedRow, logBody, logRowView, logWaiting, pairCue, pairHint } from "../../src/state/LogRow.ts";
import { stored, timelineOf } from "../support/timelines.ts";
import { dockText, emptyTimeline, erasedText, ingestAll, logLine } from "@qadi/devtools";
import { decisionRecord, failedRecord, obligationRecord } from "../support/records.ts";
import { resourceText } from "../../src/state/Words.ts";

const rowsOf = (...records: ReadonlyArray<ReturnType<typeof stored>>) =>
  pairedEntries(ingestAll(emptyTimeline({ capacity: 20 }), records));

describe("a log row's cells (DVISL-04, ADR-QD-242)", () => {
  it("names the subject, action, resource id, duration and evaluation of a decision, and blanks what a record does not have", () => {
    const [row] = rowsOf(stored("a", 1, "allow", "alice", { action: "read", resource: { id: "doc-1" } }));
    const [bare] = rowsOf(stored("b", 1, "fail", "bob"));

    expect(row && logRowView(row)).toMatchObject({
      environment: "Server",
      subject: "alice",
      action: "read",
      resource: "doc-1",
      duration: "1",
      evaluationId: "a",
      pair: undefined,
      erased: undefined,
      verdict: { label: "ALLOW", tone: "allow" },
    });
    expect(bare && logRowView(bare)).toMatchObject({ action: "", resource: "", duration: "", verdict: { label: "ERROR", tone: "error" } });
  });

  it("falls back to the resource's keys when it has no string id", () => {
    const [row] = rowsOf(stored("a", 1, "allow", "alice", { resource: { owner: "x", tenant: 3 } }));

    expect(row && logRowView(row).resource).toBe("owner, tenant");
  });

  it("offers every verdict a segment filters by, in today's order", () => {
    expect(VERDICT_OPTIONS).toEqual(["Allow", "Deny", "Error", "Unknown"]);
  });
});

describe("a log row's ids, policy and erasures (BEH-QD-986)", () => {
  it("reads the trace id, the span id and the policy ref of a record that carries them", () => {
    const [row] = rowsOf(decisionRecord({ traceId: "t-1", spanId: "s-1", policyRef: "docs#abc" }));
    const view = row && logRowView(row);

    expect(view).toMatchObject({ traceId: "t-1", spanId: "s-1", policy: "docs#abc" });
    expect(view && idDescription(view)).toBe("trace t-1 · span s-1");
  });

  it("blanks the ids of a record with none, says `inline` for a decision with no policy ref, and has no id description", () => {
    const [row] = rowsOf(decisionRecord());
    const view = row && logRowView(row);

    expect(view).toMatchObject({ traceId: "", spanId: "", policy: "inline", erasedDetail: undefined });
    expect(view && idDescription(view)).toBeUndefined();
  });

  it("leaves out the part of the id description a record lacks", () => {
    expect(idDescription({ traceId: "t-1", spanId: "" })).toBe("trace t-1");
    expect(idDescription({ traceId: "", spanId: "s-1" })).toBe("span s-1");
  });

  it("names no policy for an unattached outcome, and reads its ids", () => {
    const [row] = rowsOf(obligationRecord({ evaluationId: "orphan" }));
    const view = row && logRowView(row);

    expect(view?.policy).toBe("");
    expect(view?.erasedDetail).toBeUndefined();
  });

  it("describes what was erased exactly as `erasedText` does, for the whole record, the resource id, fields, text and paths", () => {
    const erased = { total: true as const, resourceId: 1, resourceFields: 2, text: 1, paths: ["a.b", "c"] };
    const [row] = rowsOf(decisionRecord({ erased }));

    expect(row && logRowView(row).erasedDetail).toBe(erasedText(erased));
    expect(erasedText(erased)).toBe(
      "erased by this record's redaction: the whole record, the resource id, 2 resource fields, 1 text value at a.b, c",
    );
  });
});

describe("a log row's cells are the model's, read once (DVCLI-01, ADR-QD-246)", () => {
  it("equals `logLine`'s cells for every row the fixtures above build, adding only the pair, the tone and the pair flags", () => {
    const rows = [
      ...rowsOf(stored("a", 1, "allow", "alice", { action: "read", resource: { id: "doc-1" } })),
      ...rowsOf(stored("b", 1, "fail", "bob")),
      ...rowsOf(stored("c", 1, "allow", "alice", { resource: { owner: "x", tenant: 3 } })),
      ...rowsOf(decisionRecord({ traceId: "t-1", spanId: "s-1", policyRef: "docs#abc" })),
      ...rowsOf(decisionRecord({ erased: { total: true as const, resourceId: 1, resourceFields: 2, text: 1, paths: ["a.b", "c"] } })),
      ...rowsOf(failedRecord({ evaluationId: "f" })),
      ...rowsOf(obligationRecord({ evaluationId: "orphan" })),
    ];

    expect(rows).toHaveLength(7);
    for (const row of rows) {
      const { verdict, pair, pairHint: hint, differs, continues, ...cells } = logRowView(row);
      const { verdict: shown, ...expected } = logLine(row.entry);
      expect(cells).toEqual(expected);
      expect(verdict.label).toBe(dockText.verdicts[shown]);
      expect([pair, hint, differs, continues]).toEqual([undefined, undefined, false, false]);
    }
  });

  it("names a resource as the panels do, by the model's rule", () => {
    for (const resource of [{ id: "doc-1" }, { owner: "x", tenant: 3 }, { id: 7, owner: "x" }]) {
      const [row] = rowsOf(stored("r", 1, "allow", "alice", { resource }));

      expect(row && logLine(row.entry).resource).toBe(resourceText(resource));
    }
  });
});

describe("the pair cue (DVISL-04)", () => {
  it("is `⇅ differs` for disagreeing partners, `⇅ continued` on the origin and `⇅ continues` after it, and absent when alone", () => {
    const [origin, continuation, alone] = rowsOf(
      stored("p", 1, "allow", "alice", { environment: "Server" }),
      stored("p", 2, "allow", "alice", { environment: "Client" }),
      stored("q", 3),
    );
    const [first, second] = rowsOf(stored("d", 1, "allow", "a"), stored("d", 2, "deny", "a", { environment: "Client" }));

    expect([origin, continuation, alone].map((row) => row && pairCue(row))).toEqual(["⇅ continued", "⇅ continues", undefined]);
    expect([first, second].map((row) => row && pairCue(row))).toEqual(["⇅ differs", "⇅ differs"]);
    expect(second && logRowView(second)).toMatchObject({ differs: true, continues: true });
  });
});

describe("the pair hint (DVISL-04)", () => {
  it("names the partner key on a paired row and is absent on a row alone", () => {
    const [origin, continuation, alone] = rowsOf(
      stored("p", 1, "allow", "alice", { environment: "Server" }),
      stored("p", 2, "allow", "alice", { environment: "Client" }),
      stored("q", 3),
    );

    expect(origin && logRowView(origin).pairHint).toBe("Press p to move to the other row of this pair.");
    expect(continuation && logRowView(continuation).pairHint).toBe("Press p to move to the other row of this pair.");
    expect(alone && logRowView(alone).pairHint).toBeUndefined();
    expect(pairHint("⇅ differs")).toBe("Press p to move to the other row of this pair.");
    expect(pairHint(undefined)).toBeUndefined();
  });
});

describe("the counts line (DVISL-04)", () => {
  const counts = { decisions: 40, allows: 30, denies: 7, errors: 3, orphans: 0 };

  it("says decisions, denied and errors, in the old dock's words", () => {
    expect(countsLine(counts)).toBe("40 decisions · 7 denied · 3 errors");
  });

  it("adds the unattached count only when an outcome has no decision", () => {
    expect(countsLine({ ...counts, orphans: 1 })).toBe("40 decisions · 7 denied · 3 errors · 1 unattached");
  });

  it("groups thousands as the tab's count does, through the dock's words (NEW-16)", () => {
    expect(countsLine({ decisions: 5042, allows: 3603, denies: 1439, errors: 1200, orphans: 1001 })).toBe(
      "5,042 decisions · 1,439 denied · 1,200 errors · 1,001 unattached",
    );
    expect(countsLine).toBe(dockText.logCounts);
  });

  it("states zero where there is none", () => {
    expect(countsLine({ decisions: 0, allows: 0, denies: 0, errors: 0, orphans: 0 })).toBe("0 decisions · 0 denied · 0 errors");
  });
});

describe("what the log's body is (DVISL-04, DVISL-06)", () => {
  const noSource = DockExplanation.NoSource();

  it("is the explanation's card, its words and its fix, when no record exists", () => {
    const body = logBody({ records: 0, rows: 0, explanation: noSource });

    expect(LogBody.$is("Card")(body) && body).toMatchObject({ ...explanationText(noSource), fix: explanationFix(noSource) });
  });

  it("is an empty grid when no record exists and nothing is wrong", () => {
    expect(logBody({ records: 0, rows: 0, explanation: DockExplanation.Showing() })).toEqual(LogBody.Grid({ notice: undefined }));
  });

  it("is the filtered-empty state when records exist and the filter hides them all", () => {
    expect(logBody({ records: 4, rows: 0, explanation: noSource })._tag).toBe("FilteredEmpty");
  });

  it("is the grid with the title alone above it when records exist and the stream is refused, stopped or reconnecting", () => {
    const stopped = DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: "x" });

    expect(logBody({ records: 3, rows: 3, explanation: DockExplanation.Refused({ status: 403 }) })).toEqual(
      LogBody.Grid({ notice: "The decision stream refused this viewer (403)." }),
    );
    expect(logBody({ records: 3, rows: 3, explanation: stopped })).toEqual(LogBody.Grid({ notice: "Timeline stopped." }));
    expect(logBody({ records: 3, rows: 3, explanation: noSource })).toEqual(LogBody.Grid({ notice: undefined }));
    expect(logBody({ records: 3, rows: 3, explanation: DockExplanation.Connecting() })).toEqual(LogBody.Grid({ notice: undefined }));
  });

  it("keeps rows keyed by the timeline's own entry keys", () => {
    const rows = pairedEntries(timelineOf(2));

    expect(rows.map((row) => logRowView(row).key).length).toBe(2);
  });
});

describe("isStripedRow (DVISL-04)", () => {
  it("stripes every second body row, starting with the second", () => {
    expect([0, 1, 2, 3].map(isStripedRow)).toEqual([false, true, false, true]);
  });
});

describe("the line the Log says above an empty grid (NEW-20, review P-WR-03)", () => {
  it("is the first-decision words for a connected source that has sent nothing", () => {
    expect(logWaiting({ records: 0, explanation: DockExplanation.Showing(), cleared: false })).toBe(dockText.logWaiting);
  });

  it("is the view-cleared words, not the first-decision ones, once the viewer cleared a connected source's view", () => {
    const said = logWaiting({ records: 0, explanation: DockExplanation.Showing(), cleared: true });

    expect(said).toBe(dockText.views.log.waitingCleared);
    expect(said).not.toBe(dockText.logWaiting);
  });

  it("is none while the explanation has a card of its own, cleared or not, so a disconnected source says nothing twice", () => {
    for (const explanation of [DockExplanation.NoSource(), DockExplanation.Connecting(), DockExplanation.Refused({ status: 403 })]) {
      for (const cleared of [false, true]) expect(logWaiting({ records: 0, explanation, cleared })).toBeUndefined();
    }
  });

  it("is none once a record exists, whatever was cleared before", () => {
    expect(logWaiting({ records: 1, explanation: DockExplanation.Showing(), cleared: true })).toBeUndefined();
    expect(logWaiting({ records: 2, explanation: DockExplanation.Showing(), cleared: false })).toBeUndefined();
  });
});
