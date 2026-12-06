import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { runWhoCanPromise, type WhoOutcome } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { expect, setField, test } from "./fixtures.ts";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
  readonly subjects: ReadonlyArray<unknown>;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const first = presets[0];
const second = presets[1];
if (first === undefined || second === undefined) throw new Error("the presets file has fewer than two presets");
const texts = presetTexts(first);

const subjectOf = (id: string, roles: ReadonlyArray<string>, permissions: ReadonlyArray<string>) => ({
  id,
  roles,
  permissions,
  attributes: {},
});

/** Written in this order, so the grouped answer (allowed, denied) is not the order the visitor wrote. */
const three = [
  subjectOf("anonymous", [], []),
  subjectOf("u6", ["editor"], []),
  subjectOf("u1", ["editor"], ["doc:read"]),
];

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

/** Core's answer in Node for the first preset's policy and resource, the page's way of writing a list. */
const nodeWho = (subjects: string, action = texts.action, policy = texts.policy) =>
  runWhoCanPromise({ policy, resource: texts.resource, action, subjects });

type Answered = Extract<WhoOutcome, { _tag: "Answered" }>;

const answered = (node: WhoOutcome): Answered => {
  if (node._tag !== "Answered") throw new Error(`expected an answer, got ${JSON.stringify(node)}`);
  return node;
};

/** Shows the Who can tab, writes `list` into the Subjects field and runs it. */
const openWho = async (page: Page, list: string): Promise<void> => {
  await page.goto("/playground/", { waitUntil: "load" });
  await setField(page, "subjects", list);
  await page.locator("#run").click();
};

/** What a row shows, read from the page. */
const rowsOf = (page: Page) =>
  page.locator("#who-list > li").evaluateAll((items) =>
    items.map((item) => ({
      id: item.querySelector(".who-id")?.textContent ?? "",
      word: item.querySelector(".who-word")?.textContent ?? "",
      where: item.querySelector(".who-where")?.textContent ?? "",
      mono: item.querySelector(".mono")?.textContent ?? undefined,
      mark: item.querySelector("svg")?.getAttribute("data-mark") ?? "",
    })),
  );

/** The rows core's answer gives, allowed then denied then failed, each group by position. */
const expectedRows = (node: Answered) => {
  const byPosition = <T extends { readonly position: number }>(rows: ReadonlyArray<T>) =>
    [...rows].sort((a, b) => a.position - b.position);
  const decided = (verdict: "Allow" | "Deny") =>
    byPosition(node.decided.filter((row) => row.verdict === verdict)).map((row) => ({
      id: row.id,
      word: verdict,
      where: `subject ${row.position}`,
      mono: verdict === "Deny" ? `Reason: ${row.reason ?? ""}` : undefined,
      mark: verdict.toLowerCase(),
    }));
  return [
    ...decided("Allow"),
    ...decided("Deny"),
    ...byPosition(node.failed).map((row) => ({
      id: row.id,
      word: "Failed",
      where: `subject ${row.position}`,
      mono: row.message === "" ? undefined : row.message,
      mark: "attention",
    })),
  ];
};

/** The count line core's numbers give, written out as the copy contract states it. */
const expectedCount = (node: Answered, action: string): string => {
  const total = node.decided.length + node.failed.length;
  const allowed = node.decided.filter((row) => row.verdict === "Allow").length;
  const head =
    action === ""
      ? `${allowed} of ${total} ${total === 1 ? "subject is" : "subjects are"} allowed.`
      : `${allowed} of ${total} ${total === 1 ? "subject" : "subjects"} can ${action}.`;
  return node.failed.length > 0 ? `${head} ${node.failed.length} failed.` : head;
};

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

/** A row's mark outline and fill, and its word's colour. */
const markColors = (page: Page, row: number) =>
  page.locator("#who-list > li").nth(row).evaluate((item) => {
    const mark = item.querySelector("svg");
    const word = item.querySelector(".who-word");
    const style = mark === null ? undefined : getComputedStyle(mark);
    return { stroke: style?.stroke, fill: style?.fill, word: word === null ? undefined : getComputedStyle(word).color };
  });

test("a list of subjects is answered by core in the worker, counted first and grouped allowed then denied", async ({
  page,
}) => {
  await openWho(page, pretty(three));
  const node = answered(await nodeWho(pretty(three)));

  await expect(page.locator("#who-status")).toHaveText("1 of 3 subjects can read.");
  await expect(page.locator("#who-status")).toHaveAttribute("data-state", "answered");
  const rows = await rowsOf(page);
  expect(rows).toEqual(expectedRows(node));
  expect(rows.map((row) => row.id)).toEqual(["u1", "anonymous", "u6"]);
  expect(rows.map((row) => row.where)).toEqual(["subject 3", "subject 1", "subject 2"]);
  // The count line is the first thing in the status block, and the list follows it.
  const order = await page.evaluate(() => {
    const status = document.getElementById("who-status");
    const list = document.getElementById("who-list");
    if (status === null || list === null) return 0;
    return status.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING;
  });
  expect(order).toBeGreaterThan(0);
});

test.describe("the list and its limits", () => {
  test("an empty list is the empty sentence, never a blank region and never an error", async ({ page }) => {
    await openWho(page, "[]");
    await expect(page.locator("#who-status")).toHaveText("The list is empty. Add a subject to ask who can.");
    await expect(page.locator("#who-status")).toHaveAttribute("data-state", "empty");
    await expect(page.locator("#who-list > li")).toHaveCount(0);
    await expect(page.locator("#subjects-error")).toBeHidden();
    await expect(page.locator("#subjects")).not.toHaveAttribute("aria-invalid", /.*/);
  });

  test("an empty text is a NotJson refusal that marks the Subjects field", async ({ page }) => {
    await openWho(page, "");
    const node = await nodeWho("");
    if (node._tag !== "Refused") throw new Error("an empty list text was not refused in Node");
    await expect(page.locator("#who-status .word")).toHaveText("Refused");
    await expect(page.locator("#who-status .sentence")).toHaveText("Subjects is not valid JSON. Nothing was evaluated.");
    await expect(page.locator("#who-status .mono")).toHaveText(node.message);
    await expect(page.locator("#subjects-error")).toBeVisible();
    await expect(page.locator("#subjects-error .message")).toHaveText(node.message);
    await expect(page.locator("#subjects")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#subjects")).toHaveAttribute("aria-describedby", /subjects-hint.* subjects-error$/);
    await expect(page.locator("#who-list > li")).toHaveCount(0);
    // A valid list clears the mark.
    await setField(page, "subjects", pretty(three));
    await page.locator("#run").click();
    await expect(page.locator("#who-status")).toHaveText("1 of 3 subjects can read.");
    await expect(page.locator("#subjects")).not.toHaveAttribute("aria-invalid", /.*/);
    await expect(page.locator("#subjects-error")).toBeHidden();
  });

  test("a list that is not an array and a list with one malformed subject are refused whole, naming the position", async ({
    page,
  }) => {
    await openWho(page, "{}");
    const notArray = await nodeWho("{}");
    if (notArray._tag !== "Refused") throw new Error("an object was not refused as a list in Node");
    await expect(page.locator("#who-status .sentence")).toHaveText(
      "Subjects does not match the expected shape. Nothing was evaluated.",
    );
    await expect(page.locator("#who-status .mono")).toHaveText(notArray.message);
    await expect(page.locator("#subjects")).toHaveAttribute("aria-invalid", "true");

    const noRoles = pretty([three[0], three[1], { id: "x", permissions: [], attributes: {} }]);
    await setField(page, "subjects", noRoles);
    await page.locator("#run").click();
    const malformed = await nodeWho(noRoles);
    if (malformed._tag !== "Refused") throw new Error("a subject without roles was not refused in Node");
    expect(malformed.message).toContain("Subject 3:");
    await expect(page.locator("#who-status .mono")).toHaveText(malformed.message);
    await expect(page.locator("#subjects-error .message")).toContainText("Subject 3:");
    await expect(page.locator("#who-list > li")).toHaveCount(0);
  });

  test("one subject is answered with the singular count line", async ({ page }) => {
    const one = pretty([three[2]]);
    await openWho(page, one);
    const node = answered(await nodeWho(one));
    await expect(page.locator("#who-status")).toHaveText("1 of 1 subject can read.");
    expect(await rowsOf(page)).toEqual(expectedRows(node));
  });

  test("100 subjects are answered with 100 rows, and 101 are refused with the limit named", async ({ page }) => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, at) =>
        subjectOf(`s${at + 1}`, at % 2 === 0 ? ["editor"] : [], at % 2 === 0 ? ["doc:read"] : []),
      );
    const hundred = pretty(many(100));
    await openWho(page, hundred);
    const node = answered(await nodeWho(hundred));
    await expect(page.locator("#who-status")).toHaveText(expectedCount(node, "read"));
    await expect(page.locator("#who-list > li")).toHaveCount(100);
    expect(await rowsOf(page)).toEqual(expectedRows(node));

    const over = pretty(many(101));
    await setField(page, "subjects", over);
    await page.locator("#run").click();
    await expect(page.locator("#who-status .sentence")).toHaveText("Subjects has too many entries. Nothing was evaluated.");
    await expect(page.locator("#who-status .mono")).toHaveText("Subjects hold 101 entries; the limit is 100.");
    await expect(page.locator("#subjects-error .message")).toHaveText("Subjects hold 101 entries; the limit is 100.");
    await expect(page.locator("#who-list > li")).toHaveCount(0);
  });

  test("two subjects that share an id are two rows, each decided on its own", async ({ page }) => {
    const shared = pretty([subjectOf("u1", ["editor"], ["doc:read"]), subjectOf("u1", [], [])]);
    await openWho(page, shared);
    const node = answered(await nodeWho(shared));
    await expect(page.locator("#who-status")).toHaveText(expectedCount(node, "read"));
    const rows = await rowsOf(page);
    expect(rows).toEqual(expectedRows(node));
    expect(rows.map((row) => [row.id, row.word, row.where])).toEqual([
      ["u1", "Allow", "subject 1"],
      ["u1", "Deny", "subject 2"],
    ]);
  });
});

test.describe("the count line and the rows", () => {
  test("an empty action uses the 'are allowed' count line", async ({ page }) => {
    await openWho(page, pretty(three));
    await page.locator("#action").fill("");
    await page.locator("#run").click();
    const node = answered(await nodeWho(pretty(three), ""));
    await expect(page.locator("#who-status")).toHaveText(expectedCount(node, ""));
    await expect(page.locator("#who-status")).toHaveText("1 of 3 subjects are allowed.");
  });

  test("an action of 70 characters is cut to 60 with an ellipsis in the count line", async ({ page }) => {
    await openWho(page, pretty(three));
    const long = "a".repeat(70);
    await page.locator("#action").fill(long);
    await page.locator("#run").click();
    const node = answered(await nodeWho(pretty(three), long));
    await expect(page.locator("#who-status")).toHaveText(expectedCount({ ...node }, `${"a".repeat(60)}…`));
  });

  test("failed subjects are rows with their own mark and count, never denied", async ({ page }) => {
    // A policy that asks for an action, asked with none: core fails every subject with MissingAction.
    await openWho(page, pretty(three));
    await setField(page, "policy", pretty({ _tag: "HasAction", action: "publish" }));
    await page.locator("#action").fill("");
    await page.locator("#run").click();
    const node = answered(await nodeWho(pretty(three), "", pretty({ _tag: "HasAction", action: "publish" })));
    expect(node.decided).toEqual([]);
    expect(node.failed).toHaveLength(3);

    await expect(page.locator("#who-status")).toHaveText("0 of 3 subjects are allowed. 3 failed.");
    await expect(page.locator("#who-list > li")).toHaveCount(3);
    const rows = await rowsOf(page);
    expect(rows).toEqual(expectedRows(node));
    expect(rows.map((row) => row.word)).toEqual(["Failed", "Failed", "Failed"]);
    await expect(page.locator("#who-list > li").first().locator(".sentence")).toHaveText(
      "Evaluation failed with MissingAction. No decision was made for this subject; this is not a Deny.",
    );
    const deny = await denyColor(page);
    for (const row of [0, 1, 2]) {
      const colors = await markColors(page, row);
      expect(colors.stroke).not.toBe(deny);
      expect(colors.fill).not.toBe(deny);
      expect(colors.word).not.toBe(deny);
    }
  });

  test("an allowed subject's mark is green and a denied subject's is red, and only those", async ({ page }) => {
    await openWho(page, pretty(three));
    const deny = await denyColor(page);
    const allow = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--allow-green)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect(page.locator("#who-list > li")).toHaveCount(3);
    expect((await markColors(page, 0)).fill).toBe(allow);
    expect((await markColors(page, 1)).fill).toBe(deny);
    expect((await markColors(page, 2)).fill).toBe(deny);
    // The decision word beside a mark is never the Deny colour.
    expect((await markColors(page, 1)).word).not.toBe(deny);
  });

  test("choosing another preset writes its list into the field and the answer follows", async ({ page }) => {
    await openWho(page, pretty(three));
    await expect(page.locator("#who-status")).toHaveText("1 of 3 subjects can read.");
    await page.locator("#preset").selectOption(second.id);
    expect(await page.locator("#subjects").inputValue()).toBe(pretty(second.subjects));
    const secondTexts = presetTexts(second);
    const node = answered(
      await runWhoCanPromise({
        policy: secondTexts.policy,
        resource: secondTexts.resource,
        action: secondTexts.action,
        subjects: pretty(second.subjects),
      }),
    );
    await expect(page.locator("#who-status")).toHaveText(expectedCount(node, secondTexts.action));
    expect(await rowsOf(page)).toEqual(expectedRows(node));
    // The list is workbench state: it never switches the preset to Custom.
    await expect(page.locator("#preset")).toHaveValue(second.id);
  });

  test("the page loads on the first preset's list", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-who").click();
    expect(await page.locator("#subjects").inputValue()).toBe(pretty(first.subjects));
    const node = answered(await nodeWho(pretty(first.subjects)));
    await expect(page.locator("#who-status")).toHaveText(expectedCount(node, texts.action));
    expect(await rowsOf(page)).toEqual(expectedRows(node));
  });
});
