import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { runSql } from "../src/playground/engine.js";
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
const DIALECTS = ["postgres", "mysql", "sqlite"] as const;

type Reply = { readonly type: string; readonly id?: number; readonly outcome?: unknown; readonly message?: string };

/**
 * Starts a probe worker from the page's own worker chunk, so the test speaks to the real module graph, then posts
 * each request in order and returns each reply. Replies arrive in request order: the worker handles messages as they
 * arrive and every program here is synchronous.
 */
const ask = async (page: import("@playwright/test").Page, workerUrl: string, requests: ReadonlyArray<unknown>) =>
  page.evaluate(
    async ({ url, requests }) => {
      const probe = new Worker(url, { type: "module" });
      const next = () =>
        new Promise<unknown>((resolve) => probe.addEventListener("message", (event) => resolve(event.data), { once: true }));
      await next();
      const replies: Array<unknown> = [];
      for (const request of requests) {
        const reply = next();
        probe.postMessage(request);
        replies.push(await reply);
      }
      probe.terminate();
      return replies;
    },
    { url: workerUrl, requests },
  ) as Promise<Array<Reply>>;

/** The worker's URL, once a Run has started it. */
const startedWorker = async (page: import("@playwright/test").Page): Promise<string> => {
  await page.goto("/playground/", { waitUntil: "load" });
  const started = page.waitForEvent("worker");
  await page.locator("#run").click();
  const url = (await started).url();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
  return url;
};

test("the real worker answers a sql request for every preset and dialect as Node does", async ({ page }) => {
  const url = await startedWorker(page);
  const requests = presets.flatMap((preset) =>
    DIALECTS.map((dialect) => {
      const texts = presetTexts(preset);
      return { kind: "sql", input: { policy: texts.policy, subject: texts.subject, action: texts.action, dialect } };
    }),
  );
  const replies = await ask(
    page,
    url,
    requests.map((request, index) => ({ id: index + 1, ...request })),
  );
  expect(replies).toHaveLength(requests.length);
  for (const [index, request] of requests.entries()) {
    const expected = await Effect.runPromise(runSql(request.input));
    expect(replies[index]).toStrictEqual({ type: "outcome", id: index + 1, outcome: expected });
  }
});

test("the worker answers an unknown kind and a malformed input with a defect carrying the id", async ({ page }) => {
  const url = await startedWorker(page);
  const replies = await ask(page, url, [
    { id: 9, kind: "nope", input: {} },
    { id: 10, kind: "sql", input: { policy: "x" } },
    { id: 11, kind: "sql", input: { policy: "{}", subject: "{}", action: "", dialect: "oracle" } },
    { id: 12, input: { policy: "{}", subject: "{}", resource: "{}", action: "" } },
  ]);
  const defect = (id: number) => ({ type: "defect", id, message: "The worker received a request it could not read." });
  expect(replies).toStrictEqual([defect(9), defect(10), defect(11), defect(12)]);
});
