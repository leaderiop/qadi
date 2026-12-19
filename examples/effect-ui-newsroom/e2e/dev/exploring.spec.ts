/**
 * The Access tab of the development build, on a real Effect UI host (ADR-QD-248, DVEXR-01, DVEXR-02).
 *
 * The newsroom declares one role per persona and names its four policies. The editor holds `devtools:whoCan` beside the
 * other two devtools grants, so its dock draws the Who can view; the auditor holds `devtools:read` alone, and the reader
 * holds nothing, so neither dock draws it and neither asks the route again once the grant probe is answered.
 *
 * `publishArticle` is the policy asked about: it admits the editor role only, so over the four declared roles and the
 * candidate who holds none, one is allowed and four are denied, and nothing the policy reads touches a port.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { devtoolsPath } from "@qadi/http";
import { addChip, dock, openAccess, openDock, signIn, tab } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

const WHO_CAN = devtoolsPath("whoCan");

/** Counts the requests the page makes to the who-can route, from before the page's scripts run. */
const watchWhoCan = (page: Page): (() => number) => {
  let seen = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === WHO_CAN) seen += 1;
  });
  return () => seen;
};

/** Writes the question both views ask: `publish` of `a-001`, under `publishArticle`. */
const askPublish = async (page: Page): Promise<void> => {
  await dock(page).getByTestId("qadi-access-policy").selectOption("publishArticle");
  await addChip(page, "Add action", "publish");
  await addChip(page, "Add resource", "a-001");
};

const whoCanButton = (page: Page) => dock(page).getByRole("button", { name: "Who can", exact: true });

test.describe("the Access tab in the Effect UI newsroom's development dock", () => {
  test("the editor runs the matrix over the declared roles and a cell opens its explanation", async ({ page }) => {
    await signIn(page, "editor");
    await openDock(page);
    await openAccess(page);
    await askPublish(page);

    await dock(page).getByRole("button", { name: "Run matrix" }).click();
    await expect(dock(page).getByTestId("qadi-matrix-summary")).toHaveText("5 cells: 1 allowed, 4 denied.");
    const table = dock(page).getByRole("grid", { name: /^Permissions of .+ on a-001, by subject and action$/ });
    await expect(table.getByRole("columnheader")).toHaveText(["subject", "publish"]);
    // The four declared roles, then the candidate who holds none.
    await expect(table.getByRole("rowheader")).toHaveCount(5);
    for (const name of ["editor", "reporter", "reader", "auditor"]) {
      await expect(table.getByRole("rowheader", { name: `any subject holding role ${name}`, exact: true })).toHaveCount(1);
    }

    const editorCell = table.getByRole("gridcell", { name: "any subject holding role editor, publish: ALLOW, allowed." });
    await expect(editorCell).toHaveCount(1);
    await editorCell.click();
    const pane = dock(page).getByTestId("qadi-matrix-pane");
    await expect(pane.getByTestId("qadi-matrix-pane-title")).toContainText("publish");
    await expect(pane.getByTestId("qadi-matrix-explanation")).not.toBeEmpty();
    await expect(table.getByRole("gridcell", { name: /holding role reader, publish: DENY, denied\.$/ })).toHaveCount(1);
  });

  test("the editor, whose session holds the who-can permission, lists who is allowed and who is denied", async ({ page }) => {
    await signIn(page, "editor");
    const asked = watchWhoCan(page);
    const probed = page.waitForResponse((response) => new URL(response.url()).pathname === WHO_CAN);
    await openDock(page);
    await openAccess(page);
    expect((await probed).status(), "the grant is an exact 204").toBe(204);
    await expect(whoCanButton(page)).toBeVisible();
    expect(asked(), "the grant probe asked the route once").toBe(1);

    await askPublish(page);
    await whoCanButton(page).click();
    await dock(page).getByTestId("qadi-whocan-run-button").click();

    await expect(dock(page).getByTestId("qadi-whocan-summary")).toHaveText("1 of 5 candidates allowed, 4 denied.");
    await expect(dock(page).getByText("Allowed among 5 candidates (1)", { exact: true })).toBeVisible();
    const allowed = dock(page).getByTestId("qadi-whocan-allowed").getByTestId("qadi-whocan-sentence");
    await expect(allowed).toHaveCount(1);
    await expect(allowed).toContainText("any subject holding role editor — via ");
    const denied = dock(page).getByTestId("qadi-whocan-denied").getByTestId("qadi-whocan-sentence");
    await expect(denied).toHaveCount(4);
    for (const sentence of await denied.allTextContents()) expect(sentence).toContain(" — closest: ");
  });

  test("the editor arms a port fault from the Access tab: the run says it was measured under it, and Reset faults clears it and marks the grid stale", async ({ page }) => {
    await signIn(page, "editor");
    await openDock(page);
    await openAccess(page);
    await askPublish(page);

    await dock(page).getByTestId("qadi-faults-toggle").click();
    const row = dock(page).locator('[data-testid="qadi-fault-row"][data-port="AttributeResolver"]');
    await row.getByRole("button", { name: "Fail", exact: true }).click();
    await expect(dock(page).getByTestId("qadi-faults-summary")).toHaveText("1 port fault");
    await expect(dock(page).getByText("Under faults: AttributeResolver fails.")).toBeVisible();

    await dock(page).getByRole("button", { name: "Run matrix" }).click();
    // `publishArticle` reads no port, so the fault changes no verdict; the run still says it was measured under it.
    await expect(dock(page).getByTestId("qadi-matrix-summary")).toHaveText("5 cells: 1 allowed, 4 denied.");
    await expect(dock(page).getByTestId("qadi-matrix-line").filter({ hasText: "Under faults: AttributeResolver fails." })).toHaveCount(1);

    await dock(page).getByTestId("qadi-strip-reset-faults").click();
    await expect(dock(page).getByTestId("qadi-faults-summary")).toHaveText("no faults");
    await expect(row).toHaveAttribute("data-armed", "false");
    await expect(dock(page).getByTestId("qadi-matrix-tag")).toHaveText("stale");

    // The development dock draws the disclosure on the Simulator tab too.
    await tab(page, /^Simulator/).click();
    await expect(dock(page).getByTestId("qadi-faults-toggle")).toBeVisible();
  });

  for (const persona of ["reader", "auditor"] as const) {
    test(`the ${persona}'s dock has no Who can view, and the who-can route is asked at most once: the grant probe`, async ({ page }) => {
      await signIn(page, persona);
      const asked = watchWhoCan(page);
      await openDock(page);
      await openAccess(page);
      // The auditor reads the decision stream, so its probe is made and answered no grant; the reader is refused the stream
      // and the dock does not probe further. Either way no request follows the probe's own.
      if (persona === "auditor") await expect.poll(asked).toBe(1);
      const probes = asked();
      expect(probes, "the grant probe's own request, if one was made").toBeLessThanOrEqual(1);

      // Work the tab the way a granted viewer would, so a request the view would make has every chance to be made.
      await askPublish(page);
      await dock(page).getByRole("button", { name: "Run matrix" }).click();
      await expect(dock(page).getByTestId("qadi-matrix-summary")).toBeVisible();

      await expect(whoCanButton(page)).toHaveCount(0);
      await expect(dock(page).getByText(/who can/i)).toHaveCount(0);
      await expect(dock(page).getByTestId("qadi-whocan")).toHaveCount(0);
      expect(asked(), "no request to the who-can route after the grant probe").toBe(probes);
    });
  }
});
