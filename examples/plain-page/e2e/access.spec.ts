/**
 * The Access tab on the plain page, end to end: the matrix, who can and port faults (ADR-QD-248, DVEXR-01, DVEXR-02, DVEXR-04).
 *
 * The page's catalogue declares two roles (`editor`, `reader`) and one policy, `docEdit`, that lets an editor in by role and
 * anyone else in by the `clearance` attribute. Over the three candidates a matrix asks for (the two roles and the no-role
 * subject) the editor is allowed without a port call and the other two read `AttributeResolver`, which is what a fault armed
 * on that port turns to `Failed`. The page is the production build, so every spec drives the dock the on-demand mount loads
 * after its probe. The preview's two cookies are the permissions: `qadi-probe` loads the dock, and `qadi-who-can` is what the
 * who-can route answers its exact 204 to (and a 403 without).
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { addChip, allowProbe, allowWhoCan, dock, openAccess } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

/** The policy reads as its own shape (`any of (2)`) in the grid's name, not as the catalogue's name for it. */
const grid = (page: Page) => dock(page).getByRole("grid", { name: /^Permissions of any of \(2\) on doc-1, by subject and action$/ });

const run = (page: Page) => dock(page).getByRole("button", { name: "Run matrix" });

/** Asks `read` and `edit` of `doc-1` for the three candidates the catalogue's roles give. */
const askMatrix = async (page: Page): Promise<void> => {
  await dock(page).getByTestId("qadi-access-policy").selectOption("docEdit");
  await addChip(page, "Add action", "read");
  await addChip(page, "Add action", "edit");
  await addChip(page, "Add resource", "doc-1");
  await expect(dock(page).getByTestId("qadi-access-plan")).toHaveText(
    "Run: 3 candidates × 2 actions × 1 resource = 6 evaluations, no I/O. Source: fixtures, because no snapshot is held.",
  );
};

/** Runs the matrix and waits for its summary. */
const runMatrix = async (page: Page): Promise<void> => {
  await run(page).click();
  await expect(dock(page).getByTestId("qadi-matrix-summary")).toBeVisible();
};

test.describe("the matrix on the plain page (DVEXR-01)", () => {
  test("a run over the declared roles fills a grid with a row per candidate and a cell per action, and a cell opens its explanation", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    await openAccess(page);
    await askMatrix(page);
    // Nothing is evaluated until the press.
    await expect(grid(page)).toHaveCount(0);

    await runMatrix(page);

    await expect(dock(page).getByTestId("qadi-matrix-summary")).toHaveText("6 cells: 2 allowed, 4 denied.");
    const table = grid(page);
    await expect(table.getByRole("columnheader")).toHaveText(["subject", "read", "edit"]);
    await expect(table.getByRole("rowheader")).toHaveCount(3);
    await expect(table.getByRole("gridcell")).toHaveCount(6);

    const editorEdit = table.getByRole("gridcell", { name: "any subject holding role editor, edit: allowed." });
    await expect(editorEdit).toHaveCount(1);
    await expect(dock(page).getByTestId("qadi-matrix-pane-none")).toBeVisible();
    await editorEdit.click();
    const pane = dock(page).getByTestId("qadi-matrix-pane");
    await expect(pane.getByTestId("qadi-matrix-pane-title")).toContainText("edit");
    await expect(pane.getByTestId("qadi-matrix-explanation")).not.toBeEmpty();
    await expect(pane.getByRole("button", { name: "Open in Simulator" })).toBeVisible();
  });
});

/** Counts the requests the page makes to the who-can route, from before the page's scripts run. */
const watchWhoCan = (page: Page): (() => number) => {
  let seen = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/__who-can") seen += 1;
  });
  return () => seen;
};

/** Writes the question Who can asks: `edit` of `doc-1`, which the three candidates are asked together. */
const askWhoCan = async (page: Page): Promise<void> => {
  await addChip(page, "Add action", "edit");
  await addChip(page, "Add resource", "doc-1");
};

const whoCanButton = (page: Page) => dock(page).getByRole("button", { name: "Who can", exact: true });

test.describe("who can on the plain page (DVEXR-02)", () => {
  test("under the grant cookie the view lists who is allowed and who is denied, with each one's way in or closest miss", async ({ page }) => {
    await allowProbe(page);
    await allowWhoCan(page);
    const asked = watchWhoCan(page);
    await page.goto("/");
    await openAccess(page);
    await expect(whoCanButton(page)).toBeVisible();
    expect(asked(), "the grant probe asked the route once").toBe(1);

    await dock(page).getByTestId("qadi-access-policy").selectOption("docEdit");
    await askWhoCan(page);
    await whoCanButton(page).click();
    await dock(page).getByTestId("qadi-whocan-run-button").click();

    await expect(dock(page).getByTestId("qadi-whocan-summary")).toHaveText("1 of 3 candidates allowed, 2 denied.");
    await expect(dock(page).getByText("Allowed among 3 candidates (1)", { exact: true })).toBeVisible();
    await expect(dock(page).getByText("Denied (2)", { exact: true })).toBeVisible();
    const allowed = dock(page).getByTestId("qadi-whocan-allowed").getByTestId("qadi-whocan-sentence");
    await expect(allowed).toHaveCount(1);
    await expect(allowed).toContainText("any subject holding role editor — via ");
    const denied = dock(page).getByTestId("qadi-whocan-denied").getByTestId("qadi-whocan-sentence");
    await expect(denied).toHaveCount(2);
    for (const sentence of await denied.allTextContents()) expect(sentence).toContain(" — closest: ");
  });

  for (const refusal of [
    { name: "a 403 from the route", cookie: "deny" },
    { name: "a route that does not answer", cookie: undefined },
  ] as const) {
    test(`without the grant (${refusal.name}) there is no Who can view, no word of it in the dock, and no request past the probe's own`, async ({ page }) => {
      await allowProbe(page);
      if (refusal.cookie !== undefined) {
        await page.context().addCookies([{ name: "qadi-who-can", value: refusal.cookie, domain: "127.0.0.1", path: "/" }]);
      }
      const asked = watchWhoCan(page);
      const probed = page.waitForResponse("**/api/__who-can");
      await page.goto("/");
      await openAccess(page);
      const answer = await probed;
      expect(answer.status(), "the route's own answer is no grant").not.toBe(204);

      // Work the tab the way a granted viewer would, so a request the view would make has every chance to be made.
      await dock(page).getByTestId("qadi-access-policy").selectOption("docEdit");
      await askWhoCan(page);
      await dock(page).getByRole("button", { name: "Run matrix" }).click();
      await expect(dock(page).getByTestId("qadi-matrix-summary")).toBeVisible();

      await expect(whoCanButton(page)).toHaveCount(0);
      await expect(dock(page).getByText(/who can/i)).toHaveCount(0);
      await expect(dock(page).getByTestId("qadi-whocan")).toHaveCount(0);
      // The probe's own request was counted before its answer arrived, so one is exactly what the page may have made.
      expect(asked(), "no request to the who-can route but the grant probe's own").toBe(1);
    });
  }
});

/** The row of the fault list for a port. */
const faultRow = (page: Page, port: string) => dock(page).locator(`[data-testid="qadi-fault-row"][data-port="${port}"]`);

test.describe("port faults on the matrix (DVEXR-04)", () => {
  test("a fault armed on the attribute port turns the cells that read it to Failed and says so in the head, and Reset faults clears it and marks the grid stale", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    await openAccess(page);
    await askMatrix(page);
    await dock(page).getByTestId("qadi-faults-toggle").click();
    await faultRow(page, "AttributeResolver").getByRole("button", { name: "Fail", exact: true }).click();
    await expect(dock(page).getByTestId("qadi-faults-summary")).toHaveText("1 port fault");
    await expect(dock(page).getByText("Under faults: AttributeResolver fails.")).toBeVisible();

    await runMatrix(page);

    await expect(dock(page).getByTestId("qadi-matrix-summary")).toContainText("cells");
    const table = grid(page);
    // The editor is let in by role without reading the port; the other two read it, and the fault fails the read.
    await expect(table.getByRole("gridcell", { name: /holding role editor, (read|edit): allowed\.$/ })).toHaveCount(2);
    const failed = table.getByRole("gridcell", { name: /could not be answered/ });
    await expect(failed).toHaveCount(4);
    await expect(failed.first()).toContainText("ERROR");
    await expect(dock(page).getByTestId("qadi-matrix-line").filter({ hasText: "Under faults: AttributeResolver fails." })).toHaveCount(1);

    await dock(page).getByTestId("qadi-strip-reset-faults").click();
    await expect(dock(page).getByTestId("qadi-faults-summary")).toHaveText("no faults");
    await expect(faultRow(page, "AttributeResolver")).toHaveAttribute("data-armed", "false");
    await expect(dock(page).getByTestId("qadi-matrix-tag")).toHaveText("stale");
  });
});
