import { capCodePoints, escapeControls } from "./Escape.ts";

/**
 * A record-derived string made safe to print in human mode: every control, format and separator character escaped,
 * then at most `cap` code points, a capped cell ending in `…`.
 *
 * The bound is the most a reader sees, the `…` included: text that fits `cap` is returned whole, and any other is cut to
 * `cap - 1` code points of escaped text and then `…`. An escape that would straddle the cut is dropped whole. `cap` is
 * at least 1.
 *
 * Record text is written by whoever made a request, so an escape sequence in a subject id could rewrite the terminal,
 * hide lines or set the window title. This function and `untrusted` are the only two exits of record text from the CLI
 * (DVCLI-01, DVMCP-02), and both escape through `escapeControls`.
 */
export const terminalSafe = (text: string, cap: number): string => {
  const escaped = escapeControls(text);
  const whole = capCodePoints(escaped, cap);
  return whole.truncated ? `${capCodePoints(escaped, cap - 1).text}…` : whole.text;
};

/**
 * The tones a line is styled in: the six of UI-SPEC's Color and Typography tables, each by how it is drawn.
 *
 * `green` is an allow, `boldRed` the `DENY` verdict (the strongest mark), `red` a denied leaf of a tree, `yellow` an error,
 * an undetermined `!` node or a state that is no answer, `dim` metadata and a non-answer, and `bold` a section heading. A
 * failure is never red (INV-QD-006).
 */
export type Tone = "green" | "boldRed" | "red" | "yellow" | "dim" | "bold";

/**
 * The SGR parameters of each tone: the 16 base foregrounds and the two emphases the UI-SPEC names, so the user's theme
 * decides contrast. Indexed by the tone, so a new tone without a row is a compile error (AGENTS.md section 5a's third
 * form). Never a background, a 256-colour or truecolor code, or an OSC sequence.
 */
const SGR: Record<Tone, string> = {
  green: "32",
  boldRed: "1;31",
  red: "31",
  yellow: "33",
  dim: "2",
  bold: "1",
};

/**
 * The text in `tone`, ending in a reset, when the terminal can render colour and the text as it is otherwise.
 *
 * `canColor` is `TerminalCapabilities.canColor` read once per run, so one answer governs stdout and stderr and `NO_COLOR`
 * and `TERM=dumb` are honoured as effect's detection defines them. The text is never escaped here: a record's text goes
 * through {@link terminalSafe} first, and what this adds is the CLI's own bytes.
 */
export const styled = (tone: Tone, text: string, canColor: boolean): string =>
  canColor ? `\u001b[${SGR[tone]}m${text}\u001b[0m` : text;
