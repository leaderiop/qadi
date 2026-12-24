import type { Page } from "@playwright/test";
import { expect, focusField, getField, setField, test } from "./fixtures.ts";

/** The width the UI-SPEC's backstops name: the narrowest phone the page promises to fit. */
test.use({ viewport: { width: 320, height: 700 } });

/** The page scrolls sideways when its document is wider than the window. */
const overflowX = (page: Page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));

const expectNoSidewaysScroll = async (page: Page) => {
  const { scrollWidth, innerWidth } = await overflowX(page);
  expect(innerWidth).toBe(320);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
};

/** A long policy text, built from a recipe so the spec holds the rule and not 60,000 characters of it. */
type Recipe = { readonly kind: "role"; readonly length: number } | { readonly kind: "allOf"; readonly levels: number };

const policyText = (recipe: Recipe): string =>
  recipe.kind === "role"
    ? `{"_tag":"HasRole","role":"${"a".repeat(recipe.length)}"}`
    : `${`{"_tag":"AllOf","policies":[`.repeat(recipe.levels)}{"_tag":"HasRole","role":"editor"}${`],"fieldStrategy":"Intersection"}`.repeat(recipe.levels)}`;

const setPolicy = (page: Page, recipe: Recipe) => setField(page, "policy", policyText(recipe));

test("the page does not scroll sideways at 320px, and the textareas keep wrap=off", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await expectNoSidewaysScroll(page);
  for (const id of ["policy", "subject", "resource"]) {
    await expect(page.locator(`#${id}`)).toHaveAttribute("wrap", "off");
  }
});

test("a 60,000-character policy and engine message wrap or scroll inside their own boxes", async ({
  page,
  editorMode,
}) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await setPolicy(page, { kind: "role", length: 60_000 });
  await page.locator("#run").click();
  const verdict = page.locator("#verdict");
  await expect(verdict).toHaveAttribute("data-state", "deny");

  await expectNoSidewaysScroll(page);
  // The field scrolls inside itself: the textarea, or the editor's scroller that replaced it.
  const scroller = editorMode === "editor" ? "#policy + div .cm-scroller" : "#policy";
  const policy = await page.locator(scroller).evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  // The textarea scrolls sideways (wrap="off"); the editor wraps the line, so its text scrolls down inside the box.
  if (editorMode === "editor") {
    expect(policy.scrollWidth).toBeLessThanOrEqual(policy.clientWidth);
    expect(policy.scrollHeight).toBeGreaterThan(policy.clientHeight);
  } else {
    expect(policy.scrollWidth).toBeGreaterThan(policy.clientWidth);
  }
  // The card's engine text wraps: its computed rules say so and the card has no sideways overflow of its own.
  const engine = await verdict.locator(".engine-text").evaluate((element) => {
    const computed = getComputedStyle(element);
    return { whiteSpace: computed.whiteSpace, overflowWrap: computed.overflowWrap, length: element.textContent?.length ?? 0 };
  });
  expect(engine.whiteSpace).toBe("pre-wrap");
  expect(engine.overflowWrap).toBe("anywhere");
  expect(engine.length).toBeGreaterThan(60_000);
  const card = await verdict.evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
  expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
  // The Explanation panel scrolls inside itself for the long line.
  const explanation = await page.locator("#explanation").evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(explanation.scrollWidth).toBeGreaterThan(explanation.clientWidth);
});

test("the longest preset title fits the select at 16px without widening the page", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#preset").selectOption("publish-needs-action");
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
  await expect(page.locator("#preset option:checked")).toHaveText("Publishing needs the publish action");
  const select = await page.locator("#preset").evaluate((element) => ({
    right: element.getBoundingClientRect().right,
    fontSize: getComputedStyle(element).fontSize,
    innerWidth: window.innerWidth,
  }));
  expect(select.right).toBeLessThanOrEqual(select.innerWidth);
  expect(select.fontSize).toBe("16px");
  await expectNoSidewaysScroll(page);
});

test("Run policy and Copy link sit side by side, 44px tall and unclipped", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const boxes = await page.evaluate(() =>
    ["run", "copy"].map((id) => {
      const element = document.getElementById(id);
      if (element === null) throw new Error(`#${id} is missing`);
      const box = element.getBoundingClientRect();
      return {
        id,
        top: box.top,
        height: box.height,
        left: box.left,
        right: box.right,
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        innerWidth: window.innerWidth,
      };
    }),
  );
  const [run, copy] = boxes;
  if (run === undefined || copy === undefined) throw new Error("missing a button");
  expect(Math.abs(run.top - copy.top)).toBeLessThan(1);
  expect(run.right).toBeLessThanOrEqual(copy.left);
  for (const box of boxes) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(box.innerWidth);
  }
  await expectNoSidewaysScroll(page);
});

test("a 64-level AllOf Allow gives a Trace panel capped at 480px, scrollable and focusable", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await setPolicy(page, { kind: "allOf", levels: 64 });
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

  const trace = page.locator("#trace");
  const box = await trace.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  expect(box.height).toBeLessThanOrEqual(480);
  expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
  await expect(trace).toHaveAttribute("tabindex", "0");
  await expect(trace).toHaveAttribute("role", "region");
  const heading = ((await page.locator("#trace-h").textContent()) ?? "").trim();
  expect(heading).not.toBe("");
  await expect(trace).toHaveAttribute("aria-label", heading);
  await expectNoSidewaysScroll(page);
});

test("the empty-state line wraps inside both panels at 320px, while real trace text keeps scrolling", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await setField(page, "policy", "");
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
  for (const id of ["explanation", "trace"]) {
    const empty = page.locator(`#${id}`);
    await expect(empty).toHaveText("No decision was made, so there is nothing to show.");
    const box = await empty.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(box.scrollWidth, id).toBeLessThanOrEqual(box.clientWidth);
  }
  await expectNoSidewaysScroll(page);

  // A decision's own text goes back to `white-space: pre`, so a long trace line scrolls inside its box.
  await setField(page, "policy", `{"_tag":"HasRole","role":"${"a".repeat(400)}"}`);
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
  expect(await page.locator("#explanation").evaluate((element) => getComputedStyle(element).whiteSpace)).toBe("pre");
  expect(await page.locator("#trace").evaluate((element) => getComputedStyle(element).whiteSpace)).toBe("pre");
});

/** The row cards of the Assertions list, one-based as their legends are. */
const rowCard = (page: Page, number: number) => page.locator("#rows > li").nth(number - 1);

/** A region the page caps at 480px: it is no taller than that, scrolls inside itself, and a keyboard can reach it. */
const expectScrollRegion = async (page: Page, selector: string, axis: "y" | "x") => {
  const region = page.locator(selector);
  const box = await region.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
    overflowX: getComputedStyle(element).overflowX,
    overflowY: getComputedStyle(element).overflowY,
  }));
  expect(box.height).toBeLessThanOrEqual(480);
  if (axis === "y") expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
  else expect(box.scrollWidth).toBeGreaterThan(box.clientWidth);
  expect(["auto", "scroll"]).toContain(box.overflowX);
  expect(["auto", "scroll"]).toContain(box.overflowY);
  await expect(region).toHaveAttribute("tabindex", "0");
  await expect(region).toHaveAttribute("role", "region");
  await expectNoSidewaysScroll(page);
};

/** An element's text wraps by the rules the page states, and it is wider than nothing yet no wider than its box. */
const expectWraps = async (page: Page, selector: string, minimumLength: number) => {
  // Read by selector at the moment of the call: a run's second reply can replace the node a locator resolved earlier.
  const mono = await page.evaluate((css) => {
    const element = document.querySelector(css);
    if (element === null) throw new Error(`no element ${css}`);
    return {
      whiteSpace: getComputedStyle(element).whiteSpace,
      overflowWrap: getComputedStyle(element).overflowWrap,
      length: element.textContent?.length ?? 0,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    };
  }, selector);
  expect(mono.whiteSpace).toBe("pre-wrap");
  expect(mono.overflowWrap).toBe("anywhere");
  expect(mono.length).toBeGreaterThanOrEqual(minimumLength);
  expect(mono.scrollWidth).toBeLessThanOrEqual(mono.clientWidth);
};

const inPolicy = (values: ReadonlyArray<string>): string =>
  JSON.stringify({ _tag: "HasResourceAttribute", attribute: "status", matcher: { _tag: "In", values } });

test.describe("the nine backstops of the workbench (UI-SPEC)", () => {
  test("the five tabs wrap to two rows, all visible and unclipped, and the page does not scroll sideways", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await expect(page.locator("#tabs")).toBeVisible();
    await expect(page.locator("#tabs .tab")).toHaveCount(5);
    const geometry = await page.evaluate(() => {
      const strip = document.getElementById("tabs");
      if (strip === null) throw new Error("#tabs is missing");
      const outer = strip.getBoundingClientRect();
      return {
        strip: { left: outer.left, right: outer.right },
        tabs: [...strip.querySelectorAll<HTMLElement>(".tab")].map((tab) => {
          const box = tab.getBoundingClientRect();
          return {
            id: tab.id,
            top: Math.round(box.top),
            left: box.left,
            right: box.right,
            width: box.width,
            scrollWidth: tab.scrollWidth,
            clientWidth: tab.clientWidth,
          };
        }),
      };
    });
    for (const tab of geometry.tabs) {
      expect(tab.width, tab.id).toBeGreaterThan(0);
      expect(tab.left, tab.id).toBeGreaterThanOrEqual(geometry.strip.left);
      expect(tab.right, tab.id).toBeLessThanOrEqual(geometry.strip.right);
      expect(tab.scrollWidth, tab.id).toBeLessThanOrEqual(tab.clientWidth);
    }
    expect(new Set(geometry.tabs.map((tab) => tab.top)).size).toBe(2);
    await expectNoSidewaysScroll(page);
  });

  test("the sticky header does not cover the tab strip or a scroll region scrolled or focused into view", async ({
    page,
  }) => {
    // `html { scroll-padding-top: 80px }` already clears the 68px header for every programmatic scroll, so a
    // `scroll-margin-top` on the strip and regions would only stack another 80px on it. This pins that it holds.
    await page.goto("/playground/", { waitUntil: "load" });
    await expect(page.locator("#tabs")).toBeVisible();
    const headerBottom = await page.evaluate(() => document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0);
    expect(headerBottom).toBeGreaterThan(0);
    const top = (selector: string) => page.locator(selector).evaluate((element) => element.getBoundingClientRect().top);
    await page.locator("#tabs").evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
    expect(await top("#tabs"), "#tabs scrolled to the top").toBeGreaterThanOrEqual(headerBottom);
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator("#explanation").focus();
    expect(await top("#explanation"), "#explanation focused from the top of the page").toBeGreaterThanOrEqual(headerBottom);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.locator("#tab-result").focus();
    expect(await top("#tabs"), "#tabs with a tab focused from the bottom").toBeGreaterThanOrEqual(headerBottom);
  });

  test("a 70,000-character row subject is Refused (TooLarge) on its row, the other row is decided, and the page does not widen", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").click();
    await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered");
    await rowCard(page, 1).locator("textarea").fill("a".repeat(70_000));
    await page.locator("#run").click();
    const first = rowCard(page, 1).locator(".row-result");
    await expect(first.locator(".word")).toHaveText("Refused");
    await expect(first.locator(".sentence")).toContainText("Nothing was evaluated for this row.");
    await expect(rowCard(page, 1).locator("textarea")).toHaveAttribute("aria-invalid", "true");
    await expect(rowCard(page, 2).locator(".row-result .word")).toHaveText(/^(Matches|Differs)$/);
    await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered");
    await expectNoSidewaysScroll(page);
  });

  test("a 60,000-character engine message in a row result wraps inside its card", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setPolicy(page, { kind: "role", length: 60_000 });
    await page.locator("#tab-assertions").click();
    await page.locator("#run").click();
    // Every seeded row expects what the preset's own policy gives, so a role no subject holds makes a Differs row whose
    // line is core's deny reason, and that reason names the 60,000-character role.
    const mono = page.locator("#rows .row-result .mono").first();
    await expect(mono).toHaveText(/^Reason: /);
    await expectWraps(page, "#rows .row-result .mono", 60_000);
    const card = await rowCard(page, 1).evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
    expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
    await expectNoSidewaysScroll(page);
  });

  test("a diff of a deeply nested trace scrolls inside its 480px focusable region", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setPolicy(page, { kind: "allOf", levels: 64 });
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
    await page.locator("#tab-diff").click();
    await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
    await page.locator("#pin-baseline").click();
    await expect(page.locator("#baseline-line")).toHaveText(/^Baseline pinned: Allow\./);
    // The subject loses the role the leaf needs, so the verdict flips at every one of the 64 levels.
    await setField(page, "subject", JSON.stringify({ id: "u1", roles: [], permissions: [], attributes: {} }));
    await page.locator("#run").click();
    await expect(page.locator("#diff-status .sentence")).toHaveText(/^\d+ differences from the baseline\.$/);
    expect(await page.locator("#diff-rows > li").count()).toBeGreaterThan(64);
    await expectScrollRegion(page, "#diff-rows", "y");
  });

  test("a 70,000-character subjects text is Refused (TooLarge) on #subjects and the field stays responsive", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "subjects", `"${"a".repeat(70_000)}"`);
    await page.locator("#run").click();
    await expect(page.locator("#who-status .word")).toHaveText("Refused");
    await expect(page.locator("#who-status .sentence")).toHaveText(
      "Subjects are too large. Nothing was evaluated.",
    );
    await expect(page.locator("#subjects")).toHaveAttribute("aria-invalid", "true");
    await expectNoSidewaysScroll(page);

    // A key typed at the end of the long line shows in the field within 500 ms.
    await focusField(page, "subjects");
    await page.keyboard.press("End");
    await page.keyboard.type("x");
    await expect.poll(() => getField(page, "subjects"), { timeout: 500 }).toMatch(/x$/);
  });

  test("a 100-subject list scrolls inside its 480px focusable region", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const list = Array.from({ length: 100 }, (_, index) => ({
      id: `subject-${index + 1}`,
      roles: index % 2 === 0 ? ["editor"] : [],
      permissions: ["doc:read"],
      attributes: {},
    }));
    await setField(page, "subjects", JSON.stringify(list));
    await page.locator("#run").click();
    await expect(page.locator("#who-list > li")).toHaveCount(100);
    await expectScrollRegion(page, "#who-list", "y");
  });

  test("a 1,000-value IN fragment scrolls inside its 480px focusable pre", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const values = Array.from({ length: 1_000 }, (_, index) => `value-${String(index).padStart(4, "0")}`);
    await setField(page, "policy", inPolicy(values));
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-params li")).toHaveCount(1_000);
    await expect(page.locator("#sql-text")).toHaveText(/^"status" IN \(\$1, \$2, /);
    // The fragment is one 5,900-character line, so it scrolls along its line; both axes are the pre's own.
    await expectScrollRegion(page, "#sql-text", "x");
  });

  test("a single 60,000-character parameter value wraps inside its row", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", inPolicy(["a".repeat(60_000)]));
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-params li")).toHaveCount(1);
    await expect(page.locator("#sql-text")).toHaveText(/\$1/);
    await expectWraps(page, "#sql-params .param code", 60_000);
    const row = await page.locator("#sql-params .param").first().evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
    await expectNoSidewaysScroll(page);
  });

  /**
   * A worker that answers every request with a 60,000-character engine message: a defect reply (shown as Crashed, with
   * the message) for the tabs whose engine outcomes cannot carry one, and for the Diff tab a decided run, a pin and a
   * Failed comparison, the one place an engine outcome is a failure with a message.
   */
  const LONG_MESSAGE_WORKER = `postMessage({ type: "ready" });
    const long = "a".repeat(60000);
    onmessage = (event) => {
      const { id, kind, input } = event.data;
      if (kind === "run") {
        postMessage({ type: "outcome", id, outcome: { _tag: "Decided", verdict: "Allow", trace: "trace", explanation: "explanation", obligations: [] } });
      } else if (kind === "diff" && input.mode === "pin") {
        postMessage({ type: "outcome", id, outcome: { _tag: "Pinned", verdict: "Allow" } });
      } else if (kind === "diff") {
        postMessage({ type: "outcome", id, outcome: { _tag: "Failed", error: "StubFailure", message: long } });
      } else {
        postMessage({ type: "defect", id, message: long });
      }
    };`;

  for (const tab of ["assertions", "who", "sql", "diff"] as const) {
    test(`a 60,000-character engine message in the ${tab} tab's status block wraps and does not scroll the page sideways`, async ({
      page,
    }) => {
      await page.route("**/_astro/worker-*.js", (route) =>
        route.fulfill({ contentType: "text/javascript", body: LONG_MESSAGE_WORKER }),
      );
      await page.goto("/playground/", { waitUntil: "load" });
      if (tab === "diff") {
        await page.locator("#run").click();
        await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
        await page.locator("#tab-diff").click();
        await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
        await page.locator("#pin-baseline").click();
        await expect(page.locator("#baseline-line")).toHaveText(/^Baseline pinned: Allow\./);
        await page.locator("#run").click();
      } else {
        await page.locator(`#tab-${tab}`).click();
      }
      const status = page.locator(`#${tab}-status`);
      await expect(status).toHaveAttribute("data-state", tab === "diff" ? "failed" : "crashed");
      await expectWraps(page, `#${tab}-status .mono`, 60_000);
      const block = await status.evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
      expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth);
      await expectNoSidewaysScroll(page);
    });
  }
});
