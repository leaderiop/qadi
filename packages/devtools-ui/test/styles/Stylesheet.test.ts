import { afterEach, describe, expect, it, vi } from "vitest";
import { mountIsland } from "../../src/Mount.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "./cssRule.ts";
import { DARK, LIGHT, SPACING, TOKEN_NAMES, TYPE_SIZE } from "../../src/styles/Tokens.ts";
import type { TokenSet } from "../../src/styles/Tokens.ts";
import { recordingRenderer } from "../support/recordingRenderer.ts";

const mounted = (options: Parameters<typeof mountIsland>[1] = {}) => {
  const element = document.createElement("div");
  document.body.appendChild(element);
  const renderer = recordingRenderer();
  const handle = mountIsland(element, options, renderer, "Tab");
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

  it("sets no nonce attribute on the fallback style element when the host gave none", () => {
    vi.stubGlobal(
      "CSSStyleSheet",
      class {
        constructor() {
          throw new Error("constructable stylesheets are not supported");
        }
      },
    );

    const { handle, root } = mounted();

    expect(root.querySelector("style")?.hasAttribute("nonce")).toBe(false);

    handle.unmount();
  });

  it("falls back when adoptedStyleSheets is not an array, leaving what it holds alone", () => {
    const attach = Element.prototype.attachShadow;
    const held = new Set<unknown>();
    vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function (this: Element, init) {
      const root = attach.call(this, init);
      Object.defineProperty(root, "adoptedStyleSheets", { value: held, writable: true });
      return root;
    });

    const { handle, root } = mounted();

    expect(root.querySelectorAll("style").length).toBe(1);
    expect(root.adoptedStyleSheets).toBe(held);

    handle.unmount();
  });

  it("drops only its own sheet on unmount, leaving a sheet the host adopted", () => {
    const attach = Element.prototype.attachShadow;
    const hostSheet = new CSSStyleSheet();
    vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function (this: Element, init) {
      const root = attach.call(this, init);
      root.adoptedStyleSheets = [hostSheet];
      return root;
    });

    const { handle, root } = mounted();

    expect(root.adoptedStyleSheets.length).toBe(2);
    expect(root.adoptedStyleSheets[0]).toBe(hostSheet);

    handle.unmount();

    expect(root.adoptedStyleSheets.length).toBe(1);
    expect(root.adoptedStyleSheets[0]).toBe(hostSheet);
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

  it("fades the dock in 120 ms by keyframe, and reduced motion makes the lens flash static", () => {
    expect(ISLAND_CSS).toContain("@keyframes qd-dock-fade");
    expect(ruleStarting("@media (prefers-reduced-motion: no-preference) { .qd-dock")).toContain("animation: qd-dock-fade 120ms linear;");
    expect(ISLAND_CSS).not.toContain("transition:");

    const reduced = ruleStarting("@media (prefers-reduced-motion: reduce)");

    expect(reduced).toContain(".qd-lens-box--flash { background: color-mix(in srgb, var(--qd-verdict) 24%, transparent);");
  });

  it("carries no dead flash rule: the lens flash is the only one", () => {
    expect(ISLAND_CSS).not.toContain("qd-flash");
    expect(ISLAND_CSS).not.toContain("--qd-flash-color");
  });

  it("draws the focus ring inside the scrolling tablist, rail and tab panel, where the scroller would clip it", () => {
    const inset = ruleStarting('[role="row"]:focus-visible');

    for (const selector of [".qd-tab:focus-visible", ".qd-rail-item:focus-visible", ".qd-panel:focus-visible", ".qd-panel[data-programmatic-focus]"]) {
      expect(inset, selector).toContain(selector);
    }
    expect(inset).toContain("outline-offset: -2px;");
  });

  it("styles the Pins tab: a scrolling panel, a sticky raised header, spaced cards with a warn fail edge and wrapping badges", () => {
    const rule = (selector: string) => declarationsOf(ISLAND_CSS, selector);

    expect(rule(".qd-pins").get("overflow-y")).toBe("auto");
    expect(rule(".qd-pins").get("min-height")).toBe("0");
    expect(rule(".qd-pins-header").get("position")).toBe("sticky");
    expect(rule(".qd-pins-header").get("top")).toBe("0");
    expect(rule(".qd-pins-header").get("background")).toBe("var(--qd-raised)");
    expect(rule(".qd-pins-header").get("padding")).toBe("var(--qd-space-sm)");
    expect(rule(".qd-pins-header").get("border-bottom")).toBe("1px solid var(--qd-border)");
    expect(rule(".qd-pins-header").get("flex-wrap")).toBe("wrap");
    expect(rule(".qd-pins-list").get("list-style")).toBe("none");
    expect(rule(".qd-pin").get("gap")).toBe("var(--qd-space-sm)");
    expect(rule(".qd-pin").get("margin-bottom")).toBe("var(--qd-space-lg)");
    expect(rule(".qd-pin--fail").get("border-left")).toBe("3px solid var(--qd-warn)");
    expect(rule(".qd-pin-badges").get("flex-wrap")).toBe("wrap");
    expect(rule(".qd-pin-badges").get("gap")).toBe("var(--qd-space-xs)");
    expect(rule(".qd-pin-badges .qd-tag").get("white-space")).toBe("nowrap");
  });

  it("leaves the tally and Export pins one line, and only the draft tally takes a line of its own", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-pins-tally").get("flex-basis")).toBeUndefined();
    expect(declarationsOf(ISLAND_CSS, ".qd-pins-draft-tally").get("flex-basis")).toBe("100%");
  });

  it("draws the island's new counts in tabular numerals, so a running count does not jitter", () => {
    for (const selector of [".qd-pins-tally", ".qd-pins-draft-tally", ".qd-diff-summary", ".qd-diff-run", ".qd-replay", ".qd-coverage-row"]) {
      expect(declarationsOf(ISLAND_CSS, selector).get("font-variant-numeric"), selector).toBe("tabular-nums");
    }
  });

  it("colours a refusal card's title in warn ink through the stop card, without the lead class", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-stop .qd-card-title").get("color")).toBe("var(--qd-warn)");
  });

  it("draws the destructive button in deny ink and border on the raised fill, and the fail edge after the card's own border", () => {
    const destructive = declarationsOf(ISLAND_CSS, ".qd-button--destructive");

    expect(destructive.get("color")).toBe("var(--qd-deny)");
    expect(destructive.get("border-color")).toBe("var(--qd-deny)");
    expect(destructive.get("background")).toBe("var(--qd-raised)");
    // Same specificity as the rules it overrides, so it must come after them.
    expect(ISLAND_CSS.indexOf(".qd-button--destructive {")).toBeGreaterThan(ISLAND_CSS.indexOf(".qd-button {"));
    expect(ISLAND_CSS.indexOf(".qd-pin--fail {")).toBeGreaterThan(ISLAND_CSS.indexOf(".qd-insp-panel {"));
    expect(ISLAND_CSS.indexOf(".qd-pin {")).toBeGreaterThan(ISLAND_CSS.indexOf(".qd-insp-panel {"));
  });

  it("styles coverage: --qd-reached is declared once on the root from the text and surface tokens, with no token of its own", () => {
    const shade = "--qd-reached: color-mix(in srgb, var(--qd-text) 6%, var(--qd-surface));";
    expect(ISLAND_CSS.split(shade).length - 1).toBe(1);
    expect(ruleStarting(":host {")).toContain(shade);
    expect(TOKEN_NAMES.map(String).includes("reached")).toBe(false);
    expect(declarationsOf(ISLAND_CSS, ".qd-cov--reached").get("background")).toBe("var(--qd-reached)");
    // The hatch is the contract's: a 135 degree line of the strong border every spacing step.
    const hatch = declarationsOf(ISLAND_CSS, ".qd-cov--unreached > .qd-cov-swatch");
    expect(hatch.get("background")).toBe("repeating-linear-gradient(135deg, var(--qd-border-strong) 0 1px, transparent 1px var(--qd-space-xs))");
    expect(hatch.get("border")).toBe("1px solid var(--qd-border-strong)");
    const swatch = declarationsOf(ISLAND_CSS, ".qd-cov-swatch");
    expect(swatch.get("width")).toBe("var(--qd-space-sm)");
    expect(swatch.get("height")).toBe("var(--qd-space-sm)");
    expect(declarationsOf(ISLAND_CSS, ".qd-cov--reached > .qd-cov-swatch").get("background")).toBe("var(--qd-muted)");
  });

  it("draws coverage's swatches as a solid and a dashed CanvasText outline under forced colours", () => {
    const forced = ISLAND_CSS.split("\n").filter((line) => line.startsWith("@media (forced-colors: active) { .qd-cov"));
    expect(forced).toHaveLength(1);
    expect(forced[0]).toContain(".qd-cov--reached > .qd-cov-swatch { background: transparent; border: 1px solid CanvasText; }");
    expect(forced[0]).toContain(".qd-cov--unreached > .qd-cov-swatch { background: transparent; border: 1px dashed CanvasText; }");
  });

  it("carries no style attribute and no cssText for the Pins tab", () => {
    expect(ISLAND_CSS).not.toMatch(/style=|cssText/);
  });

  it("states the UI-SPEC typography: two weights, the heading line height, the label weight and the header tracking", () => {
    expect(ISLAND_CSS).not.toMatch(/font-weight: (500|700)/);
    for (const selector of [".qd-popover-title", ".qd-card-title", ".qd-heading", ".qd-count"]) {
      expect(declarationsOf(ISLAND_CSS, selector).get("line-height"), selector).toBe("1.2");
    }
    for (const selector of [".qd-label", ".qd-tab-count", ".qd-tag", ".qd-small", ".qd-count-label", ".qd-table th", ".qd-insp-heading", ".qd-row--header"]) {
      expect(declarationsOf(ISLAND_CSS, selector).get("font-weight"), selector).toBe("600");
    }
    for (const selector of [".qd-row--header", ".qd-insp-heading"]) {
      expect(declarationsOf(ISLAND_CSS, selector).get("letter-spacing"), selector).toBe("0.05em");
    }
  });

  it("reads the spacing scale: panel padding is lg and no padding, margin or gap is a literal step", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-panel").get("padding")).toBe("var(--qd-space-lg)");
    expect(declarationsOf(ISLAND_CSS, ".qd-guard-line").get("padding")).toBe("var(--qd-space-xs) 0");
    const literal = /\b(padding|margin|gap)(-[a-z]+)?: [^;]*\b(4|8|12|16|24|32|48)px/g;
    const stated = ISLAND_CSS.split("\n").filter((line) => !line.includes("calc(") && line.match(literal) !== null);
    expect(stated).toEqual([]);
  });

  it("uses px only, loads no font, imports nothing and sets no rule on the page", () => {
    // The one `em` is the header tracking the UI-SPEC states as 0.05em.
    expect(ISLAND_CSS.replaceAll("letter-spacing: 0.05em", "")).not.toMatch(/\d(rem|em)\b/);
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

describe("the Policies toolbar's groups and the Diff view (ADR-QD-247, DVPOL-03)", () => {
  const narrow = { container: "(width < 560px)" } as const;

  it("a toolbar group is inline-flex and nowrap with xs inside, so a reason never wraps away from its button", () => {
    const group = declarationsOf(ISLAND_CSS, ".qd-explorer-group");
    expect(group.get("display")).toBe("inline-flex");
    expect(group.get("white-space")).toBe("nowrap");
    expect(group.get("gap")).toBe("var(--qd-space-xs)");
    expect(group.get("align-items")).toBe("center");
    // The groups are sm apart: the toolbar's own gap.
    const toolbar = declarationsOf(ISLAND_CSS, ".qd-explorer-toolbar");
    expect(toolbar.get("gap")).toBe("var(--qd-space-sm)");
    expect(toolbar.get("flex-wrap")).toBe("wrap");
  });

  it("the Log toolbar's filter is 128px, the room the one-name Pause toggle (7.2px wider than Live) and the reason's 8ch floor need beside the sandbox lane at 1280px", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-log-toolbar .qd-input").get("width")).toBe("128px");
    const reason = declarationsOf(ISLAND_CSS, ".qd-log-toolbar > .qd-points-reason");
    expect(reason.get("flex")).toBe("1 1 0");
    expect(reason.get("min-width")).toBe("8ch");
  });

  it("the simplify sentence is the one flexible item, with an ellipsis", () => {
    const sentence = declarationsOf(ISLAND_CSS, ".qd-explorer-sentence");
    expect(sentence.get("flex")).toBe("1 1 0");
    expect(sentence.get("min-width")).toBe("8ch");
    expect(sentence.get("overflow")).toBe("hidden");
    expect(sentence.get("text-overflow")).toBe("ellipsis");
    expect(declarationsOf(ISLAND_CSS, ".qd-explorer-simplify").get("flex")).toBe("1 1 0");
    // The view group does not flex: it keeps its segment and its reason at their own width.
    expect(declarationsOf(ISLAND_CSS, ".qd-explorer-views").get("flex")).toBeUndefined();
  });

  it("below 560px the view group stacks its reason under the segment, and the sentence wraps under the controls", () => {
    const views = declarationsOf(ISLAND_CSS, ".qd-explorer-views", narrow);
    expect(views.get("flex-direction")).toBe("column");
    expect(views.get("align-items")).toBe("flex-start");
    const reason = declarationsOf(ISLAND_CSS, ".qd-explorer-reason", narrow);
    expect(reason.get("white-space")).toBe("normal");
    expect(reason.get("overflow-wrap")).toBe("anywhere");
    const simplify = declarationsOf(ISLAND_CSS, ".qd-explorer-group.qd-explorer-simplify", narrow);
    expect(simplify.get("flex-wrap")).toBe("wrap");
    expect(simplify.get("white-space")).toBe("normal");
    const sentence = declarationsOf(ISLAND_CSS, ".qd-explorer-sentence", narrow);
    expect(sentence.get("flex")).toBe("1 1 100%");
    expect(sentence.get("text-overflow")).toBe("clip");
    expect(sentence.get("overflow")).toBe("visible");
  });

  it("the Diff view is one column with its sections lg apart, and its row cards space their lines by sm", () => {
    const diff = declarationsOf(ISLAND_CSS, ".qd-diff");
    expect(diff.get("display")).toBe("flex");
    expect(diff.get("flex-direction")).toBe("column");
    expect(diff.get("gap")).toBe("var(--qd-space-lg)");
    expect(declarationsOf(ISLAND_CSS, ".qd-diff-row > * + *").get("margin-top")).toBe("var(--qd-space-sm)");
    expect(declarationsOf(ISLAND_CSS, ".qd-diff-affected").get("overflow-wrap")).toBe("anywhere");
    expect(declarationsOf(ISLAND_CSS, ".qd-diff p").get("overflow-wrap")).toBe("anywhere");
    expect(declarationsOf(ISLAND_CSS, ".qd-diff-partial").get("margin-left")).toBe("var(--qd-space-xs)");
  });

  it("the replay section is one column with its sections lg apart, as the Diff view is, and wraps every line it paints", () => {
    const replay = declarationsOf(ISLAND_CSS, ".qd-replay");
    expect(replay.get("display")).toBe("flex");
    expect(replay.get("flex-direction")).toBe("column");
    expect(replay.get("gap")).toBe("var(--qd-space-lg)");
    expect(declarationsOf(ISLAND_CSS, ".qd-replay p").get("margin")).toBe("0");
    expect(declarationsOf(ISLAND_CSS, ".qd-replay p").get("overflow-wrap")).toBe("anywhere");
    expect(declarationsOf(ISLAND_CSS, ".qd-replay-flip > * + *").get("margin-top")).toBe("var(--qd-space-sm)");
    expect(declarationsOf(ISLAND_CSS, ".qd-replay-evaluation").get("overflow-wrap")).toBe("anywhere");
    const reason = declarationsOf(ISLAND_CSS, ".qd-replay-ids .qd-button");
    expect(reason.get("white-space")).toBe("normal");
    expect(reason.get("text-align")).toBe("left");
    expect(reason.get("overflow-wrap")).toBe("anywhere");
    const ids = declarationsOf(ISLAND_CSS, ".qd-replay-id-list");
    expect(ids.get("list-style")).toBe("none");
    expect(ids.get("margin")).toBe("var(--qd-space-sm) 0 0");
    expect(ids.get("overflow-wrap")).toBe("anywhere");
  });

  it("the opened explanations reuse the Changes tab's columns, which stack below 560px", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-compare-cols").get("grid-template-columns")).toBe("minmax(0, 1fr) minmax(0, 1fr)");
    expect(declarationsOf(ISLAND_CSS, ".qd-compare-cols", narrow).get("grid-template-columns")).toBe("minmax(0, 1fr)");
  });
});


describe("a label inside a pressed button (DVVER-02, INV-QD-517)", () => {
  it("takes the pressed button's on-accent ink, not the muted label colour, so the sandbox lane's count meets its contrast", () => {
    expect(declarationsOf(ISLAND_CSS, ".qd-button[aria-pressed=\"true\"]").get("color")).toBe("var(--qd-on-accent)");
    expect(declarationsOf(ISLAND_CSS, ".qd-label").get("color")).toBe("var(--qd-muted)");
    expect(declarationsOf(ISLAND_CSS, ".qd-button[aria-pressed=\"true\"] .qd-label").get("color")).toBe("inherit");
  });
});
