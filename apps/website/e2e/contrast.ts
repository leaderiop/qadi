import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/** A colour read from an element's computed property, or a CSS value (`var(--ink-void)`) resolved on the page. */
export type Source = readonly [selector: string, property: string] | { readonly css: string };

/** One pair to measure: a foreground read from an element's property, a background read the same way. */
export interface Pair {
  readonly name: string;
  readonly fg: Source;
  /** Absent: the nearest opaque background behind the foreground's own element. */
  readonly bg?: Source;
  /**
   * Backgrounds painted top to bottom, composited into one colour in sRGB-encoded space; the last should be opaque.
   * It stands in for `bg` where a translucent surface (a tint on a translucent panel) is what the reader sees.
   */
  readonly layers?: ReadonlyArray<Source>;
  readonly min: 3 | 4.5;
}

/**
 * Resolves each pair's colours to sRGB through a 1x1 canvas in the page, then computes the WCAG 2.1 contrast ratio
 * on linear channels: `(Y_light + 0.05) / (Y_dark + 0.05)` with `Y = 0.2126 R + 0.7152 G + 0.0722 B`. The canvas rounds
 * each channel to 8 bits, so a ratio can differ from the unrounded figure by about 0.01.
 */
export const measure = (page: Page, pairs: ReadonlyArray<Pair>) =>
  page.evaluate((items) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) throw new Error("no 2d context");
    const rgba = (css: string): [number, number, number, number] => {
      context.clearRect(0, 0, 1, 1);
      // An assignment the canvas cannot parse is ignored and leaves the previous style, so parse `css` after two different
      // sentinels: the two reads agree only when `css` took, and a colour that did not parse would otherwise be rated as black.
      context.fillStyle = "#000000";
      context.fillStyle = css;
      const afterBlack = context.fillStyle;
      context.fillStyle = "#ffffff";
      context.fillStyle = css;
      if (context.fillStyle !== afterBlack) throw new Error(`the canvas cannot parse the colour "${css}"`);
      context.fillRect(0, 0, 1, 1);
      const data = context.getImageData(0, 0, 1, 1).data;
      return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, data[3] ?? 0];
    };
    const luminance = ([r, g, b]: [number, number, number, number]) => {
      const linear = (value: number) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    };
    // A selector may end in a pseudo-element (`#plain-editor:checked::before`), read through `getComputedStyle`'s second argument.
    const read = (source: Source) => {
      if ("css" in source) {
        const probe = document.createElement("span");
        probe.style.color = source.css;
        // A value the style engine rejects leaves the property empty and the span inherits `body`'s colour, which would be rated instead.
        if (probe.style.color === "") throw new Error(`the page cannot parse the colour "${source.css}"`);
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      }
      const [selector, property] = source;
      const [base = "", pseudo] = selector.split("::");
      const element = document.querySelector(base);
      if (element === null) throw new Error(`no element ${selector}`);
      const value = getComputedStyle(element, pseudo === undefined ? null : `::${pseudo}`).getPropertyValue(property);
      if (value === "") throw new Error(`no ${property} on ${selector}`);
      return value;
    };
    const behind = (selector: string) => {
      for (let node = document.querySelector(selector.split("::")[0] ?? ""); node !== null; node = node.parentElement) {
        const color = rgba(getComputedStyle(node).backgroundColor);
        if (color[3] === 255) return color;
      }
      throw new Error(`no opaque background behind ${selector}`);
    };
    const over = (
      top: [number, number, number, number],
      under: [number, number, number, number],
    ): [number, number, number, number] => {
      const alpha = top[3] / 255;
      return [
        top[0] * alpha + under[0] * (1 - alpha),
        top[1] * alpha + under[1] * (1 - alpha),
        top[2] * alpha + under[2] * (1 - alpha),
        255,
      ];
    };
    const stack = (sources: ReadonlyArray<Source>) => {
      const painted = sources.map((source) => rgba(read(source)));
      const bottom = painted[painted.length - 1];
      if (bottom === undefined || bottom[3] !== 255) throw new Error("the last layer of a pair must be opaque");
      return painted.slice(0, -1).reduceRight((under, top) => over(top, under), bottom);
    };
    return items.map((item) => {
      const painted = rgba(read(item.fg));
      const background =
        item.layers !== undefined
          ? stack(item.layers)
          : item.bg === undefined
            ? behind("css" in item.fg ? "" : item.fg[0])
            : rgba(read(item.bg));
      // A translucent foreground (an alpha border) is seen over its background, so it is composited before it is rated.
      const foreground = over(painted, background);
      const a = luminance(foreground);
      const b = luminance(background);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return { name: item.name, min: item.min, ratio: Math.round(ratio * 100) / 100 };
    });
  }, pairs);

/** Logs every measured ratio and fails on any below its minimum, so a run records its figures. */
export const expectClears = (state: string, rows: ReadonlyArray<{ name: string; min: number; ratio: number }>) => {
  for (const row of rows) console.log(`contrast ${state} | ${row.name} | ${row.ratio} (needs ${row.min})`);
  expect(rows.filter((row) => row.ratio < row.min)).toEqual([]);
};
