import type { Page } from "@playwright/test";
import { baselineLineView, lifecycleView } from "../src/playground/view.js";
import { expect, test } from "./fixtures.ts";

/** The worker chunk's URL pattern: Vite names it `worker-<hash>.js`. */
const WORKER = "**/_astro/worker-*.js";

const reply = (page: Page, url: string, requests: ReadonlyArray<unknown>, expected: number) =>
  page.evaluate(
    async ({ url, requests, expected }) => {
      const probe = new Worker(url, { type: "module" });
      const seen: Array<{ type: string; id?: number }> = [];
      const done = new Promise<void>((resolve) =>
        probe.addEventListener("message", (event) => {
          seen.push(event.data);
          // `ready` plus the replies the test expects.
          if (seen.length === expected + 1) resolve();
        }),
      );
      for (const request of requests) probe.postMessage(request);
      await done;
      // A later reply would arrive within this beat; none should.
      await new Promise((resolve) => setTimeout(resolve, 300));
      probe.terminate();
      return seen.slice(1);
    },
    { url, requests, expected },
  );

test.describe("review fixes that landed without a dedicated test (PLAY-01, PLAY-07)", () => {
  test("a defect reply for a superseded request still stops the worker and shows Crashed", async ({ page }) => {
    await page.route(WORKER, (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `postMessage({ type: "ready" });
const ids = [];
addEventListener("message", (event) => {
  ids.push(event.data.id);
  if (ids.length === 2) postMessage({ type: "defect", id: ids[0], message: "boom" });
});`,
      }),
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "running");
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "crashed");
    await expect(page.locator("#verdict .word")).toHaveText("Crashed");
  });

  test("an evaluator sentence in the baseline line is replaced by the next run", async ({ page }) => {
    await page.addInitScript(() => {
      const mode = { current: "pass" };
      Object.defineProperty(window, "__mode", { value: mode });
      const original = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (this: Worker, message: unknown, ...rest: Array<never>) {
        if (mode.current === "crash") {
          queueMicrotask(() => this.dispatchEvent(new ErrorEvent("error", { message: "stub crash" })));
          return;
        }
        return original.call(this, message, ...rest);
      };
    });
    const setMode = (value: string) =>
      page.evaluate((next) => {
        (window as unknown as { __mode: { current: string } }).__mode.current = next;
      }, value);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").click();
    await expect(page.locator("#verdict .word")).toHaveText("Allow");
    await page.locator("#tab-diff").click();
    await setMode("crash");
    await page.locator("#pin-baseline").click();
    const line = page.locator("#baseline-line");
    await expect(line).toHaveText(baselineLineView({ _tag: "Evaluator", kind: "crashed" }));
    expect(baselineLineView({ _tag: "Evaluator", kind: "crashed" })).toBe(lifecycleView("crashed").detail);
    await setMode("pass");
    await page.locator("#run").click();
    await expect(page.locator("#verdict .word")).toHaveText("Allow");
    await expect(line).toHaveText(baselineLineView({ _tag: "NoneYet" }));
  });

  test("the worker keeps answering after a handler throws, even when reporting the throw throws too", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const started = page.waitForEvent("worker");
    await page.locator("#run").click();
    const url = (await started).url();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

    // The real chunk, with `postMessage` made to throw for its first `throws` replies, as a DataCloneError would.
    const patched = (throws: number) => async (route: import("@playwright/test").Route) => {
      const real = await (await route.fetch()).text();
      await route.fulfill({
        contentType: "text/javascript",
        body: `const __post = globalThis.postMessage.bind(globalThis);
let __left = ${throws};
globalThis.postMessage = (message, ...rest) => {
  if (message?.type !== "ready" && __left > 0) { __left -= 1; throw new Error("DataCloneError"); }
  return __post(message, ...rest);
};
${real}`,
      });
    };
    const request = (id: number) => ({
      id,
      kind: "sql",
      input: { policy: "{\"_tag\":\"Allow\"}", subject: "{}", action: "", dialect: "postgres" },
    });

    await page.route(WORKER, patched(1));
    const reported = await reply(page, url, [request(1), request(2)], 2);
    expect(reported.map((r) => [r.type, r.id])).toStrictEqual([["defect", 1], ["outcome", 2]]);

    await page.unroute(WORKER);
    await page.route(WORKER, patched(2));
    const silent = await reply(page, url, [request(1), request(2)], 1);
    expect(silent.map((r) => [r.type, r.id])).toStrictEqual([["outcome", 2]]);
  });
});
