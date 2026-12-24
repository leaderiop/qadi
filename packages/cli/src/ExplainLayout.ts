import {
  dockText,
  FAILURE_IS_NOT_A_DENIAL,
  RemedyReport,
  RemedyResult,
  TraceView,
  traceText,
  WhyNot,
  whyNotText,
  withheldSentence,
} from "@qadi/devtools";
import type { InspectNode, LogLine, RecordOutcome, TimedTrace } from "@qadi/devtools";
import type * as Data from "effect/Data";
import * as Match from "effect/Match";
import { EXPLAIN_TEXT_BOUND } from "./Bounds.ts";
import { styled, terminalSafe } from "./TerminalText.ts";
import type { Tone } from "./TerminalText.ts";
import { tailLine } from "./TailLine.ts";

/** What the remedies section of one run holds: nothing (no denial), the grant's refusal, or the verification's report. */
export type RemediesReading = Data.TaggedEnum<{
  NotApplicable: {};
  NotGranted: {};
  Reported: { readonly report: RemedyReport };
}>;

/**
 * One held decision as `explain` reads it, once: the cells of its row, what it came to, its trace, its why-not and its
 * remedies. The human layout (`explainLines`) and the JSON answer (`explainAnswerOf`) both print this value and nothing
 * else, so a terminal and an agent are shown one reading.
 *
 * Every string in it is record text or the model's words and is unescaped: escaping is the exit's (`terminalSafe` here,
 * `untrusted` in the answer).
 */
export interface ExplainReading {
  readonly line: LogLine;
  /** The stamp in the terminal's zone, 12 wide, as `tail` prints it. */
  readonly time: string;
  readonly outcome: RecordOutcome;
  readonly trace: TraceView;
  readonly whyNot: WhyNot;
  readonly remedies: RemediesReading;
}

/** The glyph of a policy node: a node never reached is `○`, never a refusal, and a denial the evaluator could not establish is `!`. */
export const glyphOf = (node: InspectNode): "✓" | "✕" | "○" | "!" =>
  node.status === "Allowed" ? "✓" : node.status === "NeverResolved" ? "○" : node.undetermined ? "!" : "✕";

/** A node's glyph's tone, by the UI-SPEC's Color table: a `✕` is plain red, so bold red stays the `DENY` word's alone. */
const GLYPH_TONES: { readonly [G in ReturnType<typeof glyphOf>]: Tone } = {
  "✓": "green",
  "✕": "red",
  "○": "dim",
  "!": "yellow",
};

const WORD_TONES: { readonly [S in InspectNode["status"]]: Tone } = {
  Allowed: "green",
  Denied: "boldRed",
  NeverResolved: "dim",
};

/** One explanation node, flattened: how deep it sits and the node itself. */
export interface DepthNode {
  readonly depth: number;
  readonly node: InspectNode;
}

/**
 * The tree's nodes in reading order, each with its depth, parents before children.
 *
 * An explicit stack and not recursion, so a policy nested as deep as core admits cannot overflow the stack, as
 * `flattenTree` (`@qadi/devtools`) is built for.
 */
export const nodesWithDepth = (root: InspectNode): ReadonlyArray<DepthNode> => {
  const flat: Array<DepthNode> = [];
  const stack: Array<DepthNode> = [{ depth: 0, node: root }];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    flat.push(next);
    for (const child of next.node.children.toReversed()) stack.push({ depth: next.depth + 1, node: child });
  }
  return flat;
};

const INDENT = "  ";

const safe = (text: string): string => terminalSafe(text, EXPLAIN_TEXT_BOUND);

const nodeLine = ({ depth, node }: DepthNode, canColor: boolean): string => {
  const glyph = glyphOf(node);
  // An undetermined node is a failure's yellow, word and glyph, never a denial's red (INV-QD-006).
  const word = glyph === "!" ? "yellow" : WORD_TONES[node.status];
  return `${INDENT.repeat(depth + 1)}${styled(GLYPH_TONES[glyph], glyph, canColor)} ${safe(node.label)}  ${styled(
    word,
    dockText.nodeStates[node.status],
    canColor,
  )}`;
};

const explanationLines = (outcome: RecordOutcome, canColor: boolean): ReadonlyArray<string> =>
  Match.value(outcome).pipe(
    Match.tagsExhaustive({
    Failed: () => [
      `${INDENT}${styled("yellow", `! ${dockText.verdicts.Error}`, canColor)}`,
      `${INDENT}${FAILURE_IS_NOT_A_DENIAL}`,
    ],
    Withheld: ({ kept }) => [`${INDENT}${safe(withheldSentence(kept))}`],
    Denied: ({ tree }) => nodesWithDepth(tree).map((entry) => nodeLine(entry, canColor)),
    Allowed: ({ tree }) => nodesWithDepth(tree).map((entry) => nodeLine(entry, canColor)),
    }),
  );

/** The cells of one trace row, as `traceText` words them, with the step escaped and capped. */
const traceCells = (timed: TimedTrace): ReadonlyArray<readonly [string, string, string, string]> =>
  [traceText.evaluateRow(timed), ...timed.calls.map((call) => traceText.callRow(call))].map(
    (row) => [safe(row.step), row.starts, row.takes, row.outcome] as const,
  );

/** The table of a timed trace: the header and the rows padded to each column's widest cell, `starts` and `takes` right-aligned. */
const traceTable = (timed: TimedTrace): ReadonlyArray<string> => {
  const [step, starts, takes, outcome] = dockText.trace.columns;
  const rows = [[step, starts, takes, outcome] as const, ...traceCells(timed)];
  const width = (column: 0 | 1 | 2): number => Math.max(...rows.map((row) => row[column].length));
  const [w0, w1, w2] = [width(0), width(1), width(2)];
  return rows.map(
    (row) =>
      `${INDENT}${[row[0].padEnd(w0), row[1].padStart(w1), row[2].padStart(w2), row[3]].join(INDENT)}`.trimEnd(),
  );
};

const traceLines = (trace: TraceView): ReadonlyArray<string> =>
  TraceView.$match(trace, {
    Timed: (timed) => [
      `${INDENT}${traceText.summary(timed)}`,
      `${INDENT}${safe(traceText.clockNote(timed.environment))}`,
      ...traceTable(timed),
    ],
    NotRetained: ({ reason }) => [`${INDENT}${traceText.notRetained(reason)}`],
    NoEvaluation: () => [`${INDENT}${traceText.noEvaluation()}`],
  });

const whyNotLines = (reading: WhyNot): ReadonlyArray<string> =>
  WhyNot.$match(reading, {
    NotADenial: () => [],
    Undisclosed: () => [`${INDENT}${whyNotText.undisclosed()}`],
    Denied: (denied) => {
      const branches = (heading: string, list: ReadonlyArray<(typeof denied.branches)[number]>): ReadonlyArray<string> =>
        list.length === 0
          ? []
          : [
              `${INDENT}${heading}`,
              ...list.flatMap((branch) => {
                const lead = `${INDENT}${INDENT}`;
                const under = " ".repeat(lead.length + String(branch.rank).length + 2);
                return [
                  `${lead}${safe(`${whyNotText.branchLine(branch)} ${whyNotText.branchPath(branch)}`)}`,
                  ...[
                    ...whyNotText.blockedBy(denied, branch),
                    ...branch.denied.map(whyNotText.denied),
                    ...branch.neverAsked.map(whyNotText.neverAsked),
                    ...branch.undetermined.map(whyNotText.undetermined),
                  ].map((leaf) => `${under}${safe(leaf)}`),
                ];
              }),
            ];
      const omitted = whyNotText.omitted(denied);
      return [
        `${INDENT}${safe(whyNotText.summary(denied))}`,
        ...(denied.blockers.length === 0
          ? []
          : [
              `${INDENT}${whyNotText.headings.blockers}`,
              ...denied.blockers.map((blocker) => `${INDENT}${INDENT}${safe(whyNotText.blocker(blocker))}`),
            ]),
        ...branches(
          whyNotText.headings.measured,
          denied.branches.filter((branch) => branch.measured),
        ),
        ...branches(
          whyNotText.headings.unmeasured,
          denied.branches.filter((branch) => !branch.measured),
        ),
        ...(omitted === undefined ? [] : [`${INDENT}${omitted}`]),
      ];
    },
  });

const REMEDY_TONES: (result: RemedyResult) => Tone = RemedyResult.$match({
  VerifiedAllow: (): Tone => "green",
  RestsOnUnsupplied: (): Tone => "yellow",
  DoesNotSuffice: (): Tone => "dim",
  CouldNotVerify: (): Tone => "yellow",
});

const remedyLines = (report: RemedyReport, canColor: boolean): ReadonlyArray<string> =>
  RemedyReport.$match(report, {
    Verified: ({ remedies, skipped }) => [
      ...(remedies.length === 0 ? [`${INDENT}${whyNotText.noRemedy()}`] : []),
      ...remedies.map((remedy) => {
        const text = remedy.kind === "combined" && remedy.branchRank !== undefined
          ? `${whyNotText.combinedLead(remedy.branchRank)} ${remedy.label}`
          : remedy.label;
        // An uncertain result is the dock's own words and field captions, and can be longer than `safe`'s bound.
        const words = whyNotText.remedyResult(remedy.result);
        const sentence = remedy.result._tag === "RestsOnUnsupplied" ? words : safe(words);
        const result = styled(REMEDY_TONES(remedy.result), sentence, canColor);
        return `${INDENT}${safe(text)}${INDENT}${result}`;
      }),
      ...(skipped.length === 0
        ? []
        : [
            `${INDENT}${whyNotText.headings.skipped}`,
            ...skipped.map((one) => `${INDENT}${INDENT}${safe(whyNotText.skippedRemedy(one))}`),
          ]),
    ],
    NotCalibrated: ({ refusal, difference }) => {
      // The sentence alone is escaped: the card is the dock's own words, longer than `safe`'s bound.
      const card = whyNotText.calibrationRefusal(
        refusal,
        difference === undefined ? undefined : { ...difference, sentence: safe(difference.sentence) },
      );
      return [card.title, card.body, card.fix].map((text) => `${INDENT}${text}`);
    },
    Refused: ({ reason }) => [`${INDENT}${safe(whyNotText.runRefused(reason))}`],
  });

/** A heading, bold when colour is on, and the lines under it. */
const section = (heading: string, lines: ReadonlyArray<string>, canColor: boolean): ReadonlyArray<string> => [
  styled("bold", heading, canColor),
  ...lines,
];

/**
 * `qadi explain`'s stdout, a line per element: the decision line and the ids line, then `Explanation`, `Trace`, for a
 * denial `Why not`, and under the remedies grant `remedies`, one blank line between sections and two spaces per level
 * (UI-SPEC, BEH-QD-1051, BEH-QD-1052).
 *
 * The words are the dock's: the headings are `dockText.subViews` and `whyNotText.headings`, the sentences `traceText`'s and
 * `whyNotText`'s, the node states `dockText.nodeStates`. Colour is only the tone of a verdict, a node and a remedy's
 * result and the bold of a heading, written when `canColor` is true; every line that holds record text goes through `terminalSafe`, capped at
 * `EXPLAIN_TEXT_BOUND`, so a hostile record cannot write a control byte (DVCLI-02, T-127-65). A section that does not apply
 * is absent, with no heading: an allow has no `Why not`, and a viewer without the remedies grant has no `remedies` and no
 * word about it.
 */
export const explainLines = (reading: ExplainReading, canColor: boolean): ReadonlyArray<string> => {
  const { line } = reading;
  const ids = safe(
    `${line.ids}${line.erased === undefined ? "" : `${dockText.ids.separator}${dockText.ids.erased} ${line.erased}`}`,
  );
  const whyNot = whyNotLines(reading.whyNot);
  const remedies = reading.remedies._tag === "Reported" ? remedyLines(reading.remedies.report, canColor) : [];
  const sections: ReadonlyArray<ReadonlyArray<string>> = [
    [tailLine(line, reading.time, canColor), styled("dim", ids, canColor)],
    section(dockText.subViews.explanation, explanationLines(reading.outcome, canColor), canColor),
    section(dockText.subViews.trace, traceLines(reading.trace), canColor),
    ...(whyNot.length === 0 ? [] : [section(dockText.subViews.whyNot, whyNot, canColor)]),
    ...(remedies.length === 0 ? [] : [section(whyNotText.headings.remedies, remedies, canColor)]),
  ];
  return sections.flatMap((lines, index) => (index === 0 ? lines : ["", ...lines]));
};
