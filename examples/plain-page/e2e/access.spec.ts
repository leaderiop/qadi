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
import { addChip, allowProbe, dock, openAccess } from "./dock.ts";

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
