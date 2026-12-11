import { dockText, FAILURE_IS_NOT_A_DENIAL, withheldSentence } from "@qadi/devtools";
import type { InspectNode, LogLine, RecordOutcome } from "@qadi/devtools";
import * as Match from "effect/Match";
import { EXPLAIN_TEXT_BOUND } from "./Bounds.ts";
import { styled, terminalSafe } from "./TerminalText.ts";
import type { Tone } from "./TerminalText.ts";
import { tailLine } from "./TailLine.ts";

/**
 * One held decision as `explain` reads it, once: the cells of its row and what it came to.
 *
 * The layout prints this value and nothing else. Every string in it is record text or the model's words and is
 * unescaped: escaping is the exit's (`terminalSafe` here).
 */
export interface ExplainReading {
  readonly line: LogLine;
  /** The stamp in the terminal's zone, 12 wide, as `tail` prints it. */
  readonly time: string;
  readonly outcome: RecordOutcome;
}

/** The glyph of a policy node: a node never reached is `○`, never a refusal, and a denial the evaluator could not establish is `!`. */
export const glyphOf = (node: InspectNode): "✓" | "✕" | "○" | "!" =>
  node.status === "Allowed" ? "✓" : node.status === "NeverResolved" ? "○" : node.undetermined ? "!" : "✕";

const NODE_TONES: { readonly [S in InspectNode["status"]]: Tone } = {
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
  const tone = NODE_TONES[node.status];
  return `${INDENT.repeat(depth + 1)}${styled(tone, glyphOf(node), canColor)} ${safe(node.label)}  ${styled(
    tone,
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

/** A heading and the lines under it. */
const section = (heading: string, lines: ReadonlyArray<string>): ReadonlyArray<string> => [heading, ...lines];

/**
 * `qadi explain`'s stdout, a line per element: the decision line and the ids line, then `Explanation`, one blank line
 * between sections and two spaces per level (UI-SPEC, BEH-QD-1051).
 *
 * The words are the dock's: the heading is `dockText.subViews`, the node states `dockText.nodeStates`. Colour is only the
 * tone of a verdict and a node, written when `canColor` is true; every line that holds record text goes through
 * `terminalSafe`, capped at `EXPLAIN_TEXT_BOUND`, so a hostile record cannot write a control byte (DVCLI-02, T-127-65).
 */
export const explainLines = (reading: ExplainReading, canColor: boolean): ReadonlyArray<string> => {
  const { line } = reading;
  const ids = safe(
    `${line.ids}${line.erased === undefined ? "" : `${dockText.ids.separator}${dockText.ids.erased} ${line.erased}`}`,
  );
  const sections: ReadonlyArray<ReadonlyArray<string>> = [
    [tailLine(line, reading.time, canColor), styled("dim", ids, canColor)],
    section(dockText.subViews.explanation, explanationLines(reading.outcome, canColor)),
  ];
  return sections.flatMap((lines, index) => (index === 0 ? lines : ["", ...lines]));
};
