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
});
