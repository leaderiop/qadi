import { describe, expect, it } from "@effect/vitest";
import { TERMINAL_CELL_BOUND } from "../src/Bounds.ts";
import { terminalSafe } from "../src/TerminalText.ts";
import { untrusted } from "../src/mcp/Untrusted.ts";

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
