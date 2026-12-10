/**
 * The devtools sandbox of the development build, on a real Effect UI host (ADR-QD-248, DVEXR-03, DVEXR-04, INV-QD-502).
 *
 * The page asks its decisions of the server, and the sandbox decides them in the browser instead: the dock swaps the
 * decision layer's evaluation for its own, so a fault, a hold or another subject reaches the page's real guards and nothing
 * else. The newsroom's page knows its subject by key only (the cookie's), so `Yourself`, which needs the subject's grants,
 * is refused there and every run chooses a subject. The Effect UI gates register no element, so the lens has nothing to point
 * at and a hold is pressed on the Sandbox tab's rows, which run the controller's one `hold` command.
 *
 * The editor opens a draft with its `Your access` row shown, so one guard answers whether the viewer may edit the article:
 * `editArticle` reads the subject's `desk` attribute through the attribute port, so a fault armed on that port turns its
 * answer into the guard's failed rendering. The publish control is the question `publishArticle` asks (a role, no port).
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { banner, dock, editAnswer, openSandbox, openedDock, signIn, startAs, storagesOf, watchDecisions, ARTICLE } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

const EDITOR = "any subject holding role editor";
const READER = "any subject holding role reader";

/** The editor's article page, its `Your access` row open and answered, and the dock open. */
const openArticle = async (page: Page): Promise<void> => {
  await signIn(page, "editor");
  await page.goto(ARTICLE);
  await page.getByTestId("details-toggle").click();
  await expect(editAnswer(page)).toHaveText("Yes", { timeout: 20_000 });
  await expect(page.getByTestId("publish-button")).toBeVisible();
  await openedDock(page);
};

/** The fault row of a port in the Sandbox tab. */
const faultRow = (page: Page, port: string) => dock(page).locator(`[data-testid="qadi-fault-row"][data-port="${port}"]`);

/** The held-question row of a policy: the rows are one per registered question. */
const holdRow = (page: Page, policy: string) =>
  dock(page).getByTestId("qadi-sandbox-hold").filter({ has: page.locator(".qd-sandbox-question", { hasText: new RegExp(`^${policy}\\b`) }) });

test.describe("the sandbox in the Effect UI newsroom's development dock", () => {
  test("a full session: a fault, a hold and a view-as reach the page's guards, no request reaches the decisions route, and the page's storage is untouched", async ({ page }) => {
    const decisions = watchDecisions(page);
    await openArticle(page);
    const stored = await storagesOf(page);
    const before = decisions();

    // Start as an editor role: the subject holds no `desk` attribute, so `editArticle` answers no, and the fault turns that to a failure.
    await startAs(page, EDITOR);
    await expect(editAnswer(page)).toHaveText("No");
    await expect(banner(page)).toContainText(`as ${EDITOR}`);
    await faultRow(page, "AttributeResolver").getByRole("button", { name: "Fail", exact: true }).click();
    await expect(editAnswer(page)).toHaveText("Couldn't check");
    await expect(banner(page)).toContainText("AttributeResolver fails");

    // Reset from the banner: the page is live again and the guard reads the server's answer for the real session.
    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(editAnswer(page)).toHaveText("Yes");
    await expect(faultRow(page, "AttributeResolver")).toHaveAttribute("data-armed", "false");

    // Start again and hold the publish control's question Pending: the guard reads Pending until the hold is released.
    await startAs(page, EDITOR);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await openSandbox(page);
    const row = holdRow(page, "publishArticle");
    await row.getByTestId("qadi-sandbox-hold-Pending").click();
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    await expect(page.getByTestId("checking")).toBeVisible();
    await expect(row.getByTestId("qadi-sandbox-hold-state")).toHaveText(/^pending$/i);
    await row.getByTestId("qadi-sandbox-hold-NotHeld").click();
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await expect(page.getByTestId("checking")).toHaveCount(0);

    // View as a reader and back to an editor, without leaving the sandbox: the editor's control is shown and the banner names the subject.
    await dock(page).getByTestId("qadi-sandbox-subject").selectOption({ label: READER });
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    await expect(banner(page)).toContainText(`as ${READER}`);
    await dock(page).getByTestId("qadi-sandbox-subject").selectOption({ label: EDITOR });
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await expect(banner(page)).toContainText(`as ${EDITOR}`);

    // Counted at the press: the claim is the requests from the first start to the last reset, and a reset may ask the server again.
    expect(decisions(), "requests to the decisions route from the first start to the last reset").toBe(before);
    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await expect(editAnswer(page)).toHaveText("Yes");
    expect(await storagesOf(page), "localStorage and sessionStorage after the session").toEqual(stored);
  });

  test("a reader's page shows the editor's control only while the sandbox views it as an editor", async ({ page }) => {
    const decisions = watchDecisions(page);
    await signIn(page, "reader");
    await page.goto(ARTICLE);
    await expect(page.locator('[data-testid="withheld"], [data-testid="body"]').first()).toBeVisible({ timeout: 20_000 });
    await openedDock(page);
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    const before = decisions();

    await startAs(page, EDITOR);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await expect(banner(page)).toContainText(`as ${EDITOR}`);
    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    expect(decisions(), "requests to the decisions route while sandboxed").toBe(before);
  });

  test("Yourself is refused on a page that knows its subject by key only, and nothing starts", async ({ page }) => {
    await openArticle(page);
    await openSandbox(page);
    const yourself = dock(page).getByTestId("qadi-sandbox-yourself");
    await expect(yourself).toHaveAttribute("aria-disabled", "true");
    await expect(dock(page).getByTestId("qadi-sandbox-yourself-line")).toContainText("Deciding as yourself is unavailable");
    // The button is aria-disabled, which Playwright reads as not actionable: the press is forced to see that it does nothing.
    await expect(dock(page).getByTestId("qadi-sandbox-start")).toHaveAttribute("aria-disabled", "true");
    await dock(page).getByTestId("qadi-sandbox-start").click({ force: true });
    await expect(banner(page)).toHaveCount(0);
    await expect(dock(page).getByTestId("qadi-sandbox-off")).toBeVisible();
  });

  test("a change of the page's own subject ends the sandbox, while the sandbox's own key does not", async ({ page }) => {
    await openArticle(page);
    await startAs(page, EDITOR);
    // The sandbox swaps the shared subject for its own key, which the host must not hand the dock as the page's subject:
    // the sandbox is still on once the page has re-rendered under it.
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await expect(banner(page)).toBeVisible();

    await page.getByTestId("user-select").selectOption("reader");
    await page.getByTestId("switch-user").click();
    await expect(banner(page)).toHaveCount(0);
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    await expect(dock(page).getByTestId("qadi-sandbox-off")).toBeVisible();
  });
});
