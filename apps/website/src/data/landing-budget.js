// @ts-check
/**
 * The landing's page-length and motion budget, read by the claims gate and the height spec, never by the page.
 *
 * LAND-03: a ceiling is never raised to fit copy. Depth moves to the index pages instead, so the landing stays a
 * page a first-time reader finishes. The module is a sibling of `landing-content.js` and not a part of it because
 * that one ships to the browser (`landing.js` imports it), and a budget the page itself never reads has no
 * business in the page's bundle.
 *
 * The ceilings are computed from the recorded figures by `ceilingOf`, never typed, so a ceiling cannot move
 * without a measured figure moving with it.
 */
import { pageSections } from "./landing-content.js";

/**
 * @typedef {object} Measured
 * @property {number} width the viewport's width in CSS pixels
 * @property {number} height the viewport's height in CSS pixels
 * @property {number} scrollHeight `document.documentElement.scrollHeight` after `load` and `document.fonts.ready`
 */

/**
 * @typedef {object} LandingBudget
 * @property {ReadonlyArray<string>} sectionIds the numbered sections' ids, read from `pageSections`
 * @property {number} maxSections the most numbered sections the landing may carry
 * @property {number} maxRegions the most animated regions the landing may carry
 * @property {ReadonlyArray<string>} regions the names an animated region may take
 * @property {{ readonly date: string, readonly condition: string, readonly desktop: Readonly<Measured>, readonly mobile: Readonly<Measured> }} measured
 * @property {{ readonly desktop: number, readonly mobile: number }} ceilings the most `scrollHeight` the landing may reach
 */

/**
 * 80 % of a measured page height, rounded down to a multiple of 500 px.
 *
 * Integer arithmetic keeps a figure that is exactly a multiple (8,125 gives 6,500) from falling a step
 * through floating point.
 *
 * @param {number} height a measured `scrollHeight`
 * @returns {number}
 */
export const ceilingOf = (height) => Math.floor((height * 4) / 5 / 500) * 500;

const desktop = Object.freeze({ width: 1440, height: 900, scrollHeight: 8146 });
const mobile = Object.freeze({ width: 390, height: 844, scrollHeight: 14139 });

/** @type {Readonly<LandingBudget>} */
export const LANDING_BUDGET = Object.freeze({
  sectionIds: Object.freeze(pageSections.map(({ id }) => id)),
  maxSections: 9,
  maxRegions: 2,
  regions: Object.freeze(["hero-walkthrough", "arch-scenarios"]),
  measured: Object.freeze({
    date: "2026-12-06",
    condition:
      "fonts stubbed (e2e/fixtures.ts), macOS 26.6.2 arm64, Chromium 158.0.8127.18 (Playwright), astro preview of the production build, three runs per viewport",
    desktop,
    mobile,
  }),
  ceilings: Object.freeze({ desktop: ceilingOf(desktop.scrollHeight), mobile: ceilingOf(mobile.scrollHeight) }),
});
