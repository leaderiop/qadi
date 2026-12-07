/**
 * The Trace sub-view through the mounted dock (DVEXP-03, DVEXP-04, ADR-QD-246).
 *
 * The record and the collector's log are built the way plan 08's fixture reads them (a conjunction whose first
 * port answers after 20 ms and whose second fails after 5 ms), so every number a table cell shows is one
 * `traceView` read out of a span's own row. The layout's arithmetic is pinned in `test/state/TraceLayout.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { Failed, MissingResource } from "@qadi/core";
import { PortCallOutcome, entryKey, traceText } from "@qadi/devtools";
import type { PortCallLog } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";
import { mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { decisionRecord, obligationRecord } from "../support/records.ts";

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

// ---------------------------------------------------------------------------
// The sequence projection, the toggle and the states that are one sentence (DVEXP-04).
// ---------------------------------------------------------------------------

const press = (dock: MountedDock, name: string): Promise<void> => inAct(() => dock.within.getByRole("button", name).click());

const sequenceOfDock = (dock: MountedDock): HTMLElement => dock.within.getByRole("region", "Sequence of port calls");

const messages = (dock: MountedDock): ReadonlyArray<HTMLElement> => Array.from(sequenceOfDock(dock).querySelectorAll<HTMLElement>("ol > li"));

/** The distinct numbers a list of texts says, sorted, so two projections of one value compare as sets. */
const numbersIn = (texts: ReadonlyArray<string>): ReadonlyArray<number> =>
  Array.from(new Set(texts.flatMap((text) => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)))).sort((a, b) => a - b);

/** Selects the entry whose evaluation id is `evaluationId` and opens its Trace sub-view. */
const openTrace = async (dock: MountedDock, evaluationId: string): Promise<void> => {
  const found = dock.model.dock.getSnapshot().rows.find((row) => row.entry.evaluationId === evaluationId);
  if (found === undefined) throw new Error(`no row for ${evaluationId}`);
  await inAct(() => dock.model.dock.select(entryKey(found.entry)));
  await inAct(() => dock.within.getByRole("tab", "Trace").click());
};

describe("the Sequence view (DVEXP-04)", () => {
  it("toggles with aria-pressed and draws one list item per message, each the sentence traceText words", async () => {
    const dock = await traceDock([failedAfterTwoReads], delayed);
    expect(dock.within.getByRole("button", "Waterfall").getAttribute("aria-pressed")).toBe("true");
    expect(dock.within.getByRole("group", "Trace view")).toBeTruthy();
    expect(dock.within.queryByRole("region", "Sequence of port calls")).toBeNull();

    await press(dock, "Sequence");

    expect(dock.within.getByRole("button", "Sequence").getAttribute("aria-pressed")).toBe("true");
    expect(dock.within.getByRole("button", "Waterfall").getAttribute("aria-pressed")).toBe("false");
    expect(dock.root.querySelector("[data-testid=qadi-trace-table]")).toBeNull();
    expect(sequenceOfDock(dock).tabIndex).toBe(0);
    const header = sequenceOfDock(dock).querySelector(".qd-trace-lanes");
    expect(header?.getAttribute("aria-hidden")).toBe("true");
    expect(Array.from(header?.children ?? []).map((lane) => lane.textContent)).toEqual(["evaluate", "AttributeResolver", "RelationshipResolver"]);
    expect(messages(dock).map((item) => item.textContent)).toEqual([
      "evaluate → AttributeResolver: call at +0 ms",
      "AttributeResolver → evaluate: answered at +20 ms, took 20 ms",
      "evaluate → RelationshipResolver: call at +20 ms",
      "RelationshipResolver → evaluate: failed: error at +25 ms, took 5 ms",
    ]);
  });

  it("spans each arrow from its lane to the other, and the grid has one column per lane", async () => {
    const dock = await traceDock([failedAfterTwoReads], delayed);
    await press(dock, "Sequence");

    expect(sequenceOfDock(dock).style.getPropertyValue("--qd-lanes")).toBe("3");
    const spans = messages(dock).map((item) => {
      const arrow = item.querySelector<HTMLElement>(".qd-trace-arrow");
      return [arrow?.style.getPropertyValue("--qd-from"), arrow?.style.getPropertyValue("--qd-to")];
    });
    expect(spans).toEqual([
      ["1", "2"],
      ["2", "1"],
      ["1", "3"],
      ["3", "1"],
    ]);
  });

  it("carries the numbers the waterfall's table carries", async () => {
    const dock = await traceDock([failedAfterTwoReads], delayed);
    const timeCells = tableRows(dock).flatMap((row) => Array.from(row.querySelectorAll("td")).slice(1, 3).map((cell) => cell.textContent ?? ""));
    await press(dock, "Sequence");

    expect(numbersIn(messages(dock).map((item) => item.textContent ?? ""))).toStrictEqual(numbersIn(timeCells));
  });

  it("holds the mode across records within the mount and never writes it to storage", async () => {
    const other = decisionRecord({ evaluationId: "ev-other", at: AT + 500, spanId: "other-span" });
    const dock = await mountOpen([failedAfterTwoReads, other], { reading: { portCalls: delayed } }, 2);
    const before = JSON.stringify(Object.entries(localStorage));

    await openTrace(dock, "ev-trace");
    await press(dock, "Sequence");
    await openTrace(dock, "ev-other");
    await openTrace(dock, "ev-trace");

    expect(dock.within.getByRole("button", "Sequence").getAttribute("aria-pressed")).toBe("true");
    expect(JSON.stringify(Object.entries(localStorage))).toBe(before);
  });
});

describe("the traces that are one sentence (DVEXP-03)", () => {
  it("says a cache hit's calls are not retained, with no table and no toggle", async () => {
    const hit = decisionRecord({ evaluationId: "ev-hit", at: AT, spanId: "hit-span", cache: "hit" });
    const log: PortCallLog = { calls: [], dropped: 0, capacity: 200, evaluations: [{ spanId: "hit-span", at: AT }] };
    const dock = await traceDock([hit], log);

    expect(dock.root.querySelector("[data-testid=qadi-trace-sentence]")?.textContent).toBe(
      "Calls not retained: this decision was answered from the cache, so no port was called for it.",
    );
    expect(dock.root.querySelector("table")).toBeNull();
    expect(dock.within.queryByRole("group", "Trace view")).toBeNull();
  });

  it("says a record no collector saw was not collected", async () => {
    const dock = await traceDock([decisionRecord({ evaluationId: "ev-solo", spanId: "solo-span" })], undefined);

    expect(dock.root.querySelector("[data-testid=qadi-trace-sentence]")?.textContent).toBe(traceText.notRetained("NotCollected"));
    expect(dock.root.querySelector("table")).toBeNull();
  });

  it("says an orphan has no evaluation to trace", async () => {
    const dock = await traceDock([obligationRecord()], delayed);

    expect(dock.root.querySelector("[data-testid=qadi-trace-sentence]")?.textContent).toBe(
      "No evaluation to trace: only an obligation outcome arrived for this row.",
    );
    expect(dock.within.queryByRole("group", "Trace view")).toBeNull();
  });
});

describe("the trace's styles come from the stylesheet (INV-QD-477)", () => {
  it("places a bar by its custom properties with a 2px minimum, and an arrow by its lanes", () => {
    const bar = declarationsOf(ISLAND_CSS, ".qd-trace-bar");
    expect(bar.get("left")).toBe("var(--qd-bar-start)");
    expect(bar.get("width")).toBe("max(2px, var(--qd-bar-width))");
    expect(bar.get("height")).toBe("8px");
    expect(declarationsOf(ISLAND_CSS, ".qd-trace-arrow").get("grid-column")).toBe("var(--qd-from) / var(--qd-to)");
    expect(declarationsOf(ISLAND_CSS, ".qd-trace-message").get("grid-template-columns")).toBe("repeat(var(--qd-lanes), minmax(96px, 1fr))");
  });

  it("draws each outcome's bar differently and hides the bar column below a 400px container", () => {
    const fill = (kind: string): string => JSON.stringify(Array.from(declarationsOf(ISLAND_CSS, `.qd-trace-bar--${kind}`)));
    expect(new Set(["evaluate", "answered", "failed", "interrupted", "in-flight"].map(fill)).size).toBe(5);
    expect(ISLAND_CSS).toContain("@container (width < 400px) { .qd-trace-table .qd-trace-track { display: none; } }");
    expect(declarationsOf(ISLAND_CSS, ".qd-trace-sequence:focus-visible").get("outline-offset")).toBe("-2px");
  });
});
