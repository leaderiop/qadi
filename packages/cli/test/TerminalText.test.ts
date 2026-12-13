import { describe, expect, it } from "@effect/vitest";
import { TERMINAL_CELL_BOUND } from "../src/Bounds.ts";
import { styled, terminalSafe } from "../src/TerminalText.ts";
import { untrusted } from "../src/mcp/Untrusted.ts";
import { HOSTILE_STRINGS } from "./support/HostileCorpus.ts";

describe("one hostile subject id, end to end", () => {
  const hostile = "\x1b]0;pwned\x07alice";

  it("prints an OSC title sequence as escapes in a terminal cell", () => {
    expect(terminalSafe(hostile, TERMINAL_CELL_BOUND)).toBe("\\u{1b}]0;pwned\\u{7}alice");
  });

  it("carries it as fenced, escaped text in an Untrusted field", () => {
    expect(untrusted(hostile, "id")).toEqual({
      _tag: "Untrusted",
      text: "⟦untrusted⟧\\u{1b}]0;pwned\\u{7}alice⟦/untrusted⟧",
      truncated: false,
      length: 15,
    });
  });
});

describe("the hostile corpus through terminalSafe", () => {
  it.each(HOSTILE_STRINGS)("prints $name with no control character and within the cell cap", ({ text }) => {
    const cell = terminalSafe(text, TERMINAL_CELL_BOUND);
    expect(cell).not.toMatch(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u);
    expect(cell).not.toContain("\u001b");
    expect(Array.from(cell).length).toBeLessThanOrEqual(TERMINAL_CELL_BOUND);
  });
});

describe("styled", () => {
  it("draws each tone in the UI-SPEC's SGR, ending in a reset, and nothing with colour off", () => {
    const tones = [
      ["green", "32"],
      ["boldRed", "1;31"],
      ["red", "31"],
      ["yellow", "33"],
      ["dim", "2"],
      ["bold", "1"],
    ] as const;
    for (const [tone, sgr] of tones) {
      expect(styled(tone, "x", true)).toBe(`\u001b[${sgr}mx\u001b[0m`);
      expect(styled(tone, "x", false)).toBe("x");
    }
  });
});
