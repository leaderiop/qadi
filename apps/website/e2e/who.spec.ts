import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { runWhoCanPromise, type WhoOutcome } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { expect, test } from "./fixtures.ts";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const first = presets[0];
if (first === undefined) throw new Error("the presets file is empty");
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

/** Shows the Who can tab, writes `list` into the Subjects field and runs it. */
const openWho = async (page: Page, list: string): Promise<void> => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#tab-who").click();
  await page.locator("#subjects").fill(list);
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
const expectedRows = (node: Extract<WhoOutcome, { _tag: "Answered" }>) => {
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

test("a list of subjects is answered by core in the worker, counted first and grouped allowed then denied", async ({
  page,
}) => {
  await openWho(page, JSON.stringify(three, null, 2));
  const node = await runWhoCanPromise({
    policy: texts.policy,
    resource: texts.resource,
    action: texts.action,
    subjects: JSON.stringify(three, null, 2),
  });
  if (node._tag !== "Answered") throw new Error(`expected an answer, got ${JSON.stringify(node)}`);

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
