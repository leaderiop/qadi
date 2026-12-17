/**
 * Every character a terminal or an agent could read as something other than text: controls (`Cc`), format
 * characters (`Cf`, which holds the bidi controls U+202A to U+202E and U+2066 to U+2069) and the line and paragraph
 * separators (`Zl`, `Zp`).
 *
 * U+2028 and U+2029 are beyond the list the requirement names (DVCLI-01) because they end a line in some terminals and in an agent's text; the
 * set only grows.
 */
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** One escape, `\u{hex}` with lower-case hex, or one code point: the units {@link capCodePoints} cuts between. */
const UNITS = /\\u\{[0-9a-f]+\}|[\s\S]/gu;

/**
 * The text with every control, format and separator character replaced by a visible `\u{hex}` escape.
 *
 * Nothing is stripped silently, so a hostile record shows what it carried. Both exits of the CLI, `terminalSafe`
 * and `untrusted`, escape through this one function, so they escape one way (DVCLI-01, DVMCP-02).
 */
export const escapeControls = (text: string): string =>
  text.replace(UNSAFE, (char) => `\\u{${Number(char.codePointAt(0)).toString(16)}}`);

/**
 * The text cut to at most `cap` code points, and whether anything was cut.
 *
 * A cut never splits a surrogate pair, because it counts code points, nor a `\u{…}` escape: an escape that would
 * straddle the cut is dropped whole, so the cut moves to its start.
 */
export const capCodePoints = (text: string, cap: number): { readonly text: string; readonly truncated: boolean } => {
  let kept = "";
  let used = 0;
  for (const unit of text.match(UNITS) ?? []) {
    // An escape is at least five ASCII characters and counts as its length; a code point, a pair included, counts as one.
    const size = unit.length > 2 ? unit.length : 1;
    if (used + size > cap) return { text: kept, truncated: true };
    kept += unit;
    used += size;
  }
  return { text: kept, truncated: false };
};
