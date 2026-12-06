import { readFileSync } from "node:fs";
import { expect, getField, setField, test } from "./fixtures.ts";
import * as Effect from "effect/Effect";
import { runPlayground } from "../src/playground/engine.js";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
}

type Page = import("@playwright/test").Page;

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const preset = (id: string): Preset => {
  const found = presets.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`no preset ${id}`);
  return found;
};

/** The text the page puts in a field for a preset: JSON values pretty-printed, the action as written. */
const texts = (source: Preset) => ({
  policy: JSON.stringify(source.policy, null, 2),
  subject: JSON.stringify(source.subject, null, 2),
  resource: JSON.stringify(source.resource, null, 2),
  action: source.action,
});

const FIELDS = ["policy", "subject", "resource", "action"] as const;

const bytesOf = async (stream: ReadableStream<Uint8Array>): Promise<Uint8Array> =>
  new Uint8Array(await new Response(stream).arrayBuffer());

const deflate = (bytes: Uint8Array): Promise<Uint8Array> =>
  bytesOf(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw")));

const base64url = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

/** A `#v1.` hash holding the given container text, packed as the page packs it. */
const packed = async (text: string): Promise<string> =>
  `#v1.${base64url(await deflate(new TextEncoder().encode(text)))}`;

const container = (fields: Readonly<Record<(typeof FIELDS)[number], string>>): string =>
  new URLSearchParams([
    ["p", fields.policy],
    ["s", fields.subject],
    ["r", fields.resource],
    ["a", fields.action],
  ]).toString();

/** Text no deflate can shrink much: a seeded linear congruential sequence over a 62-character alphabet. */
const incompressible = (length: number): string => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let seed = 12_345;
  let out = "";
  for (let index = 0; index < length; index += 1) {
    seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
    out += alphabet.charAt((seed >>> 16) % alphabet.length);
  }
  return out;
};

/** The notice's own cut: 60 characters and an ellipsis. */
const cut = (text: string): string => (Array.from(text).length > 60 ? `${Array.from(text).slice(0, 60).join("")}…` : text);

const notice = (cause: string): string =>
  `Could not open the shared link: ${cause}. Showing the default preset instead.`;

const fieldValues = async (page: Page) => ({
  policy: await getField(page, "policy"),
  subject: await getField(page, "subject"),
  resource: await getField(page, "resource"),
  action: await page.locator("#action").inputValue(),
});

/** Makes the clipboard refuse, as a browser does when the page has no permission. */
const refuseClipboard = (page: Page) =>
  page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
  });

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test.describe("share link", () => {
  test("a preset is shared as #preset=<id> and opens as that preset", async ({ page, context }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption("anonymous-denied");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");

    await page.locator("#copy").click();
    await expect(page.locator("#share-status")).toHaveText("Link copied to the clipboard.");
    expect(await page.evaluate(() => location.hash)).toBe("#preset=anonymous-denied");
    const href = await page.evaluate(() => location.href);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(href);
    await expect(page.locator("#copy")).toHaveText("Copy link");

    const fresh = await context.newPage();
    await fresh.goto(href, { waitUntil: "load" });
    await expect(fresh.locator("#preset")).toHaveValue("anonymous-denied");
    await expect(fresh.locator("#verdict")).toHaveAttribute("data-state", "deny");
    await expect(fresh.locator("#verdict .word")).toHaveText("Deny");
    await expect(fresh.locator("#link-notice")).toBeEmpty();
  });

  test("a custom edit is shared as #v1. and opens with the four fields and the verdict equal", async ({
    page,
    context,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const edited = {
      ...texts(preset("editor-reads-title")),
      resource: '{\n  "id": "doc-1",\n  "title": "é 🙂 & = # % +",\n  "internalNotes": "x"\n}\n',
    };
    await setField(page, "resource", edited.resource);
    await expect(page.locator("#preset")).toHaveValue("custom");
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

    await page.locator("#copy").click();
    await expect(page.locator("#share-status")).toHaveText("Link copied to the clipboard.");
    const href = await page.evaluate(() => location.href);
    expect(new URL(href).hash.startsWith("#v1.")).toBe(true);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(href);
    const explanation = await page.locator("#explanation").textContent();

    const fresh = await context.newPage();
    await fresh.goto(href, { waitUntil: "load" });
    await expect(fresh.locator("#verdict")).toHaveAttribute("data-state", "allow");
    expect(await fieldValues(fresh)).toEqual(edited);
    await expect(fresh.locator("#preset")).toHaveValue("custom");
    expect(await fresh.locator("#explanation").textContent()).toBe(explanation);
    await expect(fresh.locator("#link-notice")).toBeEmpty();
  });

  test("a refused clipboard shows the link in the field, focused, selected and described", async ({ page }) => {
    await refuseClipboard(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption("anonymous-denied");
    await page.locator("#copy").click();

    await expect(page.locator("#share-fallback")).toBeVisible();
    await expect(page.locator("#share-status")).toHaveText(
      "Your browser did not allow copying. The link is selected below: press Ctrl+C (Cmd+C on macOS) to copy it.",
    );
    await expect(page.locator("#share-field")).toBeFocused();
    const field = await page.locator("#share-field").evaluate((element) => {
      if (!(element instanceof HTMLInputElement)) throw new Error("not an input");
      return { value: element.value, start: element.selectionStart, end: element.selectionEnd, href: location.href };
    });
    expect(field.value).toBe(field.href);
    expect(field.start).toBe(0);
    expect(field.end).toBe(field.value.length);
  });

  test("a state too large to share leaves the URL unchanged and says so", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", incompressible(40_000));
    await page.locator("#copy").click();
    await expect(page.locator("#share-status")).toHaveText(
      "This state is too large to share as a link. The limit is 32,768 characters; shorten the policy, subject or resource and try again.",
    );
    expect(await page.evaluate(() => location.hash)).toBe("");
    await expect(page.locator("#share-fallback")).toBeHidden();
    await expect(page.locator("#copy")).toHaveText("Copy link");
  });

  test("a browser without CompressionStream cannot build a link for a custom state", async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(globalThis, "CompressionStream");
    });
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#action").fill("write");
    await page.locator("#copy").click();
    await expect(page.locator("#share-status")).toHaveText("This browser cannot build a share link.");
    expect(await page.evaluate(() => location.hash)).toBe("");
  });

  test.describe("a hostile or malformed fragment falls back to preset 1 with its cause named", () => {
    const first = texts(preset("editor-reads-title"));
    const longId = "x".repeat(200);

    const refusedPolicy = async () => {
      const outcome = await Effect.runPromise(runPlayground({ ...first, policy: "{" }));
      if (outcome._tag !== "Refused") throw new Error("the engine did not refuse `{`");
      return outcome.message;
    };

    const cases: ReadonlyArray<{ readonly name: string; readonly hash: () => Promise<string>; readonly cause: () => Promise<string> }> = [
      {
        name: "32,769 characters",
        hash: async () => `#v1.${"A".repeat(32_765)}`,
        cause: async () => "the link is longer than 32,768 characters",
      },
      { name: "invalid base64url", hash: async () => "#v1.@@@", cause: async () => "the link is not correctly encoded" },
      { name: "data that is not deflate", hash: async () => "#v1.AAAA", cause: async () => "the link's data could not be unpacked" },
      {
        name: "a 300,000-byte bomb",
        hash: () => packed("a".repeat(300_000)),
        cause: async () => "the link unpacks to more than 270,000 bytes",
      },
      { name: "an unknown version", hash: async () => "#v2.x", cause: async () => "the link uses a version this page does not know" },
      {
        name: "a missing key",
        hash: () => packed("p=1&s=2&r=3"),
        cause: async () => "the link has an unknown, missing or repeated field",
      },
      {
        name: "a 200-character preset id",
        hash: async () => `#preset=${longId}`,
        cause: async () => `no preset is named "${cut(longId)}"`,
      },
      {
        name: "a policy of {",
        hash: () => packed(container({ ...first, policy: "{" })),
        cause: async () => `the policy in the link was refused: ${cut(await refusedPolicy())}`,
      },
    ];

    for (const entry of cases) {
      test(entry.name, async ({ page }) => {
        await page.goto(`/playground/${await entry.hash()}`, { waitUntil: "load" });
        await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
        await expect(page.locator("#preset")).toHaveValue("editor-reads-title");
        await expect(page.locator("#link-notice")).toHaveText(notice(await entry.cause()));
        expect(await fieldValues(page)).toEqual(first);
      });
    }
  });

  test("a browser without DecompressionStream says it cannot read share links, and does not blame the link", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(globalThis, "DecompressionStream");
    });
    const first = texts(preset("editor-reads-title"));
    await page.goto(`/playground/${await packed(container({ ...first, action: "write" }))}`, { waitUntil: "load" });
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
    await expect(page.locator("#link-notice")).toHaveText(notice("this browser cannot read share links"));
    expect(await fieldValues(page)).toEqual(first);
  });

  test("a shared state that decodes but fails evaluation opens as shared and shows Failed", async ({ page }) => {
    const shared = { ...texts(preset("publish-needs-action")), action: "" };
    await page.goto(`/playground/${await packed(container(shared))}`, { waitUntil: "load" });
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "failed");
    await expect(page.locator("#verdict .word")).toHaveText("Failed");
    await expect(page.locator("#link-notice")).toBeEmpty();
    await expect(page.locator("#preset")).toHaveValue("custom");
    expect(await fieldValues(page)).toEqual(shared);
  });

  test("a hashchange opens the new link and clears a standing notice", async ({ page }) => {
    await page.goto("/playground/#v2.x", { waitUntil: "load" });
    await expect(page.locator("#link-notice")).toHaveText(notice("the link uses a version this page does not know"));
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

    await page.evaluate(() => {
      location.hash = "#preset=anonymous-denied";
    });
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
    await expect(page.locator("#preset")).toHaveValue("anonymous-denied");
    await expect(page.locator("#link-notice")).toBeEmpty();
  });

  test("a notice clears at the next run", async ({ page }) => {
    await page.goto("/playground/#v2.x", { waitUntil: "load" });
    await expect(page.locator("#link-notice")).not.toBeEmpty();
    await page.locator("#run").click();
    await expect(page.locator("#link-notice")).toBeEmpty();
  });

  test("a link of about 32,000 characters scrolls inside its field and the page never scrolls sideways at 320px", async ({
    page,
  }) => {
    await refuseClipboard(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", incompressible(31_000));
    await page.locator("#copy").click();
    await expect(page.locator("#share-fallback")).toBeVisible();
    const measured = await page.evaluate(() => {
      const field = document.getElementById("share-field");
      if (!(field instanceof HTMLInputElement)) throw new Error("no #share-field");
      return {
        length: field.value.length,
        fieldScrolls: field.scrollWidth > field.clientWidth,
        pageScrollWidth: document.documentElement.scrollWidth,
        innerWidth,
      };
    });
    expect(measured.length).toBeGreaterThan(30_000);
    expect(measured.length).toBeLessThanOrEqual(32_768 + new URL(page.url()).origin.length + "/playground/".length);
    expect(measured.fieldScrolls).toBe(true);
    expect(measured.pageScrollWidth).toBeLessThanOrEqual(measured.innerWidth);
  });
});
