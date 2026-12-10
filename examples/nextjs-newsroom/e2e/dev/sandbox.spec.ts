/**
 * The devtools sandbox of the development build, in a server-rendered React host (ADR-QD-248, DVEXR-03, DVEXR-04, INV-QD-502).
 *
 * `QadiDevtools` inside the provider hands the island the provider's sandbox seam, so the dock's Sandbox tab decides this page's
 * guards itself in the browser: another subject, a hold. The newsroom's `/newsroom` page guards each article's body by a policy that lets an
 * editor read a draft, so a reader's page shows the draft's body only while the sandbox views the page as an editor. The production
 * build ships none of this: `../production.spec.ts` and `../../test/SandboxBundle.test.ts`.
 *
 * The decisions route is the server's stream of its own decisions; the sandbox never asks it for an answer, so no spec here
 * counts a request to it as a decision the sandbox took.
 */
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import { expect, test } from "@playwright/test";
import type { BrowserContext, Locator, Page } from "@playwright/test";

const EDITOR = "any subject holding role Editor";
const COOKIE = "qadi-newsroom-user";

/** The open dock. */
const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The sandbox's banner, drawn on the page's `body` outside the dock. */
const banner = (page: Page): Locator => page.getByRole("region", { name: "Devtools sandbox" });

/** Signs `user` in for the development origin. */
const signIn = async (context: BrowserContext, baseURL: string | undefined, user: string): Promise<void> => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  await context.addCookies([{ name: COOKIE, value: user, url: baseURL }]);
};

/** Opens the dock from its pill: the development mount is eager, so the pill is drawn once hydration has run. */
const openedDock = async (page: Page): Promise<void> => {
  const pill = page.locator('button[data-focus="pill"]');
  await expect(pill).toBeVisible({ timeout: 60_000 });
  // By keyboard: `next dev`'s own overlay portal sits over the dock's corner and intercepts a pointer press.
  await pill.focus();
  await page.keyboard.press("Enter");
  await expect(dock(page)).toBeVisible();
};

/** Shows the Sandbox tab. */
const openSandbox = async (page: Page): Promise<Locator> => {
  await dock(page).getByRole("tab", { name: /^Sandbox/ }).click();
  const panel = dock(page).getByTestId("qadi-sandbox");
  await expect(panel).toBeVisible();
  return panel;
};

/** Starts the sandbox as the candidate labelled `subject` on fixtures, from the Sandbox tab. */
const startAs = async (page: Page, subject: string): Promise<void> => {
  await openSandbox(page);
  await dock(page).getByTestId("qadi-sandbox-another").click();
  await dock(page).getByTestId("qadi-sandbox-subject").selectOption({ label: subject });
  await dock(page).getByTestId("qadi-sandbox-start").click();
  await expect(banner(page)).toBeVisible();
};

/** The lens popover the island draws on `body`, outside the dock. */
const popover = (page: Page): Locator => page.locator(".qd-lens-popover");

/**
 * Picks the guard whose marker is `marker` with the lens, by a real click on the middle of the box its contents draw.
 *
 * A guard's marker is `display: contents`, which has no box of its own, so the point is measured the way the lens measures it,
 * through a `Range` over its contents. The lens is turned on once and stays on.
 */
const pick = async (page: Page, marker: Locator): Promise<void> => {
  const lens = dock(page).getByRole("button", { name: "Lens" });
  if ((await lens.getAttribute("aria-pressed")) !== "true") await lens.click();
  await expect(marker).toHaveCount(1);
  // Scrolled to the page's upper half, clear of the dock that covers the bottom of the viewport and of the banner at the top.
  const measure = () =>
    marker.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
  const first = await measure();
  await page.evaluate((by) => window.scrollBy(0, by), first.y - 200);
  const point = await measure();
  await page.mouse.move(point.x, point.y);
  await page.mouse.click(point.x, point.y);
  await expect(popover(page).getByRole("button", { name: "Close guard details" })).toBeVisible();
};

/**
 * Counts the requests the page makes to the server to have a question answered, from before the page's scripts run: the decisions
 * route, and this host's own way of asking, the port routes its re-check reads. The dock's stream of the server's log is not one.
 */
const watchAsks = (page: Page): (() => number) => {
  let seen = 0;
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname === `/api${DECISIONS_ROUTE_PATH}` || pathname.startsWith("/api/ports/")) seen += 1;
  });
  return () => seen;
};

/** The marker of the guard that holds `inside`, whichever of its branches it renders now. */
const guardOf = (page: Page, inside: Locator): Locator => page.locator("[data-qadi-gate]").filter({ has: inside });

/** The draft's body: the control only an editor, or the draft's author, is shown. */
const draftBody = (page: Page): Locator => page.getByTestId("body-night-shift");

/** What the same guard shows everyone else: the page's own denied sentence, once per article, which carries no test id. */
const bodyDenied = (page: Page): Locator => page.getByText("the body is not available to you").first();

test.describe("the sandbox in the Next newsroom's development dock", () => {
  test("a reader's page shows the editor's control only while the sandbox views it as an editor, and the banner names the subject", async ({ baseURL, context, page }) => {
    await signIn(context, baseURL, "yasmine");
    await page.goto("/newsroom");
    await expect(bodyDenied(page)).toBeVisible({ timeout: 30_000 });
    await expect(draftBody(page)).toHaveCount(0);
    await openedDock(page);

    await startAs(page, EDITOR);
    await expect(draftBody(page)).toBeVisible();
    await expect(banner(page)).toContainText(`as ${EDITOR}`);

    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(draftBody(page)).toHaveCount(0);
    await expect(bodyDenied(page)).toBeVisible();
  });

  test("a hold set from the lens keeps the picked guard pending until the hold is released", async ({ baseURL, context, page }) => {
    await signIn(context, baseURL, "hakim");
    await page.goto("/newsroom");
    await expect(draftBody(page)).toBeVisible({ timeout: 30_000 });
    await openedDock(page);
    await startAs(page, EDITOR);
    await expect(draftBody(page)).toBeVisible();

    await pick(page, guardOf(page, draftBody(page)));
    await popover(page).getByRole("button", { name: "Hold Pending" }).click();
    await expect(page.getByTestId("body-night-shift-pending")).toBeVisible();
    await expect(draftBody(page)).toHaveCount(0);
    await expect(popover(page).getByTestId("qadi-popover-held")).toHaveText("Held Pending.");

    await popover(page).getByRole("button", { name: "Release hold" }).click();
    await expect(draftBody(page)).toBeVisible();
    await expect(page.getByTestId("body-night-shift-pending")).toHaveCount(0);
    await expect(popover(page).getByRole("button", { name: "Hold Pending" })).toBeVisible();
  });

  test("the seed the server rendered never answers for the sandbox subject, and leaving restores it with no request to the decisions route", async ({ baseURL, context, page }) => {
    await signIn(context, baseURL, "hakim");
    const asks = watchAsks(page);
    // The page's own re-check asks the server for the standing attribute; held, the seed stays what the page's guard reads.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/ports/**", async (route) => {
      await held;
      await route.continue();
    });

    await page.goto("/edge/divergent");
    const standing = page.getByTestId("state-standing");
    await expect(standing).toHaveAttribute("data-state", "Allowed");
    await openedDock(page);
    const filing = page.getByTestId("filing");
    await expect(filing).toBeVisible();
    // The guard's marker holds the control while it allows and the sentence while it denies, so it is found by either.
    const guard = page.locator("[data-qadi-gate]").filter({ hasText: /File to the desk|filing is closed/ });

    // One pick, and its popover stays open through the whole run: the lens keeps a pick until another guard is chosen, so the
    // same guard is not picked twice, and the popover follows the guard's decision as it changes under it.
    await pick(page, guard);
    const decision = popover(page).getByTestId("qadi-popover-decision");
    // The seed's id: the guard's own decision, found in the log the dock holds.
    const seeded = await decision.getAttribute("title");
    expect(seeded, "the seeded guard links the server's decision").not.toBeNull();
    expect(seeded?.startsWith("sandbox")).toBe(false);

    // As yourself: the subject the seed was made for, and so the one a seed could be misread as answering for.
    await openSandbox(page);
    await dock(page).getByTestId("qadi-sandbox-yourself").click();
    await dock(page).getByTestId("qadi-sandbox-start").click();
    await expect(banner(page)).toBeVisible();
    const before = asks();

    // The sandbox's own answer, with the sandbox's own id: the seed (Allowed, for the real session) is not read for it.
    await expect(decision).toHaveAttribute("title", /^sandbox/);
    expect(await decision.getAttribute("title"), "the sandboxed guard's decision is not the seed's").not.toBe(seeded);
    await expect(standing).toHaveAttribute("data-state", "Denied");

    // Counted at the press: the claim is the requests from the start to the reset.
    expect(asks(), "requests to the decisions or port routes from the start to the reset").toBe(before);
    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(standing).toHaveAttribute("data-state", "Allowed");
    await expect(decision).toHaveAttribute("title", seeded ?? "");

    // Released, the page's own re-check lands, and it is the server's answer for the revoked standing: the seed was never the last word.
    release();
    await expect(standing).toHaveAttribute("data-state", "Denied", { timeout: 15_000 });
  });
});
