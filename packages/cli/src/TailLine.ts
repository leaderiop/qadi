import { cliText, describeDrops } from "@qadi/devtools";
import type { DropLedger, LogLine, Verdict } from "@qadi/devtools";
import * as Data from "effect/Data";
import type * as Duration from "effect/Duration";
import * as Match from "effect/Match";
import { TERMINAL_CELL_BOUND } from "./Bounds.ts";
import { checkedId } from "./mcp/Untrusted.ts";
import { styled, terminalSafe } from "./TerminalText.ts";
import type { Tone } from "./TerminalText.ts";

/** Two spaces separate the fields of a `tail` line (UI-SPEC Spacing). */
const SEPARATOR = "  ";

/** The time field's width: `HH:MM:SS.mmm`. */
const TIME_WIDTH = 12;

/** The verdict field's width, wide enough for `NO DECISION` so the columns of an orphan row stay aligned (checker amendment 2). */
const VERDICT_WIDTH = 11;

/** What a resource cell says when the sink's redaction erased part of the record, the words the dock's Log writes. */
const ERASED_MARK = " (erased)";

/** The tone each verdict is drawn in: a failure is never red (INV-QD-006), and a non-answer is dim. */
const VERDICT_TONES: Record<Verdict, Tone> = {
  Allow: "green",
  Deny: "boldRed",
  Error: "yellow",
  Unknown: "dim",
};

/**
 * The wall-clock parts of a time stamp as `HH:MM:SS.mmm`, or the blank cell, padded to the field, when the record has
 * no time (an unknown `at` is `NaN`).
 */
export const clockText = (
  parts: { readonly hour: number; readonly minute: number; readonly second: number; readonly millisecond: number } | undefined,
): string => {
  if (parts === undefined) return cliText.blankCell.padEnd(TIME_WIDTH);
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${two(parts.hour)}:${two(parts.minute)}:${two(parts.second)}.${String(parts.millisecond).padStart(3, "0")}`;
};

/** One cell: the text escaped and capped, or the blank cell, so the fields keep their positions. */
const cell = (text: string): string => (text === "" ? cliText.blankCell : terminalSafe(text, TERMINAL_CELL_BOUND));

/**
 * The resource cell: the resource, then the erased mark when the redaction took part of the record out.
 *
 * The mark is the CLI's own constant and not record text, so the resource is capped to leave room for it and a long
 * resource never cuts the fact that the record was redacted off the line.
 */
const resourceCell = (line: LogLine): string =>
  line.erased === undefined
    ? cell(line.resource)
    : `${line.resource === "" ? cliText.blankCell : terminalSafe(line.resource, TERMINAL_CELL_BOUND - ERASED_MARK.length)}${ERASED_MARK}`;

/**
 * The evaluation id whole when it has an id's format, so it can be pasted into `qadi explain`; any other text is
 * record text like the rest and is escaped and capped.
 */
const evaluationCell = (id: string): string => {
  if (id === "") return cliText.blankCell;
  const checked = checkedId("evaluation", id);
  return typeof checked === "string" ? checked : terminalSafe(id, TERMINAL_CELL_BOUND);
};

/**
 * One record's line: the dock's cells (`logLine`) laid out as time, verdict, subject, action, resource, policy and
 * evaluation id (UI-SPEC, `qadi tail`).
 *
 * `time` is the stamp already in the terminal's zone (`clockText`), 12 wide. Colour is only the verdict's tone and a
 * dim time, written when `canColor` is true; the words carry every state without it. Every cell that is record text goes
 * through `terminalSafe`, so a hostile record cannot write a control byte into the terminal (DVCLI-01, T-127-65).
 */
export const tailLine = (line: LogLine, time: string, canColor: boolean): string => {
  const label = line.verdictLabel;
  const verdict = styled(VERDICT_TONES[line.verdict], label, canColor) + " ".repeat(Math.max(0, VERDICT_WIDTH - label.length));
  return [
    styled("dim", time, canColor),
    verdict,
    cell(line.subject),
    cell(line.action),
    resourceCell(line),
    cell(line.policy),
    evaluationCell(line.evaluationId),
  ].join(SEPARATOR);
};

/**
 * What `tail` has to say on stderr, one case per line of UI-SPEC's state table that is not a refusal.
 *
 * A refusal is an `UpstreamRefusal`, whose sentence `Command.run` prints and whose code the teardown exits with.
 */
export type TailState = Data.TaggedEnum<{
  Connecting: { readonly label: string };
  ReadGranted: { readonly environment: string };
  Backlog: { readonly shown: number; readonly requested: number };
  Live: { readonly label: string };
  Disconnected: { readonly delay: Duration.Duration; readonly lastEventId: string | undefined };
  Reconnected: { readonly label: string };
  Drops: { readonly ledger: DropLedger };
  Stopped: {};
}>;

export const TailState = Data.taggedEnum<TailState>();

/** The tone each state is drawn in: progress is dim, and a state that is no answer is yellow (UI-SPEC Color). */
const STATE_TONES: Record<TailState["_tag"], Tone> = {
  Connecting: "dim",
  ReadGranted: "dim",
  Backlog: "dim",
  Live: "dim",
  Disconnected: "yellow",
  Reconnected: "dim",
  Drops: "yellow",
  Stopped: "dim",
};

const stateText: (state: TailState) => string = Match.type<TailState>().pipe(
  Match.tagsExhaustive({
    Connecting: ({ label }) => cliText.stateLines.connecting(label),
    ReadGranted: ({ environment }) =>
      cliText.stateLines.readGranted(environment === "" ? cliText.blankCell : terminalSafe(environment, TERMINAL_CELL_BOUND)),
    Backlog: ({ shown, requested }) => cliText.stateLines.backlogShown(shown, requested),
    Live: ({ label }) => cliText.stateLines.live(label),
    Disconnected: ({ delay, lastEventId }) =>
      cliText.stateLines.disconnected(
        delay,
        lastEventId === undefined ? undefined : terminalSafe(lastEventId, TERMINAL_CELL_BOUND),
      ),
    Reconnected: ({ label }) => cliText.stateLines.reconnected(label),
    Drops: ({ ledger }) => describeDrops(ledger),
    Stopped: () => cliText.stateLines.stopped,
  }),
);

/**
 * A state as its stderr line, in the dock's words (`cliText`, `describeDrops`) and its tone.
 *
 * What the server wrote (its environment, the id a resume sends back) is escaped and capped like a cell.
 */
export const stateLineOf = (state: TailState, canColor: boolean): string =>
  styled(STATE_TONES[state._tag], stateText(state), canColor);
