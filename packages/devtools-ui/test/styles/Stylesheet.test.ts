import { afterEach, describe, expect, it, vi } from "vitest";
import { mountIsland } from "../../src/Mount.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { DARK, LIGHT, SPACING, TOKEN_NAMES, TYPE_SIZE } from "../../src/styles/Tokens.ts";
import type { TokenSet } from "../../src/styles/Tokens.ts";
import { recordingRenderer } from "../support/recordingRenderer.ts";

const mounted = (options: Parameters<typeof mountIsland>[1] = {}) => {
  const element = document.createElement("div");
  document.body.appendChild(element);
  const renderer = recordingRenderer();
  const handle = mountIsland(element, options, renderer);
  const root = renderer.inputs[0]?.root;
  if (root === undefined) throw new Error("the renderer was not handed a root");
  return { element, handle, root };
};

const adoptedText = (root: ShadowRoot): string => {
  const [sheet] = root.adoptedStyleSheets;
  if (sheet === undefined) throw new Error("the root adopted no sheet");
  return Array.from(sheet.cssRules)
    .map((rule) => rule.cssText)
    .join("\n");
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the island's stylesheet on a mounted root (DVISL-03, ADR-QD-242)", () => {
  it("adopts exactly one constructed sheet that carries the colour tokens, and unmount drops it", () => {
    const { handle, root } = mounted();

    expect(root.adoptedStyleSheets.length).toBe(1);
    expect(adoptedText(root)).toContain("--qd-surface");
    expect(root.querySelectorAll("style").length).toBe(0);

    handle.unmount();

    expect(root.adoptedStyleSheets.length).toBe(0);
  });

  it("falls back to one style element carrying the nonce when the root has no adoptedStyleSheets", () => {
    const attach = Element.prototype.attachShadow;
    vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function (this: Element, init) {
      const root = attach.call(this, init);
      Object.defineProperty(root, "adoptedStyleSheets", { value: undefined });
      return root;
    });

    const { handle, root } = mounted({ shell: { styleNonce: "n1" } });

    const styles = root.querySelectorAll("style");
    expect(styles.length).toBe(1);
    expect(styles[0]?.nonce).toBe("n1");
    expect(styles[0]?.textContent).toBe(ISLAND_CSS);
    expect(Array.isArray(root.adoptedStyleSheets)).toBe(false);

    handle.unmount();

    expect(root.querySelectorAll("style").length).toBe(0);
  });

  it("falls back, with no nonce set, when constructing the sheet throws", () => {
    vi.stubGlobal(
      "CSSStyleSheet",
      class {
        constructor() {
          throw new Error("constructable stylesheets are not supported");
        }
      },
    );

    const { handle, root } = mounted();

    const styles = root.querySelectorAll("style");
    expect(styles.length).toBe(1);
    expect(styles[0]?.nonce ?? "").toBe("");
    expect(root.adoptedStyleSheets.length).toBe(0);

    handle.unmount();

    expect(root.querySelectorAll("style").length).toBe(0);
  });

  it("holds no host-supplied string: the nonce is never in the text", () => {
    const { handle, root } = mounted({ shell: { styleNonce: "secret-nonce-value" } });

    expect(adoptedText(root)).not.toContain("secret-nonce-value");
    expect(ISLAND_CSS).not.toContain("secret-nonce-value");

    handle.unmount();
  });
});

/** The one line of the stylesheet that starts with `prefix`. */
const ruleStarting = (prefix: string): string => {
  const found = ISLAND_CSS.split("\n").filter((line) => line.startsWith(prefix));
  if (found.length !== 1) throw new Error(`expected one rule starting ${prefix}, found ${String(found.length)}`);
  return found[0] ?? "";
};

const declares = (rule: string, set: TokenSet): void => {
  for (const name of TOKEN_NAMES) expect(rule).toContain(`--qd-${name}: ${set[name]};`);
};

describe("the stylesheet's rules (DVISL-03, ADR-QD-242)", () => {
  it("resets the host and restates font, colour, line height, box sizing and colour scheme in px", () => {
    const host = ruleStarting(":host {");

    expect(host).toContain("all: initial;");
    expect(host).toContain('font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;');
    expect(host).toContain("font-size: 12px;");
    expect(host).toContain("line-height: 1.5;");
    expect(host).toContain("color: var(--qd-text);");
    expect(host).toContain("box-sizing: border-box;");
    expect(host).toContain("color-scheme: light dark;");
    expect(ISLAND_CSS.match(/all: initial/g)?.length).toBe(1);
  });

  it("restates font, colour and box sizing on the first element of each tree, which no host rule for the host can override", () => {
    // A page rule for the host element (`* { all: unset }`) beats `:host`, so the host inherits the page's serif and
    // content-box model; an element inside the shadow tree is out of that rule's reach (DVISL-03, a Chromium finding).
    for (const selector of [".qd-root", ".qd-lens-overlay"]) {
      const rule = ruleStarting(`${selector} {`);
      expect(rule, selector).toContain('font: 400 12px/1.5 ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;');
      expect(rule, selector).toContain("color: var(--qd-text);");
      expect(rule, selector).toContain("box-sizing: border-box;");
    }
  });

  it("declares the dark set as the default, the spacing scale and the type sizes on the host", () => {
    const host = ruleStarting(":host {");

    declares(host, DARK);
    for (const [step, px] of Object.entries(SPACING)) expect(host).toContain(`--qd-space-${step}: ${String(px)}px;`);
    for (const [role, px] of Object.entries(TYPE_SIZE)) expect(host).toContain(`--qd-font-size-${role}: ${String(px)}px;`);
  });

  it("applies the light set under prefers-color-scheme to a host that does not name a theme", () => {
    const system = ruleStarting("@media (prefers-color-scheme: light)");

    expect(system).toContain(':host(:not([data-theme="light"]):not([data-theme="dark"]))');
    declares(system, LIGHT);
  });

  it("lets data-theme override the system choice in both directions, with the matching color-scheme", () => {
    const light = ruleStarting(':host([data-theme="light"])');
    const dark = ruleStarting(':host([data-theme="dark"])');

    expect(light).toContain("color-scheme: light;");
    declares(light, LIGHT);
    expect(dark).toContain("color-scheme: dark;");
    declares(dark, DARK);
  });

  it("draws one 2px accent focus ring on every focusable element, inset inside a row", () => {
    expect(ruleStarting(":focus-visible")).toContain("outline: 2px solid var(--qd-accent); outline-offset: 2px;");
    expect(ruleStarting('[role="row"]:focus-visible')).toContain("outline-offset: -2px;");
  });

  it("wraps long text anywhere on the named classes", () => {
    const wrapping = ruleStarting(".qd-prose");

    for (const name of [".qd-prose", ".qd-port-call", ".qd-consequence", ".qd-reason"]) expect(wrapping).toContain(name);
    expect(wrapping).toContain("overflow-wrap: anywhere;");
  });

  it("fades the pill and dock in 120 ms and pulses the flash for 600 ms, and reduced motion makes both static", () => {
    expect(ruleStarting(".qd-pill, .qd-dock")).toContain("transition: opacity 120ms linear;");
    expect(ruleStarting(".qd-flash")).toContain("animation: qd-flash 600ms ease-out;");
    expect(ruleStarting("@keyframes qd-flash")).toContain("0 0 0 8px transparent");

    const reduced = ruleStarting("@media (prefers-reduced-motion: reduce)");

    expect(reduced).toContain(".qd-pill, .qd-dock { transition: none; }");
    expect(reduced).toContain("animation: none;");
    expect(reduced).toContain("color-mix(in srgb, var(--qd-flash-color) 24%, transparent)");
    expect(reduced).toContain("box-shadow: 0 0 0 1px var(--qd-flash-color);");
  });

  it("uses px only, loads no font, imports nothing and sets no rule on the page", () => {
    expect(ISLAND_CSS).not.toMatch(/\d(rem|em)\b/);
    expect(ISLAND_CSS).not.toContain("@font-face");
    expect(ISLAND_CSS).not.toContain("@import");
    expect(ISLAND_CSS).not.toMatch(/(^|\n)(html|body|:root)\b/);
  });

  it("is accepted whole by the platform's parser", () => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(ISLAND_CSS);

    expect(sheet.cssRules.length).toBeGreaterThanOrEqual(ISLAND_CSS.split("\n").length);
  });
});
