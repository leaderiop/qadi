import { capCodePoints, escapeControls } from "./Escape.ts";

/**
 * A record-derived string made safe to print in human mode: every control, format and separator character escaped,
 * then at most `cap` code points, a capped cell ending in `…`.
 *
 * Record text is written by whoever made a request, so an escape sequence in a subject id could rewrite the terminal,
 * hide lines or set the window title. This function and `untrusted` are the only two exits of record text from the CLI
 * (DVCLI-01, DVMCP-02), and both escape through `escapeControls`.
 */
export const terminalSafe = (text: string, cap: number): string => {
  const capped = capCodePoints(escapeControls(text), cap);
  return capped.truncated ? `${capped.text}…` : capped.text;
};
