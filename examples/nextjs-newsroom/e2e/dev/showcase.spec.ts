/**
 * The devtools showcase, walked: each story of the docs page, step by step as a reader would, in the running example.
 *
 * Every word a row of `apps/website/src/assets/devtools/captures.json` quotes is found on screen in that row's crop, at
 * both panel widths, so a reworded dock or a changed example fails here before the page goes stale. The other words the
 * page quotes are not all looked for here: step 36 (`node scripts/check-website-claims.mjs`) holds them to the sources.
 * `QADI_CAPTURES=write` also writes the images. The stories and their rows are that manifest; a row with no walk fails
 * its story.
 */
import { expect, test } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import { dock, grid, openDock } from "../dock.ts";
import { openSized, readRows, readStamp, shoot, writing } from "../support/Captures.ts";
import type { Region, Stamp, Variant } from "../support/Captures.ts";

interface Walk {
  readonly page: Page;
  /** Chooses who the next page load is viewed as. */
  readonly viewingAs: (user: string) => Promise<void>;
  /** Checks the row's crop if this walk's panel width is one of the row's. */
  readonly shot: (name: string, region: Region) => Promise<void>;
  /** Whether this is the story's first panel width: a step that adds to what both widths read runs only there. */
  readonly first: boolean;
  /** Holds `lines` to be what the story read at its other panel width, so that two crops of a row say the same. */
  readonly sameAtBothWidths: (lines: ReadonlyArray<string>) => void;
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

/** Opens the Trace sub-view of the row just opened, and says whether its table lists the port. */
const traceLists = (page: Page, port: string) => async (): Promise<boolean> => {
  await dock(page).getByRole("tabpanel", { name: "Inspector" }).getByRole("tab", { name: "Trace" }).click();
  // A decision answered from the cache has one sentence and no table.
  const view = dock(page).getByTestId("qadi-trace").or(dock(page).getByTestId("qadi-trace-sentence"));
  await expect(view).toBeVisible();
  return (await view.innerText()).includes(port);
};

const card = (page: Page, frame: string, testId: string): Region => {
  const only = dock(page).getByTestId(testId);
  return { frame: dock(page).getByTestId(frame), first: only, last: only };
};

const inspectorTo = (page: Page, lastTestId: string): Region => ({
  frame: dock(page).getByTestId("qadi-inspector"),
  first: dock(page).getByRole("tabpanel", { name: "Inspector" }).getByRole("tablist"),
  last: dock(page).getByTestId(lastTestId).last(),
});

/** The stories of the page, by the id of their heading. */
const stories: Readonly<Record<string, (walk: Walk) => Promise<void>>> = {
  "before-you-start": async ({ page, shot, viewingAs }) => {
    await test.step("Open /newsroom as Yasmine, then as Hakim, and open the dock", async () => {
      await viewingAs("yasmine");
      await page.goto("/newsroom");
      await expect(page.getByTestId("state-publish:the-tender")).toHaveAttribute("data-state", "Denied");
      await viewingAs("hakim");
      await page.goto("/newsroom");
      await openDock(page);
      // Nothing typed, pressed or selected. A long log follows its newest row, so it is scrolled to its first rows,
      // which both panel widths share. The scroll holds once the dock has seen it: a frame after it, not at once.
      await expect(logRows(page).nth(5)).toBeVisible();
      await expect(async () => {
        const held = await grid(page).evaluate(async (element) => {
          element.scrollTop = 0;
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          return element.scrollTop;
        });
        expect(held).toBe(0);
      }).toPass();
      // The header is row 1: these are the first and the fourth decision. A sixth would put the wide image over its
      // weight limit, and a fifth within a few bytes of it.
      const row = (index: number) => grid(page).locator(`[role="row"][aria-rowindex="${index}"]`);
      await expect(row(2)).toBeInViewport();
      const last = row(5);
      const tabs = dock(page).getByRole("tablist");
      await shot("dock-log", { frame: tabs, first: tabs, last, grid: true, flush: true });
    });
  },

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
    await test.step("In Log, filter by yasmine and open her rows until Why not reads: 1 requirement away: source:read", async () => {
      await tab(page, /^Log/);
      await dock(page).getByLabel("Filter decisions").fill("yasmine");
      await openUntil(page, "yasmine", whyNotReads(page, "1 requirement away: source:read"));
    });
    await test.step("Press Verify remedies: with the permission this would allow", async () => {
      await press(page, "Verify remedies");
      await expect(dock(page).getByTestId("qadi-whynot-remedy").first()).toContainText("verified: this would allow");
      await shot("remedy-verified", inspectorTo(page, "qadi-whynot-remedy"));
    });
  },

  "which-port-was-slow-or-failed": async ({ first, page, sameAtBothWidths, shot, viewingAs }) => {
    const simulator = dock(page).getByTestId("qadi-simulator");
    const result = dock(page).getByTestId("qadi-simulator-result");
    const fault = dock(page).getByRole("group", { name: "Fault for AttributeResolver" });
    await test.step("As Hakim, open /newsroom, the dock and Simulator", async () => {
      await viewingAs("hakim");
      await page.goto("/newsroom");
      await openDock(page);
      await tab(page, /^Simulator/);
    });
    await test.step('Choose the policy inGoodStanding, the subject id hakim and the resolver attribute standing:"good"', async () => {
      await dock(page).getByRole("combobox", { name: "Policy" }).selectOption({ label: "inGoodStanding" });
      await dock(page).getByLabel("id", { exact: true }).fill("hakim");
      await dock(page).getByLabel("Add resolver attributes").fill('standing:"good"');
      await page.keyboard.press("Enter");
    });
    await test.step("Press Show port faults, choose Fail for AttributeResolver and press Run", async () => {
      await press(page, "Show port faults");
      await fault.getByRole("button", { name: "Fail", exact: true }).click();
      await press(page, "Run");
      await expect(result).toContainText("ERROR");
      await shot("port-fails", card(page, "qadi-simulator", "qadi-simulator-result"));
    });
    await test.step("Choose Deterministic clock and Slow, then press Run: the run finishes", async () => {
      await press(page, "Deterministic clock");
      await fault.getByRole("button", { name: "Slow", exact: true }).click();
      await press(page, "Run");
      await expect(result).toContainText("2000 virtual ms");
      await expect(simulator.getByTestId("qadi-simulator-run")).not.toHaveAttribute("aria-disabled", "true");
    });
    // Once: each visit adds port calls, and the second width reads the same log, so both `port-wired` crops list the same.
    if (first) {
      await test.step("As Nadia, open /edge/divergent", async () => {
        await viewingAs("nadia");
        await page.goto("/edge/divergent");
        await expect(page.getByTestId("state-standing")).toHaveAttribute("data-state", "Denied");
      });
    }
    await test.step("As Hakim, open /newsroom and the dock; in Log, filter by nadia", async () => {
      await viewingAs("hakim");
      await page.goto("/newsroom");
      await openDock(page);
      await dock(page).getByLabel("Filter decisions").fill("nadia");
    });
    await test.step("Open her rows until Trace lists AttributeResolver: the call answered", async () => {
      await openUntil(page, "nadia", traceLists(page, "AttributeResolver"));
      const table = dock(page).getByTestId("qadi-trace-table");
      await expect(table).toContainText("answered");
      // Whole at this panel width: nothing of it scrolls away.
      expect(await table.evaluate((element) => element.scrollWidth - (element.parentElement?.clientWidth ?? 0))).toBeLessThanOrEqual(0);
      await shot("port-call", inspectorTo(page, "qadi-trace-row"));
    });
    await test.step("Open Services: the AttributeResolver card and its recent calls", async () => {
      await tab(page, /^Services/);
      const port = dock(page).locator('[data-testid="qadi-port"][data-port="AttributeResolver"]');
      await expect(port).toContainText("standing → a value");
      await shot("port-wired", { frame: dock(page).getByTestId("qadi-services"), first: port, last: port });
      const lines = await port.getByTestId("qadi-port-calls").locator(":scope > *").allInnerTexts();
      sameAtBothWidths(lines.map((line) => line.replace(/[\d.]+ ms/, "").replace(/\s+/g, " ").trim()));
    });
  },

  "what-did-the-server-render-and-what-did-hydration-change": async ({ page, shot, viewingAs }) => {
    const rate = dock(page).getByTestId("qadi-hydration-rate");
    await test.step("As Hakim, open /edge/divergent, the dock and Guards", async () => {
      await viewingAs("hakim");
      await page.goto("/edge/divergent");
      await expect(page.getByTestId("state-standing")).toHaveAttribute("data-state", "Denied");
      await openDock(page);
      await tab(page, /^Guards/);
      await expect(rate).toHaveText("1 of 1 re-checked question disagreed with the server.");
      await shot("hydration-counts", card(page, "qadi-questions", "qadi-hydration"));
    });
    await test.step("In Log, filter by the evaluation id of the rows marked differs", async () => {
      await tab(page, /^Log/);
      const differ = logRows(page).filter({ hasText: "differs" });
      await expect(differ).toHaveCount(2);
      const id = await differ.first().locator(".qd-col-id").evaluate((cell) => cell.firstChild?.textContent ?? "");
      await dock(page).getByLabel("Filter decisions").fill(id);
      await expect(logRows(page)).toHaveCount(2);
      await expect(logRows(page).filter({ hasText: "Server" })).toContainText("ALLOW");
      await expect(logRows(page).filter({ hasText: "Client" })).toContainText("DENY");
      const grid = dock(page).getByRole("grid", { name: "Decisions" });
      await shot("pair-differs", { frame: grid, first: grid.getByRole("row").first(), last: logRows(page).last(), grid: true });
    });
  },

  "replay-this-decision-with-a-different-subject": async ({ page, shot, viewingAs }) => {
    await test.step("Open /newsroom as Yasmine: she may not read night-shift", async () => {
      await viewingAs("yasmine");
      await page.goto("/newsroom");
      await expect(page.getByTestId("state-read:night-shift")).toHaveAttribute("data-state", "Denied");
    });
    await test.step("As Hakim, open /newsroom and the dock; in Log, filter by night-shift and choose Deny", async () => {
      await viewingAs("hakim");
      await page.goto("/newsroom");
      await openDock(page);
      await dock(page).getByLabel("Filter decisions").fill("night-shift");
      await dock(page).getByRole("group", { name: "Verdict" }).getByRole("button", { name: "Deny" }).click();
    });
    await test.step("Open her rows until Why not reads: 3 branches could have allowed", async () => {
      await openUntil(page, "yasmine", whyNotReads(page, "3 branches could have allowed"));
    });
    await test.step("Press Replay in simulator: the card lists what is yours to supply", async () => {
      await press(page, "Replay in simulator");
      await expect(dock(page).getByTestId("qadi-unseeded")).toBeVisible();
      await shot("yours-to-supply", card(page, "qadi-simulator", "qadi-unseeded"));
    });
    await test.step("Add the role Editor and press Run: ALLOW", async () => {
      await dock(page).getByLabel("Add roles").fill("Editor");
      await page.keyboard.press("Enter");
      await press(page, "Run");
      await expect(dock(page).getByTestId("qadi-simulator-result")).toContainText("ALLOW");
      await shot("allowed-as-editor", card(page, "qadi-simulator", "qadi-simulator-result"));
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
    let lines: ReadonlyArray<string> | undefined;
    let first = true;
    for (const size of new Set(mine.flatMap((row) => [row.panel.wide, row.panel.narrow]))) {
      const { context, errors, page } = await openSized(browser, baseURL, size);
      await walk({
        first,
        page,
        sameAtBothWidths: (read) => {
          lines ??= read;
          expect(read).toEqual(lines);
        },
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
      first = false;
    }
    expect([...taken].sort()).toEqual(mine.flatMap((row) => [`${row.name} narrow`, `${row.name} wide`]).sort());
  });
}

const asUser = (context: BrowserContext, baseURL: string, user: string) =>
  context.addCookies([{ name: "qadi-newsroom-user", value: user, url: baseURL }]);

/**
 * `next dev` runs in React's Strict Mode, which calls the provider's state initialiser twice on each render of it, and
 * that initialiser is what counts a seed. So one seeded question is never counted once here, and the page quotes no
 * count; `../hydration-counts.spec.ts` holds the production build to one or more. A render React starts again counts two more.
 */
test("the development build counts one seeded question at every run of the provider's initialiser", async ({ baseURL, context, page }) => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  await asUser(context, baseURL, "hakim");
  await page.goto("/edge/divergent");
  await openDock(page);
  await tab(page, /^Guards/);
  await expect(dock(page).getByTestId("qadi-hydration-rate")).toBeVisible();
  const counts = await dock(page).getByTestId("qadi-hydration").innerText();
  const seeded = Number(/(\d+)\s*seeded/.exec(counts)?.[1]);
  expect(seeded).toBeGreaterThanOrEqual(2);
  expect(seeded % 2).toBe(0);
  expect(counts).toMatch(/1\s*re-checked\s*1\s*mismatched/);
});
