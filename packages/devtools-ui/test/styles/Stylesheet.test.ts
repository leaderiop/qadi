import { afterEach, describe, expect, it, vi } from "vitest";
import { mountIsland } from "../../src/Mount.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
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
