import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import * as Effect from "effect/Effect";
import { runAssertions } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { expect, setField, test } from "./fixtures.ts";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
  readonly assertions: ReadonlyArray<{ readonly subject: unknown; readonly expect: "Allow" | "Deny" }>;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const first = presets[0];
const second = presets[1];
if (first === undefined || second === undefined) throw new Error("the presets file has fewer than two presets");

/** The row cards in the Assertions list, one-based as the legends are. */
const card = (page: Page, number: number): Locator => page.locator("#rows > li").nth(number - 1);
const subjectOf = (page: Page, number: number): Locator => card(page, number).locator("textarea");
const expectedOf = (page: Page, number: number): Locator => card(page, number).locator("select");

/** Records the `kind` of every message the page posts to a worker, so a test can count requests. */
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

/** The colour the page paints a real Deny with, so a row can be shown not to use it. */
const denyColor = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--deny-red)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

/** A row's result line: its word, mark outline and mark fill are none of them the Deny colour. */
const expectNoDenyColor = async (page: Page, result: Locator): Promise<void> => {
  const deny = await denyColor(page);
  const colors = await result.evaluate((element) => {
    const mark = element.querySelector("svg");
    const word = element.querySelector(".word");
    const style = mark === null ? undefined : getComputedStyle(mark);
    return { word: word === null ? undefined : getComputedStyle(word).color, stroke: style?.stroke, fill: style?.fill };
  });
  // A row with no mark would pass the two checks below by reading `undefined`, so the mark must be there.
  expect(colors.word).toBeDefined();
  expect(colors.stroke).toBeDefined();
  expect(colors.fill).toBeDefined();
  expect(colors.word).not.toBe(deny);
  expect(colors.stroke).not.toBe(deny);
  expect(colors.fill).not.toBe(deny);
};

/** Opens the Assertions tab with no rows, whatever the preset seeded. */
const openEmpty = async (page: Page): Promise<void> => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#tab-assertions").click();
  while ((await page.locator("#rows > li").count()) > 0) {
    await page.locator("#rows > li button.remove-row").first().click();
  }
};

test("rows run against the policy and each is marked from core's decision, equal to Node", async ({ page }) => {
  await openEmpty(page);
  await page.locator("#add-row").click();
  // Add row copies the Subject field and expects Allow.
  await expect(subjectOf(page, 1)).toHaveValue(await page.locator("#subject").inputValue());
  await expect(expectedOf(page, 1)).toHaveValue("Allow");
  await expectedOf(page, 1).selectOption("Deny");
  await page.locator("#add-row").click();
  const anonymous = presetTexts(second).subject;
  await subjectOf(page, 2).fill(anonymous);
  await expectedOf(page, 2).selectOption("Deny");

  await page.locator("#run").click();

  const texts = presetTexts(first);
  const node = await Effect.runPromise(
    runAssertions({
      policy: texts.policy,
      resource: texts.resource,
      action: texts.action,
      rows: [{ subject: texts.subject }, { subject: anonymous }],
    }),
  );
  if (node._tag !== "Asserted") throw new Error(`expected rows, got ${JSON.stringify(node)}`);
  const wanted = ["Deny", "Deny"] as const;
  for (const [index, row] of node.rows.entries()) {
    if (row._tag !== "RowDecided") throw new Error(`row ${index + 1} was not decided`);
    const result = card(page, index + 1).locator(".row-result");
    await expect(result.locator(".word")).toHaveText(row.verdict === wanted[index] ? "Matches" : "Differs");
    await expect(result.locator(".sentence")).toHaveText(`Expected ${wanted[index]}; got ${row.verdict}.`);
  }
  await expect(card(page, 1).locator(".row-result .sentence")).toHaveText("Expected Deny; got Allow.");
  await expect(card(page, 2).locator(".row-result .word")).toHaveText("Matches");
  await expect(page.locator("#assertions-status")).toHaveText("1 of 2 rows match. 1 differs.");
  await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered");
});

test.describe("the row list", () => {
  test("an empty list shows the empty sentence and posts no assertions request", async ({ page }) => {
    await recordPosts(page);
    await openEmpty(page);
    const status = page.locator("#assertions-status");
    await expect(status).toHaveText("No rows yet. Add a row to run a subject against this policy.");
    await expect(status).toHaveAttribute("data-state", "empty");
    const before = await posts(page);
    await page.locator("#run").click();
    await expect.poll(async () => (await posts(page)).length).toBeGreaterThan(before.length);
    const after = await posts(page);
    expect(after.filter((kind) => kind === "assertions")).toHaveLength(before.filter((kind) => kind === "assertions").length);
    await expect(status).toHaveText("No rows yet. Add a row to run a subject against this policy.");
  });

  test("a 21st row is refused with a sentence, nothing is dropped, and Add row stays enabled and focused", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").click();
    const add = page.locator("#add-row");
    while ((await page.locator("#rows > li").count()) < 20) await add.click();
    await expect(page.locator("#rows > li")).toHaveCount(20);
    await expect(page.locator("#rows-note")).toHaveText("Row 20 added.");
    await add.click();
    await expect(page.locator("#rows-note")).toHaveText("Refused: at most 20 rows. Remove a row before adding another.");
    await expect(page.locator("#rows > li")).toHaveCount(20);
    await expect(add).toBeEnabled();
    await expect(add).toBeFocused();
    await expect(add).toHaveText("Add row");
    // Twenty rows are a valid request.
    await page.locator("#run").click();
    await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered");
  });

  test("Remove row focuses the same-index row, else the previous one, else Add row, and renumbers", async ({ page }) => {
    await openEmpty(page);
    const add = page.locator("#add-row");
    for (const text of ["r1", "r2", "r3"]) {
      await add.click();
      await page.locator("#rows > li").last().locator("textarea").fill(text);
    }
    await expect(page.locator("#rows-note")).toHaveText("Row 3 added.");
    await expect(page.locator("#rows legend")).toHaveText(["Row 1", "Row 2", "Row 3"]);
    await expect(card(page, 3).locator("button.remove-row")).toHaveAttribute("aria-label", "Remove row 3");

    await card(page, 2).locator("button.remove-row").click();
    await expect(page.locator("#rows-note")).toHaveText("Row 2 removed.");
    await expect(subjectOf(page, 2)).toHaveValue("r3");
    await expect(subjectOf(page, 2)).toBeFocused();
    await expect(page.locator("#rows legend")).toHaveText(["Row 1", "Row 2"]);
    await expect(page.locator("#rows button.remove-row")).toHaveCount(2);
    await expect(card(page, 2).locator("button.remove-row")).toHaveAttribute("aria-label", "Remove row 2");

    await card(page, 2).locator("button.remove-row").click();
    await expect(page.locator("#rows-note")).toHaveText("Row 2 removed.");
    await expect(subjectOf(page, 1)).toBeFocused();

    await card(page, 1).locator("button.remove-row").click();
    await expect(page.locator("#rows-note")).toHaveText("Row 1 removed.");
    await expect(page.locator("#rows > li")).toHaveCount(0);
    await expect(add).toBeFocused();
    await expect(page.locator("#assertions-status")).toHaveText("No rows yet. Add a row to run a subject against this policy.");
  });

  test("Add row and Remove row stay enabled and keep their labels while the tab is Running", async ({ page }) => {
    await page.route("**/_astro/worker-*.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: 'postMessage({ type: "ready" });' }),
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").click();
    await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "running");
    await expect(page.locator("#assertions-status .sentence")).toHaveText("Running 3 rows...");
    const add = page.locator("#add-row");
    await expect(add).toBeEnabled();
    await add.click();
    await expect(page.locator("#rows > li")).toHaveCount(4);
    await expect(add).toHaveText("Add row");
    const remove = page.locator("#rows button.remove-row").first();
    await expect(remove).toBeEnabled();
    await expect(remove).toHaveText("Remove row");
    await remove.click();
    await expect(page.locator("#rows > li")).toHaveCount(3);
    await expect(add).toBeEnabled();
  });
});

test.describe("the marks", () => {
  test("two identical rows are two marked rows, counted twice", async ({ page }) => {
    await openEmpty(page);
    await page.locator("#add-row").click();
    await page.locator("#add-row").click();
    await expect(subjectOf(page, 2)).toHaveValue(await subjectOf(page, 1).inputValue());
    await page.locator("#run").click();
    await expect(page.locator("#assertions-status")).toHaveText("All 2 rows match.");
    await expect(page.locator("#rows .row-result .word")).toHaveText(["Matches", "Matches"]);
  });

  test("results sit on their own rows in entry order, and the counts do not depend on it", async ({ page }) => {
    await openEmpty(page);
    await page.locator("#add-row").click();
    await page.locator("#add-row").click();
    await expectedOf(page, 1).selectOption("Deny");
    await page.locator("#run").click();
    await expect(page.locator("#rows .row-result .word")).toHaveText(["Differs", "Matches"]);
    await expect(page.locator("#assertions-status")).toHaveText("1 of 2 rows match. 1 differs.");
    await expectedOf(page, 1).selectOption("Allow");
    await expectedOf(page, 2).selectOption("Deny");
    await page.locator("#run").click();
    await expect(page.locator("#rows .row-result .word")).toHaveText(["Matches", "Differs"]);
    await expect(page.locator("#assertions-status")).toHaveText("1 of 2 rows match. 1 differs.");
  });

  test("an emptied subject is that row's Refused and the other rows are decided", async ({ page }) => {
    await openEmpty(page);
    await page.locator("#add-row").click();
    await page.locator("#add-row").click();
    await subjectOf(page, 2).fill("");
    await page.locator("#run").click();
    const refused = card(page, 2).locator(".row-result");
    await expect(refused.locator(".word")).toHaveText("Refused");
    await expect(refused.locator(".sentence")).toHaveText("The subject is not valid JSON. Nothing was evaluated for this row.");
    await expect(refused.locator(".mono")).not.toBeEmpty();
    await expect(subjectOf(page, 2)).toHaveAttribute("aria-invalid", "true");
    const describedBy = await subjectOf(page, 2).getAttribute("aria-describedby");
    await expect(refused).toHaveAttribute("id", describedBy ?? "");
    await expect(card(page, 1).locator(".row-result .word")).toHaveText("Matches");
    await expect(subjectOf(page, 1)).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#assertions-status")).toHaveText("1 of 2 rows match. 1 refused.");
    await expectNoDenyColor(page, refused);
    // Mending the row clears the mark.
    await subjectOf(page, 2).fill(await subjectOf(page, 1).inputValue());
    await page.locator("#run").click();
    await expect(card(page, 2).locator(".row-result .word")).toHaveText("Matches");
    await expect(subjectOf(page, 2)).not.toHaveAttribute("aria-invalid", "true");
    await expect(subjectOf(page, 2)).not.toHaveAttribute("aria-describedby", /.+/);
  });

  test("a policy that needs an action, run with none, fails every row and never denies one", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", '{"_tag":"HasAction","action":"publish"}');
    await page.locator("#action").fill("");
    await page.locator("#tab-assertions").click();
    const words = page.locator("#rows .row-result .word");
    await expect(words).toHaveText(["Failed", "Failed", "Failed"]);
    await expect(page.locator("#rows .row-result .sentence").first()).toHaveText(
      "Evaluation failed with MissingAction. No decision was made for this row; this is not a Deny.",
    );
    await expect(page.locator("#rows .row-result .mono")).toHaveCount(0);
    await expect(page.locator("#assertions-status")).toHaveText("0 of 3 rows match. 3 failed.");
    await expectNoDenyColor(page, card(page, 1).locator(".row-result"));
  });

  test("a Differs row is gold words in a sentence, never the Deny colour", async ({ page }) => {
    await openEmpty(page);
    await page.locator("#add-row").click();
    await expectedOf(page, 1).selectOption("Deny");
    await page.locator("#run").click();
    const differs = card(page, 1).locator(".row-result");
    await expect(differs.locator(".word")).toHaveText("Differs");
    await expect(differs.locator(".sentence")).toHaveText("Expected Deny; got Allow.");
    await expectNoDenyColor(page, differs);
    // One row that differs: the singular, "0 of 1 row matches." and never "0 of 1 rows match."
    await expect(page.locator("#assertions-status")).toHaveText("0 of 1 row matches. 1 differs.");
    // A Differs row whose real decision is a Deny: the Deny is words in the sentence and a mono reason.
    await subjectOf(page, 1).fill(presetTexts(second).subject);
    await expectedOf(page, 1).selectOption("Allow");
    await page.locator("#run").click();
    await expect(differs.locator(".sentence")).toHaveText("Expected Allow; got Deny.");
    await expect(differs.locator(".mono")).toHaveText(/^Reason: .+/);
    await expectNoDenyColor(page, differs);
  });

  test("a refusal of the policy is a whole-request Refused, marks the field and leaves the rows unmarked", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").click();
    await expect(card(page, 1).locator(".row-result .word")).toHaveText("Matches");
    await setField(page, "policy", "");
    await page.locator("#run").click();
    const status = page.locator("#assertions-status");
    await expect(status).toHaveAttribute("data-state", "refused");
    await expect(status.locator(".word")).toHaveText("Refused");
    await expect(status.locator(".sentence")).toHaveText("Policy is not valid JSON. Nothing was evaluated.");
    await expect(page.locator("#policy")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#policy-error")).toBeVisible();
    await expect(page.locator("#rows .row-result:not([hidden])")).toHaveCount(0);
  });

  test("Control+Enter in a row's subject runs the rows", async ({ page }) => {
    await openEmpty(page);
    await page.locator("#add-row").click();
    await subjectOf(page, 1).focus();
    await page.keyboard.press("Control+Enter");
    await expect(card(page, 1).locator(".row-result .word")).toHaveText("Matches");
    await expect(page.locator("#assertions-status")).toHaveText("The row matches.");
  });
});

test.describe("the presets' rows", () => {
  const surprise = presets[2];
  if (surprise === undefined) throw new Error("the presets file has fewer than three presets");

  test("choosing a preset replaces the rows with its rows, and an edit never switches the preset to Custom", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption(surprise.id);
    await page.locator("#tab-assertions").click();
    await expect(page.locator("#rows > li")).toHaveCount(surprise.assertions.length);
    for (const [index, row] of surprise.assertions.entries()) {
      await expect(subjectOf(page, index + 1)).toHaveValue(JSON.stringify(row.subject, null, 2));
      await expect(expectedOf(page, index + 1)).toHaveValue(row.expect);
    }
    await expect(page.locator("#rows .row-result .word").filter({ hasText: "Differs" }).first()).toBeVisible();
    await subjectOf(page, 1).fill("{}");
    await expect(page.locator("#preset")).toHaveValue(surprise.id);
    // Choosing the first preset again puts its own rows back.
    await page.locator("#preset").selectOption(presets[0]?.id ?? "");
    await expect(page.locator("#rows > li")).toHaveCount(presets[0]?.assertions.length ?? 0);
    await expect(page.locator("#rows .row-result .word").filter({ hasText: "Differs" })).toHaveCount(0);
  });

  test("the page loads on the first preset's rows, every one matching", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").click();
    await expect(page.locator("#rows > li")).toHaveCount(first.assertions.length);
    await expect(page.locator("#assertions-status")).toHaveText(`All ${first.assertions.length} rows match.`);
  });
});
