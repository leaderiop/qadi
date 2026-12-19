import { describe, expect, it } from "@effect/vitest";
import { GapCount } from "@qadi/core";
import type { LogLine } from "@qadi/devtools";
import * as Duration from "effect/Duration";
import { TERMINAL_CELL_BOUND } from "../src/Bounds.ts";
import { clockText, stateLineOf, tailLine, TailState } from "../src/TailLine.ts";
import { styled } from "../src/TerminalText.ts";

const ESC = "\u001b";

const lineOf = (overrides: Partial<LogLine> = {}): LogLine => ({
  key: "k",
  at: 0,
  environment: "Server",
  subject: "alice",
  action: "docs.delete",
  resource: "doc-1",
  erased: undefined,
  verdict: "Deny",
  verdictLabel: "DENY",
  duration: "0",
  evaluationId: "ev_7c1d2e9a40f84b1c",
  traceId: "",
  spanId: "",
  policy: "doc-policy#3f2a",
  erasedDetail: undefined,
  ids: "",
  ...overrides,
});

const TIME = "10:02:14.311";

describe("clockText", () => {
  it("pads every part and prints milliseconds to three digits", () => {
    expect(clockText({ hour: 1, minute: 2, second: 3, millisecond: 4 })).toBe("01:02:03.004");
  });

  it("is the blank cell, padded to the field, for a record with no time", () => {
    expect(clockText(undefined)).toBe("-           ");
    expect(clockText(undefined)).toHaveLength(12);
  });
});

describe("tailLine", () => {
  it("lays the example line out byte for byte, with two spaces between fields", () => {
    expect(tailLine(lineOf(), TIME, false)).toBe(
      "10:02:14.311  DENY         alice  docs.delete  doc-1  doc-policy#3f2a  ev_7c1d2e9a40f84b1c",
    );
  });

  it("prints a blank cell as - so the fields keep their positions", () => {
    expect(tailLine(lineOf({ subject: "", resource: "", policy: "" }), TIME, false)).toBe(
      "10:02:14.311  DENY         -  docs.delete  -  -  ev_7c1d2e9a40f84b1c",
    );
  });

  it("shifts only its own row for a NO DECISION verdict, because the verdict is padded to 11", () => {
    const decided = tailLine(lineOf({ verdict: "Allow", verdictLabel: "ALLOW" }), TIME, false);
    const orphan = tailLine(lineOf({ verdict: "Unknown", verdictLabel: "NO DECISION" }), TIME, false);
    expect(orphan.indexOf("alice")).toBe(decided.indexOf("alice"));
    expect(orphan.slice(0, 12 + 2 + 11)).toBe("10:02:14.311  NO DECISION");
  });

  it("holds a subject of exactly the cap whole and cuts one more to the cap with an ellipsis", () => {
    const whole = "s".repeat(TERMINAL_CELL_BOUND);
    expect(tailLine(lineOf({ subject: whole }), TIME, false)).toContain(`  ${whole}  `);
    const cut = tailLine(lineOf({ subject: `${whole}s` }), TIME, false);
    expect(cut).toContain(`  ${"s".repeat(TERMINAL_CELL_BOUND - 1)}…  `);
  });

  it("escapes record text and never prints a control byte, a bidi override or a newline", () => {
    const text = tailLine(lineOf({ subject: "a\u001b[2Jb\nc‮evil" }), TIME, true);
    // The only escape bytes of a coloured line are the CLI's own colour spans.
    expect(text.replace(new RegExp(`${ESC}\\[[0-9;]*m`, "g"), "")).not.toMatch(/[\p{Cc}\p{Cf}]/u);
    expect(text).toContain("a\\u{1b}[2Jb\\u{a}c\\u{202e}evil");
  });

  it("keeps the resource's erased mark when a long resource is capped, within the cell cap", () => {
    const resource = tailLine(lineOf({ resource: "r".repeat(200), erased: "input" }), TIME, false).split(/ {2,}/)[4] ?? "";
    expect(resource.endsWith(" (erased)")).toBe(true);
    expect([...resource].length).toBeLessThanOrEqual(TERMINAL_CELL_BOUND);
  });

  it("marks a short erased resource and a blank one", () => {
    expect(tailLine(lineOf({ resource: "doc-1", erased: "input" }), TIME, false)).toContain("  doc-1 (erased)  ");
    expect(tailLine(lineOf({ resource: "", erased: "input" }), TIME, false)).toContain("  - (erased)  ");
  });

  it("prints a well-formed evaluation id whole, even past the cell cap", () => {
    const id = `ev_${"a".repeat(124)}`;
    expect(id.length).toBeGreaterThan(TERMINAL_CELL_BOUND);
    expect(tailLine(lineOf({ evaluationId: id }), TIME, false).endsWith(`  ${id}`)).toBe(true);
  });

  it("escapes and caps an evaluation id that is not an id's format", () => {
    const text = tailLine(lineOf({ evaluationId: `${ESC}[31m${"x".repeat(100)}` }), TIME, false);
    expect(text).not.toContain(ESC);
    expect(text.endsWith("…")).toBe(true);
  });

  it("prints a blank evaluation id as -", () => {
    expect(tailLine(lineOf({ evaluationId: "" }), TIME, false).endsWith("  -")).toBe(true);
  });

  describe("colour", () => {
    it.each([
      { verdict: "Allow", label: "ALLOW", code: "32" },
      { verdict: "Deny", label: "DENY", code: "1;31" },
      { verdict: "Error", label: "ERROR", code: "33" },
      { verdict: "Unknown", label: "NO DECISION", code: "2" },
    ] as const)("draws a $verdict row's label in SGR $code and the time dim, each span ending in a reset", ({ verdict, label, code }) => {
      const text = tailLine(lineOf({ verdict, verdictLabel: label }), TIME, true);
      expect(text.startsWith(`${ESC}[2m${TIME}${ESC}[0m  ${ESC}[${code}m${label}${ESC}[0m`)).toBe(true);
      expect(text.split(ESC).length - 1).toBe(4);
    });

    it("pads the verdict outside its colour span, so a reset never follows padding", () => {
      expect(tailLine(lineOf({ verdict: "Deny", verdictLabel: "DENY" }), TIME, true)).toContain(`${ESC}[1;31mDENY${ESC}[0m${" ".repeat(7)}  alice`);
    });

    it("writes no escape byte at all with colour off", () => {
      for (const verdict of ["Allow", "Deny", "Error", "Unknown"] as const) {
        expect(tailLine(lineOf({ verdict, verdictLabel: verdict.toUpperCase() }), TIME, false)).not.toContain(ESC);
      }
    });
  });
});

describe("stateLineOf", () => {
  const delay = Duration.millis(500);

  it("words each state in the dock's words", () => {
    expect(stateLineOf(TailState.Connecting({ label: "https://u.test" }), false)).toBe("connecting to https://u.test");
    expect(stateLineOf(TailState.ReadGranted({ environment: "Server" }), false)).toBe("read: granted · environment Server");
    expect(stateLineOf(TailState.Backlog({ shown: 3, requested: 5 }), false)).toBe(
      "3 of 5 requested records were held; live records follow.",
    );
    expect(stateLineOf(TailState.Live({ label: "https://u.test" }), false)).toBe("live: following https://u.test");
    expect(stateLineOf(TailState.Disconnected({ delay, lastEventId: "ev_1" }), false)).toBe(
      "disconnected: retrying in 500 ms, from record ev_1",
    );
    expect(stateLineOf(TailState.Disconnected({ delay, lastEventId: undefined }), false)).toBe(
      "disconnected: retrying in 500 ms",
    );
    expect(stateLineOf(TailState.Reconnected({ label: "https://u.test" }), false)).toBe("reconnected: following https://u.test");
    expect(stateLineOf(TailState.Stopped(), false)).toBe("stopped");
  });

  it("states an unknown gap as unknown and never as zero", () => {
    const text = stateLineOf(
      TailState.Drops({
        ledger: {
          serverQueue: GapCount.Exact({ count: 12 }),
          disconnectGap: GapCount.Unknown(),
          clientRing: GapCount.Exact({ count: 0 }),
          backgrounded: GapCount.Exact({ count: 0 }),
        },
      }),
      false,
    );
    expect(text).toBe("at least 12 records lost, and a gap of unknown size (server queue 12, disconnect gap unknown)");
    expect(text).not.toContain("0 dropped");
  });

  it("escapes what the server wrote: its environment and the id a resume sends", () => {
    const hostile = `${ESC}]0;pwned\u0007`;
    expect(stateLineOf(TailState.ReadGranted({ environment: hostile }), false)).not.toContain(ESC);
    expect(stateLineOf(TailState.Disconnected({ delay, lastEventId: hostile }), false)).not.toContain(ESC);
    expect(stateLineOf(TailState.ReadGranted({ environment: "" }), false)).toBe("read: granted · environment -");
  });

  it.each([
    [TailState.Connecting({ label: "x" }), "2"],
    [TailState.Disconnected({ delay, lastEventId: undefined }), "33"],
    [TailState.Stopped(), "2"],
  ])("draws progress dim and a state that is no answer yellow", (state, code) => {
    const text = stateLineOf(state, true);
    expect(text.startsWith(`${ESC}[${code}m`)).toBe(true);
    expect(text.endsWith(`${ESC}[0m`)).toBe(true);
  });

  it("writes no escape byte with colour off", () => {
    expect(stateLineOf(TailState.Disconnected({ delay, lastEventId: "ev_1" }), false)).not.toContain(ESC);
  });
});

describe("styled", () => {
  it.each([
    ["green", "32"],
    ["boldRed", "1;31"],
    ["yellow", "33"],
    ["dim", "2"],
  ] as const)("wraps %s in SGR %s and ends in a reset", (tone, code) => {
    expect(styled(tone, "text", true)).toBe(`${ESC}[${code}mtext${ESC}[0m`);
  });

  it("is the text itself without colour", () => {
    expect(styled("green", "text", false)).toBe("text");
  });
});
