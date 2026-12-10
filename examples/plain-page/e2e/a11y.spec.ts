/**
 * Axe inside the dock's own shadow roots, at WCAG 2.0, 2.1 and 2.2 A and AA (ADR-QD-242, DVISL-04).
 *
 * `AxeBuilder.include({ fromShadowDom })` names a host and then a selector inside its open root, so the scan
 * reads the dock and never the hostile page around it: the page's own elements break rules on purpose. The rule
 * set and the scope are the whole claim and neither is narrowed to make a state pass. Each state is scanned in
 * both colour schemes, because the light and the dark token sets each have to meet the contrast rules.
 *
 * Axe also reports an `incomplete` result: a node it could not decide (colour contrast over an overlapped or
 * translucent surface is the usual one, and the dock is a fixed overlay with a fade and a top-layer popover).
 * An undecided node is not a pass, so each one fails the scan unless `INCOMPLETE_ACCEPTED` names its rule, its
 * target, axe's words and why a person has checked it instead.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { dock, grid, openDock, showPill } from "./dock.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * The `incomplete` results a person has checked and accepted: the rule, a fragment of the node's target, the
 * words axe gave for not deciding, and the reason. A row is added only with a reason a reviewer can read back,
 * and a result no row matches fails the scan.
 *
 * Measured with the island at `wcag22aa` on 2026-12-06: no violation, and these `incomplete` results and no
 * other, in both schemes.
 */
const INCOMPLETE_ACCEPTED: ReadonlyArray<{
  readonly rule: string;
  readonly target: string;
  readonly summary: RegExp;
  readonly reason: string;
}> = [
  {
    rule: "color-contrast",
    target: '[role="gridcell"]',
    summary: /partially obscured|overlapped|too short/,
    reason:
      "A body row is absolutely positioned inside a scrolled rowgroup, so axe cannot resolve the background of a row whose box lies " +
      "outside the visible part of it and reports it overlapped or partially obscured, and it will not judge the one- or two-digit " +
      "milliseconds text. The dock's colour pairs, in both schemes, are computed from its tokens by " +
      "`packages/devtools-ui/test/styles/theme.contrast.test.ts`, and the rows in view are decided by this same scan.",
  },
  {
    rule: "color-contrast",
    target: 'button[data-focus="lens"] > span[aria-hidden="true"]',
    summary: /only non-text characters/,
    reason:
      "The Lens button's glyph is an `aria-hidden` icon with no words in it, so there is no text for a text ratio to judge; the " +
      "button's own name and its boundary are decided by the other rules of this scan.",
  },
  {
    rule: "color-contrast",
    target: ".qd-node-mark",
    summary: /only non-text characters/,
    reason:
      "A requirement's status mark is a one-character glyph (a tick, a cross or a dot) with no word in it, so there is no text for a " +
      "text ratio to judge, and its tone is one of the dock's token colours, whose pairs `theme.contrast.test.ts` computes.",
  },
  {
    rule: "color-contrast",
    target: ".qd-ink--deny",
    summary: /partially obscured/,
    reason:
      "The Why not list of an inspected denial runs past the bottom of the dock body's scrolling area, so axe cannot resolve the " +
      "background of a line the scroll edge cuts and reports it partially obscured; nothing overlaps it. Its tone is one of the " +
      "dock's token colours, whose pairs `theme.contrast.test.ts` computes, and the lines in view are decided by this same scan.",
  },
  {
    rule: "color-contrast",
    target: ".qd-sim-label",
    summary: /partially obscured/,
    reason:
      "The Simulator's form is taller than the dock body's scrolling area, so the scroll edge (which is the page's bottom edge) cuts " +
      "the label of whichever field row it reaches and axe cannot hit-test the cut part of it; it reports it partially obscured. " +
      "Measured on the Simulator tab: the cut label's box straddles the body's bottom edge and no element overlaps it. Its tone is " +
      "one of the dock's token colours, whose pairs `theme.contrast.test.ts` computes, and the labels in view are decided by this same scan.",
  },
  {
    rule: "label-content-name-mismatch",
    target: 'button[aria-label="Collapse to pill"]',
    summary: /visible text is part of the accessible name/,
    reason:
      "The button's visible content is the symbol \u2014, which carries no word for the name to contain; label in name (2.5.3) " +
      "is about a text label, and a symbol is not one.",
  },
];

/** The dock's root: the island's host on the page's mount point, then the element that holds everything in it. */
const DOCK_ROOT = ["#dock-mount > div", ".qd-root"] as const;

/** The lens overlay's root, on `body`, outside the dock's. */
const OVERLAY_ROOT = [".qd-lens-host", ".qd-lens-overlay"] as const;

/**
 * The violations and the undecided nodes in one root, as `rule: selector` lines so a failure names what broke.
 *
 * It waits for every running animation first: the dock fades in over 120 ms, and a colour read mid-fade is a blend
 * of the text and the page behind it, which axe then judges as if it were the colour the dock is drawn in.
 */
const violationsIn = async (page: Page, root: readonly [string, string]): Promise<ReadonlyArray<string>> => {
  await page.evaluate(async () => {
    // `document.getAnimations()` does not reach into a shadow root, so each root is asked for its own.
    const hosts = document.querySelectorAll("#dock-mount > div, .qd-lens-host");
    const roots = Array.from(hosts, (host) => host.shadowRoot).filter((found) => found !== null);
    await Promise.all(roots.flatMap((found) => found.getAnimations()).map((animation) => animation.finished));
  });
  const results = await new AxeBuilder({ page }).include({ fromShadowDom: [root[0], root[1]] }).withTags(TAGS).analyze();
  // A scan that checked nothing would pass vacuously.
  expect(results.passes.length, `axe checked rules in ${root.join(" >> ")}`).toBeGreaterThan(0);
  const violations = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id}: ${node.target.join(" >> ")} (${node.failureSummary ?? ""})`),
  );
  const undecided = results.incomplete.flatMap((incomplete) =>
    incomplete.nodes
      .filter((node) => {
        const target = node.target.join(" >> ");
        return !INCOMPLETE_ACCEPTED.some(
          (row) => row.rule === incomplete.id && target.includes(row.target) && row.summary.test(node.failureSummary ?? ""),
        );
      })
      .map((node) => `incomplete ${incomplete.id}: ${node.target.join(" >> ")} (${node.failureSummary ?? ""})`),
  );
  return [...violations, ...undecided];
};

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe in the dock's root, ${colorScheme} scheme (DVISL-04)`, () => {
    test.use({ colorScheme });

    test("the collapsed pill has no violation", async ({ page }) => {
      await page.goto("/");
      await showPill(page);
      expect(await violationsIn(page, DOCK_ROOT)).toEqual([]);
    });

    test("the open dock has no violation on any of its eleven tabs", async ({ page }) => {
      await page.goto("/");
      await openDock(page);
      await expect(grid(page)).toBeVisible();
      expect(await violationsIn(page, DOCK_ROOT), "the Log tab").toEqual([]);

      // A decision to inspect, so the Inspector tab has something to show.
      await grid(page).locator('[role="row"]', { hasText: "long-resource-" }).first().focus();
      await page.keyboard.press("Enter");
      const tabs = dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab");
      await expect(tabs).toHaveCount(11);
      for (let index = 0; index < 11; index += 1) {
        const tab = tabs.nth(index);
        await tab.click();
        await expect(tab).toHaveAttribute("aria-selected", "true");
        expect(await violationsIn(page, DOCK_ROOT), `the ${(await tab.textContent()) ?? "?"} tab`).toEqual([]);
      }
    });

    test("the lens popover, in the overlay's root, has no violation", async ({ page }) => {
      await page.goto("/");
      await openDock(page);
      await dock(page).getByRole("button", { name: "Lens" }).click();
      const marker = page.getByTestId("widget-marker");
      await expect(marker).toBeVisible();
      await marker.click();
      const popover = page.locator('.qd-lens-host .qd-lens-popover[role="dialog"]');
      await expect(popover).toBeVisible();
      expect(await violationsIn(page, OVERLAY_ROOT)).toEqual([]);
      expect(await violationsIn(page, DOCK_ROOT)).toEqual([]);
    });
  });
}

test.describe("what a screen reader is told about a paired row (DVISL-04)", () => {
  test("a paired row says how to reach its partner in its accessible text", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    const paired = grid(page).locator('[role="row"]', { hasText: "differs" });
    await expect(paired).toHaveCount(2);
    const snapshot = await paired.first().ariaSnapshot();
    expect(snapshot).toContain("Press p to move to the other row of this pair.");
  });
});
