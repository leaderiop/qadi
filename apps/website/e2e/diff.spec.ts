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
import { expect, setField, test } from "./fixtures.ts";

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
