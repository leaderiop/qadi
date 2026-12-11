/**
 * One row's cells, read once for the dock and the terminal (DVCLI-01, ADR-QD-246).
 *
 * The island's own tests pin that the dock paints exactly these cells; these pin the cells themselves, so a
 * reader that is not the dock (the terminal) cannot see a row the dock reads differently.
 */
import { Decided, DecisionRecord, ObligationRecord, StoredRecord, Withheld, makeSubjectId } from "@qadi/core";
import { describe, expect, it } from "vitest";
import { dockText } from "../../src/model/DockText.ts";
import { logLine } from "../../src/model/LogLine.ts";
import { emptyTimeline, entryKey, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { deny, decisionRecord, failedRecord, obligationRecord, readPolicy } from "../helpers.ts";

const entryOf = (record: StoredRecord): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline(), [record]).entries;
  if (entry === undefined) throw new Error("the fixture record produced no entry");
  return entry;
};

const denied = (): StoredRecord =>
  new StoredRecord({
    environment: "Client",
    record: new DecisionRecord({
      evaluationId: "ev-denied",
      at: 1_700_000_000_123,
      subjectId: makeSubjectId("alice"),
      policy: readPolicy,
      action: "delete",
      resource: { id: "doc-1", owner: "bob" },
      policyRef: "doc-policy#3f2a",
      traceId: "t-1",
      spanId: "s-1",
      erased: { resourceId: 1, resourceFields: 2, text: 1, paths: ["a.b"] },
      outcome: new Decided({ decision: deny({ evaluationId: "ev-denied" }) }),
    }),
  });

describe("a row's cells (DVCLI-01, ADR-QD-246)", () => {
  it("reads every cell of a recorded denial once, in the dock's words", () => {
    const entry = entryOf(denied());

    expect(logLine(entry)).toEqual({
      key: entryKey(entry),
      at: 1_700_000_000_123,
      environment: "Client",
      subject: "alice",
      action: "delete",
      resource: "doc-1",
      erased: "2 resource fields and the resource id",
      verdict: "Deny",
      verdictLabel: "DENY",
      duration: "1",
      evaluationId: "ev-denied",
      traceId: "t-1",
      spanId: "s-1",
      policy: "doc-policy#3f2a",
      erasedDetail:
        "erased by this record's redaction: the resource id, 2 resource fields, 1 text value at a.b",
      ids: "evaluation ev-denied · trace t-1 · span s-1",
    });
  });

  it("blanks what a record does not have, says `inline` for a decision with no policy ref, and leaves out the ids it lacks", () => {
    const line = logLine(entryOf(decisionRecord({ evaluationId: "ev-plain" })));

    expect(line).toMatchObject({
      action: "",
      resource: "",
      erased: undefined,
      erasedDetail: undefined,
      traceId: "",
      spanId: "",
      policy: "inline",
      ids: "evaluation ev-plain",
      verdict: "Allow",
      verdictLabel: "ALLOW",
    });
  });

  it("falls back to the resource's keys when it has no string id", () => {
    expect(logLine(entryOf(decisionRecord({ resource: { owner: "x", tenant: 3 } }))).resource).toBe("owner, tenant");
    expect(logLine(entryOf(decisionRecord({ resource: { id: 7, owner: "x" } }))).resource).toBe("id, owner");
  });

  it("names the subject of a failed row, shows it as ERROR and gives it no duration", () => {
    expect(logLine(entryOf(failedRecord({ subjectId: "bob" })))).toMatchObject({
      subject: "bob",
      verdict: "Error",
      verdictLabel: "ERROR",
      duration: "",
    });
  });

  it("says `withheld` for a withheld record's duration", () => {
    const line = logLine(entryOf(decisionRecord({ outcome: new Withheld({ kept: "Allow" }) })));

    expect(line.duration).toBe("withheld");
  });

  it("reads an unattached outcome as NO DECISION, with no subject, action, resource or policy, and its own ids", () => {
    const orphan = new StoredRecord({
      environment: "Server",
      record: new ObligationRecord({
        evaluationId: "ev-orphan",
        at: 9,
        outcome: "Discharged",
        obligationIds: ["audit"],
        traceId: "t-9",
        spanId: "s-9",
      }),
    });

    expect(logLine(entryOf(orphan))).toMatchObject({
      subject: "",
      action: "",
      resource: "",
      policy: "",
      duration: "",
      erased: undefined,
      erasedDetail: undefined,
      verdict: "Unknown",
      verdictLabel: "NO DECISION",
      evaluationId: "ev-orphan",
      traceId: "t-9",
      spanId: "s-9",
      ids: "evaluation ev-orphan · trace t-9 · span s-9",
    });
    expect(logLine(entryOf(obligationRecord())).ids).toBe("evaluation ev-1");
  });

  it("never reads an unattached outcome or a failed evaluation as a denial", () => {
    const labels = [entryOf(obligationRecord()), entryOf(failedRecord()), entryOf(decisionRecord())].map(
      (entry) => logLine(entry).verdictLabel,
    );

    expect(labels).toEqual([dockText.verdicts.Unknown, dockText.verdicts.Error, dockText.verdicts.Allow]);
    expect(labels).not.toContain(dockText.verdicts.Deny);
  });

  it("passes a record's text through unchanged, since escaping it is the reader's job", () => {
    const hostile = "\u001b[2Jdoc\u0007";

    expect(logLine(entryOf(decisionRecord({ resource: { id: hostile }, action: hostile }))).resource).toBe(hostile);
  });
});
