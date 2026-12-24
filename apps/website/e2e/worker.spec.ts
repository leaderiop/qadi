import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { makeDiffSession, runAssertions, runSql, runWhoCan } from "../src/playground/engine.js";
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

/** Posts every request at once, without awaiting a reply between them, and returns the replies in arrival order. */
const askAtOnce = async (page: import("@playwright/test").Page, workerUrl: string, requests: ReadonlyArray<unknown>) =>
  page.evaluate(
    async ({ url, requests }) => {
      const probe = new Worker(url, { type: "module" });
      await new Promise<unknown>((resolve) => probe.addEventListener("message", (event) => resolve(event.data), { once: true }));
      const replies = new Promise<Array<unknown>>((resolve) => {
        const seen: Array<unknown> = [];
        probe.addEventListener("message", (event) => {
          seen.push(event.data);
          if (seen.length === requests.length) resolve(seen);
        });
      });
      for (const request of requests) probe.postMessage(request);
      const all = await replies;
      probe.terminate();
      return all;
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

const ANONYMOUS = JSON.stringify({ id: "anonymous", roles: [], permissions: [], attributes: {} });

test("the real worker answers an assertions and a who request for every preset as Node does", async ({ page }) => {
  const url = await startedWorker(page);
  const assertionsInputs = presets.map((preset) => {
    const texts = presetTexts(preset);
    return {
      policy: texts.policy,
      resource: texts.resource,
      action: texts.action,
      rows: [{ subject: texts.subject }, { subject: ANONYMOUS }, { subject: "" }],
    };
  });
  const whoInputs = presets.map((preset) => {
    const texts = presetTexts(preset);
    return {
      policy: texts.policy,
      resource: texts.resource,
      action: texts.action,
      subjects: JSON.stringify([preset.subject, JSON.parse(ANONYMOUS)]),
    };
  });
  const replies = await ask(page, url, [
    ...assertionsInputs.map((input, index) => ({ id: index + 1, kind: "assertions", input })),
    ...whoInputs.map((input, index) => ({ id: 100 + index, kind: "who", input })),
  ]);
  expect(replies).toHaveLength(presets.length * 2);
  for (const [index, input] of assertionsInputs.entries()) {
    const expected = await Effect.runPromise(runAssertions(input));
    expect(replies[index]).toStrictEqual({ type: "outcome", id: index + 1, outcome: expected });
  }
  for (const [index, input] of whoInputs.entries()) {
    const expected = await Effect.runPromise(runWhoCan(input));
    expect(replies[presets.length + index]).toStrictEqual({ type: "outcome", id: 100 + index, outcome: expected });
  }
});

test("the real worker's one diff session answers a pin, every compare and a clear as a Node session does", async ({ page }) => {
  const url = await startedWorker(page);
  const texts = presets.map(presetTexts);
  const first = texts[0] as ReturnType<typeof presetTexts>;
  type DiffInput = { mode: "clear" } | { mode: "pin" | "compare"; fields: typeof first };
  const requests: Array<{ kind: "diff"; input: DiffInput }> = [
    { kind: "diff", input: { mode: "compare", fields: first } },
    { kind: "diff", input: { mode: "pin", fields: first } },
    ...texts.map((fields): { kind: "diff"; input: DiffInput } => ({ kind: "diff", input: { mode: "compare", fields } })),
    { kind: "diff", input: { mode: "clear" } },
    { kind: "diff", input: { mode: "compare", fields: first } },
  ];
  const replies = await ask(
    page,
    url,
    requests.map((request, index) => ({ id: index + 1, ...request })),
  );

  const session = makeDiffSession();
  const expected = [];
  for (const { input } of requests) {
    const program: Effect.Effect<unknown> =
      input.mode === "clear" ? session.clear() : input.mode === "pin" ? session.pin(input.fields) : session.compare(input.fields);
    expected.push(await Effect.runPromise(program));
  }
  expect(replies).toStrictEqual(expected.map((outcome, index) => ({ type: "outcome", id: index + 1, outcome })));
  expect(expected[0]).toStrictEqual({ _tag: "NoBaseline" });
  expect(expected[1]).toMatchObject({ _tag: "Pinned", verdict: "Allow" });
  expect(expected.at(-2)).toStrictEqual({ _tag: "Cleared" });
  expect(expected.at(-1)).toStrictEqual({ _tag: "NoBaseline" });
});

test("overlapping pins leave the baseline of the last pin posted, and the replies keep post order", async ({ page }) => {
  const url = await startedWorker(page);
  const first = presetTexts(presets[0] as Preset);
  // A large policy (near the 65,536 limit) pinned first, a small one pinned second, then a compare of the small one:
  // the compare must find no difference, so the second pin is the baseline the worker holds.
  // This pins the observable order and baseline; it is not a failing-first proof of the serialisation, because the
  // engine does not yield mid-run on this input today, so the race the `tail` chain guards against cannot be forced.
  const leaves = Array.from({ length: 2000 }, () => ({ _tag: "HasRole", role: "editor" }));
  const heavy = { ...first, policy: JSON.stringify({ _tag: "AllOf", policies: leaves, fieldStrategy: "Intersection" }) };
  const replies = await askAtOnce(page, url, [
    { id: 1, kind: "diff", input: { mode: "pin", fields: heavy } },
    { id: 2, kind: "diff", input: { mode: "pin", fields: first } },
    { id: 3, kind: "diff", input: { mode: "compare", fields: first } },
  ]);
  expect(replies.map((reply) => reply.id)).toStrictEqual([1, 2, 3]);
  expect(replies[2]?.outcome).toStrictEqual({ _tag: "Diffed", differences: [], flippedAt: null });
});

test("the worker answers an unknown kind and a malformed input with a defect carrying the id", async ({ page }) => {
  const url = await startedWorker(page);
  const replies = await ask(page, url, [
    { id: 9, kind: "nope", input: {} },
    { id: 10, kind: "sql", input: { policy: "x" } },
    { id: 11, kind: "sql", input: { policy: "{}", subject: "{}", action: "", dialect: "oracle" } },
    { id: 12, input: { policy: "{}", subject: "{}", resource: "{}", action: "" } },
    { id: 13, kind: "assertions", input: { policy: "{}", resource: "{}", action: "", rows: [{ subject: 5 }] } },
    { id: 14, kind: "assertions", input: { policy: "{}", resource: "{}", action: "", rows: "nope" } },
    { id: 15, kind: "who", input: { policy: "{}", resource: "{}", action: "", subjects: [] } },
    { id: 16, kind: "diff", input: { mode: "pin" } },
    { id: 17, kind: "diff", input: { mode: "erase" } },
  ]);
  const defect = (id: number) => ({ type: "defect", id, message: "The worker received a request it could not read." });
  expect(replies).toStrictEqual([9, 10, 11, 12, 13, 14, 15, 16, 17].map(defect));
});
