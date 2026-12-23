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
  withheldSentence,
} from "@qadi/devtools";
import type { InspectNode, LogLine, RecordOutcome, TimedTrace, VerifiedRemedy, WhyNotBranch } from "@qadi/devtools";
import { EXPLAIN_TEXT_BOUND } from "../src/Bounds.ts";
import { explainLines, glyphOf, nodesWithDepth } from "../src/ExplainLayout.ts";
import { styled } from "../src/TerminalText.ts";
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
  precedence: undefined,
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
      { ...failed, trace: TraceView.NotRetained({ reason: "NotCollected", cache: "none" }) },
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

const ESC = "\u001b";

const branch = (over: Partial<WhyNotBranch> & Pick<WhyNotBranch, "rank">): WhyNotBranch => ({
  path: "$",
  label: "all of",
  measured: true,
  denied: [],
  neverAsked: [],
  undetermined: [],
  blockedBy: [],
  evaluatedOnRequest: false,
  ...over,
});

const measured = branch({ rank: 1, measured: true, denied: [node("member", "Denied")] });
const unmeasured = branch({
  rank: 2,
  path: "$.1",
  label: "any of",
  measured: false,
  neverAsked: [node("author", "NeverResolved")],
  undetermined: [node("owner", "Denied", [], true)],
});

const deniedWhyNot = WhyNot.Denied({
  branches: [measured, unmeasured],
  blockers: [{ _tag: "DenyRowMatched", path: "$.2", label: "deny row" }],
  omitted: 3,
  bound: 2,
});

const timed: TimedTrace = {
  _tag: "Timed",
  environment: "Server",
  evaluate: { durationMillis: 12.34, outcome: "Decided", cache: "miss" },
  calls: [
    {
      port: "RelationshipResolver",
      offsetMillis: 2.5,
      durationMillis: 1,
      outcome: { _tag: "Answered" },
      attempts: undefined,
      fields: { relation: "author-of" },
    },
  ],
};

const tree = node("all of", "Denied", [
  node("member", "Allowed"),
  node("owner", "Denied", [], true),
  node("later", "NeverResolved"),
]);

const remedy = (over: Partial<VerifiedRemedy>): VerifiedRemedy => ({
  kind: "single",
  branchRank: undefined,
  label: "give alice member",
  edits: [],
  result: { _tag: "VerifiedAllow" },
  ...over,
});

const rich = (canColorLine: LogLine = LINE): ExplainReading => ({
  line: canColorLine,
  time: "10:02:14.311",
  outcome: deniedOutcome(tree),
  trace: timed,
  whyNot: deniedWhyNot,
  remedies: {
    _tag: "Reported",
    report: RemedyReport.Verified({
      remedies: [
        remedy({}),
        remedy({ kind: "combined", branchRank: 2, label: "grant owner", result: { _tag: "DoesNotSuffice", verdict: "Deny" } }),
        remedy({ label: "ask the resolver", result: { _tag: "CouldNotVerify", error: "Down" } }),
      ],
      skipped: [{ requirement: "a custom check", reason: "no edit can supply it" }],
    }),
  },
});

describe("explainLines, the whole layout", () => {
  it("lays every section out in order, byte for byte, without colour", () => {
    const plain = explainLines(rich(), false);
    expect(plain).toEqual([
      "10:02:14.311  DENY         alice  docs.delete  doc-1  inline  ev_7c1d2e9a40f84b1c",
      LINE.ids,
      "",
      "Explanation",
      "  ✕ all of  DENY",
      "    ✓ member  ALLOW",
      "    ! owner  DENY",
      "    ○ later  NOT REACHED",
      "",
      "Trace",
      `  ${traceText.summary(timed)}`,
      `  ${traceText.clockNote("Server")}`,
      "  step                                        starts    takes  outcome",
      "  evaluate                                     +0 ms  12.3 ms  decided",
      "  RelationshipResolver · relation=author-of  +2.5 ms     1 ms  answered",
      "",
      "Why not",
      `  ${whyNotText.summary(deniedWhyNot)}`,
      `  ${whyNotText.headings.blockers}`,
      `    ${whyNotText.blocker({ _tag: "DenyRowMatched", path: "$.2", label: "deny row" })}`,
      `  ${whyNotText.headings.measured}`,
      `    ${whyNotText.branchLine(measured)} ${whyNotText.branchPath(measured)}`,
      `       ${whyNotText.denied(node("member", "Denied"))}`,
      `  ${whyNotText.headings.unmeasured}`,
      `    ${whyNotText.branchLine(unmeasured)} ${whyNotText.branchPath(unmeasured)}`,
      `       ${whyNotText.neverAsked(node("author", "NeverResolved"))}`,
      `       ${whyNotText.undetermined(node("owner", "Denied", [], true))}`,
      `  ${whyNotText.omitted(deniedWhyNot)}`,
      "",
      whyNotText.headings.remedies,
      `  give alice member  ${whyNotText.remedyResult({ _tag: "VerifiedAllow" })}`,
      `  ${whyNotText.combinedLead(2)} grant owner  ${whyNotText.remedyResult({ _tag: "DoesNotSuffice", verdict: "Deny" })}`,
      `  ask the resolver  ${whyNotText.remedyResult({ _tag: "CouldNotVerify", error: "Down" })}`,
      `  ${whyNotText.headings.skipped}`,
      `    ${whyNotText.skippedRemedy({ requirement: "a custom check", reason: "no edit can supply it" })}`,
    ]);
  });
});

describe("explainLines, colour and the ends of each section", () => {
  it("writes the tone of a verdict, a node and a remedy's result, and the dim ids line, only with colour on", () => {
    const plain = explainLines(rich(), false);
    const coloured = explainLines(rich(), true);
    expect(coloured.join("\n")).toContain(ESC);
    expect(plain.join("\n")).not.toContain(ESC);
    expect(coloured.map((text) => text.replaceAll(new RegExp(`${ESC}\\[[0-9;]*m`, "g"), ""))).toEqual(plain);
    expect(coloured[1]).toBe(styled("dim", LINE.ids, true));
    expect(coloured).toContain(`    ${styled("green", "✓", true)} member  ${styled("green", "ALLOW", true)}`);
    expect(coloured).toContain(`    ${styled("dim", "○", true)} later  ${styled("dim", "NOT REACHED", true)}`);
    expect(coloured).toContain(`  ${styled("red", "✕", true)} all of  ${styled("boldRed", "DENY", true)}`);
    // An undetermined node is a failure's yellow, its glyph and its word, never a denial's red (INV-QD-006).
    expect(coloured).toContain(`    ${styled("yellow", "!", true)} owner  ${styled("yellow", "DENY", true)}`);
    for (const heading of [dockText.subViews.explanation, dockText.subViews.trace, dockText.subViews.whyNot, whyNotText.headings.remedies]) {
      expect(coloured).toContain(styled("bold", heading, true));
      expect(plain).toContain(heading);
    }
    expect(coloured.some((text) => text.endsWith(styled("green", whyNotText.remedyResult({ _tag: "VerifiedAllow" }), true)))).toBe(true);
    expect(coloured.some((text) => text.endsWith(styled("dim", whyNotText.remedyResult({ _tag: "DoesNotSuffice", verdict: "Deny" }), true)))).toBe(true);
    expect(coloured.some((text) => text.endsWith(styled("yellow", whyNotText.remedyResult({ _tag: "CouldNotVerify", error: "Down" }), true)))).toBe(true);
    expect(explainLines(failed, true)).toContain(`  ${styled("yellow", `! ${dockText.verdicts.Error}`, true)}`);
  });

  it("adds the erased ids to the ids line", () => {
    const lines = explainLines(rich({ ...LINE, erased: "subject" }), false);
    expect(lines[1]).toBe(`${LINE.ids}${dockText.ids.separator}${dockText.ids.erased} subject`);
  });

  it("states a withheld outcome in the dock's sentence and nothing of a tree", () => {
    const lines = explainLines(
      { ...failed, outcome: { _tag: "Withheld", kept: "Deny", obligation: { _tag: "NoneOwed" } } },
      false,
    );
    expect(lines).toContain(`  ${withheldSentence("Deny")}`);
  });

  it("prints no blockers heading, no skipped heading and no omitted line when there are none, and says when no remedy was found", () => {
    const quiet: ExplainReading = {
      ...rich(),
      whyNot: WhyNot.Denied({ branches: [measured], blockers: [], omitted: 0, bound: 50 }),
      remedies: { _tag: "Reported", report: RemedyReport.Verified({ remedies: [], skipped: [] }) },
    };
    const lines = explainLines(quiet, false);
    expect(lines).not.toContain(`  ${whyNotText.headings.blockers}`);
    expect(lines).not.toContain(`  ${whyNotText.headings.unmeasured}`);
    expect(lines).not.toContain(`  ${whyNotText.headings.skipped}`);
    expect(lines.at(-1)).toBe(`  ${whyNotText.noRemedy()}`);
    expect(lines.some((text) => text.includes("not listed"))).toBe(false);
  });

  it("lays a denial with nothing optional out byte for byte, and leads a remedy only when it is combined with a branch", () => {
    const quietWhyNot = WhyNot.Denied({ branches: [measured], blockers: [], omitted: 0, bound: 50 });
    const quiet: ExplainReading = {
      ...rich(),
      whyNot: quietWhyNot,
      remedies: {
        _tag: "Reported",
        report: RemedyReport.Verified({
          remedies: [remedy({ kind: "combined", label: "grant owner" }), remedy({ branchRank: 3 })],
          skipped: [],
        }),
      },
    };
    const lines = explainLines(quiet, false);
    expect(lines.slice(lines.indexOf(dockText.subViews.whyNot))).toEqual([
      "Why not",
      `  ${whyNotText.summary(quietWhyNot)}`,
      `  ${whyNotText.headings.measured}`,
      `    ${whyNotText.branchLine(measured)} ${whyNotText.branchPath(measured)}`,
      `       ${whyNotText.denied(node("member", "Denied"))}`,
      "",
      whyNotText.headings.remedies,
      `  grant owner  ${whyNotText.remedyResult({ _tag: "VerifiedAllow" })}`,
      `  give alice member  ${whyNotText.remedyResult({ _tag: "VerifiedAllow" })}`,
    ]);
  });

  it("ends a reading with no Why not and no remedies at its trace, with nothing after it", () => {
    const lines = explainLines(failed, false);
    expect(lines.slice(lines.indexOf(dockText.subViews.trace))).toEqual(["Trace", `  ${traceText.noEvaluation()}`]);
  });

  it("prints the calibration card and a refused run, each line indented two spaces", () => {
    const refusal = { simulated: "Deny", recorded: "Deny", unseeded: ["roles", "permissions"] } as const;
    const card = whyNotText.calibrationRefusal(refusal);
    const calibrated = explainLines(
      { ...rich(), remedies: { _tag: "Reported", report: RemedyReport.NotCalibrated({ refusal }) } },
      false,
    );
    expect(calibrated.slice(-3)).toEqual([`  ${card.title}`, `  ${card.body}`, `  ${card.fix}`]);
    const refused = explainLines(
      { ...rich(), remedies: { _tag: "Reported", report: RemedyReport.Refused({ reason: "no replay" }) } },
      false,
    );
    expect(refused.at(-1)).toBe(`  ${whyNotText.runRefused("no replay")}`);
  });

  it("states a trace it cannot disclose and a why-not it cannot list, each as the model's sentence", () => {
    const lines = explainLines({ ...rich(), whyNot: WhyNot.Undisclosed(), remedies: { _tag: "NotGranted" } }, false);
    expect(lines).toContain(`  ${whyNotText.undisclosed()}`);
    expect(lines).not.toContain(whyNotText.headings.remedies);
  });

  it("pads the trace columns to the widest cell and right-aligns starts and takes", () => {
    const lines = explainLines(rich(), false);
    const [header, evaluate, call] = lines.slice(lines.indexOf("Trace") + 3, lines.indexOf("Trace") + 6);
    expect(evaluate?.indexOf("decided")).toBe(call?.indexOf("answered"));
    expect(header?.indexOf("outcome")).toBe(call?.indexOf("answered"));
    expect(header?.endsWith("starts    takes  outcome")).toBe(true);
  });
});
