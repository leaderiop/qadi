import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import * as Effect from "effect/Effect";
import { makeDiffSession, runAssertions, runWhoCan } from "../src/playground/engine.js";
import { assertionsView, baselineLineView, diffView, presetTexts, whoView } from "../src/playground/view.js";
import { expect, setField, test, type InputField } from "./fixtures.ts";

declare global {
  interface Window {
    __cspViolations?: Array<string>;
  }
}

/**
 * How a vector's text is built: the table holds a recipe and `textOf` runs it, so a 5 MB string is never a literal
 * here. The recipes mirror `test/hostile.test.ts`, whose Node outcomes these must equal.
 */
type Recipe =
  | { readonly kind: "nestedArrays"; readonly levels: number }
  | { readonly kind: "nestedAllOf"; readonly levels: number }
  | { readonly kind: "string"; readonly length: number }
  | { readonly kind: "role"; readonly length: number }
  | { readonly kind: "emptyObjects"; readonly count: number }
  | { readonly kind: "subjectList"; readonly count: number; readonly length: number }
  | { readonly kind: "raw"; readonly text: string };

interface Vector {
  readonly name: string;
  readonly field: "policy" | "subject";
  readonly recipe: Recipe;
  /** The card's `data-state`; a `refused` card also marks `field` invalid. */
  readonly state: "refused" | "allow" | "deny";
}

/** The valid policy every vector starts from, and the leaf of the nested one. */
const BASE_POLICY = `{"_tag":"HasRole","role":"editor"}`;

const textOf = (recipe: Recipe): string => {
  switch (recipe.kind) {
    case "nestedArrays":
      return `${"[".repeat(recipe.levels)}${"]".repeat(recipe.levels)}`;
    case "nestedAllOf":
      return `${`{"_tag":"AllOf","policies":[`.repeat(recipe.levels)}${BASE_POLICY}${"]}".repeat(recipe.levels)}`;
    case "string":
      return `"${"a".repeat(recipe.length)}"`;
    case "role":
      return `{"_tag":"HasRole","role":"${"a".repeat(recipe.length)}"}`;
    case "emptyObjects":
      return `[${Array.from({ length: recipe.count }, () => "{}").join(",")}]`;
    case "subjectList":
      return `[${Array.from({ length: recipe.count }, () => subjectOfLength(recipe.length)).join(",")}]`;
    case "raw":
      return recipe.text;
  }
};

/** A valid subject written out to exactly `length` characters, by padding one attribute. */
const subjectWith = (attributes: string): string =>
  `{"id":"u1","roles":["editor"],"permissions":[],"attributes":${attributes}}`;
const subjectOfLength = (length: number): string =>
  subjectWith(`{"bio":"${"a".repeat(length - subjectWith(`{"bio":""}`).length)}"}`);

/** One row per hostile input, so a change in the count is visible in review. */
const VECTORS: ReadonlyArray<Vector> = [
  {
    name: "an excess property in the policy",
    field: "policy",
    recipe: { kind: "raw", text: `{"_tag":"HasRole","role":"editor","extra":1}` },
    state: "refused",
  },
  { name: "50,000 nested arrays", field: "policy", recipe: { kind: "nestedArrays", levels: 50_000 }, state: "refused" },
  {
    name: "50,000 nested AllOf objects",
    field: "policy",
    recipe: { kind: "nestedAllOf", levels: 50_000 },
    state: "refused",
  },
  {
    name: "30,000 nested arrays, under the length cap",
    field: "policy",
    recipe: { kind: "nestedArrays", levels: 30_000 },
    state: "refused",
  },
  {
    name: "200 nested AllOf objects, under the length cap",
    field: "policy",
    recipe: { kind: "nestedAllOf", levels: 200 },
    state: "refused",
  },
  { name: "a 5 MB string", field: "policy", recipe: { kind: "string", length: 5_000_000 }, state: "refused" },
  { name: "a 60,000-character role", field: "policy", recipe: { kind: "role", length: 60_000 }, state: "deny" },
  { name: "text that is not JSON", field: "policy", recipe: { kind: "raw", text: "not json" }, state: "refused" },
  {
    name: "a __proto__ key in the policy",
    field: "policy",
    recipe: { kind: "raw", text: `{"_tag":"HasRole","role":"editor","__proto__":{"x":1}}` },
    state: "refused",
  },
  {
    name: "a __proto__ key in the subject's attributes",
    field: "subject",
    recipe: {
      kind: "raw",
      text: `{"id":"u1","roles":["editor"],"permissions":[],"attributes":{"__proto__":{"admin":true}}}`,
    },
    state: "allow",
  },
];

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
if (first === undefined) throw new Error("the presets file is empty");

const pageErrors: Array<string> = [];
const consoleMessages: Array<string> = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  consoleMessages.length = 0;
  // An init script is not subject to the page's CSP, so it can listen from the first byte.
  await page.addInitScript(() => {
    const violations: Array<string> = [];
    window.__cspViolations = violations;
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => consoleMessages.push(`${message.type()}: ${message.text()}`));
});

for (const vector of VECTORS) {
  test(`${vector.name} gives the ${vector.state} card through the UI, with no error, and the page still runs`, async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    // Every vector starts from `test/hostile.test.ts`'s base inputs, so only the named field is hostile.
    const fields: Record<InputField, string> = {
      policy: BASE_POLICY,
      subject: `{"id":"u1","roles":["editor"],"permissions":[],"attributes":{}}`,
      resource: `{"id":"doc-1"}`,
      [vector.field]: textOf(vector.recipe),
    };
    for (const name of ["policy", "subject", "resource"] as const) await setField(page, name, fields[name]);
    await page.locator("#action").fill("read");

    await page.locator("#run").click();
    const verdict = page.locator("#verdict");
    await expect(verdict).toHaveAttribute("data-state", vector.state, { timeout: 10_000 });
    if (vector.state === "refused") {
      await expect(page.locator(`#${vector.field}`)).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator(`#${vector.field}-error`)).toBeVisible();
    }

    // Nothing the input did reached the page as an error, a stack overflow or a blocked resource.
    expect(pageErrors).toEqual([]);
    expect(consoleMessages.filter((message) => message.includes("RangeError"))).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations ?? ["listener missing"])).toEqual([]);

    // The page is still usable: the default preset runs to Allow.
    await page.locator("#preset").selectOption(first.id);
    await expect(verdict).toHaveAttribute("data-state", "allow", { timeout: 5_000 });
    expect(pageErrors).toEqual([]);
  });
}

/**
 * The hostile vectors again, through the three inputs the workbench added, at the narrowest width the page promises.
 * Each row names the input, the recipe and (in `shape`) whether the Subjects text is the vector itself or a list whose
 * second element is the vector. The outcome is not written here: each case asks the Node engine the same question
 * (`test/hostile.test.ts` holds the same vectors with their outcomes named) and requires the page to show what Node gives,
 * through the page's own view functions, so a disagreement is a finding and not a test edit.
 */
interface WorkbenchVector {
  readonly name: string;
  readonly input: "row" | "subjects" | "diff";
  /** What Node answers, as `_tag` and, for a refusal, `:reason` (the first row's, for the Assertions input). */
  readonly outcome: string;
  readonly recipe: Recipe;
  readonly shape?: "second";
}

const WORKBENCH_VECTORS: ReadonlyArray<WorkbenchVector> = [
  { name: "row: a 70,000-character subject", input: "row", outcome: "RowRefused:TooLarge", recipe: { kind: "string", length: 70_000 } },
  { name: "row: 30,000 nested arrays", input: "row", outcome: "RowRefused:TooDeep", recipe: { kind: "nestedArrays", levels: 30_000 } },
  {
    name: "row: a 65,000-character valid subject",
    input: "row",
    outcome: "RowDecided",
    recipe: { kind: "raw", text: subjectOfLength(65_000) },
  },
  { name: "row: text that is not JSON", input: "row", outcome: "RowRefused:NotJson", recipe: { kind: "raw", text: "not json" } },
  {
    name: "row: a __proto__ key in the subject",
    input: "row", outcome: "RowRefused:Malformed",
    recipe: { kind: "raw", text: `{"__proto__":{"admin":true},"id":"u1","roles":[],"permissions":[],"attributes":{}}` },
  },
  { name: "subjects: a 5 MB string", input: "subjects", outcome: "Refused:TooLarge", recipe: { kind: "string", length: 5_000_000 } },
  { name: "subjects: a 70,000-character string", input: "subjects", outcome: "Refused:TooLarge", recipe: { kind: "string", length: 70_000 } },
  { name: "subjects: 30,000 nested arrays", input: "subjects", outcome: "Refused:TooDeep", recipe: { kind: "nestedArrays", levels: 30_000 } },
  {
    name: "subjects: 30,000 nested arrays as the second element",
    input: "subjects", outcome: "Refused:TooDeep",
    recipe: { kind: "nestedArrays", levels: 30_000 },
    shape: "second",
  },
  { name: "subjects: 9,000 empty objects", input: "subjects", outcome: "Refused:TooMany", recipe: { kind: "emptyObjects", count: 9_000 } },
  { name: "subjects: 100 subjects of 600 characters", input: "subjects", outcome: "Answered", recipe: { kind: "subjectList", count: 100, length: 600 } },
  { name: "subjects: text that is not JSON", input: "subjects", outcome: "Refused:NotJson", recipe: { kind: "raw", text: "not json" } },
  {
    name: "subjects: a __proto__ key at the top of an element",
    input: "subjects", outcome: "Refused:Malformed",
    recipe: { kind: "raw", text: `{"__proto__":{"admin":true},"id":"u1","roles":[],"permissions":[],"attributes":{}}` },
    shape: "second",
  },
  {
    name: "subjects: a __proto__ key under an element's attributes",
    input: "subjects", outcome: "Answered",
    recipe: { kind: "raw", text: subjectWith(`{"__proto__":{"admin":true}}`) },
    shape: "second",
  },
  { name: "diff: 200 nested AllOf objects", input: "diff", outcome: "Refused:TooDeep", recipe: { kind: "nestedAllOf", levels: 200 } },
  { name: "diff: 50,000 nested arrays", input: "diff", outcome: "Refused:TooLarge", recipe: { kind: "nestedArrays", levels: 50_000 } },
  { name: "diff: a 5 MB string", input: "diff", outcome: "Refused:TooLarge", recipe: { kind: "string", length: 5_000_000 } },
  { name: "diff: a 60,000-character role", input: "diff", outcome: "Diffed", recipe: { kind: "role", length: 60_000 } },
  { name: "diff: text that is not JSON", input: "diff", outcome: "Refused:NotJson", recipe: { kind: "raw", text: "not json" } },
  {
    name: "diff: a __proto__ key in the policy",
    input: "diff", outcome: "Refused:Malformed",
    recipe: { kind: "raw", text: `{"_tag":"HasRole","role":"editor","__proto__":{"admin":true}}` },
  },
];

const texts = presetTexts(first);
const FIRST_SUBJECTS = JSON.stringify(first.subjects, null, 2);

/** What a status block shows: its state, word, sentence and mono line. */
const statusOf = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((element) => ({
    state: element.getAttribute("data-state") ?? "",
    word: element.querySelector(".word")?.textContent ?? undefined,
    sentence: element.querySelector(".sentence")?.textContent ?? "",
    mono: element.querySelector(".mono")?.textContent ?? undefined,
  }));

/** Nothing the input did reached the page as an error, a blocked resource or a sideways scroll at 320px. */
const expectClean = async (page: Page): Promise<void> => {
  expect(pageErrors).toEqual([]);
  expect(consoleMessages.filter((message) => message.startsWith("error:") || message.includes("RangeError"))).toEqual([]);
  expect(await page.evaluate(() => window.__cspViolations ?? ["listener missing"])).toEqual([]);
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(innerWidth).toBe(320);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
};

/** An outcome's `_tag` and, for a refusal, its reason: the form each vector's `outcome` is written in. */
const outcomeLabel = (outcome: { readonly _tag: string; readonly reason?: string | null }): string =>
  outcome._tag.endsWith("Refused") && typeof outcome.reason === "string"
    ? `${outcome._tag}:${outcome.reason}`
    : outcome._tag;

/** The text a case writes into its input: the vector itself, or a list holding it second after a valid subject. */
const vectorText = (vector: WorkbenchVector): string => {
  const text = textOf(vector.recipe);
  return vector.shape === "second" ? `[${texts.subject},${text}]` : text;
};

test.describe("the workbench inputs, at 320px", () => {
  test.use({ viewport: { width: 320, height: 700 } });

  for (const vector of WORKBENCH_VECTORS.filter((candidate) => candidate.input === "row")) {
    test(`${vector.name} answers as Node does on its row, the other row is still decided, and the page still runs`, async ({
      page,
    }) => {
      await page.goto("/playground/", { waitUntil: "load" });
      await page.locator("#tab-assertions").click();
      await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered", { timeout: 10_000 });
      const cards = page.locator("#rows > li");
      while ((await cards.count()) > 2) await cards.last().locator("button.remove-row").click();
      await expect(cards).toHaveCount(2);

      const card = (number: number): Locator => cards.nth(number - 1);
      const expectations = await Promise.all(
        [1, 2].map(async (number) => (await card(number).locator("select").inputValue()) as "Allow" | "Deny"),
      );
      const second = await card(2).locator("textarea").inputValue();

      /** Runs the two rows and requires the page to show what Node gives for them. */
      const runAndCompare = async (firstSubject: string) => {
        await card(1).locator("textarea").fill(firstSubject);
        await page.locator("#run").click();
        const outcome = await Effect.runPromise(
          runAssertions({
            policy: texts.policy,
            resource: texts.resource,
            action: texts.action,
            rows: [{ subject: firstSubject }, { subject: second }],
          }),
        );
        const view = assertionsView(expectations, outcome);
        expect(view.rows).toHaveLength(2);
        if (outcome._tag === "Asserted" && firstSubject === textOf(vector.recipe)) {
          expect(outcome.rows[0] === undefined ? "" : outcomeLabel(outcome.rows[0])).toBe(vector.outcome);
        }
        await expect
          .poll(
            async () => {
              const status = await statusOf(page, "assertions-status");
              return {
                state: status.state,
                sentence: status.sentence,
                rows: await page.locator("#rows > li .row-result").evaluateAll((results) =>
                  results.map((result) => ({
                    word: result.querySelector(".word")?.textContent ?? "",
                    sentence: result.querySelector(".sentence")?.textContent ?? "",
                    mono: result.querySelector(".mono")?.textContent ?? undefined,
                  })),
                ),
              };
            },
            { timeout: 10_000, message: vector.name },
          )
          .toEqual({
            state: view.status.state,
            sentence: view.status.sentence,
            rows: view.rows.map((row) => ({ word: row.word, sentence: row.sentence, mono: row.mono })),
          });
        return view;
      };

      const view = await runAndCompare(textOf(vector.recipe));
      // The first row is the row's own refusal or decision, and the second row is decided either way.
      expect(["Matches", "Differs", "Refused"]).toContain(view.rows[0]?.word);
      expect(["Matches", "Differs"]).toContain(view.rows[1]?.word);
      if (view.rows[0]?.word === "Refused") await expect(card(1).locator("textarea")).toHaveAttribute("aria-invalid", "true");
      await expectClean(page);

      // The page still runs: a valid subject in the row decides it, and the verdict card still answers.
      const restored = await runAndCompare(texts.subject);
      expect(restored.rows[0]?.word).not.toBe("Refused");
      await expect(card(1).locator("textarea")).not.toHaveAttribute("aria-invalid", /.*/);
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
      await expectClean(page);
    });
  }

  for (const vector of WORKBENCH_VECTORS.filter((candidate) => candidate.input === "subjects")) {
    test(`${vector.name} answers as Node does on #subjects, and the page still runs`, async ({ page }) => {
      await page.goto("/playground/", { waitUntil: "load" });
      const text = vectorText(vector);
      await setField(page, "subjects", text);
      await page.locator("#run").click();

      const outcome = await Effect.runPromise(
        runWhoCan({ policy: texts.policy, resource: texts.resource, action: texts.action, subjects: text }),
      );
      expect(outcomeLabel(outcome)).toBe(vector.outcome);
      const view = whoView(outcome, texts.action);
      const readWho = async () => ({
        status: await statusOf(page, "who-status"),
        rows: await page.locator("#who-list > li").evaluateAll((items) =>
          items.map((item) => ({
            id: item.querySelector(".who-id")?.textContent ?? "",
            word: item.querySelector(".who-word")?.textContent ?? "",
            where: item.querySelector(".who-where")?.textContent ?? "",
            mono: item.querySelector(".mono")?.textContent ?? undefined,
          })),
        ),
      });
      const expectedWho = (shown: typeof view) => ({
        status: {
          state: shown.status.state,
          word: shown.status.word,
          sentence: shown.status.sentence,
          mono: shown.status.mono,
        },
        rows: shown.rows.map((row) => ({ id: row.id, word: row.word, where: row.where, mono: row.mono })),
      });
      await expect.poll(readWho, { timeout: 10_000, message: vector.name }).toEqual(expectedWho(view));
      if (outcome._tag === "Refused") {
        await expect(page.locator("#subjects")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#subjects-error")).toBeVisible();
      } else {
        await expect(page.locator("#subjects")).not.toHaveAttribute("aria-invalid", /.*/);
      }
      await expectClean(page);

      // The page still runs: the preset's own list is answered again.
      await setField(page, "subjects", FIRST_SUBJECTS);
      await page.locator("#run").click();
      const again = whoView(
        await Effect.runPromise(
          runWhoCan({ policy: texts.policy, resource: texts.resource, action: texts.action, subjects: FIRST_SUBJECTS }),
        ),
        texts.action,
      );
      await expect.poll(readWho, { timeout: 10_000 }).toEqual(expectedWho(again));
      await expect(page.locator("#subjects")).not.toHaveAttribute("aria-invalid", /.*/);
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
      await expectClean(page);
    });
  }

  for (const vector of WORKBENCH_VECTORS.filter((candidate) => candidate.input === "diff")) {
    test(`${vector.name} through the current run answers as Node does, keeps the baseline, and the next valid run compares with it`, async ({
      page,
    }) => {
      // The baseline: preset 1, decided and pinned in the page, and pinned the same way in a Node session.
      const session = makeDiffSession();
      await Effect.runPromise(session.pin(texts));
      await page.goto("/playground/", { waitUntil: "load" });
      await page.locator("#run").click();
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
      await page.locator("#tab-diff").click();
      await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
      await page.locator("#pin-baseline").click();
      await expect(page.locator("#baseline-line")).toHaveText(/^Baseline pinned: Allow\./);

      const readDiff = async () => ({
        status: await statusOf(page, "diff-status"),
        callout: (await page.locator("#callout").isVisible())
          ? ((await page.locator("#callout .callout-sentence").textContent()) ?? "")
          : undefined,
        rows: await page.locator("#diff-rows > li").evaluateAll((items) =>
          items.map((item) => ({
            line: item.querySelector(".line")?.textContent ?? "",
            sentence: item.querySelector(".sentence")?.textContent ?? "",
            mono: [...item.querySelectorAll(".mono")].map((mono) => mono.textContent ?? ""),
          })),
        ),
      });
      const expectedDiff = (shown: ReturnType<typeof diffView>) => ({
        status: {
          state: shown.status.state,
          word: shown.status.word,
          sentence: shown.status.sentence,
          mono: shown.status.mono,
        },
        callout: shown.callout === undefined ? undefined : `${shown.callout.path}${shown.callout.rest}`,
        rows: shown.rows.map((row) => ({
          line: `${row.path}${row.policyTag}${row.label === undefined ? "" : ` · "${row.label}"`}`,
          sentence: row.sentence,
          mono: [row.before, row.after].filter((line): line is string => line !== undefined),
        })),
      });

      // The current run is the vector: Run decides it on the Result tab and compares it on the Diff tab.
      const hostile = textOf(vector.recipe);
      await setField(page, "policy", hostile);
      await page.locator("#run").click();
      const outcome = await Effect.runPromise(session.compare({ ...texts, policy: hostile }));
      expect(outcomeLabel(outcome)).toBe(vector.outcome);
      await expect.poll(readDiff, { timeout: 10_000, message: vector.name }).toEqual(expectedDiff(diffView(outcome)));
      await expectClean(page);

      if (outcome._tag === "Refused" || outcome._tag === "Failed") {
        // A run that made no decision cannot be pinned, and says so; the baseline is still the one pinned before.
        // Playwright's click refuses an `aria-disabled` target, so the button is pressed as a keyboard visitor does.
        await page.locator("#pin-baseline").focus();
        await page.keyboard.press("Enter");
        await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "true");
        await expect(page.locator("#baseline-line")).toHaveText(
          baselineLineView({ _tag: "NotDecided", word: outcome._tag }),
        );
      }

      // Preset 1's own text is back: the next valid run compares with the kept baseline and finds no difference.
      await setField(page, "policy", texts.policy);
      await page.locator("#run").click();
      const restored = await Effect.runPromise(session.compare(texts));
      if (restored._tag !== "Diffed") throw new Error(`the restored run was ${restored._tag}`);
      expect(restored.differences).toEqual([]);
      await expect.poll(readDiff, { timeout: 10_000 }).toEqual(expectedDiff(diffView(restored)));
      await expect(page.locator("#diff-status .sentence")).toHaveText(
        "No difference. This run matches the baseline at every node of the trace.",
      );
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
      await expectClean(page);
    });
  }
});
