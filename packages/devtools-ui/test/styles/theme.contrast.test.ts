/**
 * The island's colour pairs, in both themes, measured against WCAG 2.2 AA.
 *
 * Every ratio is computed from `DARK` and `LIGHT` through `contrast.ts`, so a token change
 * fails here on the recorded two-decimal value as well as on the threshold: a palette change
 * has to restate the measurement in the same change. Body text needs 4.5:1; a focus ring or a
 * control boundary needs 3:1 (non-text contrast). A tint is composited over its surface first.
 * The six CT rows moved here from `@qadi/devtools` with the theme, value for value.
 */
import { assert, describe, it } from "@effect/vitest";
import { DARK, LIGHT } from "../../src/styles/Tokens.ts";
import type { TokenName, TokenSet } from "../../src/styles/Tokens.ts";
import { contrast, over } from "./contrast.ts";

/** One pair: its recorded ratio at two decimals, and the least it may read. */
const pin = (name: string, ratio: number, recorded: string, least: number): void => {
  assert.strictEqual(ratio.toFixed(2), recorded, `${name} reads ${ratio.toFixed(2)}:1, recorded ${recorded}:1`);
  assert.isAtLeast(ratio, least, `${name} reads ${ratio.toFixed(2)}:1, needs ${String(least)}:1`);
};

const tint = over(DARK["warn-tint"], DARK.surface);

describe("the dock's dark colour pairs", () => {
  it("CT1 body and Restart text on the notice tint", () => {
    pin("text on the tint", contrast(DARK.text, tint), "12.10", 4.5);
  });

  it("CT2 the amber lead and the Restart border on the notice tint", () => {
    pin("warn on the tint", contrast(DARK.warn, tint), "6.57", 4.5);
  });

  it("CT3 the focus ring on the surface", () => {
    pin("accent on the surface", contrast(DARK.accent, DARK.surface), "6.78", 3);
  });

  it("CT4 the focus ring on a raised surface", () => {
    pin("accent on a raised surface", contrast(DARK.accent, DARK.raised), "6.18", 3);
  });

  it("CT5 the focus ring on the notice tint", () => {
    pin("accent on the tint", contrast(DARK.accent, tint), "5.56", 3);
  });

  it("CT6 the helper's own fixed points", () => {
    assert.strictEqual(contrast("#ffffff", "#000000").toFixed(2), "21.00");
    assert.strictEqual(contrast(DARK.accent, DARK.accent).toFixed(2), "1.00");
    assert.strictEqual(tint, "#2d2718");
    assert.throws(() => contrast("red", "#000000"), "not a dock colour: red");
  });
});

/** The surface a tinted background is composited over, or none for an opaque one. */
type Under = "surface" | "raised" | undefined;

interface Pair {
  readonly name: string;
  readonly ink: TokenName;
  readonly ground: TokenName;
  /** A tint sits over a surface; the contract lays every one over `surface`. */
  readonly over: Under;
  readonly dark: string;
  readonly light: string;
  readonly least: number;
  /** One of the CT rows already pins this pair's dark value. */
  readonly darkIsCt?: true;
}

/** Each pair of the UI contract's contrast table, in its order. */
const PAIRS: ReadonlyArray<Pair> = [
  { name: "text on surface", ink: "text", ground: "surface", over: undefined, dark: "14.76", light: "17.04", least: 4.5 },
  { name: "text on raised", ink: "text", ground: "raised", over: undefined, dark: "13.44", light: "15.70", least: 4.5 },
  { name: "muted on surface", ink: "muted", ground: "surface", over: undefined, dark: "5.87", light: "7.39", least: 4.5 },
  { name: "muted on raised", ink: "muted", ground: "raised", over: undefined, dark: "5.34", light: "6.81", least: 4.5 },
  { name: "text on warn-tint over surface", ink: "text", ground: "warn-tint", over: "surface", dark: "12.10", light: "14.28", least: 4.5, darkIsCt: true },
  { name: "muted on warn-tint", ink: "muted", ground: "warn-tint", over: "surface", dark: "4.81", light: "6.19", least: 4.5 },
  { name: "warn on warn-tint", ink: "warn", ground: "warn-tint", over: "surface", dark: "6.57", light: "5.46", least: 4.5, darkIsCt: true },
  { name: "warn on surface", ink: "warn", ground: "surface", over: undefined, dark: "8.02", light: "6.51", least: 4.5 },
  { name: "surface on warn, the sandbox banner's ink on its fill", ink: "surface", ground: "warn", over: undefined, dark: "8.02", light: "6.51", least: 4.5 },
  { name: "warn on raised", ink: "warn", ground: "raised", over: undefined, dark: "7.30", light: "6.00", least: 4.5 },
  { name: "allow on surface", ink: "allow", ground: "surface", over: undefined, dark: "7.13", light: "6.38", least: 4.5 },
  { name: "allow on allow-tint over surface", ink: "allow", ground: "allow-tint", over: "surface", dark: "5.53", light: "5.35", least: 4.5 },
  { name: "deny on surface", ink: "deny", ground: "surface", over: undefined, dark: "6.35", light: "6.15", least: 4.5 },
  { name: "deny on raised", ink: "deny", ground: "raised", over: undefined, dark: "5.78", light: "5.67", least: 4.5 },
  { name: "deny on warn-tint", ink: "deny", ground: "warn-tint", over: "surface", dark: "5.20", light: "5.16", least: 4.5 },
  { name: "on-deny-solid on deny-solid", ink: "on-deny-solid", ground: "deny-solid", over: undefined, dark: "8.34", light: "6.54", least: 4.5 },
  { name: "on-accent on accent", ink: "on-accent", ground: "accent", over: undefined, dark: "6.78", light: "6.52", least: 4.5 },
  { name: "text on select over surface", ink: "text", ground: "select", over: "surface", dark: "12.33", light: "14.25", least: 4.5 },
  { name: "muted on select over surface", ink: "muted", ground: "select", over: "surface", dark: "4.90", light: "6.18", least: 4.5 },
  { name: "allow on select", ink: "allow", ground: "select", over: "surface", dark: "5.95", light: "5.33", least: 4.5 },
  { name: "deny on select", ink: "deny", ground: "select", over: "surface", dark: "5.30", light: "5.14", least: 4.5 },
  { name: "warn on select", ink: "warn", ground: "select", over: "surface", dark: "6.70", light: "5.45", least: 4.5 },
  { name: "muted on continue over surface", ink: "muted", ground: "continue", over: "surface", dark: "5.43", light: "6.74", least: 4.5 },
  { name: "focus ring accent on surface", ink: "accent", ground: "surface", over: undefined, dark: "6.78", light: "6.14", least: 3, darkIsCt: true },
  { name: "focus ring accent on raised", ink: "accent", ground: "raised", over: undefined, dark: "6.18", light: "5.65", least: 3, darkIsCt: true },
  { name: "focus ring accent on warn-tint", ink: "accent", ground: "warn-tint", over: "surface", dark: "5.56", light: "5.14", least: 3, darkIsCt: true },
  { name: "border-strong on surface", ink: "border-strong", ground: "surface", over: undefined, dark: "3.80", light: "4.18", least: 3 },
  { name: "border-strong on raised", ink: "border-strong", ground: "raised", over: undefined, dark: "3.46", light: "3.85", least: 3 },
  { name: "border-strong on warn-tint", ink: "border-strong", ground: "warn-tint", over: "surface", dark: "3.11", light: "3.50", least: 3 },
];

const ratioIn = (set: TokenSet, pair: Pair): number => {
  const ground = pair.over === undefined ? set[pair.ground] : over(set[pair.ground], set[pair.over]);
  // An opaque ink; a tinted ink would have no single colour to measure.
  return contrast(set[pair.ink], ground);
};

describe("the dock's remaining dark colour pairs", () => {
  for (const pair of PAIRS.filter((p) => p.darkIsCt !== true)) {
    it(`dark: ${pair.name}`, () => {
      pin(pair.name, ratioIn(DARK, pair), pair.dark, pair.least);
    });
  }
});

describe("the dock's light colour pairs", () => {
  for (const pair of PAIRS) {
    it(`light: ${pair.name}`, () => {
      pin(pair.name, ratioIn(LIGHT, pair), pair.light, pair.least);
    });
  }
});

/**
 * The pairs phase 125's UI contract adds, kept apart from the table above, whose length is pinned: the Pins tab's
 * `ok` mark is `allow` ink on a pin card's `raised` fill, a pair that table did not hold.
 */
const PAIRS_125: ReadonlyArray<Pair> = [
  { name: "allow on raised", ink: "allow", ground: "raised", over: undefined, dark: "6.49", light: "5.88", least: 4.5 },
];

describe("the Pins tab's dark colour pairs", () => {
  for (const pair of PAIRS_125) {
    it(`dark: ${pair.name}`, () => {
      pin(pair.name, ratioIn(DARK, pair), pair.dark, pair.least);
    });
  }
});

describe("the Pins tab's light colour pairs", () => {
  for (const pair of PAIRS_125) {
    it(`light: ${pair.name}`, () => {
      pin(pair.name, ratioIn(LIGHT, pair), pair.light, pair.least);
    });
  }
});

/**
 * The shade a reached node gets (ADR-QD-247): `text` at 6% over `surface`, which is what `--qd-reached` computes in the
 * stylesheet. It is no token, so it is made here the same way: a browser's `color-mix` keeps its channels as fractions
 * until it paints, so the mix is not rounded to 8 bits before the ratio is read, which `over` would do.
 */
const channels = (hex: string): ReadonlyArray<number> => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

const linear = (value: number): number => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminanceOf = ([r = 0, g = 0, b = 0]: ReadonlyArray<number>): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

const reachedRatio = (set: TokenSet, ink: TokenName): number => {
  const text = channels(set.text);
  const surface = channels(set.surface);
  const reached = text.map((value, at) => value * 0.06 + (surface[at] ?? 0) * 0.94);
  const [a, b] = [luminanceOf(channels(set[ink])), luminanceOf(reached)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

/** The recorded values are this file's own measure: the UI contract's table reads 15.10 for the light `text` row, which is 15.106 before rounding to 15.11. */
const REACHED_PAIRS: ReadonlyArray<{ readonly name: string; readonly ink: TokenName; readonly dark: string; readonly light: string }> = [
  { name: "text on reached", ink: "text", dark: "12.89", light: "15.11" },
  { name: "muted on reached", ink: "muted", dark: "5.12", light: "6.55" },
];

describe("the coverage shade's colour pairs", () => {
  for (const pair of REACHED_PAIRS) {
    it(`dark: ${pair.name}`, () => {
      pin(pair.name, reachedRatio(DARK, pair.ink), pair.dark, 4.5);
    });
    it(`light: ${pair.name}`, () => {
      pin(pair.name, reachedRatio(LIGHT, pair.ink), pair.light, 4.5);
    });
  }
});

describe("the contract's table", () => {
  it("lists twenty-nine pairs, and the CT rows pin the five dark pairs the table shares with them", () => {
    assert.strictEqual(PAIRS.length, 29);
    assert.strictEqual(PAIRS.filter((p) => p.darkIsCt === true).length, 5);
  });
});
