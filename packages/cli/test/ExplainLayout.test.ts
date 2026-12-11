import { describe, expect, it } from "@effect/vitest";
import { MissingResource } from "@qadi/core";
import {
  dockText,
  FAILURE_IS_NOT_A_DENIAL,
  RemedyReport,
  TraceView,
  traceText,
  WhyNot,
  whyNotText,
} from "@qadi/devtools";
import type { InspectNode, LogLine, RecordOutcome } from "@qadi/devtools";
import { EXPLAIN_TEXT_BOUND } from "../src/Bounds.ts";
import { explainLines, glyphOf, nodesWithDepth } from "../src/ExplainLayout.ts";
import type { ExplainReading } from "../src/ExplainLayout.ts";

const node = (
  label: string,
  status: InspectNode["status"],
  children: ReadonlyArray<InspectNode> = [],
  undetermined = false,
): InspectNode => ({
  path: "$",
  kind: "Requirement",
  label,
  detail: undefined,
  status,
  reason: undefined,
  undetermined,
  visibleFields: undefined,
  restrictsFields: undefined,
  obligations: [],
  effect: undefined,
  children,
});

const LINE: LogLine = {
  key: "k",
  at: 0,
  environment: "Server",
  subject: "alice",
  action: "docs.delete",
  resource: "doc-1",
  erased: undefined,
  verdict: "Deny",
  verdictLabel: "DENY",
  duration: "0",
  evaluationId: "ev_7c1d2e9a40f84b1c",
  traceId: "t".repeat(32),
  spanId: "s".repeat(16),
  policy: "inline",
  erasedDetail: undefined,
  ids: "evaluation ev_7c1d2e9a40f84b1c",
};

const deniedOutcome = (tree: InspectNode): RecordOutcome => ({ _tag: "Denied", tree, obligation: { _tag: "NoneOwed" } });

const failed: ExplainReading = {
  line: { ...LINE, verdict: "Error", verdictLabel: "ERROR" },
  time: "10:02:14.311",
  outcome: { _tag: "Failed", error: new MissingResource({ attribute: "owner" }), obligation: { _tag: "NoneOwed" } },
  trace: TraceView.NoEvaluation(),
  whyNot: WhyNot.NotADenial({ reason: "Failed" }),
  remedies: { _tag: "NotApplicable" },
};

describe("glyphOf", () => {
  it("is ✓ for an allow, ○ for a node never reached, ! for a denial that could not be established and ✕ for the rest", () => {
    expect(glyphOf(node("a", "Allowed"))).toBe("✓");
    expect(glyphOf(node("a", "NeverResolved"))).toBe("○");
    expect(glyphOf(node("a", "Denied", [], true))).toBe("!");
    expect(glyphOf(node("a", "Denied"))).toBe("✕");
  });
});

describe("nodesWithDepth", () => {
  it("lists parents before children, in order, each with its depth", () => {
    const tree = node("root", "Denied", [node("a", "Allowed", [node("a1", "Allowed")]), node("b", "Denied")]);
    expect(nodesWithDepth(tree).map(({ depth, node: n }) => [depth, n.label])).toEqual([
      [0, "root"],
      [1, "a"],
      [2, "a1"],
      [1, "b"],
    ]);
  });

  it("walks a tree 50,000 levels deep without overflowing the stack", () => {
    let deep = node("leaf", "Allowed");
    for (let level = 0; level < 50_000; level += 1) deep = node("n", "Allowed", [deep]);
    expect(nodesWithDepth(deep)).toHaveLength(50_001);
  });
});

describe("explainLines", () => {
  it("prints a failed decision as ! ERROR and says it is no denial", () => {
    const lines = explainLines(failed, false);
    expect(lines).toContain("  ! ERROR");
    expect(lines).toContain(`  ${FAILURE_IS_NOT_A_DENIAL}`);
  });

  it("prints no Why not and no remedies section for a failure, and the trace's own sentence", () => {
    const lines = explainLines(failed, false);
    expect(lines).not.toContain(dockText.subViews.whyNot);
    expect(lines).not.toContain(whyNotText.headings.remedies);
    expect(lines).toContain(dockText.subViews.trace);
    expect(lines).toContain(`  ${traceText.noEvaluation()}`);
  });

  it("separates sections with one blank line and indents two spaces per level", () => {
    const lines = explainLines(failed, false);
    const at = lines.indexOf(dockText.subViews.explanation);
    expect(lines[at - 1]).toBe("");
    expect(lines[lines.indexOf(dockText.subViews.trace) - 1]).toBe("");
  });

  it("prints a trace that was not retained as the model's sentence, and no table", () => {
    const lines = explainLines(
      { ...failed, trace: TraceView.NotRetained({ reason: "NotCollected", cache: { _tag: "NotConsulted" } }) },
      false,
    );
    expect(lines).toContain(`  ${traceText.notRetained("NotCollected")}`);
    expect(lines.some((text) => /^ {2}step\s+starts\s+takes\s+outcome$/.test(text))).toBe(false);
  });

  it("prints Why not for a denial, with no remedies heading unless the report arrived", () => {
    const denied: ExplainReading = {
      ...failed,
      outcome: deniedOutcome(node("all of", "Denied")),
      whyNot: WhyNot.Undisclosed(),
    };
    const lines = explainLines(denied, false);
    expect(lines).toContain(dockText.subViews.whyNot);
    expect(lines).not.toContain(whyNotText.headings.remedies);
    const reported = explainLines(
      { ...denied, remedies: { _tag: "Reported", report: RemedyReport.Refused({ reason: "no replay" }) } },
      false,
    );
    expect(reported).toContain(whyNotText.headings.remedies);
  });

  it("caps every line that holds record text at the bound, with an ellipsis", () => {
    const long = "x".repeat(1000);
    const denied: ExplainReading = {
      ...failed,
      outcome: deniedOutcome(node(long, "Denied")),
    };
    for (const text of explainLines(denied, false)) expect([...text].length).toBeLessThanOrEqual(EXPLAIN_TEXT_BOUND + 16);
    expect(explainLines(denied, false).some((text) => text.includes("…"))).toBe(true);
  });
});
