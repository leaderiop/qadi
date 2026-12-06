import type { Page } from "@playwright/test";
import { activeName, expect, setField, test } from "./fixtures.ts";

/** The worker chunk's URL pattern: Vite names it `worker-<hash>.js`, so the test routes the pattern, not a hash. */
const WORKER = "**/_astro/worker-*.js";

const stubWorker = (page: Page, body: string) =>
  page.route(WORKER, (route) => route.fulfill({ contentType: "text/javascript", body }));

/** Holds the worker script's request until `release()`, so a test can read the page while it is loading. */
const holdWorker = async (page: Page): Promise<() => void> => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(WORKER, async (route) => {
    await gate;
    await route.continue();
  });
  return release;
};

/** Records the `kind` of every message the page posts to a worker, in order, so a test counts requests. */
const recordPosts = (page: Page) =>
  page.addInitScript(() => {
    const posts: Array<string> = [];
    Object.defineProperty(window, "__posts", { value: posts });
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, message: unknown, ...rest: Array<never>) {
      posts.push(String((message as { kind?: unknown } | null)?.kind));
      return original.call(this, message, ...rest);
    };
  });

const posts = (page: Page): Promise<Array<string>> =>
  page.evaluate(() => [...(window as unknown as { __posts: Array<string> }).__posts]);

/** Whether the strip's selected tab is `name`, by `aria-selected` on all five. */
const selectedNames = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role="tab"]')]
      .filter((tab) => tab.getAttribute("aria-selected") === "true")
      .map((tab) => tab.id),
  );

test.describe("the tab strip", () => {
  test("the strip is one tab stop: Tab from Copy link lands on the selected tab and the next Tab leaves it", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#copy").focus();
    await page.keyboard.press("Tab");
    expect(await activeName(page)).toBe("tab-result");
    await page.keyboard.press("Tab");
    expect(await activeName(page)).toBe("explanation");
    // Every tab but the selected one is out of the tab order.
    await expect(page.locator('[role="tab"][tabindex="-1"]')).toHaveCount(4);
    await expect(page.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
  });

  test("ArrowRight and ArrowLeft move focus with wrapping and never select", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#panel-sql")).toBeVisible();
    await page.locator("#tab-sql").focus();
    await page.keyboard.press("ArrowRight");
    expect(await activeName(page)).toBe("tab-result");
    await page.keyboard.press("ArrowLeft");
    expect(await activeName(page)).toBe("tab-sql");
    await page.keyboard.press("ArrowLeft");
    expect(await activeName(page)).toBe("tab-who");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    expect(await activeName(page)).toBe("tab-result");
    // The focus moved four times and the selection stayed on SQL.
    expect(await selectedNames(page)).toEqual(["tab-sql"]);
    await expect(page.locator("#panel-sql")).toBeVisible();
    // The arrows up and down do nothing.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    expect(await activeName(page)).toBe("tab-result");
  });

  test("Home and End move focus to the first and last tab", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-diff").focus();
    await page.keyboard.press("End");
    expect(await activeName(page)).toBe("tab-sql");
    await page.keyboard.press("Home");
    expect(await activeName(page)).toBe("tab-result");
    expect(await selectedNames(page)).toEqual(["tab-result"]);
  });

  test("Enter and Space select the focused tab, and Shift+Tab from the panel returns to the selected tab", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").focus();
    await page.keyboard.press("Enter");
    expect(await selectedNames(page)).toEqual(["tab-assertions"]);
    // The panel is empty until plan 06 fills it, so it has no box; what selection controls is the attribute.
    await expect(page.locator("#panel-assertions")).not.toHaveAttribute("hidden", /.*/);
    await expect(page.locator("#panel-result")).toBeHidden();
    await page.locator("#tab-who").focus();
    await page.keyboard.press("Space");
    expect(await selectedNames(page)).toEqual(["tab-who"]);
    await page.locator("#tab-sql").focus();
    await page.keyboard.press("Enter");
    await page.locator("#dialect").focus();
    await page.keyboard.press("Shift+Tab");
    expect(await activeName(page)).toBe("tab-sql");
  });

  test("each tab names its panel and each panel names its tab", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await expect(page.locator('[role="tablist"]')).toHaveAttribute("aria-label", "Workbench views");
    const pairs = await page.evaluate(() =>
      [...document.querySelectorAll('[role="tab"]')].map((tab) => {
        const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
        return {
          label: tab.textContent,
          panelRole: panel?.getAttribute("role"),
          panelLabelledBy: panel?.getAttribute("aria-labelledby"),
          tab: tab.id,
        };
      }),
    );
    expect(pairs.map((pair) => pair.label)).toEqual(["Result", "Assertions", "Diff", "Who can", "SQL"]);
    for (const pair of pairs) {
      expect(pair.panelRole).toBe("tabpanel");
      expect(pair.panelLabelledBy).toBe(pair.tab);
    }
  });

  test("the selection never reaches the URL fragment, and a reload selects Result", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const before = page.url();
    await page.locator("#tab-sql").click();
    await expect(page.locator("#panel-sql")).toBeVisible();
    expect(page.url()).toBe(before);
    await page.reload({ waitUntil: "load" });
    expect(await selectedNames(page)).toEqual(["tab-result"]);
    await expect(page.locator("#panel-result")).toBeVisible();
    await expect(page.locator("#panel-sql")).toBeHidden();
  });

  test("the strip is five labels that fit, the longest beside Result, in a 280px row", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/playground/", { waitUntil: "load" });
    const boxes = await page.evaluate(() =>
      [...document.querySelectorAll('[role="tab"]')].map((tab) => {
        const box = tab.getBoundingClientRect();
        return { id: tab.id, left: box.left, right: box.right, top: box.top, height: box.height };
      }),
    );
    expect(boxes).toHaveLength(5);
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    const [result, assertions] = boxes;
    expect(assertions?.top).toBe(result?.top);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the strip and the four other panels are hidden, and the Result panel shows the build-time result", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await expect(page.locator("#tabs")).toBeHidden();
    for (const name of ["assertions", "diff", "who", "sql"]) await expect(page.locator(`#panel-${name}`)).toBeHidden();
    await expect(page.locator("#panel-result")).toBeVisible();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
    await expect(page.locator("#verdict .caption")).toHaveText("Computed when this page was built.");
  });
});

test.describe("when a tab computes", () => {
  test("selecting SQL posts one sql request, and a repeat with no edit posts none", async ({ page }) => {
    await recordPosts(page);
    await page.goto("/playground/", { waitUntil: "load" });
    expect(await posts(page)).toEqual([]);
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    expect(await posts(page)).toEqual(["sql"]);
    await page.locator("#tab-result").click();
    await page.locator("#tab-sql").click();
    await expect(page.locator("#panel-sql")).toBeVisible();
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(await posts(page)).toEqual(["sql"]);
    // The answer shown is the last one, not a blank.
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
  });

  test("editing the policy, then selecting SQL, posts one more", async ({ page }) => {
    await recordPosts(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    await page.locator("#tab-result").click();
    const policy = await page.locator("#policy").inputValue();
    await setField(page, "policy", `${policy} `);
    await page.locator("#tab-sql").click();
    await expect.poll(() => posts(page)).toEqual(["sql", "sql"]);
  });

  test("Run with SQL selected posts one run and one sql; with Result selected, only the run", async ({ page }) => {
    await recordPosts(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", /allow|deny/);
    expect(await posts(page)).toEqual(["run"]);
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    await page.locator("#run").click();
    await expect.poll(() => posts(page)).toEqual(["run", "sql", "run", "sql"]);
  });

  test("choosing a dialect with SQL shown posts one sql request", async ({ page }) => {
    await recordPosts(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    await page.locator("#dialect").selectOption("mysql");
    await expect.poll(() => posts(page)).toEqual(["sql", "sql"]);
    await page.locator("#dialect").selectOption("sqlite");
    await expect.poll(() => posts(page)).toEqual(["sql", "sql", "sql"]);
  });

  test("the Diff tab with no baseline, and a hidden tab, post nothing", async ({ page }) => {
    await recordPosts(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-diff").click();
    await page.locator("#tab-result").click();
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(await posts(page)).toEqual([]);
  });
});

/** The colour the page paints a real Deny with, read from the token, for the "never red" checks. */
const denyColor = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--deny-red)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

/** The colours of the SQL status block's mark and word. */
const statusColors = (page: Page) =>
  page.evaluate(() => {
    const mark = document.querySelector("#sql-status svg");
    const word = document.querySelector("#sql-status .word");
    const markStyle = mark === null ? undefined : getComputedStyle(mark);
    return {
      stroke: markStyle?.stroke,
      fill: markStyle?.fill,
      word: word === null ? undefined : getComputedStyle(word).color,
    };
  });

const expectNotRed = async (page: Page) => {
  const deny = await denyColor(page);
  const colors = await statusColors(page);
  // A status block with no mark would pass the two checks below by reading `undefined`, so the mark must be there.
  expect(colors.word).toBeDefined();
  expect(colors.stroke).toBeDefined();
  expect(colors.fill).toBeDefined();
  expect(colors.word).not.toBe(deny);
  expect(colors.stroke).not.toBe(deny);
  expect(colors.fill).not.toBe(deny);
};

/** The strip stays operable: choosing Result and then SQL again moves the selection both ways. */
const expectStripOperable = async (page: Page) => {
  await page.locator("#tab-result").click();
  expect(await selectedNames(page)).toEqual(["tab-result"]);
  await page.locator("#tab-sql").click();
  expect(await selectedNames(page)).toEqual(["tab-sql"]);
};

test.describe("every lifecycle state shows in the SQL tab's block", () => {
  test("Loading before the worker is ready, then the answer, with aria-busy on the result throughout", async ({
    page,
  }) => {
    const release = await holdWorker(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "loading");
    await expect(status.locator(".word")).toHaveText("Loading");
    await expect(status.locator(".sentence")).toHaveText("Loading the evaluator...");
    await expect(page.locator("#result")).toHaveAttribute("aria-busy", "true");
    await expectNotRed(page);
    // Neither the tabs nor the dialect select is disabled while it loads.
    await expect(page.locator("#dialect")).toBeEnabled();
    await expectStripOperable(page);
    release();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    await expect(page.locator("#result")).toHaveAttribute("aria-busy", "false");
    // The default preset restricts visible fields, so core's answer is the named refusal: a state, not a blank.
    await expect(status.locator(".word")).toHaveText("Not compilable");
  });

  test("Running while a request is outstanding, then Stopped after 3 s, and the next run respawns the worker", async ({
    page,
  }) => {
    await page.clock.install();
    await stubWorker(page, 'postMessage({ type: "ready" });');
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "running");
    await expect(status.locator(".word")).toHaveText("Running");
    await expect(status.locator(".sentence")).toHaveText("Compiling...");
    await expect(page.locator("#result")).toHaveAttribute("aria-busy", "true");
    await expectNotRed(page);

    await page.clock.runFor(3_000);
    await expect(status).toHaveAttribute("data-state", "stopped");
    await expect(status.locator(".word")).toHaveText("Stopped");
    await expect(status.locator(".sentence")).toHaveText(
      "Evaluation stopped after 3 s. The evaluator restarts on your next run; try a smaller or shallower input.",
    );
    await expect(page.locator("#result")).toHaveAttribute("aria-busy", "false");
    await expect(page.locator("#sql-fragment")).toBeHidden();
    await expectNotRed(page);

    // The strip stays operable, and asking the tab again starts a fresh worker that answers.
    await page.unroute(WORKER);
    await page.locator("#tab-result").click();
    expect(await selectedNames(page)).toEqual(["tab-result"]);
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
  });

  test("a throw inside the worker is Crashed with its message", async ({ page }) => {
    await stubWorker(
      page,
      'postMessage({ type: "ready" }); onmessage = () => { throw new Error("stub worker threw"); };',
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "crashed");
    await expect(status.locator(".word")).toHaveText("Crashed");
    await expect(status.locator(".sentence")).toHaveText("The evaluator crashed. It restarts on your next run.");
    await expect(status.locator(".mono")).toContainText("stub worker threw");
    await expect(page.locator("#result")).toHaveAttribute("aria-busy", "false");
    await expectNotRed(page);
    await expectStripOperable(page);
  });

  test("a defect reply is Crashed with the reply's message", async ({ page }) => {
    await stubWorker(
      page,
      'postMessage({ type: "ready" }); onmessage = (event) => postMessage({ type: "defect", id: event.data.id, message: "stub defect text" });',
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "crashed");
    await expect(status.locator(".mono")).toHaveText("stub defect text");
    await expectNotRed(page);
  });

  test("a worker that never says ready is Not loaded after 20 s, with Retry loading under the strip", async ({
    page,
  }) => {
    await page.clock.install();
    await stubWorker(page, "// never says ready");
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await page.clock.runFor(20_000);
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "not-loaded");
    await expect(status.locator(".word")).toHaveText("Not loaded");
    await expect(status.locator(".sentence")).toHaveText(
      "The evaluator did not load. Loading took longer than 20 s; check your connection, then choose Retry loading.",
    );
    await expectNotRed(page);
    const retry = page.locator("#retry");
    await expect(retry).toBeVisible();
    const strip = await page.locator("#tabs").boundingBox();
    const retryBox = await retry.boundingBox();
    expect(retryBox?.y ?? 0).toBeGreaterThan((strip?.y ?? 0) + (strip?.height ?? 0) - 1);
    await expectStripOperable(page);

    await page.unroute(WORKER);
    await retry.click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    await expect(retry).toBeHidden();
  });

  test("without Worker support it is Not loaded with the browser sentence and no Retry loading", async ({ page }) => {
    await page.addInitScript(() => {
      delete (window as { Worker?: unknown }).Worker;
    });
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "not-loaded");
    await expect(status.locator(".sentence")).toHaveText(
      "The evaluator did not load. This browser does not support Web Workers, which the evaluator needs. Open this page in a current browser.",
    );
    await expect(page.locator("#retry")).toBeHidden();
    await expectNotRed(page);
  });

  test("a stale reply to a superseded sql request never repaints the tab", async ({ page }) => {
    // The worker holds the first request and, on the second, answers the second and then the first.
    await stubWorker(
      page,
      `postMessage({ type: "ready" });
       const held = [];
       const reply = (id, text) => postMessage({ type: "outcome", id, outcome: { _tag: "Compiled", text, params: [], constant: null } });
       onmessage = (event) => {
         held.push(event.data.id);
         if (held.length === 2) { reply(held[1], "newest fragment"); reply(held[0], "stale fragment"); }
       };`,
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "running");
    await page.locator("#dialect").selectOption("mysql");
    await expect(page.locator("#sql-text")).toHaveText("newest fragment");
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
    await expect(page.locator("#sql-text")).toHaveText("newest fragment");
  });
});
