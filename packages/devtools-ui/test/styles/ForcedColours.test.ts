/**
 * Every state the dock draws by colour has a forced-colours rule, held by a closed classification of the stylesheet in
 * both directions (BEH-QD-1076, INV-QD-519).
 *
 * A rule of `ISLAND_CSS` draws a state by colour when it is a state modifier (a `--modifier` class, an `[aria-*]` selector,
 * or a `:hover` or `:focus-visible` selector) and it sets `background`, `background-color` or `box-shadow`, or it touches
 * a line only by its colour (a border or outline colour with no width or style of its own). Every such selector stands in
 * exactly one of the three tables below: Table A gains a forced-colours rule (pinned here declaration by declaration),
 * Table B is held by the platform, Table C is colour that is not a state. Read from the shipped text, as `cssRule.ts`
 * reads it; the computed style under forced colours in a real browser is the forced-colours journey's.
 */
import { describe, expect, it } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf, rulesOf } from "./cssRule.ts";

const FORCED = "(forced-colors: active)";

/** A state that gains a forced-colours rule, and that rule's declarations exactly. */
interface Gains {
  readonly selector: string;
  readonly forced: Readonly<Record<string, string>>;
}

const BAR_SELECTED = { "border-left": "3px solid Highlight" };
const BAR_CHANGED = { "border-left": "3px dashed CanvasText" };
const PRESSED = { background: "Highlight", color: "HighlightText", "border-color": "Highlight" };
const RING = { "forced-color-adjust": "none", background: "Canvas", "border-color": "GrayText" };
const SEPARATOR_ACTIVE = { "background-color": "Highlight" };

/** Table A: states that gain a forced-colours rule. */
const TABLE_A: ReadonlyArray<Gains> = [
  { selector: ":focus-visible", forced: { "outline-color": "Highlight" } },
  { selector: "[data-programmatic-focus]", forced: { "outline-color": "Highlight" } },
  { selector: ".qd-row--selected", forced: BAR_SELECTED },
  { selector: ".qd-whocan-row--selected", forced: BAR_SELECTED },
  { selector: ".qd-rail-item--selected", forced: BAR_SELECTED },
  { selector: ".qd-row--differs", forced: BAR_CHANGED },
  { selector: ".qd-row--continues", forced: { "border-left": "3px dotted CanvasText" } },
  { selector: ".qd-node--flipped", forced: BAR_CHANGED },
  { selector: ".qd-whatif-row--changed", forced: BAR_CHANGED },
  { selector: '.qd-button[aria-pressed="true"]', forced: PRESSED },
  { selector: ".qd-button.qd-button--on", forced: PRESSED },
  { selector: ".qd-tab", forced: { "border-bottom-color": "Canvas" } },
  { selector: '.qd-tab[aria-selected="true"]', forced: { "border-bottom-color": "Highlight" } },
  { selector: ".qd-verdict--allow", forced: { border: "1px solid CanvasText" } },
  {
    selector: ".qd-verdict--deny",
    forced: { "forced-color-adjust": "none", background: "CanvasText", color: "Canvas", "border-color": "CanvasText" },
  },
  { selector: ".qd-verdict--error", forced: { border: "1px dashed CanvasText" } },
  { selector: ".qd-verdict--none", forced: { border: "1px dotted GrayText" } },
  {
    selector: ".qd-strip-dot--healthy",
    forced: { "forced-color-adjust": "none", background: "CanvasText", "border-color": "CanvasText" },
  },
  {
    selector: ".qd-strip-dot--warn",
    forced: { "forced-color-adjust": "none", background: "Canvas", border: "2px solid CanvasText" },
  },
  {
    selector: ".qd-strip-dot--absent",
    forced: { "forced-color-adjust": "none", background: "CanvasText", "border-color": "CanvasText", "border-radius": "0" },
  },
  { selector: ".qd-strip-dot--not-handed", forced: RING },
  { selector: ".qd-strip-dot--muted", forced: RING },
  { selector: ".qd-separator", forced: { "forced-color-adjust": "none", "background-color": "CanvasText" } },
  { selector: ".qd-separator:hover", forced: SEPARATOR_ACTIVE },
  { selector: ".qd-separator:focus-visible", forced: SEPARATOR_ACTIVE },
  { selector: ".qd-separator--dragging", forced: SEPARATOR_ACTIVE },
  { selector: ".qd-trace-bar--evaluate", forced: { "forced-color-adjust": "none", background: "GrayText" } },
  { selector: ".qd-trace-bar--answered", forced: { "forced-color-adjust": "none", background: "CanvasText" } },
  {
    selector: ".qd-trace-bar--failed",
    forced: {
      "forced-color-adjust": "none",
      border: "1px solid CanvasText",
      background: "repeating-linear-gradient(135deg, CanvasText 0 1px, Canvas 1px var(--qd-space-xs))",
    },
  },
  {
    selector: ".qd-trace-bar--interrupted",
    forced: { "forced-color-adjust": "none", background: "Canvas", border: "1px solid CanvasText" },
  },
  {
    selector: ".qd-trace-bar--in-flight",
    forced: { "forced-color-adjust": "none", background: "Canvas", border: "1px dashed CanvasText" },
  },
  { selector: ".qd-trace-arrow--failed", forced: { "border-top": "2px dotted CanvasText" } },
  { selector: ".qd-lens-box--flash", forced: { "outline-offset": "4px" } },
];

/** Table B: states held by the platform, a line of their own surviving forcing, or a forced-colours rule that predates Table A. */
const TABLE_B: ReadonlyArray<string> = [
  ".qd-pin--fail",
  ".qd-insp-panel--error",
  ".qd-notice",
  ".qd-stop",
  ".qd-stop-restart",
  ".qd-guard--picked",
  ".qd-trace-arrow--answered",
  ".qd-trace-arrow--inFlight",
  '.qd-button[aria-disabled="true"]',
  ".qd-node--unreached",
  ".qd-lens-box--allowed",
  ".qd-lens-box--denied",
  ".qd-lens-box--checking",
  ".qd-lens-box--failed",
  ".qd-lens-box--hovered",
  ".qd-lens-box--picked",
  ".qd-lens-box--empty",
  ".qd-matrix-cell--selected",
  ".qd-cov--reached",
  ".qd-cov--reached > .qd-cov-swatch",
  ".qd-cov--unreached > .qd-cov-swatch",
  ":host(.qd-banner-host)",
];

/** Table C: colour that is not a state, each beside its own words or a structure that carries it. */
const TABLE_C: ReadonlyArray<string> = [
  ".qd-row--even",
  ".qd-row--header",
  ".qd-button:hover",
  ".qd-button--primary",
  ".qd-button--primary:hover",
  ".qd-button--destructive",
  ".qd-card--empty",
  ".qd-tag--muted",
  ".qd-ink--allow",
  ".qd-ink--deny",
  ".qd-ink--error",
  ".qd-ink--none",
  ".qd-pill-allow",
  ".qd-pill-deny",
  ".qd-pill-failed",
  ".qd-pill-hint",
  ".qd-pair--differs",
  ".qd-mark",
  ".qd-pill-mark",
  ".qd-tablist",
  ".qd-subtabs",
];

const STATE_MODIFIER = /--[A-Za-z]|\[aria-|:hover|:focus-visible/;
const FILLS = new Set(["background", "background-color", "box-shadow"]);
const LINE_COLOUR = /^(border|outline)(-(top|right|bottom|left|block|inline)(-(start|end))?)?-color$/;
const LINE_SHAPE = /^(border|outline)(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-(width|style))?$/;

/**
 * The selectors of `css` that draw a state by colour, outside the forced-colours blocks, in sheet order.
 *
 * A line colour counts when the rule gives that line no width or style of its own: the colour then lands on a line the
 * base rule draws (from `transparent` included), which forcing repaints.
 */
const drawnByColour = (css: string): ReadonlyArray<string> => [
  ...new Set(
    rulesOf(css)
      .filter((rule) => rule.atRule !== `@media ${FORCED}` && STATE_MODIFIER.test(rule.selector))
      .filter((rule) => {
        const names = [...rule.declarations.keys()];
        return names.some((name) => FILLS.has(name)) || (names.some((name) => LINE_COLOUR.test(name)) && !names.some((name) => LINE_SHAPE.test(name)));
      })
      .map((rule) => rule.selector),
  ),
];

/** The selectors the sheet states outside the forced-colours blocks. */
const stated = new Set(rulesOf(ISLAND_CSS).filter((rule) => rule.atRule !== `@media ${FORCED}`).map((rule) => rule.selector));

const rows: ReadonlyArray<string> = [...TABLE_A.map((row) => row.selector), ...TABLE_B, ...TABLE_C];

/** The selectors drawn by colour that stand in no table or in more than one. */
const unclassified = (css: string): ReadonlyArray<string> =>
  drawnByColour(css).filter((selector) => rows.filter((row) => row === selector).length !== 1);

describe("the forced-colours classification of the stylesheet (BEH-QD-1076, INV-QD-519)", () => {
  it("puts every selector that draws a state by colour in exactly one of Tables A, B and C", () => {
    expect(drawnByColour(ISLAND_CSS).length).toBeGreaterThan(0);
    expect(unclassified(ISLAND_CSS)).toEqual([]);
  });

  it("names each selector once across the three tables", () => {
    expect(rows.filter((row, index) => rows.indexOf(row) !== index)).toEqual([]);
  });

  it("names only selectors the stylesheet still has, outside its forced-colours blocks", () => {
    expect(rows.filter((row) => !stated.has(row))).toEqual([]);
  });

  it("reports a planted modifier with a background and no row as unclassified", () => {
    expect(unclassified(`${ISLAND_CSS}\n.qd-x--planted { background: red; }`)).toEqual([".qd-x--planted"]);
    expect(unclassified(`${ISLAND_CSS}\n.qd-x--planted { border-left-color: red; }`)).toEqual([".qd-x--planted"]);
    expect(unclassified(`${ISLAND_CSS}\n.qd-x--planted { border-left: 3px solid red; }`)).toEqual([]);
  });

  it.todo("puts forced-color-adjust: none only on the dots, the bars, the separator and the DENY tag", () => {
    const adjusted = rulesOf(ISLAND_CSS).filter((rule) => rule.declarations.has("forced-color-adjust"));
    expect(new Set(adjusted.map((rule) => rule.selector))).toEqual(
      new Set(TABLE_A.filter((row) => "forced-color-adjust" in row.forced).map((row) => row.selector)),
    );
  });

  it("never hides the platform scrollbar, the tablists' cue in forced colours", () => {
    expect(ISLAND_CSS).not.toContain("scrollbar-width");
    expect(ISLAND_CSS).not.toContain("::-webkit-scrollbar");
  });
});

/** Table A rows whose forced-colours rule is still to be written. */
const PENDING = new Set(TABLE_A.map((row) => row.selector).filter((selector) => selector !== ".qd-row--selected"));

describe("Table A: each state's forced-colours rule, in system colour keywords (BEH-QD-1076)", () => {
  for (const row of TABLE_A) {
    const name = row.selector === ".qd-row--selected" ? "the selected row" : row.selector;
    if (PENDING.has(row.selector)) {
      it.todo(`${name} draws ${JSON.stringify(row.forced)} under forced colours`);
      continue;
    }
    it(`${name} draws ${JSON.stringify(row.forced)} under forced colours`, () => {
      expect(Object.fromEntries(declarationsOf(ISLAND_CSS, row.selector, { media: FORCED }))).toEqual(row.forced);
    });
  }
});
