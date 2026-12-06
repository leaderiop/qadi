import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { activeName, expect, focusField, setField, test } from "./fixtures.ts";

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
const publish = presets[5];
if (first === undefined || publish === undefined) throw new Error("the presets file has fewer than six presets");

const firstPolicy = JSON.stringify(first.policy, null, 2);

test.describe("a refusal is marked on its field", () => {
  test("an empty policy is refused on #policy, announced, and cleared by the next run from the keyboard", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const policy = page.locator("#policy");
    const verdict = page.locator("#verdict");

    await setField(page, "policy", "");
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "refused");
    await expect(verdict.locator(".word")).toHaveText("Refused");
    await expect(verdict.locator(".detail")).toHaveText("Policy is not valid JSON. Nothing was evaluated.");
    await expect(policy).toHaveAttribute("aria-invalid", "true");
    await expect(policy).toHaveAttribute("aria-describedby", "policy-hint policy-error");
    const error = page.locator("#policy-error");
    await expect(error).toBeVisible();
    const engineText = (await verdict.locator(".engine-text").textContent()) ?? "";
    expect(engineText).not.toBe("");
    expect(await error.textContent()).toBe(`Refused: ${engineText}`);
    // The other three fields stay valid, and a refusal is no decision: both panels say so.
    for (const name of ["subject", "resource", "action"]) {
      await expect(page.locator(`#${name}`)).not.toHaveAttribute("aria-invalid", /.*/);
      await expect(page.locator(`#${name}-error`)).toBeHidden();
    }
    await expect(page.locator("#explanation")).toHaveText("No decision was made, so there is nothing to show.");
    await expect(page.locator("#trace")).toHaveText("No decision was made, so there is nothing to show.");

    // Fix it and run from inside the field: the card, the mark and the error line all clear, and focus stays.
    await setField(page, "policy", firstPolicy);
    await focusField(page, "policy");
    await page.keyboard.press("Control+Enter");
    await expect(verdict).toHaveAttribute("data-state", "allow");
    await expect(policy).not.toHaveAttribute("aria-invalid", /.*/);
    await expect(policy).toHaveAttribute("aria-describedby", "policy-hint");
    await expect(error).toBeHidden();
    expect(await activeName(page)).toBe("policy");

    // Meta+Enter runs too.
    await setField(page, "policy", "");
    await page.keyboard.press("Meta+Enter");
    await expect(verdict).toHaveAttribute("data-state", "refused");
    await setField(page, "policy", firstPolicy);
    await page.keyboard.press("Meta+Enter");
    await expect(verdict).toHaveAttribute("data-state", "allow");
    expect(await activeName(page)).toBe("policy");
  });

  test("each field's refusal marks that field, and choosing a preset resets all four", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    for (const name of ["subject", "resource"] as const) {
      await setField(page, name, "{");
      await page.locator("#run").click();
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
      await expect(page.locator(`#${name}`)).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator(`#${name}`)).toHaveAttribute("aria-describedby", `${name}-hint ${name}-error`);
      await expect(page.locator(`#${name}-error`)).toBeVisible();
      await page.locator("#preset").selectOption(first.id);
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
      await expect(page.locator(`#${name}`)).not.toHaveAttribute("aria-invalid", /.*/);
      await expect(page.locator(`#${name}-error`)).toBeHidden();
    }
  });

  test("the first edit away from the preset switches the select to Custom (edited), and restoring does not switch back", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const select = page.locator("#preset");
    await expect(select).toHaveValue(first.id);
    await setField(page, "policy", `${firstPolicy} `);
    await expect(select).toHaveValue("custom");
    await expect(select.locator("option:checked")).toHaveText("Custom (edited)");
    await expect(page.locator("#preset-summary")).toHaveText(
      "Your own input. Copy link puts all four fields into the link.",
    );
    await setField(page, "policy", firstPolicy);
    await expect(select).toHaveValue("custom");
  });

  test("an empty action with a policy that reads the action is Failed with MissingAction, never a Deny", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption(publish.id);
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
    await page.locator("#action").fill("");
    await page.locator("#run").click();
    const verdict = page.locator("#verdict");
    await expect(verdict).toHaveAttribute("data-state", "failed");
    await expect(verdict.locator(".word")).toHaveText("Failed");
    await expect(verdict.locator(".detail")).toContainText("MissingAction");
    await expect(verdict.locator(".detail")).toContainText("this is not a Deny");
    // No engine text is shown for this error, so the card must not send the visitor to a message that is absent.
    await expect(verdict.locator(".engine-text")).toHaveAttribute("hidden", "");
    await expect(verdict.locator(".detail")).toHaveText(
      "Evaluation failed with MissingAction. No decision was made; this is not a Deny. Check the policy, subject, resource and action, then choose Run policy again.",
    );
    await expect(page.locator("#action")).not.toHaveAttribute("aria-invalid", /.*/);
  });

  test("plain Enter in the action input submits, and plain Enter in a textarea does not", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", "");
    await page.locator("#action").press("Enter");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
    await setField(page, "policy", firstPolicy);
    await focusField(page, "policy");
    await page.keyboard.press("Enter");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
    expect(await activeName(page)).toBe("policy");
  });
});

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

const NO_DECISION = "No decision was made, so there is nothing to show.";

test.describe("every lifecycle state, capped and recovered", () => {
  test("a worker that never says ready is Not loaded after 20 s, with Retry loading that recovers", async ({
    page,
  }) => {
    await page.clock.install();
    await stubWorker(page, "// never says ready");
    await page.goto("/playground/", { waitUntil: "load" });
    const verdict = page.locator("#verdict");
    const result = page.locator("#result");
    await expect(result).toHaveAttribute("aria-busy", "false");

    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "loading");
    await expect(verdict.locator(".detail")).toHaveText("Loading the evaluator...");
    await expect(result).toHaveAttribute("aria-busy", "true");
    // Loading keeps the previous panels.
    await expect(page.locator("#explanation")).not.toHaveText(NO_DECISION);
    await expect(page.locator("#retry")).toBeHidden();

    await page.clock.runFor(20_000);
    await expect(verdict).toHaveAttribute("data-state", "not-loaded");
    await expect(verdict.locator(".word")).toHaveText("Not loaded");
    await expect(verdict.locator(".detail")).toHaveText(
      "The evaluator did not load. Loading took longer than 20 s; check your connection, then choose Retry loading.",
    );
    await expect(result).toHaveAttribute("aria-busy", "false");
    await expect(page.locator("#retry")).toBeVisible();
    await expect(page.locator("#explanation")).toHaveText(NO_DECISION);
    await expect(page.locator("#trace")).toHaveText(NO_DECISION);

    await page.unroute(WORKER);
    await page.locator("#retry").click();
    await expect(verdict).toHaveAttribute("data-state", "allow");
    await expect(page.locator("#retry")).toBeHidden();
    await expect(result).toHaveAttribute("aria-busy", "false");
  });

  test("a ready worker that never replies is Stopped after 3 s, and the next run respawns it", async ({ page }) => {
    await page.clock.install();
    await stubWorker(page, 'postMessage({ type: "ready" });');
    await page.goto("/playground/", { waitUntil: "load" });
    const verdict = page.locator("#verdict");
    const result = page.locator("#result");

    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "running");
    await expect(verdict.locator(".detail")).toHaveText("Evaluating...");
    await expect(result).toHaveAttribute("aria-busy", "true");
    // Running keeps the previous panels until the reply.
    await expect(page.locator("#explanation")).not.toHaveText(NO_DECISION);

    await page.clock.runFor(3_000);
    await expect(verdict).toHaveAttribute("data-state", "stopped");
    await expect(verdict.locator(".word")).toHaveText("Stopped");
    await expect(verdict.locator(".detail")).toHaveText(
      "Evaluation stopped after 3 s. The evaluator restarts on your next run; try a smaller or shallower input.",
    );
    await expect(result).toHaveAttribute("aria-busy", "false");
    await expect(page.locator("#retry")).toBeHidden();
    await expect(page.locator("#explanation")).toHaveText(NO_DECISION);

    await page.unroute(WORKER);
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "allow");
  });

  test("a hung worker is stopped 3 s after the first unanswered run, however often the visitor submits again", async ({
    page,
  }) => {
    await page.clock.install({ time: 0 });
    await stubWorker(page, 'postMessage({ type: "ready" });');
    await page.goto("/playground/", { waitUntil: "load" });
    // Freeze the page's clock: time then moves only by `runFor`, so real elapsed time cannot fire the cap.
    await page.clock.pauseAt(1_000);
    const verdict = page.locator("#verdict");

    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "running");
    await page.clock.runFor(2_000);
    // A newer run queues behind the hung one; it must not buy the evaluator another 3 s.
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "running");
    await page.clock.runFor(1_000);
    await expect(verdict).toHaveAttribute("data-state", "stopped");
  });

  test("a worker that keeps replying is never stopped, however long the visitor keeps resubmitting; a hung run still is", async ({
    page,
  }) => {
    // Answers each request when the next one arrives, so every reply is to a superseded run: it proves the worker
    // is alive, and the cap then counts from the oldest run still unanswered.
    await stubWorker(
      page,
      `postMessage({ type: "ready" });
       let previous;
       onmessage = (event) => {
         if (previous !== undefined) postMessage({ type: "outcome", id: previous, outcome: {} });
         previous = event.data.id;
       };`,
    );
    await page.clock.install({ time: 0 });
    await page.goto("/playground/", { waitUntil: "load" });
    await page.clock.pauseAt(1_000);
    const verdict = page.locator("#verdict");

    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "running");
    // The page's clock is frozen, so the real wait only lets the worker's stale reply reach the page.
    for (let resubmit = 0; resubmit < 2; resubmit += 1) {
      await page.clock.runFor(2_000);
      await expect(verdict).toHaveAttribute("data-state", "running");
      await page.locator("#run").click();
      await page.waitForTimeout(150);
    }
    // Six seconds of page time since the first run, and the worker answered the older run each time.
    await page.clock.runFor(2_000);
    await expect(verdict).toHaveAttribute("data-state", "running");
    // The newest run is never answered: it is stopped 3 s after the last reply re-armed the cap.
    await page.clock.runFor(1_000);
    await expect(verdict).toHaveAttribute("data-state", "stopped");
  });

  test("a throw inside the worker is Crashed with its message, and the next run respawns it", async ({ page }) => {
    await stubWorker(
      page,
      'postMessage({ type: "ready" }); onmessage = () => { throw new Error("stub worker threw"); };',
    );
    await page.goto("/playground/", { waitUntil: "load" });
    const verdict = page.locator("#verdict");
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "crashed");
    await expect(verdict.locator(".word")).toHaveText("Crashed");
    await expect(verdict.locator(".detail")).toHaveText("The evaluator crashed. It restarts on your next run.");
    await expect(verdict.locator(".engine-text")).toContainText("stub worker threw");
    await expect(page.locator("#result")).toHaveAttribute("aria-busy", "false");
    await expect(page.locator("#explanation")).toHaveText(NO_DECISION);

    await page.unroute(WORKER);
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "allow");
  });

  test("a defect reply is Crashed with the reply's message, and the next run respawns the worker", async ({ page }) => {
    await stubWorker(
      page,
      'postMessage({ type: "ready" }); onmessage = (event) => postMessage({ type: "defect", id: event.data.id, message: "stub defect text" });',
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").click();
    const verdict = page.locator("#verdict");
    await expect(verdict).toHaveAttribute("data-state", "crashed");
    await expect(verdict.locator(".engine-text")).toHaveText("stub defect text");

    // The card promises a restart on the next run: the defective worker must be gone, not answering again.
    await page.unroute(WORKER);
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "allow");
  });

  test("a defect reply with no run id is Crashed too, since it answers a request the worker could not read", async ({
    page,
  }) => {
    await stubWorker(
      page,
      'postMessage({ type: "ready" }); onmessage = () => postMessage({ type: "defect", message: "stub unreadable" });',
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").click();
    const verdict = page.locator("#verdict");
    await expect(verdict).toHaveAttribute("data-state", "crashed");
    await expect(verdict.locator(".engine-text")).toHaveText("stub unreadable");
  });

  test("without Worker support it is Not loaded with the browser sentence and no Retry loading", async ({ page }) => {
    await page.addInitScript(() => {
      delete (window as { Worker?: unknown }).Worker;
    });
    await page.goto("/playground/", { waitUntil: "load" });
    expect(await page.evaluate(() => typeof Worker)).toBe("undefined");
    await page.locator("#run").click();
    const verdict = page.locator("#verdict");
    await expect(verdict).toHaveAttribute("data-state", "not-loaded");
    await expect(verdict.locator(".word")).toHaveText("Not loaded");
    await expect(verdict.locator(".detail")).toHaveText(
      "The evaluator did not load. This browser does not support Web Workers, which the evaluator needs. Open this page in a current browser.",
    );
    await expect(verdict.locator(".detail")).not.toContainText("20 s");
    await expect(page.locator("#retry")).toBeHidden();
    await expect(page.locator("#explanation")).toHaveText(NO_DECISION);
  });

  test("a preset chosen before the worker is ready shows Loading, and its run follows on ready", async ({ page }) => {
    const release = await holdWorker(page);
    await page.goto("/playground/", { waitUntil: "load" });
    const verdict = page.locator("#verdict");
    const result = page.locator("#result");
    await page.locator("#preset").selectOption("anonymous-denied");
    await expect(verdict).toHaveAttribute("data-state", "loading");
    await expect(result).toHaveAttribute("aria-busy", "true");
    // The fields and the controls stay usable while it loads.
    for (const id of ["policy", "subject", "resource", "action", "preset", "run"]) {
      await expect(page.locator(`#${id}`)).toBeEnabled();
    }
    await expect(page.locator("#policy")).toBeEditable();
    release();
    await expect(verdict).toHaveAttribute("data-state", "deny");
    await expect(result).toHaveAttribute("aria-busy", "false");
  });

  test("a newer run supersedes an older one, whose reply is dropped", async ({ page }) => {
    const release = await holdWorker(page);
    await page.goto("/playground/", { waitUntil: "load" });
    // Run twice while loading: the first, anonymous-denied's inputs, would Deny; the second, preset 1's, Allows.
    await page.locator("#preset").selectOption("anonymous-denied");
    await page.locator("#preset").selectOption(first.id);
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "loading");
    release();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
    await expect(page.locator("#run")).toHaveText("Run policy");
  });

  test("a reply to a superseded run, arriving after the newest run's reply, never repaints the page", async ({
    page,
  }) => {
    // The worker holds the first request and answers the second, then the first: a Deny that must not show.
    await stubWorker(
      page,
      `postMessage({ type: "ready" });
       const held = [];
       const reply = (id, verdict, text) => postMessage({ type: "outcome", id, outcome: { _tag: "Decided", verdict, reason: text, trace: text, explanation: text } });
       onmessage = (event) => {
         held.push(event.data.id);
         if (held.length === 2) { reply(held[1], "Allow", "newest reply"); reply(held[0], "Deny", "stale reply"); }
       };`,
    );
    await page.goto("/playground/", { waitUntil: "load" });
    const verdict = page.locator("#verdict");
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "running");
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "allow");
    await expect(page.locator("#explanation")).toHaveText("newest reply");
    // Let the stale reply, queued behind the newest one, be delivered before asserting it changed nothing.
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
    await expect(verdict).toHaveAttribute("data-state", "allow");
    await expect(page.locator("#explanation")).toHaveText("newest reply");
  });

  test("Tab moves through the controls in the documented order with no trap and no positive tabindex", async ({
    page,
    editorMode,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    // With the editor, mount the three of them first, so the walk crosses editors and not the textareas they hide.
    if (editorMode === "editor") {
      await focusField(page, "policy");
      await expect(page.locator(".cm-editor")).toHaveCount(3);
    }
    await page.locator("#preset").focus();
    const expected = ["preset", "plain-editor", "policy", "subject", "resource", "action", "run", "copy", "tab-result", "explanation", "trace"];
    const seen = [await activeName(page)];
    for (let index = 1; index < expected.length; index += 1) {
      // Inside an editor Tab indents, so a visitor presses Escape first; that is how the walk leaves one.
      if (editorMode === "editor" && ["policy", "subject", "resource"].includes(seen.at(-1) ?? "")) {
        await page.keyboard.press("Escape");
      }
      await page.keyboard.press("Tab");
      seen.push(await activeName(page));
    }
    expect(seen).toEqual(expected);
    await expect(page.locator('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])')).toHaveCount(0);
  });

  test("under 60rem a run brings the verdict into view and leaves focus where it was", async ({ page }) => {    await page.setViewportSize({ width: 375, height: 700 });
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#action").focus();
    await page.locator("#action").press("Control+Enter");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
    // A scroll lands on a whole pixel and a 13px / 1.5 hint line is 19.5px tall, so the card's far edge may sit a
    // fraction of a pixel past the viewport; 0.99 still means the whole card is in view.
    await expect(page.locator("#verdict")).toBeInViewport({ ratio: 0.99 });
    expect(await activeName(page)).toBe("action");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no transform and no transition apply to a hovered Run policy", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").hover();
    const style = await page.locator("#run").evaluate((element) => {
      const computed = getComputedStyle(element);
      return { transform: computed.transform, duration: computed.transitionDuration };
    });
    expect(style).toEqual({ transform: "none", duration: "0s" });
  });

  test("the tabs, row cards, status blocks and new buttons have no transition and no animation", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-assertions").hover();
    const styles = await page.evaluate(() =>
      [".tab", ".row-card", ".status", "#add-row", "#pin-baseline", "#clear-baseline"].flatMap((selector) =>
        [...document.querySelectorAll(selector)].map((element) => {
          const computed = getComputedStyle(element);
          return { selector, duration: computed.transitionDuration, animation: computed.animationName };
        }),
      ),
    );
    // Five tabs, three row cards, four status blocks, and the three buttons: nothing is checked that is not there.
    expect(styles.filter((style) => style.selector === ".tab")).toHaveLength(5);
    expect(styles.filter((style) => style.selector === ".row-card").length).toBeGreaterThan(0);
    expect(styles.filter((style) => style.selector === ".status").length).toBeGreaterThanOrEqual(4);
    for (const style of styles) expect(style, style.selector).toEqual({ ...style, duration: "0s", animation: "none" });
  });

  test("no editor draws a cursor of its own, so the browser's caret is the only motion", async ({ page, editorMode }) => {
    test.skip(editorMode !== "editor", "the plain project has no editor to draw a cursor");
    await page.goto("/playground/", { waitUntil: "load" });
    for (const field of ["policy", "subject", "resource"] as const) {
      await focusField(page, field);
      await expect(page.locator(".cm-editor.cm-focused")).toHaveCount(1);
      await expect(page.locator(".cm-cursor")).toHaveCount(0);
    }
    const colours = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--teal-bright)";
      document.body.append(probe);
      const teal = getComputedStyle(probe).color;
      probe.remove();
      return {
        teal,
        carets: [...document.querySelectorAll(".cm-content")].map((element) => getComputedStyle(element).caretColor),
      };
    });
    expect(colours.carets.length).toBeGreaterThanOrEqual(3);
    for (const caret of colours.carets) expect(caret).toBe(colours.teal);
  });
});

test.describe("motion allowed", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a tab has a real transition when motion is allowed, so the reduced-motion check on it is not vacuous", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const duration = await page.locator("#tab-assertions").evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(duration).not.toMatch(/^0s(, 0s)*$/);
  });

  test("the same hover does lift Run policy, so the reduced-motion check is not vacuous", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").hover();
    await expect
      .poll(() => page.locator("#run").evaluate((element) => getComputedStyle(element).transform))
      .not.toBe("none");
  });
});

/** One pair to measure: a foreground read from an element's property, a background read the same way. */
interface Pair {
  readonly name: string;
  readonly fg: readonly [selector: string, property: string];
  /** Absent: the nearest opaque background behind the foreground's own element. */
  readonly bg?: readonly [selector: string, property: string];
  readonly min: 3 | 4.5;
}

/**
 * Resolves each pair's colours to sRGB through a 1x1 canvas in the page, then computes the WCAG 2.1 contrast ratio
 * on linear channels: `(Y_light + 0.05) / (Y_dark + 0.05)` with `Y = 0.2126 R + 0.7152 G + 0.0722 B`. The canvas rounds
 * each channel to 8 bits, so a ratio can differ from the unrounded figure by about 0.01.
 */
const measure = (page: Page, pairs: ReadonlyArray<Pair>) =>
  page.evaluate((items) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) throw new Error("no 2d context");
    const rgba = (css: string): [number, number, number, number] => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = "#000000";
      context.fillStyle = css;
      context.fillRect(0, 0, 1, 1);
      const data = context.getImageData(0, 0, 1, 1).data;
      return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, data[3] ?? 0];
    };
    const luminance = ([r, g, b]: [number, number, number, number]) => {
      const linear = (value: number) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    };
    // A selector may end in a pseudo-element (`#plain-editor:checked::before`), read through `getComputedStyle`'s second argument.
    const read = (selector: string, property: string) => {
      const [base = "", pseudo] = selector.split("::");
      const element = document.querySelector(base);
      if (element === null) throw new Error(`no element ${selector}`);
      const value = getComputedStyle(element, pseudo === undefined ? null : `::${pseudo}`).getPropertyValue(property);
      if (value === "") throw new Error(`no ${property} on ${selector}`);
      return value;
    };
    const behind = (selector: string) => {
      for (let node = document.querySelector(selector.split("::")[0] ?? ""); node !== null; node = node.parentElement) {
        const color = rgba(getComputedStyle(node).backgroundColor);
        if (color[3] === 255) return color;
      }
      throw new Error(`no opaque background behind ${selector}`);
    };
    return items.map((item) => {
      const painted = rgba(read(item.fg[0], item.fg[1]));
      const background = item.bg === undefined ? behind(item.fg[0]) : rgba(read(item.bg[0], item.bg[1]));
      // A translucent foreground (an alpha border) is seen over its background, so it is composited before it is rated.
      const alpha = painted[3] / 255;
      const foreground: [number, number, number, number] = [
        painted[0] * alpha + background[0] * (1 - alpha),
        painted[1] * alpha + background[1] * (1 - alpha),
        painted[2] * alpha + background[2] * (1 - alpha),
        255,
      ];
      const a = luminance(foreground);
      const b = luminance(background);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return { name: item.name, min: item.min, ratio: Math.round(ratio * 100) / 100 };
    });
  }, pairs);

const expectClears = (state: string, rows: ReadonlyArray<{ name: string; min: number; ratio: number }>) => {
  for (const row of rows) console.log(`contrast ${state} | ${row.name} | ${row.ratio} (needs ${row.min})`);
  expect(rows.filter((row) => row.ratio < row.min)).toEqual([]);
};

const INK: readonly [string, string] = ["body", "background-color"];

test("every text pair clears 4.5:1 and every boundary 3:1, measured on the built page", async ({ page, editorMode }) => {
  const release = await holdWorker(page);
  await page.goto("/playground/", { waitUntil: "load" });
  const verdict = page.locator("#verdict");

  // At rest: the static text on the page ground and on its raised and void surfaces.
  expectClears("rest", await measure(page, [
    { name: "h1 on ink", fg: ["h1", "color"], min: 4.5 },
    { name: "eyebrow (teal bright) on ink", fg: [".eyebrow", "color"], min: 4.5 },
    { name: "lead (testimony) on ink", fg: [".lead", "color"], min: 4.5 },
    { name: "notes line (testimony bright) on raised", fg: [".notes li", "color"], min: 4.5 },
    ...((await page.locator(".notes a").count()) > 0
      ? [{ name: "notes link (teal bright) on raised", fg: [".notes a", "color"] as const, min: 4.5 as const }]
      : []),
    { name: "field label (parchment dim) on ink", fg: ["label[for=policy]", "color"], min: 4.5 },
    { name: "field hint (testimony) on ink", fg: ["#policy-hint", "color"], min: 4.5 },
    { name: "preset summary (testimony bright) on ink", fg: ["#preset-summary", "color"], min: 4.5 },
    { name: "keyboard hint (testimony) on ink", fg: ["#keys", "color"], min: 4.5 },
    { name: "kbd (parchment dim) on ink", fg: ["kbd", "color"], min: 4.5 },
    { name: "policy text (parchment code) on void", fg: ["#policy", "color"], min: 4.5 },
    { name: "preset text (parchment code) on void", fg: ["#preset", "color"], min: 4.5 },
    { name: "panel heading (parchment) on void", fg: ["#explanation-h", "color"], min: 4.5 },
    { name: "trace note (testimony bright) on void", fg: [".panel .note", "color"], min: 4.5 },
    { name: "explanation text (parchment code) on void", fg: ["#explanation", "color"], min: 4.5 },
    { name: "Run policy label (void) on teal", fg: ["#run", "color"], min: 4.5 },
    { name: "Copy link label (parchment) on ink", fg: ["#copy", "color"], min: 4.5 },
    { name: "footer (footnote) on ink", fg: ["footer.site-footer p", "color"], bg: INK, min: 4.5 },
    { name: "control border on ink", fg: ["#policy", "border-top-color"], bg: INK, min: 3 },
    { name: "control border on void", fg: ["#policy", "border-top-color"], bg: ["#policy", "background-color"], min: 3 },
    { name: "select border on ink", fg: ["#preset", "border-top-color"], bg: INK, min: 3 },
    { name: "Run policy fill on ink", fg: ["#run", "background-color"], bg: INK, min: 3 },
    { name: "Copy link border on ink", fg: ["#copy", "border-top-color"], bg: INK, min: 3 },
    { name: "Retry loading border on ink", fg: ["#retry", "border-top-color"], bg: INK, min: 3 },
  ]));

  // Keyboard focus ring: on the textarea, or on the editor that replaced it, which carries the same ring.
  const focused = editorMode === "editor" ? ".cm-editor.cm-focused" : "#policy";
  await focusField(page, "policy");
  // Inside an editor Shift+Tab unindents, so a keyboard visitor leaves it with Escape first.
  if (editorMode === "editor") await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const ring = await page.locator(focused).evaluate((element) => {
    const computed = getComputedStyle(element);
    return { style: computed.outlineStyle, width: computed.outlineWidth };
  });
  expect(ring).toEqual({ style: "solid", width: "2px" });
  expectClears("focus", await measure(page, [
    { name: "focus ring on ink", fg: [focused, "outline-color"], bg: INK, min: 3 },
    { name: "focus ring on void", fg: [focused, "outline-color"], bg: [focused, "background-color"], min: 3 },
  ]));

  // Loading: the card is held while the worker script waits.
  await page.locator("#run").click();
  await expect(verdict).toHaveAttribute("data-state", "loading");
  expectClears("loading", await measure(page, [
    { name: "loading word (parchment) on raised", fg: ["#verdict .word", "color"], min: 4.5 },
    { name: "loading detail (testimony bright) on raised", fg: ["#verdict .detail", "color"], min: 4.5 },
    { name: "loading diamond (footnote) on raised", fg: ["#verdict svg", "stroke"], bg: ["#verdict", "background-color"], min: 3 },
  ]));
  release();

  await expect(verdict).toHaveAttribute("data-state", "allow");
  expectClears("allow", await measure(page, [
    { name: "Allow word on raised", fg: ["#verdict .word", "color"], min: 4.5 },
    { name: "Allow diamond on raised", fg: ["#verdict svg", "fill"], bg: ["#verdict", "background-color"], min: 3 },
    { name: "allow detail on raised", fg: ["#verdict .detail", "color"], min: 4.5 },
    { name: "visible fields value on void", fg: ["#visible-fields", "color"], bg: ["#fields", "background-color"], min: 4.5 },
  ]));

  await page.locator("#preset").selectOption("anonymous-denied");
  await expect(verdict).toHaveAttribute("data-state", "deny");
  expectClears("deny", await measure(page, [
    { name: "Deny word (emphasis) on raised", fg: ["#verdict .word", "color"], min: 4.5 },
    { name: "Deny diamond on raised", fg: ["#verdict svg", "fill"], bg: ["#verdict", "background-color"], min: 3 },
    { name: "Deny reason (parchment code) on raised", fg: ["#verdict .engine-text", "color"], min: 4.5 },
  ]));

  await setField(page, "policy", "");
  await page.locator("#run").click();
  await expect(verdict).toHaveAttribute("data-state", "refused");
  // The refused field's box: the textarea, or the editor that replaced it (its `.cm-editor` carries the border).
  const control = editorMode === "editor" ? ".cm-editor" : "#policy";
  expectClears("refused", await measure(page, [
    { name: "Refused word (gold bright) on raised", fg: ["#verdict .word", "color"], min: 4.5 },
    { name: "Refused diamond (gold) on raised", fg: ["#verdict svg", "stroke"], bg: ["#verdict", "background-color"], min: 3 },
    { name: "Refused detail on raised", fg: ["#verdict .detail", "color"], min: 4.5 },
    { name: "Refused engine text on raised", fg: ["#verdict .engine-text", "color"], min: 4.5 },
    { name: "field error label (gold bright) on ink", fg: ["#policy-error .label", "color"], min: 4.5 },
    { name: "field error message (gold bright) on ink", fg: ["#policy-error .message", "color"], min: 4.5 },
    { name: "invalid border (gold) on ink", fg: [control, "border-top-color"], bg: INK, min: 3 },
    { name: "invalid border (gold) on void", fg: [control, "border-top-color"], bg: [control, "background-color"], min: 3 },
  ]));
  // The contrast pair above passes for the idle border too, so the border is also required to be the gold token itself.
  const gold = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--gold)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  expect(await page.locator(control).first().evaluate((element) => getComputedStyle(element).borderTopColor)).toBe(gold);
});

test.describe("the review's small copy and markup fixes", () => {

  test("the Trace developer-view sentence has a space before the AccessDeniedPublic code span", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await expect(page.locator(".panel .note")).toHaveText(
      "Developer view. A server built with @qadi/http sends a denied client AccessDeniedPublic, without this trace.",
    );
  });

  test("the keyboard hint is 13px mono like every other hint", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const font = (selector: string) =>
      page.locator(selector).evaluate((element) => {
        const computed = getComputedStyle(element);
        return { size: computed.fontSize, family: computed.fontFamily };
      });
    expect(await font("#keys")).toEqual(await font("#policy-hint"));
    expect((await font("#keys")).size).toBe("13px");
  });

  test("the pending-changes count in the notes link takes the link colour", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const link = page.locator(".notes a");
    test.skip((await link.count()) === 0, "no pending changes, so the notes line carries no link");
    const colours = await link.evaluate((element) => ({
      link: getComputedStyle(element).color,
      count: getComputedStyle(element.querySelector("code") ?? element).color,
    }));
    expect(colours.count).toBe(colours.link);
  });

  test("the three textareas and the action input turn autocorrect off", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    for (const id of ["policy", "subject", "resource", "action"]) {
      await expect(page.locator(`#${id}`)).toHaveAttribute("autocorrect", "off");
    }
  });
});

/** The row card of the Assertions list, one-based as its legend is. */
const row = (number: number) => `#rows > li:nth-child(${number})`;

test("every new pair of the workbench clears its minimum in the states it appears in", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await expect(page.locator("#tabs")).toBeVisible();
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

  // The tab strip: an unselected and a selected tab, on the page ground.
  expectClears("tabs", await measure(page, [
    { name: "unselected tab label (testimony bright) on ink", fg: ["#tab-assertions", "color"], min: 4.5 },
    { name: "selected tab label (parchment) on raised", fg: ["#tab-result", "color"], min: 4.5 },
    { name: "selected tab border (teal) on ink", fg: ["#tab-result", "border-top-color"], bg: INK, min: 3 },
    { name: "selected tab diamond (teal bright) on raised", fg: ["#tab-result .dia", "background-color"], bg: ["#tab-result", "background-color"], min: 3 },
    { name: "unselected tab border (footnote) on ink", fg: ["#tab-assertions", "border-top-color"], bg: INK, min: 3 },
    { name: "purpose sentence (testimony) on ink", fg: ["#panel-assertions .purpose", "color"], min: 4.5 },
    { name: "toggle border (footnote) on ink", fg: ["#plain-editor", "border-top-color"], bg: INK, min: 3 },
  ]));

  // Assertions: a row that matches, one that differs with a deny reason, and one that is refused.
  await page.locator("#tab-assertions").click();
  await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered");
  expectClears("assertions, empty selection", await measure(page, [
    { name: "row subject text (parchment code) on void", fg: [`${row(1)} textarea`, "color"], min: 4.5 },
    { name: "row control border (footnote) on raised", fg: [`${row(1)} textarea`, "border-top-color"], bg: [`${row(1)} .row-card`, "background-color"], min: 3 },
    { name: "row label (parchment dim) on raised", fg: [`${row(1)} label`, "color"], min: 4.5 },
    { name: "row legend (parchment) on raised", fg: [`${row(1)} legend`, "color"], min: 4.5 },
    { name: "Matches word (parchment) on raised", fg: [`${row(1)} .row-result .word`, "color"], min: 4.5 },
    { name: "Matches sentence (testimony bright) on raised", fg: [`${row(1)} .row-result .sentence`, "color"], min: 4.5 },
    { name: "Matches square (testimony bright) on raised", fg: [`${row(1)} .row-result svg`, "fill"], bg: [`${row(1)} .row-card`, "background-color"], min: 3 },
    { name: "count line (parchment) on raised", fg: ["#assertions-status .sentence", "color"], min: 4.5 },
    { name: "Add row border (footnote) on ink", fg: ["#add-row", "border-top-color"], bg: INK, min: 3 },
    { name: "Add row label (parchment) on ink", fg: ["#add-row", "color"], min: 4.5 },
  ]));
  // The ratio above cannot tell Testimony from Testimony, Bright, and the role is the second: it is named as a colour.
  expect(
    await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--testimony-bright)";
      document.body.append(probe);
      const bright = getComputedStyle(probe).color;
      probe.remove();
      return getComputedStyle(document.querySelector("#rows .row-result .sentence") ?? probe).color === bright;
    }),
  ).toBe(true);
  // Row 2 expects a Deny and gets one; asking for an Allow makes it differ, with core's deny reason under it.
  await page.locator(`${row(2)} select`).selectOption("Allow");
  await page.locator(`${row(3)} textarea`).fill("");
  await page.locator("#run").click();
  await expect(page.locator(`${row(2)} .row-result .word`)).toHaveText("Differs");
  await expect(page.locator(`${row(3)} .row-result .word`)).toHaveText("Refused");
  await expect(page.locator(`${row(2)} .row-result .mono`)).toHaveText(/^Reason: /);
  const card = (number: number) => `${row(number)} .row-card`;
  expectClears("assertions, differs and refused", await measure(page, [
    { name: "Differs word (gold bright) on raised", fg: [`${row(2)} .row-result .word`, "color"], min: 4.5 },
    { name: "Differs sentence (testimony bright) on raised", fg: [`${row(2)} .row-result .sentence`, "color"], min: 4.5 },
    { name: "Differs reason (parchment code) on raised", fg: [`${row(2)} .row-result .mono`, "color"], min: 4.5 },
    { name: "Differs diamond (gold) on raised", fg: [`${row(2)} .row-result svg`, "stroke"], bg: [card(2), "background-color"], min: 3 },
    { name: "Refused word (gold bright) on raised", fg: [`${row(3)} .row-result .word`, "color"], min: 4.5 },
    { name: "Refused sentence (testimony bright) on raised", fg: [`${row(3)} .row-result .sentence`, "color"], min: 4.5 },
    { name: "Refused message (parchment code) on raised", fg: [`${row(3)} .row-result .mono`, "color"], min: 4.5 },
    { name: "Refused diamond (gold) on raised", fg: [`${row(3)} .row-result svg`, "stroke"], bg: [card(3), "background-color"], min: 3 },
    { name: "refused row border (gold) on raised", fg: [`${row(3)} textarea`, "border-top-color"], bg: [card(3), "background-color"], min: 3 },
    { name: "count line (parchment) on raised", fg: ["#assertions-status .sentence", "color"], min: 4.5 },
  ]));

  // Who can: an allowed and a denied subject, as marks on a Void region.
  await page.locator("#tab-who").click();
  await expect(page.locator("#who-status")).toHaveAttribute("data-state", "answered");
  const region = ".panel:has(#who-list)";
  await expect(page.locator('#who-list svg[data-mark~="allow"]').first()).toBeVisible();
  await expect(page.locator('#who-list svg[data-mark~="deny"]').first()).toBeVisible();
  expectClears("who can", await measure(page, [
    { name: "count line (parchment) on raised", fg: ["#who-status .sentence", "color"], min: 4.5 },
    { name: "subject id (parchment code) on void", fg: ["#who-list .who-id", "color"], bg: [region, "background-color"], min: 4.5 },
    { name: "word (parchment code) on void", fg: ["#who-list .who-word", "color"], bg: [region, "background-color"], min: 4.5 },
    { name: "position (testimony bright) on void", fg: ["#who-list .who-where", "color"], bg: [region, "background-color"], min: 4.5 },
    { name: "Allow mark (green) on void", fg: ['#who-list svg[data-mark~="allow"]', "fill"], bg: [region, "background-color"], min: 3 },
    { name: "Deny mark (red) on void", fg: ['#who-list svg[data-mark~="deny"]', "fill"], bg: [region, "background-color"], min: 3 },
    { name: "Deny reason (parchment code) on void", fg: ["#who-list .mono", "color"], bg: [region, "background-color"], min: 4.5 },
    { name: "Subjects label (parchment dim) on ink", fg: ["#subjects-label", "color"], min: 4.5 },
  ]));

  // Diff: no baseline, then a pinned baseline and a changed run.
  await page.locator("#tab-diff").click();
  await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
  await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "true");
  expectClears("diff, no baseline", await measure(page, [
    { name: "Pin label (parchment) on ink", fg: ["#pin-baseline", "color"], min: 4.5 },
    { name: "Pin border (footnote) on ink", fg: ["#pin-baseline", "border-top-color"], bg: INK, min: 3 },
    { name: "aria-disabled Clear label (testimony) on ink", fg: ["#clear-baseline", "color"], min: 4.5 },
    { name: "aria-disabled Clear border (footnote) on ink", fg: ["#clear-baseline", "border-top-color"], bg: INK, min: 3 },
    { name: "baseline line (testimony) on ink", fg: ["#baseline-line", "color"], min: 4.5 },
    { name: "No baseline sentence (testimony bright) on raised", fg: ["#diff-status .sentence", "color"], min: 4.5 },
  ]));
  await page.locator("#pin-baseline").click();
  await expect(page.locator("#baseline-line")).toHaveText(/^Baseline pinned: Allow\./);
  await setField(page, "subject", JSON.stringify({ id: "u1", roles: [], permissions: [], attributes: {} }));
  await page.locator("#run").click();
  await expect(page.locator("#callout")).toBeVisible();
  await expect(page.locator("#diff-rows > li").first()).toBeVisible();
  const diffRegion = ".panel:has(#diff-rows)";
  expectClears("diff, a flipped run", await measure(page, [
    { name: "count line (parchment) on raised", fg: ["#diff-status .sentence", "color"], min: 4.5 },
    { name: "callout label (parchment) on raised", fg: ["#callout .label", "color"], min: 4.5 },
    { name: "callout sentence (parchment) on raised", fg: ["#callout .callout-sentence", "color"], min: 4.5 },
    { name: "callout path (parchment code) on raised", fg: ["#callout code", "color"], min: 4.5 },
    { name: "difference path (parchment code) on void", fg: ["#diff-rows .diff-path", "color"], bg: [diffRegion, "background-color"], min: 4.5 },
    { name: "difference node kind (testimony bright) on void", fg: ["#diff-rows .diff-tag", "color"], bg: [diffRegion, "background-color"], min: 4.5 },
    { name: "difference sentence (parchment) on void", fg: ["#diff-rows .sentence", "color"], bg: [diffRegion, "background-color"], min: 4.5 },
    { name: "difference Before and Now lines (parchment code) on void", fg: ["#diff-rows .mono", "color"], bg: [diffRegion, "background-color"], min: 4.5 },
    { name: "enabled Clear label (parchment) on ink", fg: ["#clear-baseline", "color"], min: 4.5 },
  ]));

  // SQL: Not compilable, then a fragment with parameters.
  await page.locator("#tab-sql").click();
  await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
  expectClears("sql, not compilable", await measure(page, [
    { name: "Not compilable word (gold bright) on raised", fg: ["#sql-status .word", "color"], min: 4.5 },
    { name: "Not compilable sentence (testimony bright) on raised", fg: ["#sql-status .sentence", "color"], min: 4.5 },
    { name: "Not compilable message (parchment code) on raised", fg: ["#sql-status .mono", "color"], min: 4.5 },
    { name: "Not compilable diamond (gold) on raised", fg: ["#sql-status svg", "stroke"], bg: ["#sql-status", "background-color"], min: 3 },
    { name: "dialect label (parchment dim) on ink", fg: ["label[for=dialect]", "color"], min: 4.5 },
    { name: "dialect text (parchment code) on void", fg: ["#dialect", "color"], min: 4.5 },
  ]));
  await page.locator("#preset").selectOption("author-edits-own-draft");
  await expect(page.locator("#sql-params li")).toHaveCount(1);
  expectClears("sql, a fragment", await measure(page, [
    { name: "fragment text (parchment code) on void", fg: ["#sql-text", "color"], bg: ["#sql-fragment", "background-color"], min: 4.5 },
    { name: "fragment note (testimony bright) on void", fg: ["#sql-fragment .sql-note", "color"], bg: ["#sql-fragment", "background-color"], min: 4.5 },
    { name: "parameter index (testimony bright) on void", fg: ["#sql-params .index", "color"], bg: ["#sql-parameters", "background-color"], min: 4.5 },
    { name: "parameter value (parchment code) on void", fg: ["#sql-params code", "color"], bg: ["#sql-parameters", "background-color"], min: 4.5 },
  ]));
  // The pair above passes for Testimony too, so the value is also required to be the Parchment, Code token itself.
  const parchmentCode = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--parchment-code)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  expect(await page.locator("#sql-params code").first().evaluate((element) => getComputedStyle(element).color)).toBe(parchmentCode);

  // The plain-text toggle, checked: its inner diamond on its box. The plain project has it checked already.
  const toggle = page.locator("#plain-editor");
  if (!(await toggle.isChecked())) await toggle.check();
  expectClears("toggle, checked", await measure(page, [
    { name: "toggle diamond (parchment) on ink", fg: ["#plain-editor:checked::before", "background-color"], bg: INK, min: 3 },
    { name: "toggle label (parchment dim) on ink", fg: ["label[for=plain-editor]", "color"], min: 4.5 },
    { name: "editor status line (testimony bright) on ink", fg: ["#editor-status", "color"], min: 4.5 },
  ]));
});

test("the editor's syntax pairs and its selected-text pairs clear their minimums", async ({ page, editorMode }) => {
  test.skip(editorMode !== "editor", "the code editor's colours exist only in the editor project");
  await page.goto("/playground/", { waitUntil: "load" });
  await setField(page, "resource", '{"id":"doc-1","count":42,"open":true}');
  const content = '.cm-content[aria-labelledby="resource-label"]';
  // Select everything first: a later selection change re-renders the lines and drops a probe set on one of them.
  await focusField(page, "resource");
  await page.keyboard.press("ControlOrMeta+a");
  // Name one token of each kind, so a pair can point at it. The highlighter and a selection's re-render can each replace
  // the spans after a look, so a block names the probes again and reads them in one retried step.
  const nameProbes = () =>
    page.evaluate((root) => {
      const spans = [...document.querySelectorAll(`${root} .cm-line span`)];
      const name = (probe: string, text: string) => {
        const span = spans.find((candidate) => candidate.textContent === text);
        span?.setAttribute("data-probe", probe);
        return span === undefined ? 0 : 1;
      };
      return name("property", '"count"') + name("string", '"doc-1"') + name("number", "42") + name("literal", "true") + name("punctuation", "{");
    }, content);
  const readTint = () =>
    page.evaluate((root) => {
      const span = document.querySelector('[data-probe="property"]');
      const content = document.querySelector(root);
      if (span === null || content === null) throw new Error("the probes are missing");
      const selection = getComputedStyle(span, "::selection").backgroundColor;
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (context === null) throw new Error("no 2d context");
      context.fillStyle = getComputedStyle(document.querySelector(".cm-editor") ?? content).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      context.fillStyle = selection;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      document.getElementById("tint-probe")?.remove();
      const probe = document.createElement("div");
      probe.id = "tint-probe";
      probe.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
      document.body.append(probe);
      return selection;
    }, content);
  const editor = ".cm-editor";
  const void_: readonly [string, string] = [editor, "background-color"];
  const tokens = ["property", "string", "number", "literal", "punctuation"] as const;
  await expect(async () => {
    expect(await nameProbes()).toBe(5);
    expectClears("editor syntax", await measure(page, [
      { name: "editor text (parchment code) on void", fg: [content, "color"], bg: void_, min: 4.5 },
      ...tokens.map((token) => ({
        name: `${token} on void`,
        fg: [`[data-probe="${token}"]`, "color"] as const,
        bg: void_,
        min: 4.5 as const,
      })),
    ]));
  }).toPass();

  // Each token is also read over the selection tint, which is composited over the void first.
  await expect(async () => {
    expect(await nameProbes()).toBe(5);
    const tint = await readTint();
    // The tint is Verdict Teal at 0.3 alpha: an unset selection colour would read as transparent black.
    expect(tint).not.toBe("rgba(0, 0, 0, 0)");
    expectClears("editor selection", await measure(page, tokens.map((token) => ({
      name: `${token} on the selection tint`,
      fg: [`[data-probe="${token}"]`, "color"] as const,
      bg: ["#tint-probe", "background-color"] as const,
      min: 4.5 as const,
    }))));
  }).toPass();
});
