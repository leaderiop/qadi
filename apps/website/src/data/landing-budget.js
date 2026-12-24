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
 *
 * Rebased once, by the owner, on 2026-12-06 (LAND-03): the restructured landing measured 7,691 / 13,636 px, shorter than the original
 * 8,146 / 14,139 px but over the 80 % ceilings (6,500 / 11,000) the first rule gave. Safe tightening brought it to
 * 7,420 / 12,791 px and the ceilings were rebased once, to the trimmed figure plus about 3 %. The 80 % target was not
 * met.
 *
 * Rebased a second time, by the owner, on 2026-12-24, for one added section: the devtools were the site's least visible
 * feature. The same day the packages section moved into "what ships" and the section chrome went, so the ceilings came
 * down again, to 7,500 / 12,500 px. The ceilings are not raised to fit copy.
 *
 * A second dated record, `selfHosted` (SUX-03), holds the landing measured with the self-hosted brand faces in
 * Chromium, Firefox and WebKit. The first record was taken with fonts stubbed; the gate now measures the page a reader
 * gets, so its figures are kept beside the first. The ceilings still derive from the first record alone, and every
 * self-hosted figure sits at least 100 px under them (pinned in `landing-budget.test.ts`).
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
 * @property {ReadonlyArray<string>} sectionIds the sections' ids, read from `pageSections`
 * @property {number} maxSections the most sections the landing may carry
 * @property {number} maxRegions the most animated regions the landing may carry
 * @property {ReadonlyArray<string>} regions the names an animated region may take
 * @property {{ readonly date: string, readonly condition: string, readonly desktop: Readonly<Measured>, readonly mobile: Readonly<Measured> }} measured
 * @property {{ readonly date: string, readonly condition: string, readonly engines: { readonly chromium: EngineFigures, readonly firefox: EngineFigures, readonly webkit: EngineFigures } }} selfHosted
 *   the second dated record (SUX-03): the landing measured with the self-hosted brand faces, per engine; the ceilings
 *   are still derived from `measured`
 * @property {{ readonly desktop: number, readonly mobile: number }} ceilings the most `scrollHeight` the landing may reach
 */

/**
 * @typedef {object} EngineFigures
 * @property {Readonly<Measured>} desktop
 * @property {Readonly<Measured>} mobile
 */

/**
 * A measured page height plus 3 %, rounded up to a multiple of 50 px.
 *
 * Integer arithmetic (`height * 103 / 5000` is `height * 1.03 / 50`) keeps a figure that lands exactly on a step from
 * moving through floating point.
 *
 * @param {number} height a measured `scrollHeight`
 * @returns {number}
 */
export const ceilingOf = (height) => Math.ceil((height * 103) / 5000) * 50;

const desktop = Object.freeze({ width: 1440, height: 900, scrollHeight: 7267 });
const mobile = Object.freeze({ width: 390, height: 844, scrollHeight: 12132 });

/** @param {number} scrollHeight @returns {Readonly<Measured>} */
const selfHostedDesktop = (scrollHeight) => Object.freeze({ width: 1440, height: 900, scrollHeight });
/** @param {number} scrollHeight @returns {Readonly<Measured>} */
const selfHostedMobile = (scrollHeight) => Object.freeze({ width: 390, height: 844, scrollHeight });

/** @type {Readonly<LandingBudget>} */
export const LANDING_BUDGET = Object.freeze({
  sectionIds: Object.freeze(pageSections.map(({ id }) => id)),
  maxSections: 9,
  maxRegions: 2,
  regions: Object.freeze(["hero-walkthrough", "arch-scenarios"]),
  measured: Object.freeze({
    date: "2026-12-24",
    condition:
      "fonts stubbed (e2e/fixtures.ts), macOS 26.6.2 arm64, Chromium 158.0.8127.18 (Playwright), astro preview of the production build, three runs per viewport; the ceilings derive from this record, and the height spec measures under the self-hosted record's condition",
    desktop,
    mobile,
  }),
  selfHosted: Object.freeze({
    date: "2026-12-24",
    condition:
      "self-hosted brand faces through the Fonts API, macOS 26.6.2 arm64, Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 (Playwright 1.65.0), astro preview of the production build, three runs per viewport, the largest kept; the ceilings are the stubbed record's",
    engines: Object.freeze({
      chromium: Object.freeze({ desktop: selfHostedDesktop(7175), mobile: selfHostedMobile(12149) }),
      firefox: Object.freeze({ desktop: selfHostedDesktop(7231), mobile: selfHostedMobile(12224) }),
      webkit: Object.freeze({ desktop: selfHostedDesktop(7180), mobile: selfHostedMobile(12345) }),
    }),
  }),
  ceilings: Object.freeze({ desktop: ceilingOf(desktop.scrollHeight), mobile: ceilingOf(mobile.scrollHeight) }),
});
