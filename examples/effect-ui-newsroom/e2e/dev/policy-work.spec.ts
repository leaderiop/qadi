/**
 * The policy-work dock of the development build (ADR-QD-247, DVPOL-01 to DVPOL-05).
 *
 * Pins, the exported test, the policy diff, coverage, the remedies grant's limit and impact replay, each observed in Chromium
 * on the page a host application serves. The dock decides nothing here: every claim is a sentence or a mark the
 * dock draws, found by role or by the test id its component owns.
 *
 * Signing in is `page.request.post("/session", ...)`, which fills the cookie jar the page uses. A pin is kept in
 * the browser's `localStorage` under the eager mount, and each test has its own browser context, so no pin
 * outlives its test.
 */
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { articles, karimPoliticsDraft } from "../../src/domain/articles.ts";
import type { Persona } from "../../src/domain/users.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** An article anyone may read: `readArticle` allows it on its first branch and never reaches the other two. */
const PUBLISHED = articles.find((article) => article.status === "published")?.id ?? "a-001";

/**
 * The text `Copy as test` writes for the pin `pinEditorPublish` makes and `Allow` expects. It is `test/PinExport.test.ts`
 * itself, so the same file is the golden this spec compares the dock's block with and a test vitest runs against
 * `src/domain/policies.ts`: the dock resolves the pin's name through the catalogue it was handed and runs the question, so
 * the case reproduces, and a drift in the catalogue's import path or in `catalog.ref` fails the example's `pnpm test`.
 */
const PIN_EXPORT = readFileSync(new URL("../../test/PinExport.test.ts", import.meta.url), "utf8");

/** The sentence a viewer without the remedies grant reads in the diff's limits: no question was synthesised for it. */
const STRENGTHENING_WITHHELD =
  "No question was synthesised to reach new branches: that needs the remedies permission, which this viewer does not have. Only known questions and their weakenings were compared.";

/** `publishArticle` as the Policies tab's JSON pane shows it, and the draft that lets a reader publish too. */
const READER_MAY_PUBLISH = JSON.stringify({
  _tag: "AnyOf",
  policies: [
    { _tag: "HasRole", role: "editor" },
    { _tag: "HasRole", role: "reader" },
  ],
  fieldStrategy: "First",
});

/** A draft under which the editor `pinEditorPublish` pins is no longer allowed. */
const ONLY_ADMINS_PUBLISH = JSON.stringify({ _tag: "HasRole", role: "admin" });

/**
 * A draft that reads only what every recorded decision of `publishArticle` answered (whether the subject is an editor), and
 * says the opposite: the reader's refused publish is allowed under it, and each editor's allowed one is refused. A draft that
 * asked about the reader would ask what no record answered, and replay would leave those records out.
 */
const NOT_EDITORS_PUBLISH = JSON.stringify({ _tag: "Not", policy: { _tag: "HasRole", role: "editor" } });

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The development page's pill, then the open dock. */
const openDock = async (page: Page): Promise<Locator> => {
  await page.goto(ARTICLE);
  return await openedDock(page);
};

/** Opens the dock on the page that is loaded. */
const openedDock = async (page: Page): Promise<Locator> => {
  await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });
  await page.locator('button[data-focus="pill"]').click();
  const dock = page.getByRole("region", { name: "Qadi devtools" });
  await expect(dock).toBeVisible();
  return dock;
};

/** The panel of a tab, after the tab is pressed. */
const panelOf = async (dock: Locator, tab: string | RegExp, panel: string | RegExp): Promise<Locator> => {
  await dock.getByRole("tab", { name: tab }).click();
  const shown = dock.getByRole("tabpanel", { name: panel });
  await expect(shown).toBeVisible();
  return shown;
};

/** The Simulator's form filled as `subject` holding `role` asking to `publish`. */
const askPublish = async (dock: Locator, subject: string, role: string): Promise<Locator> => {
  const simulator = await panelOf(dock, "Simulator", "Simulator");
  await simulator.getByTestId("qadi-simulator-policy").selectOption({ label: "publishArticle" });
  await simulator.getByTestId("qadi-subject-id").fill(subject);
  await simulator.getByLabel("Add roles").fill(role);
  await simulator.getByLabel("Add roles").press("Enter");
  await simulator.getByTestId("qadi-action").fill("publish");
  return simulator;
};

/** The Simulator, asked whether an editor may publish, and the question pinned. Answers the pin's label. */
const pinEditorPublish = async (dock: Locator): Promise<string> => {
  const simulator = await askPublish(dock, "omar", "editor");
  await simulator.getByTestId("qadi-simulator-pin").click();
  const pins = await panelOf(dock, /^Pins/, /^Pins/);
  const card = pins.getByTestId("qadi-pin");
  await expect(card).toHaveCount(1);
  return (await card.locator(".qd-strong").first().innerText()).trim();
};

/** The reader attempts the publish only an editor may make: the server refuses it and records the denial. */
const readerIsRefused = async (page: Page): Promise<void> => {
  await signIn(page, "reader");
  expect((await page.request.post(`/api/articles/${karimPoliticsDraft.id}/publish`)).status()).toBe(403);
};

/** The Policies tab with `name` chosen in its rail, and `json` loaded as the draft of it. Answers the tab's panel. */
const draftOf = async (dock: Locator, name: string, json: string): Promise<Locator> => {
  const policies = await panelOf(dock, "Policies", /^Policies/);
  await policies.getByTestId("qadi-policy-rail-item").filter({ hasText: name }).first().click();
  await policies.getByRole("button", { name: "JSON", exact: true }).click();
  await policies.getByTestId("qadi-policy-json").fill(json);
  await policies.getByTestId("qadi-policy-load").click();
  await expect(policies.getByTestId("qadi-view-diff")).not.toHaveAttribute("aria-disabled", "true");
  return policies;
};

/** The Diff view of a loaded draft, run, with its summary drawn. */
const diffRun = async (policies: Locator): Promise<Locator> => {
  await policies.getByTestId("qadi-view-diff").click();
  const diff = policies.getByTestId("qadi-diff");
  await diff.getByTestId("qadi-diff-run").click();
  await expect(diff.getByTestId("qadi-diff-summary")).toBeVisible({ timeout: 30_000 });
  return diff;
};

test.describe("policy work in the Effect UI newsroom's development dock", () => {
  test("a pin made in the Simulator survives a page reload", async ({ page }) => {
    await signIn(page, "editor");
    const dock = await openDock(page);
    const label = await pinEditorPublish(dock);
    expect(label).toBe("omar · publish · no resource");

    await page.reload();
    const reopened = await openedDock(page);
    const pins = await panelOf(reopened, /^Pins/, /^Pins/);
    await expect(pins.getByTestId("qadi-pin")).toHaveCount(1);
    await expect(pins.getByTestId("qadi-pin").first()).toContainText(label);
  });

  test("a pin's draft badge changes when the draft of its policy changes its verdict", async ({ page }) => {
    await signIn(page, "editor");
    const dock = await openDock(page);
    await pinEditorPublish(dock);
    const badges = (await panelOf(dock, /^Pins/, /^Pins/)).getByTestId("qadi-pin").locator(".qd-pin-badges");
    await expect(badges).toContainText(/allow/i);
    await expect(badges).not.toContainText("draft");

    await draftOf(dock, "publishArticle", ONLY_ADMINS_PUBLISH);
    const pins = await panelOf(dock, /^Pins/, /^Pins/);
    await expect(pins.getByTestId("qadi-pin").locator(".qd-pin-badges")).toContainText(/allow\s*draft\s*deny/i);
  });

  test("Copy as test shows the export block the test file holds", async ({ page }) => {
    await signIn(page, "editor");
    const dock = await openDock(page);
    await pinEditorPublish(dock);
    const pins = await panelOf(dock, /^Pins/, /^Pins/);
    await pins.getByRole("button", { name: "Allow", exact: true }).click();
    await pins.getByTestId("qadi-pin-copy").click();
    // The block's own text is the claim; the clipboard is not read.
    await expect(pins.getByTestId("qadi-test-export-text")).toBeVisible();
    expect(await pins.getByTestId("qadi-test-export-text").textContent()).toBe(PIN_EXPORT);
  });

  test("a draft that lets the reader publish is listed as a widening that names the reader", async ({ page }) => {
    await signIn(page, "editor");
    const dock = await openDock(page);
    // The Simulator's own question is the first the diff asks, so the reader it holds is the row's witness: the other
    // questions are the log's, which every spec adds to.
    await askPublish(dock, "yasmine", "reader");
    const policies = await draftOf(dock, "publishArticle", READER_MAY_PUBLISH);
    const diff = await diffRun(policies);

    const widenings = diff.getByTestId("qadi-diff-widenings");
    await expect(widenings).toBeVisible();
    const row = widenings.getByTestId("qadi-diff-row").first();
    await expect(row).toContainText("through reader");
    await expect(row).toContainText("Witness: yasmine · publish");
    // The editor holds the remedies grant, so nothing is withheld from its diff.
    await expect(diff.getByTestId("qadi-diff-limits")).not.toContainText(STRENGTHENING_WITHHELD);
  });

  test("with Coverage on after a recorded decision, a branch it never reached reads as not reached this session", async ({ page, request }) => {
    await signIn(page, "editor");
    const dock = await openDock(page);
    const policies = await panelOf(dock, "Policies", /^Policies/);
    await policies.getByTestId("qadi-policy-rail-item").filter({ hasText: "readArticle" }).first().click();
    await policies.getByTestId("qadi-coverage-toggle").click();
    // The page's own decisions and the earlier specs' are in the window, so the window starts over, and then one reader reads
    // a published article: its first branch answers, and the two after it are not asked.
    await policies.getByRole("button", { name: "Reset coverage" }).click();
    await expect(policies.getByTestId("qadi-coverage-confirm")).toBeVisible();
    await policies.getByRole("button", { name: "Reset coverage" }).click();
    await expect(policies.getByTestId("qadi-coverage-confirm")).toHaveCount(0);
    // A request context of its own, so the dock's session stays the editor's.
    expect((await request.post("/session", { data: { user: "reader" } })).status()).toBe(204);
    expect((await request.get(`/api/articles/${PUBLISHED}`)).status()).toBe(200);

    const unreached = policies.locator(".qd-cov--unreached").filter({ hasText: "not reached this session" });
    await expect(unreached.first()).toBeVisible({ timeout: 20_000 });
    await expect(policies.locator(".qd-cov--reached").first()).toBeVisible();
    await expect(policies.getByTestId("qadi-coverage-summary")).toContainText(/2 of 4 nodes of readArticle/);
  });

  test("the auditor's diff states that its strengthenings were withheld", async ({ page }) => {
    await signIn(page, "auditor");
    const dock = await openDock(page);
    const diff = await diffRun(await draftOf(dock, "publishArticle", READER_MAY_PUBLISH));

    await expect(diff.getByTestId("qadi-diff-limits")).toContainText(STRENGTHENING_WITHHELD);
  });

  test("Replay decisions replays the recorded decisions through a draft that flips one", async ({ page }) => {
    await readerIsRefused(page);
    await signIn(page, "editor");
    const dock = await openDock(page);
    const policies = await draftOf(dock, "publishArticle", NOT_EDITORS_PUBLISH);
    await policies.getByTestId("qadi-view-diff").click();
    const replay = policies.getByTestId("qadi-replay");
    await expect(replay).toBeVisible();
    await replay.getByTestId("qadi-replay-run").click();

    await expect(replay.getByTestId("qadi-replay-summary")).toBeVisible({ timeout: 30_000 });
    const scope = await replay.getByTestId("qadi-replay-scope").innerText();
    const counts = /Replayed (\d+) of (\d+) recorded decisions? of /.exec(scope);
    expect(counts, `the scope line reads "${scope}"`).not.toBeNull();
    expect(Number(counts?.[1])).toBeGreaterThanOrEqual(1);
    expect(Number(counts?.[1])).toBeLessThanOrEqual(Number(counts?.[2]));

    // The log holds every spec's decisions of this policy, so the flips are counted from the summary and not assumed: the
    // reader's refusal, which this test made, is one of them.
    const summary = await replay.getByTestId("qadi-replay-summary").innerText();
    const changed = /^(\d+) changed of (\d+) compared/.exec(summary);
    expect(changed, `the summary reads "${summary}"`).not.toBeNull();
    await expect(replay.getByTestId("qadi-replay-flip")).toHaveCount(Number(changed?.[1]));
    await expect(replay.getByTestId("qadi-replay-flip").filter({ hasText: "yasmine" }).first()).toBeVisible();
  });
});
