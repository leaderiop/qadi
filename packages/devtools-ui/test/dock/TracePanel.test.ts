/**
 * The Trace sub-view through the mounted dock (DVEXP-03, DVEXP-04, ADR-QD-246).
 *
 * The record and the collector's log are built the way plan 08's fixture reads them (a conjunction whose first
 * port answers after 20 ms and whose second fails after 5 ms), so every number a table cell shows is one
 * `traceView` read out of a span's own row. The layout's arithmetic is pinned in `test/state/TraceLayout.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { Failed, MissingResource } from "@qadi/core";
import { PortCallOutcome, entryKey } from "@qadi/devtools";
import type { PortCallLog } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { decisionRecord } from "../support/records.ts";

beforeEach(() => localStorage.clear());

const SPAN = "eval-span";
const AT = 1_000;

const row = { span: "qadi.port", traceId: "trace-1", interpreter: undefined, subjectId: "alice", parentSpanId: SPAN } as const;

/** The attribute port answering after 20 ms and the relationship port failing after 5 ms, the second starting when the first ends. */
const delayed: PortCallLog = {
  calls: [
    { ...row, _tag: "AttributeResolver", spanId: "c1", at: AT, durationMillis: 20, outcome: PortCallOutcome.Answered(), attribute: "tier", resolved: true },
    {
      ...row,
      _tag: "RelationshipResolver",
      spanId: "c2",
      at: AT + 20,
      durationMillis: 5,
      outcome: PortCallOutcome.Failed({ kind: "Error" }),
      relation: "owner",
      resourceId: "doc-1",
      answer: "Related",
    },
  ],
  dropped: 0,
  capacity: 200,
  evaluations: [{ spanId: SPAN, at: AT, durationMillis: 25, outcome: PortCallOutcome.Failed({ kind: "Error" }) }],
};

const failedAfterTwoReads = decisionRecord({
  evaluationId: "ev-trace",
  at: AT,
  spanId: SPAN,
  environment: "page",
  outcome: new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) }),
});

/** Mounts the dock over `records` with `portCalls` as the reading, selects the first row and opens its Trace sub-view. */
const traceDock = async (
  records: Parameters<typeof mountOpen>[0],
  portCalls: PortCallLog | undefined,
  rows = records.length,
): Promise<MountedDock> => {
  const dock = await mountOpen(records, { reading: portCalls === undefined ? {} : { portCalls } }, rows);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  await inAct(() => dock.within.getByRole("tab", "Trace").click());
  return dock;
};

const cells = (row: Element): ReadonlyArray<string> =>
  Array.from(row.querySelectorAll("td")).slice(0, 4).map((cell) => cell.textContent ?? "");

const tableRows = (dock: MountedDock): ReadonlyArray<Element> => Array.from(dock.root.querySelectorAll("[data-testid=qadi-trace-row]"));

describe("a record served by two delayed ports reads its exact numbers (DVEXP-03)", () => {
  it("shows the offsets 0 and 20 and the durations 20 and 5, with the second call failing", async () => {
    const dock = await traceDock([failedAfterTwoReads], delayed);
    const [evaluate, first, second] = tableRows(dock);
    if (evaluate === undefined || first === undefined || second === undefined) throw new Error("expected three rows");

    expect(cells(evaluate)).toEqual(["evaluate", "+0 ms", "25 ms", "failed"]);
    expect(cells(first)).toEqual(["AttributeResolver · attribute=tier", "+0 ms", "20 ms", "answered"]);
    expect(cells(second)).toEqual(["RelationshipResolver · relation=owner, resourceId=doc-1", "+20 ms", "5 ms", "failed: error"]);
  });

  it("places each bar by percentages of the 25 ms evaluation, written through the CSSOM", async () => {
    const dock = await traceDock([failedAfterTwoReads], delayed);
    const bars = Array.from(dock.root.querySelectorAll<HTMLElement>(".qd-trace-bar")).map((bar) => [
      bar.style.getPropertyValue("--qd-bar-start"),
      bar.style.getPropertyValue("--qd-bar-width"),
    ]);
    expect(bars).toEqual([
      ["0%", "100%"],
      ["0%", "80%"],
      ["80%", "20%"],
    ]);
  });
});
