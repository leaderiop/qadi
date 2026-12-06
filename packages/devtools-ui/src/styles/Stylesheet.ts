/**
 * The island's one stylesheet, and how a root takes it (ADR-QD-242).
 *
 * `ISLAND_CSS` is a module constant built from `Tokens.ts` and holds no host-supplied string:
 * a CSP nonce goes on the fallback `<style>` element's `nonce` property and never into the
 * text. A root adopts it through `adoptedStyleSheets` (a `CSSStyleSheet` built with
 * `replaceSync`); where that is absent or constructing the sheet throws, the same text goes
 * into one `<style>` element in the root. Either way the release removes exactly what was added.
 *
 * Dynamic geometry is never in this text: the dock's size and a lens box's rect are custom
 * properties the island sets with `element.style.setProperty`, which a strict `style-src`
 * does not govern.
 */
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import { FLASH_MS } from "../lens/Flash.ts";
import { DARK, FONT_FAMILY, LIGHT, SPACING, TOKEN_NAMES, TYPE_SIZE } from "./Tokens.ts";
import type { TokenSet } from "./Tokens.ts";

const declarations = (set: TokenSet): string => TOKEN_NAMES.map((name) => `--qd-${name}: ${set[name]};`).join(" ");

const scale = Object.entries(SPACING)
  .map(([step, px]) => `--qd-space-${step}: ${String(px)}px;`)
  .join(" ");

const sizes = Object.entries(TYPE_SIZE)
  .map(([role, px]) => `--qd-font-size-${role}: ${String(px)}px;`)
  .join(" ");

/** `theme: "system"` leaves `data-theme` off the host, or at `"system"`; both follow the page's scheme. */
const FOLLOWS_SYSTEM = ':host(:not([data-theme="light"]):not([data-theme="dark"]))';

/** The classes whose text wraps anywhere, so long ids and reasons never widen a panel. */
const WRAPPING = [".qd-prose", ".qd-port-call", ".qd-consequence", ".qd-reason"].join(", ");

/**
 * The lens overlay's rules (DVISL-07). Everything in the overlay takes no pointer except the popover
 * container, so the page stays usable beneath it; the line style carries the verdict, so it survives
 * forced colours and colour-blindness. A box's rect arrives as `--qd-x`, `--qd-y`, `--qd-w` and
 * `--qd-h`, written with `style.setProperty`; `--qd-verdict` is each verdict's own colour, read by
 * the caret, the chip and the flash. The flash is a class with a rule and not an event: a 600 ms ring
 * pulse by default, and under reduced motion a static fill and a thicker outline (its lifetime is the
 * driver's `Clock`, never `animationend`, which reduced motion never fires).
 */
const LENS_REDUCED_MOTION =
  ".qd-lens-box--flash { background: color-mix(in srgb, var(--qd-verdict) 24%, transparent); outline-width: 3px; } .qd-lens-box--failed.qd-lens-box--flash { outline-width: 4px; }";

const LENS_RULES: ReadonlyArray<string> = [
  `.qd-lens-overlay { position: fixed; inset: 0; pointer-events: none; }`,
  `.qd-lens-overlay--fallback { z-index: 2147483647; }`,
  `.qd-lens-box { position: fixed; left: var(--qd-x); top: var(--qd-y); width: var(--qd-w); height: var(--qd-h); pointer-events: none; outline-width: 2px; outline-offset: 2px; box-shadow: inset 0 0 0 1px var(--qd-halo); }`,
  `.qd-lens-box--allowed { outline-style: solid; outline-color: var(--qd-allow); --qd-verdict: var(--qd-allow); }`,
  `.qd-lens-box--denied { outline-style: dashed; outline-color: var(--qd-deny); --qd-verdict: var(--qd-deny); }`,
  `.qd-lens-box--checking { outline-style: dotted; outline-color: var(--qd-warn); --qd-verdict: var(--qd-warn); }`,
  `.qd-lens-box--failed { outline-style: double; outline-width: 3px; outline-color: var(--qd-warn); --qd-verdict: var(--qd-warn); }`,
  `.qd-lens-box--hovered, .qd-lens-box--picked { outline-width: 3px; }`,
  `.qd-lens-box--failed.qd-lens-box--hovered, .qd-lens-box--failed.qd-lens-box--picked { outline-width: 4px; }`,
  `.qd-lens-box--empty { background: var(--qd-verdict); }`,
  `.qd-lens-chip { position: absolute; left: 0; bottom: calc(100% + 4px); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; background: var(--qd-surface); color: var(--qd-text); border: 1px solid var(--qd-verdict); padding: 0 4px; white-space: nowrap; }`,
  `.qd-lens-chip--below { bottom: auto; top: calc(100% + 4px); }`,
  `.qd-lens-legend { position: fixed; top: 8px; left: 50%; transform: translateX(-50%); background: var(--qd-raised); color: var(--qd-text); border: 1px solid var(--qd-border-strong); padding: 8px 12px; font-size: ${String(TYPE_SIZE.body)}px; max-width: 90vw; box-shadow: var(--qd-shadow); pointer-events: none; }`,
  `.qd-lens-popover { pointer-events: auto; position: fixed; left: var(--qd-popover-x); top: var(--qd-popover-y); }`,
  `@keyframes qd-lens-pulse { from { box-shadow: 0 0 0 0 var(--qd-verdict); } to { box-shadow: 0 0 0 8px transparent; } }`,
  `@media (prefers-reduced-motion: no-preference) { .qd-lens-box--flash { animation: qd-lens-pulse ${String(FLASH_MS)}ms ease-out; } }`,
  `@media (forced-colors: active) { .qd-lens-box--allowed { outline-style: solid; outline-color: Highlight; } .qd-lens-box--denied { outline-style: dashed; outline-color: CanvasText; } .qd-lens-box--checking { outline-style: dotted; outline-color: CanvasText; } .qd-lens-box--failed { outline-style: double; outline-color: CanvasText; } }`,
];

/** The one stylesheet: reset, tokens for both themes, the focus ring, wrapping, motion and the lens. */
export const ISLAND_CSS: string = [
  `:host { all: initial; font-family: ${FONT_FAMILY}; font-size: ${String(TYPE_SIZE.body)}px; font-weight: 400; line-height: 1.5; color: var(--qd-text); box-sizing: border-box; color-scheme: light dark; ${scale} ${sizes} ${declarations(DARK)} }`,
  `*, *::before, *::after { box-sizing: inherit; }`,
  `@media (prefers-color-scheme: light) { ${FOLLOWS_SYSTEM} { ${declarations(LIGHT)} } }`,
  `:host([data-theme="light"]) { color-scheme: light; ${declarations(LIGHT)} }`,
  `:host([data-theme="dark"]) { color-scheme: dark; ${declarations(DARK)} }`,
  `:focus-visible, [data-programmatic-focus] { outline: 2px solid var(--qd-accent); outline-offset: 2px; }`,
  `[role="row"]:focus-visible { outline-offset: -2px; }`,
  `${WRAPPING} { overflow-wrap: anywhere; }`,
  `.qd-pill, .qd-dock { transition: opacity 120ms linear; }`,
  `@keyframes qd-flash { from { box-shadow: 0 0 0 0 var(--qd-flash-color); } to { box-shadow: 0 0 0 8px transparent; } }`,
  `.qd-flash { animation: qd-flash 600ms ease-out; }`,
  `@media (prefers-reduced-motion: reduce) { .qd-pill, .qd-dock { transition: none; } .qd-flash { animation: none; background: color-mix(in srgb, var(--qd-flash-color) 24%, transparent); box-shadow: 0 0 0 1px var(--qd-flash-color); } ${LENS_REDUCED_MOTION} }`,
  ...LENS_RULES,
].join("\n");

/** What a root's `adoptedStyleSheets` held, or the `<style>` the fallback added. */
const adopt = (root: ShadowRoot): Effect.Effect<() => void, unknown> =>
  Effect.try(() => {
    const adopted: unknown = root.adoptedStyleSheets;
    if (!Array.isArray(adopted)) throw new Error("adoptedStyleSheets is not available on this root");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(ISLAND_CSS);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    return () => {
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter((held) => held !== sheet);
    };
  });

const fallback = (root: ShadowRoot, nonce: string | undefined): (() => void) => {
  const style = root.ownerDocument.createElement("style");
  if (nonce !== undefined) style.nonce = nonce;
  style.textContent = ISLAND_CSS;
  root.append(style);
  return () => style.remove();
};

/**
 * Gives `root` the island's stylesheet for as long as the scope stays open.
 *
 * Adopts a constructed sheet when the root takes one; otherwise adds one `<style>` carrying
 * `nonce` when it is given. It adds exactly one of the two.
 */
export const adoptIslandStyles = (
  root: ShadowRoot,
  nonce: string | undefined,
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.acquireRelease(
    adopt(root).pipe(Effect.orElseSucceed(() => fallback(root, nonce))),
    (release) => Effect.sync(release),
  ).pipe(Effect.asVoid);
