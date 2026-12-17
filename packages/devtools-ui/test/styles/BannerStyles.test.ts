/**
 * The sandbox banner's rules as `ISLAND_CSS` ships them (ADR-QD-248, BEH-QD-1038, INV-QD-477, T-126-19, T-126-99).
 *
 * happy-dom applies no adopted sheet to computed styles, so the rules are read from the text through `declarationsOf`: the
 * host's `:host` rule with the four declarations a host page's `!important` cannot undo, the layout of its two inner boxes,
 * and the rules by which the dock and the lens legend yield the top edge. Whether a page's `!important` rule loses to the shadow
 * tree's is the Effect UI newsroom's development e2e.
 */
import { assert, describe, it } from "@effect/vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";

const rule = (selector: string, media?: string) => declarationsOf(ISLAND_CSS, selector, media === undefined ? {} : { media });
const HOST = ":host(.qd-banner-host)";

describe("the banner host's rule", () => {
  it("states display, visibility, opacity and position as !important, so no host rule that targets the host can hide it", () => {
    const host = rule(HOST);
    assert.strictEqual(host.get("display"), "block !important");
    assert.strictEqual(host.get("visibility"), "visible !important");
    assert.strictEqual(host.get("opacity"), "1 !important");
    assert.strictEqual(host.get("position"), "fixed !important");
  });

  it("replaces the popover's centring, border and canvas with the stated geometry", () => {
    const host = rule(HOST);
    assert.strictEqual(host.get("inset"), "0 0 auto 0");
    for (const property of ["margin", "border"]) assert.strictEqual(host.get(property), "0", property);
    for (const property of ["width", "height"]) assert.strictEqual(host.get(property), "auto", property);
    assert.strictEqual(host.get("overflow"), "visible");
    assert.strictEqual(host.get("padding"), "var(--qd-space-xs) var(--qd-space-sm)");
    assert.strictEqual(host.get("background"), "var(--qd-warn)");
    assert.strictEqual(host.get("color"), "var(--qd-surface)");
    assert.strictEqual(host.get("box-shadow"), "var(--qd-shadow)");
    assert.strictEqual(host.get("pointer-events"), "auto");
  });

  it("is its own compositor layer, so what a host paints beneath it cannot change its raster", () => {
    assert.strictEqual(rule(HOST).get("will-change"), "transform");
  });

  it("is scoped to the banner's host class, so the dock's and the overlay's hosts take none of it", () => {
    assert.strictEqual(rule(":host").get("position"), undefined);
    assert.strictEqual(rule(":host").get("background"), undefined);
  });

  it("takes the maximum z-index where the platform has no popover API", () => {
    assert.strictEqual(rule(":host(.qd-banner-host--fallback)").get("z-index"), "2147483647");
  });

  it("is Canvas with a 3px solid CanvasText border on every side in forced colours", () => {
    const forced = rule(HOST, "(forced-colors: active)");
    assert.strictEqual(forced.get("background"), "Canvas");
    assert.strictEqual(forced.get("color"), "CanvasText");
    assert.strictEqual(forced.get("border"), "3px solid CanvasText");
  });
});

describe("the banner's inner boxes", () => {
  it(".qd-banner is a wrapping flex row at least 32px high, so a narrow viewport wraps and never truncates", () => {
    const banner = rule(".qd-banner");
    assert.strictEqual(banner.get("display"), "flex");
    assert.strictEqual(banner.get("flex-wrap"), "wrap");
    assert.strictEqual(banner.get("align-items"), "center");
    assert.strictEqual(banner.get("gap"), "var(--qd-space-sm)");
    assert.strictEqual(banner.get("min-height"), "var(--qd-space-2xl)");
  });

  it(".qd-banner-text takes the row's room, shrinks, and breaks anywhere; its lead is weight 600", () => {
    const text = rule(".qd-banner-text");
    assert.strictEqual(text.get("flex"), "1 1 24ch");
    assert.strictEqual(text.get("min-width"), "0");
    assert.strictEqual(text.get("overflow-wrap"), "anywhere");
    assert.strictEqual(rule(".qd-banner-lead").get("font-weight"), "600");
  });

  it("Reset sandbox never shrinks or wraps, and its focus ring is drawn inside the button", () => {
    assert.strictEqual(rule(".qd-banner .qd-button").get("flex"), "none");
    assert.strictEqual(rule(".qd-banner .qd-button").get("white-space"), "nowrap");
    for (const selector of [".qd-banner .qd-button:focus-visible", ".qd-banner .qd-button[data-programmatic-focus]"]) {
      assert.strictEqual(rule(selector).get("outline-offset"), "-2px", selector);
    }
  });
});

describe("the dock and the lens yield the top edge to the banner", () => {
  it("a side dock starts under the banner, and falls back to the top edge with no banner", () => {
    assert.strictEqual(rule(".qd-dock--right").get("top"), "var(--qd-banner-block, 0px)");
  });

  it("a bottom dock's height stops under the banner", () => {
    assert.strictEqual(rule(".qd-dock--bottom").get("max-height"), "calc(100vh - var(--qd-banner-block, 0px))");
  });

  it("the lens legend sits under the banner, a space token below it where the raw 8px was", () => {
    assert.strictEqual(rule(".qd-lens-legend").get("top"), "calc(var(--qd-banner-block, 0px) + var(--qd-space-sm))");
  });

  it("names the property in at least three rules, and no rule gives it a value of its own", () => {
    const uses = ISLAND_CSS.split("\n").filter((line) => line.includes("--qd-banner-block"));
    assert.isAtLeast(uses.length, 3);
    assert.isFalse(ISLAND_CSS.includes("--qd-banner-block:"), "the island writes the property, the sheet only reads it");
  });
});
