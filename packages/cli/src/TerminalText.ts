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
