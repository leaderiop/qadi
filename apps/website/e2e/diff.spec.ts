import { readFileSync } from "node:fs";
import {
  AuthSubjectWire,
  EvaluationServicesNone,
  ResourceWire,
  currentSubjectLayer,
  decide,
  diffTraces,
  flippedAt,
  fromJsonValue,
  makeSubject,
  tracePathKey,
  untrustedDecoder,
  type Trace,
  type TraceDifference,
} from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type { Page } from "@playwright/test";
import { differenceView } from "../src/playground/view.js";
import { activeName, expect, setField, test } from "./fixtures.ts";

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
if (first === undefined) throw new Error("the presets file has no preset");

const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
const resourceDecoder = untrustedDecoder(ResourceWire, { unknownKeys: "refuse" });

/** The trace core makes for these values, with no playground code in between. */
const traceOf = (policy: unknown, subject: unknown, resource: unknown, action: string): Promise<Trace> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const parsed = yield* fromJsonValue(policy);
      const wire = yield* Effect.fromResult(subjectDecoder.decode(subject));
      const decision = yield* decide(parsed, {
        resource: yield* Effect.fromResult(resourceDecoder.decode(resource)),
        ...(action === "" ? {} : { action }),
      }).pipe(Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(makeSubject(wire)))));
      return decision.trace;
    }),
  );

/**
 * A difference as the worker sends it, written generically from the entries core's value holds: the path as text,
 * `undefined` as `null`, an obligation as `{ id, advisory }`.
 */
const projected = (difference: TraceDifference) => {
  const optional: Record<string, null> =
    difference._tag === "VerdictChanged"
      ? { label: null, beforeReason: null, afterReason: null }
      : difference._tag === "ReasonChanged"
        ? { before: null, after: null }
        : {};
  const row: Record<string, unknown> = {
    kind: difference._tag,
    path: tracePathKey(difference.path),
    policyTag: difference.policyTag,
    ...optional,
  };
  for (const [key, value] of Object.entries(difference)) {
    if (key === "_tag" || key === "path" || key === "policyTag") continue;
    row[key] = value === undefined ? null : value;
  }
  return row;
};

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

/** The rows the page shows: line one's path, tag and label, then the sentence and each mono line. */
const rowsOf = (page: Page) =>
  page.locator("#diff-rows > li").evaluateAll((items) =>
    items.map((item) => ({
      path: item.querySelector(".diff-path")?.textContent ?? "",
      policyTag: item.querySelector(".diff-tag")?.textContent ?? "",
      line: item.querySelector(".line")?.textContent ?? "",
      sentence: item.querySelector(".sentence")?.textContent ?? "",
      mono: [...item.querySelectorAll(".mono")].map((mono) => mono.textContent ?? ""),
    })),
  );

/** What the page should show of core's differences, through the same wording the page uses. */
const expectedRows = (differences: ReadonlyArray<TraceDifference>) =>
  differences.map((difference) => {
    // The cast reads the generic projection as the engine's `Difference`: the projection is built from core's own value.
    const view = differenceView(projected(difference) as Parameters<typeof differenceView>[0]);
    return {
      path: view.path,
      policyTag: view.policyTag,
      line: `${view.path}${view.policyTag}${view.label === undefined ? "" : ` · "${view.label}"`}`,
      sentence: view.sentence,
      mono: [view.before, view.after].filter((text): text is string => text !== undefined),
    };
  });

/** Runs the first preset, shows the Diff tab and pins that run. */
const pinFirstPreset = async (page: Page): Promise<void> => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#run").click();
  await expect(page.locator("#verdict .word")).toHaveText("Allow");
  await page.locator("#tab-diff").click();
  await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
  await page.locator("#pin-baseline").click();
  await expect(page.locator("#baseline-line")).toHaveText(
    "Baseline pinned: Allow. Later runs are compared with it until you clear it or reload the page.",
  );
};

test.describe("the Diff tab compares a pinned baseline with the current run in the worker (PLAY-07)", () => {
  test("pin a decided run, deny the subject, run: the rows and the flip are core's diffTraces", async ({ page }) => {
    await pinFirstPreset(page);
    const denied = { id: "u1", roles: [], permissions: [], attributes: {} };
    await setField(page, "subject", pretty(denied));
    await page.locator("#run").click();

    const before = await traceOf(first.policy, first.subject, first.resource, first.action);
    const after = await traceOf(first.policy, denied, first.resource, first.action);
    const differences = diffTraces(before, after);
    const flipped = flippedAt(before, after);
    expect(differences.length).toBeGreaterThan(1);
    if (flipped === undefined) throw new Error("the denied run should flip the verdict");

    await expect(page.locator("#diff-status .sentence")).toHaveText(`${differences.length} differences from the baseline.`);
    await expect(page.locator("#callout")).toBeVisible();
    await expect(page.locator("#callout-path")).toHaveText(tracePathKey(flipped.path));
    await expect(page.locator("#callout-path")).toHaveText("$");
    await expect(page.locator("#callout")).toContainText(
      `(${flipped.policyTag}) is the outermost node whose verdict changed: allowed before, denied now.`,
    );
    expect(await rowsOf(page)).toStrictEqual(expectedRows(differences));
    // The list is complete: the flipped node is one of its rows, and the first row for this edit.
    expect((await rowsOf(page))[0]?.sentence).toBe("Verdict: allowed before, denied now.");
  });
});

const PINNED_ALLOW = "Baseline pinned: Allow. Later runs are compared with it until you clear it or reload the page.";
const LOST = "The baseline was lost when the evaluator restarted. Pin a run again.";
const NO_BASELINE_STATUS =
  "No baseline is pinned, so there is nothing to compare. Pin a run, change an input, then choose Run policy.";

/**
 * Records every message the page posts to a worker as its kind (`diff:pin`, `diff:compare`, `diff:clear` for the
 * Diff tab's), and lets a test hold the next messages (the worker never answers) or crash the worker (the page hears
 * an `error` event), so a test reaches the stop and crash paths with a baseline already pinned in the real worker.
 */
const instrument = (page: Page) =>
  page.addInitScript(() => {
    const recorded: Array<string> = [];
    const mode = { current: "pass" };
    Object.defineProperty(window, "__posts", { value: recorded });
    Object.defineProperty(window, "__mode", { value: mode });
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, message: unknown, ...rest: Array<never>) {
      const request = message as { kind?: unknown; input?: { mode?: unknown } } | null;
      recorded.push(request?.kind === "diff" ? `diff:${String(request.input?.mode)}` : String(request?.kind));
      if (mode.current === "hold") return;
      if (mode.current === "crash") {
        queueMicrotask(() => this.dispatchEvent(new ErrorEvent("error", { message: "stub crash" })));
        return;
      }
      return original.call(this, message, ...rest);
    };
  });

const posts = (page: Page): Promise<Array<string>> =>
  page.evaluate(() => [...(window as unknown as { __posts: Array<string> }).__posts]);

const setMode = (page: Page, next: "pass" | "hold" | "crash") =>
  page.evaluate((value) => {
    (window as unknown as { __mode: { current: string } }).__mode.current = value;
  }, next);

/** Neither baseline button is ever `disabled`, and neither changes its label. */
const expectButtonsIntact = async (page: Page): Promise<void> => {
  for (const [id, label] of [
    ["pin-baseline", "Pin this run as the baseline"],
    ["clear-baseline", "Clear baseline"],
  ] as const) {
    const button = page.locator(`#${id}`);
    await expect(button).toHaveText(label);
    expect(await button.evaluate((element) => element.hasAttribute("disabled"))).toBe(false);
    await expect(button).toHaveAttribute("aria-describedby", "baseline-line");
  }
};

const expectPinned = (page: Page) => expect(page.locator("#baseline-line")).toHaveText(PINNED_ALLOW);

/** Presses a button the way a keyboard visitor does: Playwright's click refuses an `aria-disabled` target. */
const press = async (page: Page, id: string): Promise<void> => {
  await page.locator(`#${id}`).focus();
  await page.keyboard.press("Enter");
};

test.describe("every baseline state says why, and the controls stay focusable (PLAY-07)", () => {
  test("before any run Pin is aria-disabled, keeps its label and focus, and pressing it says there is nothing to pin", async ({
    page,
  }) => {
    await instrument(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-diff").click();
    const pin = page.locator("#pin-baseline");
    await expect(pin).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "true");
    await expectButtonsIntact(page);
    await pin.focus();
    expect(await activeName(page)).toBe("pin-baseline");
    await page.keyboard.press("Enter");
    await expect(page.locator("#baseline-line")).toHaveText("There is no decided run to pin yet. Choose Run policy first.");
    expect(await activeName(page)).toBe("pin-baseline");
    await expectButtonsIntact(page);
    // Selecting the tab with no baseline shows the No baseline state and asks nothing.
    await expect(page.locator("#diff-status .sentence")).toHaveText(NO_BASELINE_STATUS);
    expect(await posts(page)).not.toContain("diff:pin");
    expect(await posts(page)).not.toContain("diff:compare");
  });

  test("a refused last run cannot be pinned, and the sentence names Refused", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", "");
    await page.locator("#run").click();
    await expect(page.locator("#verdict .word")).toHaveText("Refused");
    await page.locator("#tab-diff").click();
    await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "true");
    await press(page, "pin-baseline");
    await expect(page.locator("#baseline-line")).toHaveText(
      "Only a decided run can be a baseline. The last run was Refused, so there is nothing to pin.",
    );
    await expectButtonsIntact(page);
  });

  test("a decided run says no baseline yet and enables Pin; pinning keeps focus on Pin and enables Clear", async ({
    page,
  }) => {
    await instrument(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#run").click();
    await expect(page.locator("#verdict .word")).toHaveText("Allow");
    await page.locator("#tab-diff").click();
    await expect(page.locator("#baseline-line")).toHaveText(
      "No baseline yet. Choose Pin this run as the baseline to keep this run for comparison.",
    );
    await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
    await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "true");
    await page.locator("#pin-baseline").click();
    await expectPinned(page);
    expect(await activeName(page)).toBe("pin-baseline");
    await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "false");
    await expectButtonsIntact(page);
    // Pinning compares nothing: the worker was asked to pin and the block is empty until the next run.
    expect(await posts(page)).toContain("diff:pin");
    expect(await posts(page)).not.toContain("diff:compare");
  });

  test("Run with nothing changed is No difference, with no callout and no rows", async ({ page }) => {
    await pinFirstPreset(page);
    await page.locator("#run").click();
    await expect(page.locator("#diff-status .sentence")).toHaveText(
      "No difference. This run matches the baseline at every node of the trace.",
    );
    await expect(page.locator("#callout")).toBeHidden();
    await expect(page.locator("#diff-rows > li")).toHaveCount(0);
  });

  test("Clear says so, disables Clear, shows the No baseline state and posts no compare", async ({ page }) => {
    await instrument(page);
    await pinFirstPreset(page);
    await press(page, "clear-baseline");
    await expect(page.locator("#baseline-line")).toHaveText("Baseline cleared.");
    await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "true");
    expect(await activeName(page)).toBe("clear-baseline");
    await expect(page.locator("#diff-status .sentence")).toHaveText(NO_BASELINE_STATUS);
    await expectButtonsIntact(page);
    const before = await posts(page);
    await page.locator("#run").click();
    await expect(page.locator("#diff-status .sentence")).toHaveText(NO_BASELINE_STATUS);
    // The next Run asks the Result card and nothing else: the Diff tab has no baseline to compare with.
    await expect.poll(() => posts(page)).toEqual([...before, "run"]);
  });

  test("choosing another preset keeps the baseline, and the next Run compares with it", async ({ page }) => {
    const second = presets[1];
    if (second === undefined) throw new Error("the presets file has fewer than two presets");
    await pinFirstPreset(page);
    await page.locator("#preset").selectOption(second.id);
    await expectPinned(page);
    const before = await traceOf(first.policy, first.subject, first.resource, first.action);
    const after = await traceOf(second.policy, second.subject, second.resource, second.action);
    const differences = diffTraces(before, after);
    expect(differences.length).toBeGreaterThan(0);
    await expect(page.locator("#diff-status .sentence")).toHaveText(
      differences.length === 1 ? "1 difference from the baseline." : `${differences.length} differences from the baseline.`,
    );
    expect(await rowsOf(page)).toStrictEqual(expectedRows(differences));
  });

  test("a stopped worker takes the baseline with it and says so; the next Run shows No baseline", async ({ page }) => {
    await page.clock.install();
    await instrument(page);
    await pinFirstPreset(page);
    await setMode(page, "hold");
    await page.locator("#run").click();
    await page.clock.runFor(3_000);
    await expect(page.locator("#baseline-line")).toHaveText(LOST);
    await expect(page.locator("#diff-status")).toHaveAttribute("data-state", "stopped");
    await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "true");
    await expectButtonsIntact(page);
    await setMode(page, "pass");
    await page.locator("#run").click();
    await expect(page.locator("#diff-status .sentence")).toHaveText(NO_BASELINE_STATUS);
    await expect(page.locator("#diff-rows > li")).toHaveCount(0);
  });

  test("a crashed worker takes the baseline with it and says so; the next Run shows No baseline", async ({ page }) => {
    await instrument(page);
    await pinFirstPreset(page);
    await setMode(page, "crash");
    await page.locator("#run").click();
    await expect(page.locator("#baseline-line")).toHaveText(LOST);
    await expect(page.locator("#diff-status")).toHaveAttribute("data-state", "crashed");
    await setMode(page, "pass");
    await page.locator("#run").click();
    await expect(page.locator("#diff-status .sentence")).toHaveText(NO_BASELINE_STATUS);
  });

  test("a reload starts with no baseline", async ({ page }) => {
    await pinFirstPreset(page);
    await page.reload({ waitUntil: "load" });
    await page.locator("#tab-diff").click();
    await expect(page.locator("#clear-baseline")).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("#diff-status .sentence")).toHaveText(NO_BASELINE_STATUS);
  });

  test("a current run that is refused shows the Result card's Refused sentence and no rows", async ({ page }) => {
    await pinFirstPreset(page);
    await setField(page, "policy", "");
    await page.locator("#run").click();
    const status = page.locator("#diff-status");
    await expect(status).toHaveAttribute("data-state", "refused");
    await expect(status.locator(".word")).toHaveText("Refused");
    await expect(status.locator(".sentence")).toHaveText(await page.locator("#verdict .detail").innerText());
    await expect(page.locator("#diff-rows > li")).toHaveCount(0);
    await expect(page.locator("#callout")).toBeHidden();
    // The baseline survives a refused run.
    await expectPinned(page);
  });

  test("a label of 70 characters is cut to 60 in its row", async ({ page }) => {
    const label = "L".repeat(70);
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", JSON.stringify({ _tag: "Labeled", label, policy: { _tag: "HasRole", role: "editor" } }));
    await page.locator("#run").click();
    await expect(page.locator("#verdict .word")).toHaveText("Allow");
    await page.locator("#tab-diff").click();
    await page.locator("#pin-baseline").click();
    await expectPinned(page);
    await setField(page, "subject", pretty({ id: "u1", roles: [], permissions: [], attributes: {} }));
    await page.locator("#run").click();
    const row = page.locator("#diff-rows > li").first();
    await expect(row.locator(".line")).toContainText(`· "${"L".repeat(60)}…"`);
    await expect(row.locator(".line")).not.toContainText("L".repeat(61));
  });
});
