import { describe, expect, it } from "@effect/vitest";
import { capCodePoints, escapeControls } from "../src/Escape.ts";
import { terminalSafe } from "../src/TerminalText.ts";

/** A string `encodeURIComponent` accepts: it throws on a lone surrogate, so a split pair shows. */
const wellFormed = (text: string): boolean => {
  try {
    encodeURIComponent(text);
    return true;
  } catch {
    return false;
  }
};

describe("escapeControls", () => {
  it.each([
    ["NUL", "\u0000", "\\u{0}"],
    ["ESC", "\u001b", "\\u{1b}"],
    ["DEL", "\u007f", "\\u{7f}"],
    ["C1 next line", "\u0085", "\\u{85}"],
    ["bidi embedding start", "‪", "\\u{202a}"],
    ["bidi override end", "‮", "\\u{202e}"],
    ["bidi isolate start", "⁦", "\\u{2066}"],
    ["bidi isolate end", "⁩", "\\u{2069}"],
    ["zero-width space (Cf)", "​", "\\u{200b}"],
    ["tag character (Cf above the BMP)", "\u{e0041}", "\\u{e0041}"],
    ["line separator", " ", "\\u{2028}"],
    ["paragraph separator", " ", "\\u{2029}"],
  ])("writes %s as a visible escape", (_name, char, escape) => {
    expect(escapeControls(`a${char}b`)).toBe(`a${escape}b`);
  });

  it("leaves letters, accents, scripts, a combining mark, an emoji and the space family alone", () => {
    const text = "é 日本 é 😀 \t".replace("\t", "");
    expect(escapeControls(text)).toBe(text);
  });

  it("escapes a tab and a line feed, which are C0 controls", () => {
    expect(escapeControls("a\tb\nc")).toBe("a\\u{9}b\\u{a}c");
  });

  it("answers the empty string for the empty string", () => {
    expect(escapeControls("")).toBe("");
  });
});

describe("capCodePoints", () => {
  it("keeps a text exactly at its cap and reports it whole", () => {
    expect(capCodePoints("a".repeat(64), 64)).toEqual({ text: "a".repeat(64), truncated: false });
  });

  it("cuts a text one code point over its cap", () => {
    expect(capCodePoints("a".repeat(65), 64)).toEqual({ text: "a".repeat(64), truncated: true });
  });

  it("keeps an emoji whole when it is the last code point within the cap", () => {
    const result = capCodePoints(`${"a".repeat(63)}😀b`, 64);
    expect(result).toEqual({ text: `${"a".repeat(63)}😀`, truncated: true });
    expect(wellFormed(result.text)).toBe(true);
  });

  it("drops an emoji whole when it falls past the cap", () => {
    const result = capCodePoints(`${"a".repeat(64)}😀`, 64);
    expect(result).toEqual({ text: "a".repeat(64), truncated: true });
    expect(wellFormed(result.text)).toBe(true);
  });

  it("keeps an escape that ends exactly at the cap", () => {
    const escaped = escapeControls(`${"a".repeat(58)}\u001bz`);
    expect(capCodePoints(escaped, 64)).toEqual({ text: `${"a".repeat(58)}\\u{1b}`, truncated: true });
  });

  it("moves a cut that falls inside an escape to the escape's start", () => {
    const escaped = escapeControls(`${"a".repeat(59)}\u001bz`);
    expect(capCodePoints(escaped, 64)).toEqual({ text: "a".repeat(59), truncated: true });
  });

  it("drops the escape whole in a cell", () => {
    const cell = terminalSafe(`${"a".repeat(58)}\u001bz`, 64);
    expect(cell).toBe(`${"a".repeat(58)}…`);
  });
});

describe("terminalSafe", () => {
  it("returns a text of exactly the cap whole and cuts one more to exactly the cap, ending in an ellipsis", () => {
    expect(terminalSafe("a".repeat(64), 64)).toBe("a".repeat(64));
    const cell = terminalSafe("a".repeat(65), 64);
    expect(cell).toBe(`${"a".repeat(63)}…`);
    expect(Array.from(cell).length).toBe(64);
  });

  it("keeps an emoji whole when it is the last code point before the ellipsis", () => {
    const cell = terminalSafe(`${"a".repeat(62)}😀bc`, 64);
    expect(cell).toBe(`${"a".repeat(62)}😀…`);
    expect(Array.from(cell).length).toBe(64);
    expect(wellFormed(cell)).toBe(true);
  });

  it("caps after escaping, so an escape counts as its own length", () => {
    expect(terminalSafe("\u001b".repeat(11), 64)).toBe(`${"\\u{1b}".repeat(10)}…`);
  });
});
