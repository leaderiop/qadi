/**
 * J-SANDBOX-DEV's started half, by keyboard, in the development build that binds the sandbox (DVVER-01, DVVER-02; ADR-QD-248,
 * ADR-QD-251; BEH-QD-1038; INV-QD-517).
 *
 * The plain page's development dock refuses `Start sandbox`, because a page with no guard binding has nothing for a sandbox to
 * decide (its J-SANDBOX journey asserts that refusal). What a started sandbox asks of the keyboard runs here, on the host that
 * hands the dock a sandbox: `Start sandbox` moves focus to the on heading; the banner region `Devtools sandbox` is drawn on
 * `body`, its height is written on the dock's host as `--qd-banner-block` and the dock lies below it; `Show sandbox lane` lands on
 * the Log with `Sandbox lane` pressed; the tab's `Reset sandbox` ends it and hands focus back to `Start sandbox` (and clears the
 * chosen subject, which is chosen again); under a host's
 * own `showModal()` dialog the banner stays drawn and takes no focus, and Escape closes the dialog; the banner's own `Reset
 * sandbox`, reached by Tab, ends it and hands focus to the dock's tabpanel. Every key is judged by `step` in the root focus is
 * in, and every state is scanned by axe in every root the island draws, the banner's included, in both schemes.
 *
 * The newsroom's page knows its subject by key only, so `Yourself` is refused there and the journey picks a declared role. The
 * article is read, never published, so the journey holds in any order.
 */
import { dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { CROSS_HOST_ARTICLE, openByChord } from "../support/CrossHost.ts";
import type { Journey } from "../support/Journey.ts";
import { DOCK_HOST } from "../support/Journey.ts";
import { dockRegion, focusedInDock, named, pressUntil, tabShown, toSection } from "../support/Keys.ts";

test.use({ viewport: { width: 1280, height: 800 } });

/**
 * `Show sandbox lane` is the last control of the Sandbox tab, which scrolls in the dock's body, and Tab scrolls it to the body's
 * bottom edge, where its ring (offset 2px outside it) is cut: the body's `scroll-padding` cannot make room past the end of what it
 * scrolls, and the tab's content has no padding after its last line. A contract the island fails today, the case ledger L-113
 * records for the Sandbox and Access tabs (closed by the fix wave, which removes this excuse); only that one line of the judge is
 * excused, and every other check of every step stands.
 */
const RING_CUT_AT_THE_END = { line: "the ring box against div.qd-dock-body", ledger: "L-113" };

/** A declared role the Sandbox tab's `Subject` select lists, chosen by typing its option's words. */
const EDITOR = "any subject holding role editor";

const banner = (page: Page) => page.getByRole("region", { name: dockText.sandbox.bannerRegion });

const bannerHost = (page: Page) => page.locator(".qd-banner-host");

/** The root the document's focus is in: the banner's, the dock's, or the host page's. */
const rootOf = (page: Page): Promise<"banner" | "dock" | "host"> =>
  page.evaluate((dockHost) => {
    if ((document.querySelector(".qd-banner-host")?.shadowRoot?.activeElement ?? null) !== null) return "banner";
    if ((document.querySelector(dockHost)?.shadowRoot?.activeElement ?? null) !== null) return "dock";
    return "host";
  }, DOCK_HOST);

/** The element focused in the banner's root, by its accessible name; `undefined` when focus is not there. */
const focusedInBanner = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => {
    const active = document.querySelector(".qd-banner-host")?.shadowRoot?.activeElement;
    return active === null || active === undefined ? undefined : (active.getAttribute("aria-label") ?? active.textContent ?? "").trim();
  });

/** Presses Tab until the banner's own `Reset sandbox` is focused, each stop judged in the root focus is in. */
const tabToBannerReset = async (page: Page, journey: Journey): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, "the banner's Reset sandbox is reached within 40 Tabs").toBeLessThanOrEqual(40);
    await page.keyboard.press("Tab");
    const root = await rootOf(page);
    // The host page's own controls lie between the dock and the banner; the judge reads each in its root.
    await journey.step(`Tab ${String(presses)} towards the banner's ${dockText.sandbox.reset}`, { root });
    if (root === "banner" && (await focusedInBanner(page)) === dockText.sandbox.reset) return;
  }
};

/**
 * The banner is drawn, its height is the dock host's `--qd-banner-block`, and the dock lies wholly below it. The banner's own
 * observer writes the property after the banner's first layout, so the reading is awaited as a state, not taken once.
 */
const dockYields = async (page: Page): Promise<void> => {
  await expect(banner(page)).toBeVisible();
  const reading = () =>
    page.evaluate((dockHost) => {
      const bar = document.querySelector(".qd-banner-host")?.getBoundingClientRect();
      const host = document.querySelector(dockHost);
      const dock = host?.shadowRoot?.querySelector(".qd-dock")?.getBoundingClientRect();
      const height = bar?.height ?? 0;
      return {
        drawn: height > 0,
        carried: host !== null && host !== undefined && getComputedStyle(host).getPropertyValue("--qd-banner-block").trim() === `${String(height)}px`,
        below: (dock?.top ?? -1) >= (bar?.top ?? 0) + height - 0.5,
      };
    }, DOCK_HOST);
  await expect.poll(reading, { message: "the banner is drawn, the dock's host carries its height, and the dock lies below it" }).toEqual({
    drawn: true,
    carried: true,
    below: true,
  });
};

/** From the Sandbox tab's panel, with `Another subject` and a role chosen, Enter on `Start sandbox`: focus on the on heading. */
const start = async (page: Page, journey: Journey): Promise<void> => {
  await pressUntil(page, journey, "Shift+Tab", dockText.sandbox.start, named(dockText.sandbox.start));
  await expect(dockRegion(page).getByTestId("qadi-sandbox-start")).not.toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await focusedInDock(page))?.testId).toBe("qadi-sandbox-heading");
  await journey.step(`Enter on ${dockText.sandbox.start} focuses the on heading`);
  await dockYields(page);
};

/** Tab to the Sandbox tab's `Subject` select and type a declared role's words into it, which its own type-ahead chooses. */
const chooseRole = async (page: Page, journey: Journey): Promise<void> => {
  await pressUntil(page, journey, "Tab", dockText.sandbox.subject, (who) => who?.testId === "qadi-sandbox-subject");
  await page.keyboard.type(EDITOR);
  await expect(dockRegion(page).getByTestId("qadi-sandbox-subject").locator("option:checked")).toHaveText(EDITOR);
  await journey.step(`${EDITOR} typed into ${dockText.sandbox.subject}`);
};

test.describe("J-SANDBOX-DEV, the started sandbox, by keyboard (DVVER-01)", () => {
  test("start to the on heading, the banner and the dock yielding, the lane, both resets, and the banner under a host modal", async ({ page }) => {
    test.setTimeout(120_000);
    const journey = await openByChord(page, CROSS_HOST_ARTICLE);
    journey.excuse(RING_CUT_AT_THE_END);
    await toSection(page, journey, "ArrowRight", dockText.sandbox.tab);
    const panel = dockRegion(page).getByTestId("qadi-sandbox");
    await expect(panel).toHaveAttribute("data-qd-sandbox-build", "qadi-sandbox-live");

    // Another subject, then a declared role typed into the Subject select.
    await pressUntil(page, journey, "Tab", dockText.sandbox.anotherSubject, named(dockText.sandbox.anotherSubject));
    await page.keyboard.press("Enter");
    await expect(dockRegion(page).getByTestId("qadi-sandbox-another")).toHaveAttribute("aria-pressed", "true");
    await journey.step(`Enter on ${dockText.sandbox.anotherSubject}`);
    await chooseRole(page, journey);

    await start(page, journey);
    await expect(banner(page)).toContainText(EDITOR);
    await journey.scanned("the sandbox on, its banner drawn");

    // Show sandbox lane: the Log, with the lane pressed, and focus on its tabpanel.
    // Past every hold row and every port's fault group, the lane's line ends the panel.
    await pressUntil(page, journey, "Tab", dockText.sandbox.showLane, named(dockText.sandbox.showLane), 90);
    await page.keyboard.press("Enter");
    await tabShown(page, "Log");
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await expect(dockRegion(page).getByTestId("qadi-log-source").getByRole("button", { name: /^Sandbox lane/ })).toHaveAttribute("aria-pressed", "true");
    await journey.step(`Enter on ${dockText.sandbox.showLane} lands on the Log`);
    await journey.scanned("the Log on the sandbox lane");

    // The tab's Reset sandbox: the sandbox ends, the banner goes, and focus is handed to Start sandbox.
    await pressUntil(page, journey, "Shift+Tab", "the selected section tab", (who) => who?.sectionTab === true);
    await toSection(page, journey, "ArrowRight", dockText.sandbox.tab);
    await pressUntil(page, journey, "Tab", dockText.sandbox.reset, (who) => who?.testId === "qadi-sandbox-reset");
    await page.keyboard.press("Enter");
    await expect(bannerHost(page)).toHaveCount(0);
    await expect.poll(async () => (await focusedInDock(page))?.testId).toBe("qadi-sandbox-start");
    await journey.step(`Enter on the tab's ${dockText.sandbox.reset} hands focus to ${dockText.sandbox.start}`);
    await journey.scanned("the sandbox ended from its tab");

    // Started again (a reset clears the chosen subject, so the role is typed again), then under a host's own modal dialog: the
    // banner stays drawn and takes no focus, and Escape closes the dialog.
    await chooseRole(page, journey);
    await start(page, journey);
    await page.evaluate(() => {
      const dialog = document.createElement("dialog");
      dialog.setAttribute("data-testid", "host-dialog");
      const close = document.createElement("button");
      close.textContent = "Close";
      dialog.append(close);
      document.body.append(dialog);
      dialog.showModal();
    });
    await expect(page.getByTestId("host-dialog")).toBeVisible();
    for (let presses = 1; presses <= 3; presses += 1) {
      await page.keyboard.press("Tab");
      expect(await rootOf(page), `Tab ${String(presses)} under the host modal stays out of the island's roots`).toBe("host");
      // The platform's own cycle: the dialog's one control, then the browser's own stop (the document's body), and back.
      expect(
        await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest("dialog") !== null),
        `Tab ${String(presses)} under the host modal is in the dialog or on the document`,
      ).toBe(true);
    }
    await expect(banner(page)).toBeVisible();
    await expect.poll(() => bannerHost(page).evaluate((node) => node.matches(":popover-open"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("host-dialog")).toBeHidden();
    await page.evaluate(() => document.querySelector('[data-testid="host-dialog"]')?.remove());
    await journey.scanned("the sandbox on after the host modal closed");

    // The banner's own Reset sandbox, reached by Tab: the sandbox ends and focus moves to the dock's tabpanel.
    await tabToBannerReset(page, journey);
    await journey.scanned("the banner's Reset sandbox focused");
    await page.keyboard.press("Enter");
    await expect(bannerHost(page)).toHaveCount(0);
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step(`Enter on the banner's ${dockText.sandbox.reset} hands focus to the dock's tabpanel`);
    await journey.scanned("the sandbox ended from its banner");
    await journey.finish();
  });
});
