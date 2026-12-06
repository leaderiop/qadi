import { describe, expect, it } from "vitest";
import type { DisplayState } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { treatmentOf } from "../../src/state/VerdictTreatment.ts";
import { DARK, LIGHT, TOKEN_NAMES } from "../../src/styles/Tokens.ts";
import type { TokenSet } from "../../src/styles/Tokens.ts";
import { declarationsOf } from "../styles/cssRule.ts";

const TOKEN = /^var\(--qd-([a-z-]+)\)$/;

/** The colour a declared `var(--qd-name)` is in `set`, so two tokens that collide on one hex fail where two names alone would not. */
const resolved = (value: string | undefined, set: TokenSet): string => {
  const written = value === undefined ? undefined : TOKEN.exec(value)?.[1];
  const name = TOKEN_NAMES.find((one) => one === written);
  if (name === undefined) throw new Error(`not a token reference: ${String(value)}`);
  return set[name];
};

const ALL_STATES: ReadonlyArray<DisplayState> = [
  "Allow",
  "Deny",
  "Error",
  "Unknown",
  "Pending",
  "Rechecking",
  "NotReached",
  "Unrecognised",
];

describe("treatmentOf (DVISL-05, INV-QD-006)", () => {
  it("gives every displayable state a label and a tone", () => {
    for (const state of ALL_STATES) {
      const treatment = treatmentOf(state);
      expect(treatment.label.length, state).toBeGreaterThan(0);
      expect(treatment.tone.length, state).toBeGreaterThan(0);
    }
  });

  it("keeps today's words", () => {
    expect(ALL_STATES.map((state) => treatmentOf(state).label)).toEqual([
      "ALLOW",
      "DENY",
      "ERROR",
      "NO DECISION",
      "PENDING",
      "RECHECKING",
      "NOT REACHED",
      "UNRECOGNISED",
    ]);
  });

  it("NEVER SHOWS A DENIAL LIKE A FAILURE, in any channel: the word, the tone, and what the stylesheet draws for the tone", () => {
    const deny = treatmentOf("Deny");
    const error = treatmentOf("Error");
    const allow = treatmentOf("Allow");
    expect(deny.label).not.toBe(error.label);
    expect(deny.tone).not.toBe(error.tone);
    expect(new Set([allow.tone, deny.tone, error.tone]).size).toBe(3);

    const drawn = (tone: string): ReadonlyMap<string, string> => declarationsOf(ISLAND_CSS, `.qd-verdict--${tone}`);
    // A denial is solid and heavier, a failure is outlined, and an allow is a tint.
    for (const channel of ["color", "background", "border-color"] as const) {
      expect(drawn(deny.tone).get(channel), channel).toBeDefined();
      expect(drawn(deny.tone).get(channel), channel).not.toBe(drawn(error.tone).get(channel));
    }
    expect(drawn(deny.tone).get("font-weight")).toBe("600");
    expect(drawn(error.tone).get("font-weight")).toBeUndefined();
    expect(drawn(error.tone).get("background")).toBe("transparent");
  });

  it("draws allow, deny and error in three different colours, in both themes, from the stylesheet's own token references", () => {
    // Text of the rules and the theme's token values, not the cascade: a computed value in a browser is plan 28's Chromium check.
    for (const [theme, set] of [["dark", DARK], ["light", LIGHT]] as const) {
      const colours = (selector: (tone: string) => string, property: string) =>
        ["allow", "deny", "error"].map((tone) => resolved(declarationsOf(ISLAND_CSS, selector(tone)).get(property), set));
      for (const [what, selector, property] of [
        ["verdict tag text", (tone: string) => `.qd-verdict--${tone}`, "color"],
        ["verdict ink", (tone: string) => `.qd-ink--${tone}`, "color"],
      ] as const) {
        expect(new Set(colours(selector, property)).size, `${theme} ${what}`).toBe(3);
      }
    }
  });

  it("shows Pending and Rechecking alike but for their word, and every state that is not an answer as muted", () => {
    expect(treatmentOf("Pending").tone).toBe(treatmentOf("Rechecking").tone);
    expect(treatmentOf("Pending").label).not.toBe(treatmentOf("Rechecking").label);
    for (const state of ["Unknown", "Pending", "Rechecking", "NotReached", "Unrecognised"] as const) {
      expect(treatmentOf(state).tone, state).toBe("none");
    }
  });
});
