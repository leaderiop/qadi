/**
 * The devtools showcase, walked: each story of the docs page, step by step as a reader would, in the running example.
 *
 * Every word the page quotes is found on screen in the crop it is quoted from, at both panel widths, so a reworded dock
 * or a changed example fails here before the page goes stale. `QADI_CAPTURES=write` also writes the images. The stories
 * and their rows are `apps/website/src/assets/devtools/captures.json`; a row with no walk fails its story.
 */
import { expect, test } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import { dock, openDock } from "../dock.ts";
import { openSized, readRows, readStamp, shoot, writing } from "../support/Captures.ts";
import type { Region, Stamp, Variant } from "../support/Captures.ts";

interface Walk {
  readonly page: Page;
  /** Chooses who the next page load is viewed as. */
  readonly viewingAs: (user: string) => Promise<void>;
  /** Checks the row's crop if this walk's panel width is one of the row's. */
  readonly shot: (name: string, region: Region) => Promise<void>;
}

/** A button of the dock, pressed by keyboard: `next dev`'s own overlay covers the dock's corner. */
const press = async (page: Page, name: string): Promise<void> => {
  await dock(page).getByRole("button", { name, exact: true }).focus();
  await page.keyboard.press("Enter");
};

const tab = async (page: Page, name: RegExp): Promise<void> => {
  await dock(page).getByRole("tab", { name }).click();
};

const logRows = (page: Page) => dock(page).locator('[role="rowgroup"] [role="row"]');

/** Opens the Log's rows for `who`, in order, until `found` says one is the row the step names. */
const openUntil = async (page: Page, who: string, found: () => Promise<boolean>): Promise<void> => {
  await tab(page, /^Log/);
  const rows = logRows(page).filter({ hasText: who });
  await expect(rows.first()).toBeVisible();
  for (let index = 0, count = await rows.count(); index < count; index += 1) {
    await tab(page, /^Log/);
    const id = await rows.nth(index).locator(".qd-col-id").evaluate((cell) => cell.firstChild?.textContent ?? "");
    await rows.nth(index).click();
    await expect(dock(page).getByTestId("qadi-inspector-id")).toHaveText(id);
    if (await found()) return;
  }
  throw new Error(`no row of ${who} is the one the step names`);
};

const whyNotReads = (page: Page, sentence: string) => async (): Promise<boolean> => {
  const view = dock(page).getByTestId("qadi-whynot");
  await expect(view).toBeVisible();
  return (await view.innerText()).includes(sentence);
};

const inspectorTo = (page: Page, lastTestId: string): Region => ({
  frame: dock(page).getByTestId("qadi-inspector"),
  first: dock(page).getByRole("tabpanel", { name: "Inspector" }).getByRole("tablist"),
  last: dock(page).getByTestId(lastTestId).last(),
});

/** The stories of the page, by the id of their heading. */
const stories: Readonly<Record<string, (walk: Walk) => Promise<void>>> = {
  "why-was-this-denied": async ({ page, shot, viewingAs }) => {
    await test.step("Open /newsroom as Yasmine: she may not publish the-tender", async () => {
      await viewingAs("yasmine");
      await page.goto("/newsroom");
      await expect(page.getByTestId("state-publish:the-tender")).toHaveAttribute("data-state", "Denied");
    });
    await test.step("As Hakim, open /newsroom and the dock", async () => {
      await viewingAs("hakim");
      await page.goto("/newsroom");
      await openDock(page);
    });
    await test.step("In Log, filter by the-tender and choose Deny", async () => {
      await dock(page).getByLabel("Filter decisions").fill("the-tender");
      await dock(page).getByRole("group", { name: "Verdict" }).getByRole("button", { name: "Deny" }).click();
    });
    await test.step("Open her rows until Why not reads: A deny row matched: the embargo has not lifted", async () => {
      await openUntil(page, "yasmine", whyNotReads(page, "A deny row matched: the embargo has not lifted"));
    });
    await test.step("Press Verify remedies: the permission does not suffice", async () => {
      await press(page, "Verify remedies");
      await expect(dock(page).getByTestId("qadi-whynot-remedy").first()).toContainText("does not suffice: still Deny");
      await shot("denied-by-a-rule", inspectorTo(page, "qadi-whynot-remedy"));
    });
  },
};

let stamp: Stamp | undefined;
test.beforeAll(() => {
  stamp = writing ? readStamp() : undefined;
});

const rows = readRows();

for (const story of new Set(rows.map((row) => row.story))) {
  test(`the story "${story}" walks as written and shows every word it quotes`, async ({ baseURL, browser }) => {
    const walk = stories[story];
    if (walk === undefined || baseURL === undefined) throw new Error(`no walk or no baseURL for ${story}`);
    const mine = rows.filter((row) => row.story === story);
    const taken = new Set<string>();
    for (const size of new Set(mine.flatMap((row) => [row.panel.wide, row.panel.narrow]))) {
      const { context, errors, page } = await openSized(browser, baseURL, size);
      await walk({
        page,
        viewingAs: (user) => asUser(context, baseURL, user),
        shot: async (name, region) => {
          const row = mine.find((one) => one.name === name);
          if (row === undefined) throw new Error(`no row ${name} in ${story}`);
          for (const variant of ["wide", "narrow"] satisfies ReadonlyArray<Variant>) {
            if (row.panel[variant] !== size) continue;
            await shoot(page, row, variant, region, stamp);
            taken.add(`${name} ${variant}`);
          }
        },
      });
      expect(errors).toEqual([]);
      await context.close();
    }
    expect([...taken].sort()).toEqual(mine.flatMap((row) => [`${row.name} narrow`, `${row.name} wide`]).sort());
  });
}

const asUser = (context: BrowserContext, baseURL: string, user: string) =>
  context.addCookies([{ name: "qadi-newsroom-user", value: user, url: baseURL }]);
