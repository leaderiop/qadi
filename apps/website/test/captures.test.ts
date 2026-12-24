/**
 * The devtools capture images: each has its row in `captures.json`, its row's size, and the dock's dark surface at its
 * corners, so a crop shows no edge on the page's frame.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

const folder = fileURLToPath(new URL("../src/assets/devtools/", import.meta.url));
const manifest: { captures: ReadonlyArray<{ name: string; commit?: string; date?: string }> } = JSON.parse(readFileSync(`${folder}captures.json`, "utf8"));

/** The dock's dark surface, `DARK.surface` in `packages/devtools-ui/src/styles/Tokens.ts`. */
const SURFACE = [0x14, 0x16, 0x1a];

const images = readdirSync(folder).filter((file) => file.endsWith(".png"));

describe("the capture images", () => {
  it("are there", () => {
    expect(images.length).toBeGreaterThan(0);
  });

  it("are a wide and a narrow file for every row, and no other", () => {
    const wanted = manifest.captures.flatMap((row) => [`${row.name}-narrow.png`, `${row.name}-wide.png`]);
    expect([...images].sort()).toEqual(wanted.sort());
  });

  it("were taken at one commit on one date", () => {
    for (const key of ["commit", "date"] as const) {
      const [first, ...others] = new Set(manifest.captures.map((row) => row[key]));
      expect(first, key).toBeTruthy();
      expect(others, key).toEqual([]);
    }
  });

  it.each(images)("%s has its row, its size and the dock's ground at its corners", async (file) => {
    const [, name, variant] = /^(.+)-(wide|narrow)\.png$/.exec(file) ?? [];
    expect(manifest.captures.map((row) => row.name)).toContain(name);

    const { data, info } = await sharp(`${folder}${file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // Two file pixels per CSS pixel: the panel's content plus 8px each side wide and 4px narrow. The Log pair's crop is
    // its grid's own box, wider in a narrow panel because the dock hides the pair column below that. `dock-log` is as
    // wide as the dock's tab strip, which reaches 8px past the grid on each side.
    const log = name === "pair-differs" || name === "dock-log";
    expect(info.width).toBe(variant === "wide" ? 1398 : name === "dock-log" ? 782 : log ? 750 : 694);
    if (variant === "narrow") expect(info.height).toBeLessThanOrEqual(1400);
    // The Log's grid draws its border at its own edge.
    if (log) return;
    const corner = (x: number, y: number) => Array.from(data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3));
    for (const [x, y] of [[0, 0], [info.width - 1, 0], [0, info.height - 1], [info.width - 1, info.height - 1]] as const) {
      expect(corner(x, y), `corner ${x},${y}`).toEqual(SURFACE);
    }
  });
});
