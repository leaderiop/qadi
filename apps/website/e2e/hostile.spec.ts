import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    __cspViolations?: Array<string>;
  }
}

/**
 * How the page builds a vector's text, so a 5 MB string never crosses the protocol: the table holds a recipe and
 * the page runs it. The recipes mirror `test/hostile.test.ts`, whose Node outcomes these must equal.
 */
type Recipe =
  | { readonly kind: "nestedArrays"; readonly levels: number }
  | { readonly kind: "nestedAllOf"; readonly levels: number }
  | { readonly kind: "string"; readonly length: number }
  | { readonly kind: "role"; readonly length: number }
  | { readonly kind: "raw"; readonly text: string };

interface Vector {
  readonly name: string;
  readonly field: "policy" | "subject";
  readonly recipe: Recipe;
  /** The card's `data-state`; a `refused` card also marks `field` invalid. */
  readonly state: "refused" | "allow" | "deny";
}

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

const presets: ReadonlyArray<{ readonly id: string }> = JSON.parse(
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
  // The page's only external requests are the Google Fonts ones; answer them locally so the suite needs no network.
  await page.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
  await page.route("https://fonts.gstatic.com/**", (route) => route.abort());
});

for (const vector of VECTORS) {
  test(`${vector.name} gives the ${vector.state} card through the UI, with no error, and the page still runs`, async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.evaluate(
      ({ field, recipe }) => {
        const policy = `{"_tag":"HasRole","role":"editor"}`;
        const text = (() => {
          switch (recipe.kind) {
            case "nestedArrays":
              return `${"[".repeat(recipe.levels)}${"]".repeat(recipe.levels)}`;
            case "nestedAllOf":
              return `${`{"_tag":"AllOf","policies":[`.repeat(recipe.levels)}${policy}${"]}".repeat(recipe.levels)}`;
            case "string":
              return `"${"a".repeat(recipe.length)}"`;
            case "role":
              return `{"_tag":"HasRole","role":"${"a".repeat(recipe.length)}"}`;
            case "raw":
              return recipe.text;
          }
        })();
        // Every vector starts from `test/hostile.test.ts`'s base inputs, so only the named field is hostile.
        const base: Record<string, string> = {
          policy,
          subject: `{"id":"u1","roles":["editor"],"permissions":[],"attributes":{}}`,
          resource: `{"id":"doc-1"}`,
        };
        for (const [name, value] of Object.entries({ ...base, [field]: text })) {
          const element = document.getElementById(name);
          if (!(element instanceof HTMLTextAreaElement)) throw new Error(`#${name} is not a textarea`);
          element.value = value;
          element.dispatchEvent(new Event("input", { bubbles: true }));
        }
        const action = document.getElementById("action");
        if (!(action instanceof HTMLInputElement)) throw new Error("#action is not an input");
        action.value = "read";
      },
      { field: vector.field, recipe: vector.recipe },
    );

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
