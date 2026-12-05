import { expect, stubFontHosts, test } from "./fixtures.ts";

/** The ceiling for the median cold first decision, in milliseconds (PLAY-01). */
const BUDGET_MS = 1_500;
const RUNS = 5;

const median = (figures: ReadonlyArray<number>): number => {
  const sorted = [...figures].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
};

/**
 * One cold first decision: a fresh context (empty cache), the page loaded, then the time from the click on Run
 * to the verdict reading `allow`. The worker is created on that first submit, so its spawn, its module load and
 * the evaluation are all inside the figure.
 */
const coldDecision = async (
  browser: import("@playwright/test").Browser,
  throttle: number | undefined,
): Promise<number> => {
  const context = await browser.newContext();
  await stubFontHosts(context);
  try {
    const page = await context.newPage();
    if (throttle !== undefined) {
      const session = await context.newCDPSession(page);
      await session.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    }
    await page.goto("/playground/", { waitUntil: "load" });
    const started = await page.evaluate(() => performance.now());
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow", { timeout: 30_000 });
    const finished = await page.evaluate(() => performance.now());
    return finished - started;
  } finally {
    await context.close();
  }
};

test("the median cold first decision is within budget", async ({ browser }) => {
  const plain: Array<number> = [];
  for (let run = 0; run < RUNS; run++) plain.push(await coldDecision(browser, undefined));
  const plainMedian = median(plain);
  console.log(`cold-start: unthrottled runs ms = ${plain.map((ms) => ms.toFixed(1)).join(", ")}`);
  console.log(`cold-start: unthrottled median ms = ${plainMedian.toFixed(1)} (budget ${BUDGET_MS})`);

  const throttled: Array<number> = [];
  for (let run = 0; run < RUNS; run++) throttled.push(await coldDecision(browser, 4));
  console.log(`cold-start: 4x throttled runs ms = ${throttled.map((ms) => ms.toFixed(1)).join(", ")}`);
  console.log(`cold-start: 4x throttled median ms = ${median(throttled).toFixed(1)} (information only)`);

  // The message carries the five runs, so a failing median shows which run was slow.
  expect(plainMedian, `unthrottled runs ms = ${plain.map((ms) => ms.toFixed(1)).join(", ")}`).toBeLessThanOrEqual(BUDGET_MS);
});
