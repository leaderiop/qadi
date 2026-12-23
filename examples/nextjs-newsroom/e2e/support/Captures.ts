/**
 * The devtools captures: the one manifest the walk, the site's figure and the website's gate read, and the one way a
 * shot is checked and taken.
 *
 * A shot is checked on every run, at both panel widths: each of its row's words is in the crop, nothing in the crop is
 * focused or hovered, and its text holds no path, address, phone number or full id. Images and the row's commit and
 * date are written only under `QADI_CAPTURES=write`.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";
import type { Browser, Locator, Page } from "@playwright/test";
import * as Schema from "effect/Schema";
import { dock } from "../dock.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const folder = fileURLToPath(new URL("../../../../apps/website/src/assets/devtools/", import.meta.url));
const manifestPath = `${folder}captures.json`;

const Word = Schema.Struct({ text: Schema.String, source: Schema.String, fixed: Schema.optionalKey(Schema.String) });

const Row = Schema.Struct({
  name: Schema.String,
  story: Schema.String,
  pages: Schema.Array(Schema.String),
  fault: Schema.Boolean,
  alt: Schema.String,
  words: Schema.NonEmptyArray(Word),
  panel: Schema.Struct({ wide: Schema.Number, narrow: Schema.Number }),
  command: Schema.String,
  commit: Schema.optionalKey(Schema.String),
  date: Schema.optionalKey(Schema.String),
});

export type CaptureRow = typeof Row.Type;

const decodeManifest = Schema.decodeUnknownSync(
  Schema.fromJsonString(Schema.Struct({ captures: Schema.Array(Row) })),
  { onExcessProperty: "error" },
);

export const readRows = (): ReadonlyArray<CaptureRow> => decodeManifest(readFileSync(manifestPath, "utf8")).captures;

/** Whether this run writes images; a plain run changes no file. */
export const writing = process.env["QADI_CAPTURES"] === "write";

export interface Stamp {
  readonly commit: string;
  readonly date: string;
}

const git = (...args: ReadonlyArray<string>): string => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

/**
 * The commit and date every row of a write run gets, read once. Refused while anything the images show is uncommitted,
 * so the commit in a row is the code the image shows.
 */
export const readStamp = (): Stamp => {
  const dirty = git("status", "--porcelain", "--", "packages", "examples", "apps/website/src/assets/devtools");
  if (dirty !== "") throw new Error(`a capture run needs a clean tree; uncommitted:\n${dirty}`);
  return { commit: git("rev-parse", "HEAD"), date: new Date().toISOString().slice(0, 10) };
};

const stampRow = (name: string, stamp: Stamp): void => {
  const captures = readRows().map((row) => (row.name === name ? { ...row, ...stamp } : row));
  writeFileSync(manifestPath, `${JSON.stringify({ captures }, null, 2)}\n`);
};

/** Taller than any crop: the narrow Simulator draws its result far below its form. */
const HEIGHT = 3000;

/**
 * A page at one panel width: dock on the right, dark, tall enough that nothing in a crop scrolls, two device pixels per
 * CSS pixel. The preferences are the dock's own stored key, set before the page loads.
 */
export const openSized = async (browser: Browser, baseURL: string, size: number) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: size + 900, height: HEIGHT },
    deviceScaleFactor: 2,
    colorScheme: "dark",
  });
  await context.addInitScript((stored) => {
    localStorage.setItem("qadi:devtools-ui:preferences", stored);
  }, JSON.stringify({ v: 1, placement: "right", size, theme: "dark" }));
  const page = await context.newPage();
  const errors: Array<string> = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page, errors };
};

export type Variant = "wide" | "narrow";

export interface Region {
  /** The tab's root: the crop is its content, with 8px each side wide and 4px narrow. */
  readonly frame: Locator;
  /** The crop starts 8px above `first` and ends 8px below `last` (see `grid`), never reaching into a neighbouring element. */
  readonly first: Locator;
  readonly last: Locator;
  /** The Log's crop: 8px each side of the grid wide and none narrow, and it ends at the last row's own bottom edge. */
  readonly grid?: boolean;
  /** No space at the sides: `frame` spans all the crop shows, as the dock's tab strip does. */
  readonly flush?: boolean;
}

interface Clip {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error(`no box for ${String(locator)}`);
  return box;
};

/** The edge of the nearest element before (its bottom) or after (its top) `locator`, however deep it sits. */
const neighbourEdge = (locator: Locator, side: "previousElementSibling" | "nextElementSibling") =>
  locator.evaluate((element, direction) => {
    let node: Element | null = element;
    while (node !== null && node[direction] === null) node = node.parentElement;
    const rect = node?.[direction]?.getBoundingClientRect();
    if (rect === undefined || rect.height === 0) return undefined;
    return direction === "previousElementSibling" ? rect.bottom : rect.top;
  }, side);

const clipOf = async (variant: Variant, { frame, first, last, grid = false, flush = false }: Region): Promise<Clip> => {
  const side = flush ? 0 : variant === "wide" ? 8 : grid ? 0 : 4;
  const across = await boxOf(frame);
  const top = await boxOf(first);
  const bottom = await boxOf(last);
  const above = await neighbourEdge(first, "previousElementSibling");
  const below = await neighbourEdge(last, "nextElementSibling");
  // A neighbour drawn elsewhere (a screen reader's line at the top of the root) is not one.
  const y = Math.max(Math.floor(top.y) - 8, above === undefined || above > top.y ? 0 : Math.ceil(above));
  const floor = bottom.y + bottom.height;
  const end = Math.min(Math.ceil(floor) + (grid ? 0 : 8), below === undefined || below < floor ? Infinity : Math.floor(below));
  return { x: across.x - side, y, width: across.width + 2 * side, height: end - y };
};

/** What the dock shows inside `clip`: its text, less what an ellipsis cuts off, and what is focused or hovered. */
const readCrop = (page: Page, clip: Clip) =>
  dock(page).evaluate((element, area) => {
    const shadow = element.getRootNode();
    if (!(shadow instanceof ShadowRoot)) throw new Error("the dock is not inside a shadow root");
    const inside = (rect: DOMRect): boolean => {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      return rect.width > 0 && x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height;
    };
    const cutOff = (node: Element | null): boolean => {
      if (node === null) return false;
      const style = getComputedStyle(node);
      return (style.textOverflow === "ellipsis" && node.scrollWidth > node.clientWidth) || cutOff(node.parentElement);
    };
    const whole: Array<string> = [];
    const walker = document.createTreeWalker(shadow, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (parent === null || parent.closest(".qd-visually-hidden, style, option") !== null) continue;
      if (!parent.checkVisibility()) continue;
      range.selectNodeContents(node);
      if (!Array.from(range.getClientRects()).some(inside)) continue;
      if (!cutOff(parent)) whole.push(node.textContent ?? "");
    }
    for (const input of shadow.querySelectorAll("input, textarea")) {
      if ((input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) && inside(input.getBoundingClientRect())) {
        whole.push(input.value);
      }
    }
    const marked = Array.from(shadow.querySelectorAll(":focus-visible, [data-programmatic-focus], :hover"))
      .filter((found) => inside(found.getBoundingClientRect()))
      .map((found) => `${found.localName}.${found.className}`);
    return { text: whole.join(" ").replace(/\s+/g, " "), marked };
  }, clip);

/** What an image may never hold: a personal path, an address, a phone number, a full evaluation, trace or span id. */
const FORBIDDEN: ReadonlyArray<readonly [string, RegExp]> = [
  ["a path", /\/Users\/|\/home\/|[A-Z]:\\/],
  ["an email address", /[\w.+-]+@[\w-]+\.\w+/],
  ["a phone number", /\+\d{1,3}(?:[ -]\d{1,4}){2,}/],
  ["an evaluation id", /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i],
  ["a trace id", /[0-9a-f]{32}/i],
  ["a span id", /span [0-9a-f]{16}/i],
];

/** Checks one row's crop as the page stands, and under a write run writes its file and stamps its row. */
export const shoot = async (page: Page, row: CaptureRow, variant: Variant, region: Region, stamp: Stamp | undefined) => {
  // No focus ring and no hover: the pointer is parked off the dock and the dock's focused control is blurred.
  await dock(page).evaluate((element) => {
    const shadow = element.getRootNode();
    if (shadow instanceof ShadowRoot && shadow.activeElement instanceof HTMLElement) shadow.activeElement.blur();
  });
  await page.mouse.move(5, 5);
  const clip = await clipOf(variant, region);
  const found = await readCrop(page, clip);
  for (const { text } of row.words) expect(found.text, `${row.name} ${variant}: the crop's text`).toContain(text);
  expect(found.marked, `${row.name} ${variant}: focused or hovered in the crop`).toEqual([]);
  for (const [what, pattern] of FORBIDDEN) expect(found.text, `${row.name} ${variant}: ${what} in the crop`).not.toMatch(pattern);
  // The resize bar paints its box less its padding.
  const bar = await dock(page)
    .getByRole("separator")
    .evaluate((element) => element.getBoundingClientRect().right - parseFloat(getComputedStyle(element).paddingRight));
  expect(bar, `${row.name} ${variant}: the resize bar is outside the crop`).toBeLessThanOrEqual(clip.x);
  expect(clip.y + clip.height, `${row.name} ${variant}: the crop ends on screen`).toBeLessThanOrEqual(HEIGHT);
  if (stamp === undefined) return;
  // A port call's start is read from another clock than its evaluation's, and can come out a millisecond before it,
  // which the dock draws as "+-1 ms". No image shows that: run the write again.
  expect(found.text, `${row.name} ${variant}: a negative time in the crop`).not.toContain("+-");
  await page.screenshot({
    path: `${folder}${row.name}-${variant}.png`,
    clip,
    scale: "device",
    animations: "disabled",
    caret: "hide",
    // Next's development badge and overlay are not the dock.
    style: "nextjs-portal { display: none !important; }",
  });
  stampRow(row.name, stamp);
};
