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

/**
 * What each of the island's two roots (the dock's `.qd-root` and the lens overlay's container) states for itself.
 *
 * A host's own rule for the island's host element wins over `:host`, so a page with `* { all: unset }` leaves the
 * host inheriting the page's serif, its line height and its content-box model, and `:host` cannot take them back.
 * An element inside the shadow tree is out of the page's selectors' reach, so these are stated here, on the first
 * element in each tree, and everything below inherits them.
 */
const RESTATED = `font: 400 ${String(TYPE_SIZE.body)}px/1.5 ${FONT_FAMILY}; color: var(--qd-text); box-sizing: border-box;`;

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
  `.qd-lens-overlay { position: fixed; inset: 0; pointer-events: none; ${RESTATED} }`,
  `.qd-lens-overlay--fallback { z-index: 2147483647; }`,
  `.qd-lens-box { position: fixed; left: var(--qd-x); top: var(--qd-y); width: var(--qd-w); height: var(--qd-h); pointer-events: none; outline-width: 2px; outline-offset: 2px; box-shadow: inset 0 0 0 1px var(--qd-halo); }`,
  `.qd-lens-box--allowed { outline-style: solid; outline-color: var(--qd-allow); --qd-verdict: var(--qd-allow); }`,
  `.qd-lens-box--denied { outline-style: dashed; outline-color: var(--qd-deny); --qd-verdict: var(--qd-deny); }`,
  `.qd-lens-box--checking { outline-style: dotted; outline-color: var(--qd-warn); --qd-verdict: var(--qd-warn); }`,
  `.qd-lens-box--failed { outline-style: double; outline-width: 3px; outline-color: var(--qd-warn); --qd-verdict: var(--qd-warn); }`,
  `.qd-lens-box--hovered, .qd-lens-box--picked { outline-width: 3px; }`,
  `.qd-lens-box--failed.qd-lens-box--hovered, .qd-lens-box--failed.qd-lens-box--picked { outline-width: 4px; }`,
  `.qd-lens-box--empty { background: var(--qd-verdict); }`,
  `.qd-lens-chip { position: absolute; left: 0; bottom: calc(100% + 4px); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; background: var(--qd-surface); color: var(--qd-text); border: 1px solid var(--qd-verdict); padding: 0 var(--qd-space-xs); white-space: nowrap; }`,
  `.qd-lens-chip--below { bottom: auto; top: calc(100% + 4px); }`,
  `.qd-lens-legend { position: fixed; top: calc(var(--qd-banner-block, 0px) + var(--qd-space-sm)); left: 50%; transform: translateX(-50%); background: var(--qd-raised); color: var(--qd-text); border: 1px solid var(--qd-border-strong); padding: var(--qd-space-sm) var(--qd-space-md); font-size: ${String(TYPE_SIZE.body)}px; max-width: 90vw; box-shadow: var(--qd-shadow); pointer-events: none; }`,
  // Moved down to the page's bottom edge while the top centre would cover an outlined guard (NEW-17).
  `.qd-lens-legend--low { top: var(--qd-legend-top); }`,
  `.qd-lens-popover { pointer-events: auto; position: fixed; left: var(--qd-popover-x); top: var(--qd-popover-y); }`,
  `.qd-lens-popover { width: 280px; max-width: calc(100vw - 16px); padding: var(--qd-space-md); background: var(--qd-surface); color: var(--qd-text); border: 1px solid var(--qd-border-strong); border-radius: 8px; box-shadow: var(--qd-shadow); font-size: ${String(TYPE_SIZE.body)}px; }`,
  `.qd-lens-popover:empty { display: none; }`,
  `.qd-popover-title { margin-bottom: var(--qd-space-xs); font-size: ${String(TYPE_SIZE.heading)}px; font-weight: 600; line-height: 1.2; }`,
  `.qd-popover-why { margin: var(--qd-space-xs) 0; }`,
  `.qd-popover-note { margin-bottom: var(--qd-space-xs); }`,
  `.qd-popover-actions { display: flex; flex-wrap: wrap; gap: var(--qd-space-sm); margin-top: var(--qd-space-sm); }`,
  `@keyframes qd-lens-pulse { from { box-shadow: 0 0 0 0 var(--qd-verdict); } to { box-shadow: 0 0 0 8px transparent; } }`,
  `@media (prefers-reduced-motion: no-preference) { .qd-lens-box--flash { animation: qd-lens-pulse ${String(FLASH_MS)}ms ease-out; } }`,
  `@media (forced-colors: active) { .qd-lens-box--allowed { outline-style: solid; outline-color: Highlight; } .qd-lens-box--denied { outline-style: dashed; outline-color: CanvasText; } .qd-lens-box--checking { outline-style: dotted; outline-color: CanvasText; } .qd-lens-box--failed { outline-style: double; outline-color: CanvasText; } }`,
  // Forcing drops the flash's pulse and its fill, so under forced colours the ring stands off the element while it flashes (BEH-QD-1076).
  `@media (forced-colors: active) { .qd-lens-box--flash { outline-offset: 4px; } }`,
];

/**
 * The shell's states under forced colours (BEH-QD-1076, INV-QD-519), in system colour keywords only: the focus ring in
 * `Highlight`; a pressed button in `Highlight` with `HighlightText` (its weight 600 kept); the selected tab's underline in
 * `Highlight` over a `Canvas` underline on every other tab; and the pure graphics, the status dots and the separator's line,
 * which opt out of forcing (`forced-color-adjust`) so a shape carries each dot's tone and the line turns `Highlight` while active.
 * The pressed fill opts out too, because forcing it drew a `Canvas` backplate that hid its label.
 */
const SHELL_FORCED: ReadonlyArray<string> = [
  `:focus-visible, [data-programmatic-focus] { outline-color: Highlight; }`,
  `.qd-separator { forced-color-adjust: none; background-color: CanvasText; }`,
  `.qd-separator:hover, .qd-separator:focus-visible, .qd-separator--dragging { background-color: Highlight; }`,
  // Opts out of forcing: forced, Chromium paints a Canvas backplate behind the HighlightText ink and the label vanishes (BEH-QD-1076).
  `.qd-button[aria-pressed="true"] { forced-color-adjust: none; background: Highlight; color: HighlightText; border-color: Highlight; }`,
  `.qd-tab { border-bottom-color: Canvas; }`,
  `.qd-tab[aria-selected="true"] { border-bottom-color: Highlight; }`,
  `.qd-strip-dot--healthy { forced-color-adjust: none; background: CanvasText; border-color: CanvasText; }`,
  `.qd-strip-dot--warn { forced-color-adjust: none; background: Canvas; border: 2px solid CanvasText; }`,
  `.qd-strip-dot--absent { forced-color-adjust: none; background: CanvasText; border-color: CanvasText; border-radius: 0; }`,
  `.qd-strip-dot--not-handed, .qd-strip-dot--muted { forced-color-adjust: none; background: Canvas; border-color: GrayText; }`,
];

/**
 * A scrolling tablist's edge shade, on each side that has more tabs (BEH-QD-1078, R5).
 *
 * Five layers, top first: a `--qd-raised` cover at each end that scrolls with the content (`local`), over a
 * `--qd-border-strong` shade at each end that stays with the box (`scroll`), over the tablist's own `--qd-raised` fill. A
 * cover hides its shade exactly when that end is reached, so no script, observer or class toggle is needed. The shade is
 * `--qd-space-md` wide, a tab's inline padding, so it never lies under a tab's text. Forcing drops it, and the platform
 * scrollbar is the cue. The fill stays the `background` shorthand, which the sub-tablist's earlier pin reads, and the four
 * gradient layers are its longhands after it.
 */
const OVERFLOW_CUE = [
  "background: var(--qd-raised)",
  "background-image: linear-gradient(to right, var(--qd-raised), var(--qd-raised)), linear-gradient(to right, var(--qd-raised), var(--qd-raised)), linear-gradient(to right, var(--qd-border-strong), transparent), linear-gradient(to left, var(--qd-border-strong), transparent)",
  "background-position: left, right, left, right",
  "background-size: var(--qd-space-xl) 100%, var(--qd-space-xl) 100%, var(--qd-space-md) 100%, var(--qd-space-md) 100%",
  "background-repeat: no-repeat",
  "background-attachment: local, local, scroll, scroll",
].join("; ");

/**
 * The shell's rules (DVISL-02, DVISL-04, DVISL-06): the pill, the dock in each placement, its
 * body, the separator, the toolbar and its buttons, the tablist, the status strip and the two
 * visually hidden live regions.
 *
 * The dock's size is the custom property `--qd-size`, which the renderer sets through the CSSOM
 * and the placement classes read, so no rule here depends on a number the host chose. The
 * separator's box is its 12 px hit area; the 4 px line is the content box's background, painted
 * by `background-clip`. The 120 ms fade is a keyframe on the dock alone and only where the
 * reader has not asked for reduced motion, so reduced motion is instant by never being declared.
 */
const SHELL_RULES: ReadonlyArray<string> = [
  `.qd-root { display: contents; ${RESTATED} }`,
  `.qd-visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }`,
  `.qd-pill { position: fixed; right: calc(var(--qd-space-lg) + env(safe-area-inset-right)); bottom: calc(var(--qd-space-lg) + env(safe-area-inset-bottom)); z-index: 2147483647; display: inline-flex; align-items: center; gap: var(--qd-space-sm); height: 36px; max-width: calc(100vw - 2 * var(--qd-space-lg)); padding: 0 var(--qd-space-md); overflow: hidden; white-space: nowrap; background: var(--qd-raised); color: var(--qd-text); border: 1px solid var(--qd-border-strong); border-radius: 999px; box-shadow: var(--qd-shadow); font: inherit; font-variant-numeric: tabular-nums; cursor: pointer; }`,
  `.qd-pill-mark { color: var(--qd-accent); font-weight: 600; }`,
  `.qd-pill-mark::before { content: "◆ "; }`,
  `.qd-pill-allow::before, .qd-pill-deny::before, .qd-pill-failed::before, .qd-pill-dropped::before, .qd-pill-hint::before { content: attr(data-text); }`,
  `.qd-pill-allow { color: var(--qd-allow); font-weight: 600; }`,
  `.qd-pill-deny { color: var(--qd-deny); font-weight: 600; }`,
  `.qd-pill-failed { color: var(--qd-warn); font-weight: 600; }`,
  `.qd-pill-hint { color: var(--qd-muted); }`,
  `.qd-dock { position: fixed; z-index: 2147483647; display: flex; flex-direction: column; background: var(--qd-surface); color: var(--qd-text); box-shadow: var(--qd-shadow); }`,
  `.qd-dock--bottom { left: 0; right: 0; bottom: 0; height: var(--qd-size); max-height: calc(100vh - var(--qd-banner-block, 0px)); border-top: 1px solid var(--qd-border-strong); }`,
  // The side dock's 4 px and the toolbar's, strip's and panel's own 8 px start the content at the separator box's 12 px edge,
  // so neither the line nor its inset ring lies over text, and a 280 px dock keeps the matrix's one whole column (NEW-08, R2).
  `.qd-dock--right { top: var(--qd-banner-block, 0px); right: 0; bottom: 0; width: var(--qd-size); border-left: 1px solid var(--qd-border-strong); padding-inline-start: var(--qd-space-xs); }`,
  `.qd-dock-body { display: flex; flex-direction: column; flex: 1; min-height: 0; container-type: inline-size; overflow-x: hidden; scroll-padding: var(--qd-space-xs); }`,
  `.qd-separator { position: absolute; z-index: 1; padding: var(--qd-space-xs); background-color: var(--qd-border-strong); background-clip: content-box; touch-action: none; }`,
  `.qd-separator--bottom { top: 0; left: 0; right: 0; height: 12px; padding-inline: 0; cursor: ns-resize; }`,
  `.qd-separator--right { top: 0; bottom: 0; left: 0; width: 12px; padding-block: 0; cursor: ew-resize; }`,
  `.qd-separator:hover, .qd-separator:focus-visible, .qd-separator--dragging { background-color: var(--qd-accent); }`,
  `.qd-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--qd-space-sm); padding: var(--qd-space-sm); background: var(--qd-raised); }`,
  `.qd-mark { color: var(--qd-accent); font-weight: 600; }`,
  `.qd-spacer { flex: 1; }`,
  `.qd-button { min-height: 32px; padding: 0 var(--qd-space-sm); background: var(--qd-raised); color: var(--qd-text); border: 1px solid var(--qd-border-strong); border-radius: 4px; font: inherit; font-size: ${String(TYPE_SIZE.body)}px; font-weight: 400; cursor: pointer; }`,
  `.qd-button:hover { background: var(--qd-surface); }`,
  `.qd-button[aria-pressed="true"] { background: var(--qd-accent); color: var(--qd-on-accent); font-weight: 600; }`,
  // A label inside a pressed button (the Log's sandbox lane count) is drawn on the accent fill, so it takes the button's ink.
  `.qd-button[aria-pressed="true"] .qd-label { color: inherit; }`,
  `.qd-button[aria-disabled="true"] { opacity: 0.4; cursor: default; }`,
  `.qd-tablist { display: flex; flex: 0 1 auto; min-width: 0; overflow-x: auto; ${OVERFLOW_CUE}; }`,
  `.qd-tab { min-height: 32px; padding: 0 var(--qd-space-md); background: transparent; color: var(--qd-muted); border: 0; border-bottom: 2px solid transparent; font: inherit; font-size: ${String(TYPE_SIZE.body)}px; white-space: nowrap; cursor: pointer; }`,
  `.qd-tab:hover { color: var(--qd-text); }`,
  `.qd-tab[aria-selected="true"] { background: var(--qd-surface); color: var(--qd-text); font-weight: 600; border-bottom-color: var(--qd-accent); }`,
  `.qd-tab-count { font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; color: var(--qd-muted); }`,
  `.qd-strip { display: flex; flex-wrap: wrap; gap: var(--qd-space-xs) var(--qd-space-lg); padding: var(--qd-space-xs) var(--qd-space-sm); font-size: ${String(TYPE_SIZE.body)}px; border-bottom: 1px solid var(--qd-border); }`,
  `.qd-strip-item { display: inline-flex; align-items: center; gap: var(--qd-space-xs); }`,
  `.qd-strip-dot { width: 8px; height: 8px; border-radius: 50%; border: 1px solid transparent; }`,
  `.qd-strip-dot--healthy { background: var(--qd-allow); }`,
  `.qd-strip-dot--warn { background: var(--qd-warn); }`,
  // Absent is a state of the stream, not a verdict, so it never takes a verdict colour; filled, where not handed and muted are hollow (L-08).
  `.qd-strip-dot--absent { background: var(--qd-muted); }`,
  `.qd-strip-dot--not-handed, .qd-strip-dot--muted { border-color: var(--qd-muted); }`,
  // The panel is the one scroller under the toolbar and the strip, so neither scrolls away with a deep focus, and its block-end
  // padding is the room after a tab's last control. Its floor keeps it usable in a short dock, whose body then scrolls instead.
  `.qd-panel { display: flex; flex-direction: column; flex: 1; min-height: calc(var(--qd-space-3xl) * 3); padding: var(--qd-space-lg); overflow-x: hidden; overflow-y: auto; scroll-padding: var(--qd-space-xs); }`,
  `@keyframes qd-dock-fade { from { opacity: 0; } to { opacity: 1; } }`,
  `@media (prefers-reduced-motion: no-preference) { .qd-dock { animation: qd-dock-fade 120ms linear; } }`,
  `@media (forced-colors: active) { ${SHELL_FORCED.join(" ")} }`,
];

/**
 * The log tab's rules (DVISL-04, DVISL-06): the toolbar, the grid, its rows and their states, the verdict
 * tags, the explanation card and the notice.
 *
 * The grid is a CSS grid whose template is the custom property `--qd-cols`, shared by the header and every
 * row, so a narrow dock changes one property and hides the cells, never renders a second time. The dock's
 * body is the size container (`.qd-dock-body`): below 720 px the `policy` column goes, below 560 px `ms` and `id`
 * too, below 400 px the `pair` column, and a hidden cue or point tag is still said by a visually hidden span in the
 * row's first cell. Rows are 28 px and absolutely positioned at `--qd-row`, inside a rowgroup whose height is `--qd-rows`
 * rows, both written through the CSSOM. The states follow the UI contract's precedence by source order: the
 * later rule wins on background, and the cue stays as text.
 */
const ROW_PX = "28px";

/**
 * The log's states under forced colours (BEH-QD-1076, INV-QD-519), in system colour keywords only: forcing drops the row
 * fills and the selection's inset bar, so each state becomes a left bar whose line style says which; the selected row's
 * solid `Highlight` bar comes last and wins by source order over a differing or continuing row's. The verdict tags keep
 * their words and gain a frame each: ALLOW solid, ERROR dashed (never DENY's treatment, INV-QD-006), NO DECISION dotted
 * in `GrayText`, and DENY inverted, the one tag that opts out of forcing so its fill stays the strongest mark.
 */
const LOG_FORCED: ReadonlyArray<string> = [
  `.qd-row--continues { border-left: 3px dotted CanvasText; }`,
  `.qd-row--differs { border-left: 3px dashed CanvasText; }`,
  `.qd-row--selected { border-left: 3px solid Highlight; }`,
  `.qd-verdict--allow { border: 1px solid CanvasText; }`,
  `.qd-verdict--deny { forced-color-adjust: none; background: CanvasText; color: Canvas; border-color: CanvasText; }`,
  `.qd-verdict--error { border: 1px dashed CanvasText; }`,
  `.qd-verdict--none { border: 1px dotted GrayText; }`,
];

// The verdict track fits `NO DECISION`; the id takes a whole share, since an evaluation id is what a reader compares, and policy a 0.6
// share (L-121). Every row resolves this one template, so the policy track has one floor on every row: the width of the `POLICY` header
// word, six uppercase label-size monospace letters with 0.05em of spacing (43.05 px at 11 px, 3.91 times the label size, measured in the
// plain page's dock at 720 px), 4.1 times the label size so a font with a wider advance still fits. It is the label token and not `em` or
// `ch` because a font-relative unit resolves against each row's own font, and the header's (11 px) is not a body row's (12 px), which
// would give the rows two templates again (R6, owner approval 11).
const POLICY_FLOOR = "calc(var(--qd-font-size-label) * 4.1)";
const LOG_COLUMNS = `64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px 56px 88px minmax(0, 1fr) minmax(${POLICY_FLOOR}, 0.6fr)`;
const LOG_RULES: ReadonlyArray<string> = [
  `.qd-log { display: flex; flex-direction: column; flex: 1; min-height: 0; gap: var(--qd-space-sm); }`,
  `.qd-lane-caption { margin: 0 0 var(--qd-space-xs); }`,
  `.qd-log-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); }`,
  `.qd-filter { display: inline-flex; align-items: center; gap: var(--qd-space-xs); }`,
  `.qd-label { font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; color: var(--qd-muted); }`,
  `.qd-input { min-height: 32px; padding: 0 var(--qd-space-sm); background: var(--qd-surface); color: var(--qd-text); border: 1px solid var(--qd-border-strong); border-radius: 4px; font: inherit; font-size: ${String(TYPE_SIZE.body)}px; }`,
  `.qd-segment { display: inline-flex; flex-wrap: wrap; gap: var(--qd-space-xs); }`,
  `.qd-muted { color: var(--qd-muted); }`,
  // 128px, not 144: the one-name Pause toggle is 7.2px wider than Live was, which left the reason under its 8ch floor and wrapped the toolbar beside the sandbox lane's source segment at 1280px.
  `.qd-log-toolbar .qd-input { width: 128px; }`,
  `.qd-log-toolbar > .qd-points-reason { flex: 1 1 0; min-width: 8ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
  `.qd-log-counts { flex: none; font-variant-numeric: tabular-nums; }`,
  // Never below a header and four rows (144px, the matrix box's floor): a narrow dock whose toolbar wraps scrolls its body to the grid instead of drawing it 0px tall (BEH-QD-1078).
  `.qd-grid-wrap { position: relative; flex: 1; min-height: calc(var(--qd-space-3xl) * 3); }`,
  `.qd-grid { --qd-cols: ${LOG_COLUMNS}; position: absolute; inset: 0; overflow-x: hidden; overflow-y: auto; background: var(--qd-surface); border: 1px solid var(--qd-border); }`,
  // The tenth column, drawn only while the dock has a join (BEH-QD-1074): it is a new track after the policy, declared before the container rules so a narrow dock's own tracks win.
  `.qd-grid--cause { --qd-cols: ${LOG_COLUMNS} minmax(0, 1fr); }`,
  `.qd-rows { position: relative; height: calc(var(--qd-rows) * ${ROW_PX}); }`,
  `.qd-row { display: grid; grid-template-columns: var(--qd-cols); align-items: center; gap: 0 var(--qd-space-sm); height: ${ROW_PX}; padding: 0 var(--qd-space-sm); background: var(--qd-surface); border-bottom: 1px solid var(--qd-border); }`,
  `.qd-row--header { position: sticky; top: 0; z-index: 1; background: var(--qd-raised); color: var(--qd-muted); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }`,
  `.qd-row--body { position: absolute; left: 0; right: 0; top: calc(var(--qd-row) * ${ROW_PX}); cursor: pointer; }`,
  `.qd-row--even { background: color-mix(in srgb, var(--qd-text) 3%, transparent); }`,
  `:where(.qd-row--body):hover { background: var(--qd-raised); }`,
  `.qd-row--continues { background: var(--qd-continue); }`,
  `.qd-row--differs { background: var(--qd-warn-tint); }`,
  `.qd-row--selected { background: var(--qd-select); box-shadow: inset 3px 0 0 var(--qd-accent); }`,
  `.qd-cell { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
  `.qd-col-ms { text-align: right; font-variant-numeric: tabular-nums; color: var(--qd-muted); }`,
  `.qd-col-id, .qd-col-policy, .qd-col-cause { color: var(--qd-muted); }`,
  // The ms column is right-aligned and the pair column left-aligned; a step between them keeps MS and PAIR two words.
  `.qd-col-pair { padding-left: var(--qd-space-sm); }`,
  `.qd-point { margin-right: var(--qd-space-xs); color: var(--qd-text); background: transparent; border-color: var(--qd-border-strong); }`,
  `.qd-pair { color: var(--qd-muted); }`,
  `.qd-pair--differs { color: var(--qd-warn); font-weight: 600; }`,
  `.qd-tag { display: inline-block; max-width: 100%; padding: 0 var(--qd-space-xs); overflow: hidden; text-overflow: ellipsis; vertical-align: middle; border: 1px solid var(--qd-border); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; }`,
  `.qd-tag--muted { color: var(--qd-muted); border-color: var(--qd-border-strong); }`,
  `.qd-verdict--allow { color: var(--qd-allow); background: var(--qd-allow-tint); border-color: transparent; }`,
  `.qd-verdict--deny { color: var(--qd-on-deny-solid); background: var(--qd-deny-solid); border-color: transparent; font-weight: 600; }`,
  `.qd-verdict--error { color: var(--qd-warn); background: transparent; border-color: var(--qd-warn); }`,
  `.qd-verdict--none { color: var(--qd-muted); background: transparent; }`,
  `.qd-jump { position: absolute; right: var(--qd-space-lg); bottom: var(--qd-space-lg); }`,
  `.qd-card { padding: var(--qd-space-md); background: var(--qd-raised); border: 1px solid var(--qd-border); border-radius: 4px; }`,
  `.qd-card--empty { max-width: 70ch; padding: var(--qd-space-xl); background: var(--qd-surface); border: 1px dashed var(--qd-border-strong); border-radius: 0; overflow-wrap: anywhere; }`,
  `.qd-card-title { font-size: ${String(TYPE_SIZE.heading)}px; font-weight: 600; line-height: 1.2; }`,
  `.qd-card-body { margin: var(--qd-space-sm) 0 0; }`,
  `.qd-card-fix { margin: var(--qd-space-sm) 0 0; color: var(--qd-muted); }`,
  `.qd-notice { padding: var(--qd-space-xs) var(--qd-space-sm); background: var(--qd-warn-tint); border: 1px solid var(--qd-warn); font-weight: 600; }`,
  `@container (width < 720px) { .qd-grid { --qd-cols: 64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px 56px 88px minmax(0, 1fr); } .qd-col-policy, .qd-col-cause { display: none; } }`,
  `@container (width < 560px) { .qd-grid { --qd-cols: 64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px 88px; } .qd-col-ms, .qd-col-id { display: none; } }`,
  `@container (width < 400px) { .qd-grid { --qd-cols: 64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px; } .qd-col-pair { display: none; } }`,
  `@media (forced-colors: active) { ${LOG_FORCED.join(" ")} }`,
];

/**
 * The panels' states under forced colours (BEH-QD-1076, INV-QD-519), in system colour keywords only: the open who-can row
 * and the selected rail policy take the selected row's `Highlight` bar, a flipped node and a changed what-if row the
 * differing row's dashed bar, a toggle on its pressed fill (out of forcing, as the shell's pressed button), the trace bars a shape each by outcome (they
 * opt out of forcing, being pure graphics), and the failed sequence arrow a heavier dotted line.
 */
const PANEL_FORCED: ReadonlyArray<string> = [
  `.qd-whocan-row--selected, .qd-rail-item--selected { border-left: 3px solid Highlight; }`,
  `.qd-node--flipped, .qd-whatif-row--changed { border-left: 3px dashed CanvasText; }`,
  `.qd-button.qd-button--on { forced-color-adjust: none; background: Highlight; color: HighlightText; border-color: Highlight; }`,
  `.qd-trace-bar--evaluate { forced-color-adjust: none; background: GrayText; }`,
  `.qd-trace-bar--answered { forced-color-adjust: none; background: CanvasText; }`,
  `.qd-trace-bar--failed { forced-color-adjust: none; border: 1px solid CanvasText; background: repeating-linear-gradient(135deg, CanvasText 0 1px, Canvas 1px var(--qd-space-xs)); }`,
  `.qd-trace-bar--interrupted { forced-color-adjust: none; background: Canvas; border: 1px solid CanvasText; }`,
  `.qd-trace-bar--in-flight { forced-color-adjust: none; background: Canvas; border: 1px dashed CanvasText; }`,
  `.qd-trace-arrow--failed { border-top: 2px dotted CanvasText; }`,
];

/**
 * The panels' rules (DVISL-05): the Inspector's header and cards, a requirement tree's rows and marks, and the
 * tone a state's inline mark is drawn in.
 *
 * A tree row's depth is the custom property `--qd-depth`, written through the CSSOM and read here against the
 * spacing scale, so a deeper node indents by whole steps of one token. The `qd-ink--{tone}` rules are the
 * text counterpart of `qd-verdict--{tone}`, named by `VerdictTreatment` and never by a colour.
 */
const PANEL_RULES: ReadonlyArray<string> = [
  // A flex column, so the sub-view panel below the header takes what is left and scrolls in a box of its own (ledger L-100).
  `.qd-inspector { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: auto; padding: var(--qd-space-xs); scroll-padding: var(--qd-space-xs); }`,
  `.qd-inspector-note { margin: 0; padding: var(--qd-space-sm); }`,
  `.qd-insp-header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); margin-bottom: var(--qd-space-sm); }`,
  `.qd-insp-origin { margin: 0 0 var(--qd-space-xs); overflow-wrap: anywhere; user-select: text; }`,
  `.qd-insp-trace { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); margin: 0 0 var(--qd-space-xs); overflow-wrap: anywhere; user-select: text; }`,
  `.qd-insp-ids, .qd-insp-cause, .qd-insp-erased { margin: 0 0 var(--qd-space-xs); overflow-wrap: anywhere; user-select: text; }`,
  `.qd-subtabs { display: flex; flex: 0 1 auto; min-width: 0; overflow-x: auto; margin-bottom: var(--qd-space-sm); ${OVERFLOW_CUE}; border-bottom: 1px solid var(--qd-border); }`,
  // A focusable panel no taller than its scroller: it scrolls its own overflow, with a floor below which the Inspector scrolls instead.
  // The floor (120px) fits the Inspector of a 320px dock at a 320px viewport; the focusable blocks inside it are bounded below it.
  `.qd-inspector > .qd-subtabs { flex-shrink: 0; }`,
  `.qd-subpanel { flex: 1 1 0; min-width: 0; min-height: calc(var(--qd-space-3xl) * 2 + var(--qd-space-xl)); padding: var(--qd-space-xs); overflow-x: hidden; overflow-y: auto; scroll-padding: var(--qd-space-xs); }`,
  `.qd-subpanel:focus-visible, .qd-subpanel[data-programmatic-focus], .qd-raw-json:focus-visible, .qd-raw-json[data-programmatic-focus] { outline-offset: -2px; }`,
  `.qd-whynot { display: flex; flex-direction: column; gap: var(--qd-space-lg); min-width: 0; }`,
  `.qd-whynot-summary { margin: 0; font-size: ${String(TYPE_SIZE.heading)}px; font-weight: 600; line-height: 1.2; overflow-wrap: anywhere; }`,
  `.qd-whynot-section, .qd-whynot-run { display: flex; flex-direction: column; gap: var(--qd-space-sm); min-width: 0; }`,
  `.qd-whynot-branches, .qd-whynot-remedy-list { margin: 0; padding: 0; list-style: none; }`,
  `.qd-whynot-leaves { margin: var(--qd-space-xs) 0 0; padding: 0 0 0 var(--qd-space-md); list-style: none; }`,
  `.qd-whynot-line, .qd-whynot-note, .qd-whynot-branch-line, .qd-whynot-leaves li, .qd-whynot-remedy { margin: 0; overflow-wrap: anywhere; min-width: 0; }`,
  `.qd-whynot-note { margin-top: var(--qd-space-xs); }`,
  `.qd-whynot-remedy { padding: var(--qd-space-xs) 0; }`,
  `.qd-whynot-card { margin: 0; }`,
  `.qd-whynot .qd-insp-heading:focus-visible, .qd-whynot .qd-insp-heading[data-programmatic-focus] { outline-offset: 2px; }`,
  `.qd-strong { font-weight: 600; }`,
  `.qd-raw-json-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); margin: var(--qd-space-sm) 0; font-size: ${String(TYPE_SIZE.body)}px; }`,
  `.qd-raw-json { margin: 0; padding: var(--qd-space-sm); background: var(--qd-surface); border: 1px solid var(--qd-border); border-radius: 4px; font-family: inherit; font-size: ${String(TYPE_SIZE.body)}px; user-select: text; white-space: pre-wrap; overflow-wrap: anywhere; overflow-y: auto; max-height: calc(var(--qd-space-3xl) * 2); }`,
  `.qd-export { min-width: 0; }`,
  `.qd-export-list { margin: 0 0 var(--qd-space-sm); padding: 0 0 0 var(--qd-space-lg); }`,
  `.qd-export-text--bounded { max-height: calc(var(--qd-space-3xl) * 4); }`,
  `.qd-insp-panel { margin-bottom: var(--qd-space-sm); padding: var(--qd-space-sm) var(--qd-space-md); border: 1px solid var(--qd-border); border-radius: 4px; overflow-wrap: anywhere; }`,
  `.qd-insp-panel--error { border-color: var(--qd-warn); }`,
  `.qd-button--destructive { color: var(--qd-deny); background: var(--qd-raised); border-color: var(--qd-deny); }`,
  `.qd-pins { display: flex; flex-direction: column; flex: 1; min-height: 0; gap: var(--qd-space-sm); padding: 0 var(--qd-space-xs) var(--qd-space-xs); overflow-y: auto; scroll-padding: var(--qd-space-xs); }`,
  `.qd-pins-header { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); padding: var(--qd-space-sm); background: var(--qd-raised); border-bottom: 1px solid var(--qd-border); }`,
  `.qd-pins-tally, .qd-pins-draft-tally { margin: 0; }`,
  `.qd-pins-draft-tally { flex-basis: 100%; }`,
  `.qd-pins-tally, .qd-pins-draft-tally, .qd-diff-summary, .qd-diff-run, .qd-replay, .qd-coverage-row { font-variant-numeric: tabular-nums; }`,
  `.qd-pins-list { margin: 0; padding: 0; list-style: none; }`,
  `.qd-pin { display: flex; flex-direction: column; gap: var(--qd-space-sm); margin-bottom: var(--qd-space-lg); }`,
  `.qd-pin--fail { border-left: 3px solid var(--qd-warn); }`,
  `.qd-pin-badges { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-xs); }`,
  `.qd-pin-badges .qd-tag { white-space: nowrap; }`,
  `.qd-insp-heading { margin-bottom: var(--qd-space-xs); color: var(--qd-muted); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }`,
  `.qd-insp-lead, .qd-insp-trail { margin: var(--qd-space-xs) 0 0; }`,
  `.qd-duty-kind { margin-left: var(--qd-space-xs); }`,
  `.qd-node { padding-left: calc(var(--qd-depth) * var(--qd-space-md)); }`,
  // Muted ink, never opacity: an unreached node's words keep the 4.5:1 text ratio (axe, INV-QD-517), and its dotted mark and `never resolved` words carry the state.
  `.qd-node--unreached { color: var(--qd-muted); }`,
  `.qd-node--flipped { background: var(--qd-warn-tint); }`,
  `.qd-changes { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; padding: var(--qd-space-xs); scroll-padding: var(--qd-space-xs); }`,
  `.qd-changes-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--qd-space-sm); margin-bottom: var(--qd-space-sm); }`,
  `.qd-changes-summary { min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-changes-scope-line { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-changes-list { margin: 0; padding: 0; list-style: none; }`,
  `.qd-changes-omitted { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-changed-question, .qd-changed-change { overflow-wrap: anywhere; min-width: 0; }`,
  `.qd-changed-question { font-weight: 600; }`,
  `.qd-changed-change { margin-top: var(--qd-space-xs); }`,
  `.qd-changed-kind { margin-left: var(--qd-space-sm); }`,
  `.qd-changed-actions { display: flex; flex-wrap: wrap; gap: var(--qd-space-sm); margin-top: var(--qd-space-sm); }`,
  `.qd-compare { margin-top: var(--qd-space-sm); }`,
  `.qd-compare-line { margin: 0 0 var(--qd-space-sm); overflow-wrap: anywhere; }`,
  `.qd-compare-cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--qd-space-sm); }`,
  `.qd-compare-col { min-width: 0; overflow-wrap: anywhere; border: 1px solid var(--qd-border); border-radius: 4px; }`,
  `.qd-compare-head { padding: var(--qd-space-xs) var(--qd-space-sm); background: var(--qd-raised); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; }`,
  `.qd-compare-note { margin: 0; padding: var(--qd-space-sm); }`,
  `.qd-compare-tree { padding: var(--qd-space-xs) var(--qd-space-sm); }`,
  `.qd-changes-empty { margin-top: 0; }`,
  `@media (min-height: 600px) { .qd-changes-empty { margin-top: var(--qd-space-3xl); } }`,
  `@container (width < 560px) { .qd-compare-cols { grid-template-columns: minmax(0, 1fr); } }`,
  `.qd-node-mark, .qd-node-gap { margin-right: var(--qd-space-xs); }`,
  `.qd-node-after { margin-left: var(--qd-space-xs); }`,
  `.qd-ink--allow { color: var(--qd-allow); }`,
  `.qd-ink--deny { color: var(--qd-deny); font-weight: 600; }`,
  `.qd-ink--error { color: var(--qd-warn); }`,
  `.qd-ink--none { color: var(--qd-muted); }`,
  `.qd-panel-note { margin: 0; padding: var(--qd-space-sm); }`,
  `.qd-wrap { overflow-wrap: anywhere; min-width: 0; }`,
  `.qd-cards { display: flex; flex-direction: column; gap: var(--qd-space-sm); }`,
  `.qd-heading { margin: 0; font-size: ${String(TYPE_SIZE.heading)}px; font-weight: 600; line-height: 1.2; }`,
  `.qd-card-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); }`,
  `.qd-port-call { display: flex; flex-wrap: wrap; gap: var(--qd-space-sm); }`,
  `.qd-services, .qd-roles { flex: 1; min-height: 0; overflow: auto; padding: var(--qd-space-xs); }`,
  `.qd-services > * + * { margin-top: var(--qd-space-sm); }`,
  `.qd-roles-chips { display: flex; flex-wrap: wrap; gap: var(--qd-space-xs); margin-bottom: var(--qd-space-sm); }`,
  `.qd-roles-grants { margin-top: var(--qd-space-sm); }`,
  `.qd-explorer { display: flex; flex: 1; min-height: 0; }`,
  `.qd-rail { flex: none; width: 200px; overflow: auto; border-right: 1px solid var(--qd-border); }`,
  `.qd-rail-item { display: block; width: 100%; padding: var(--qd-space-xs) var(--qd-space-sm); text-align: left; background: transparent; color: var(--qd-muted); border: 0; border-bottom: 1px solid var(--qd-border); font: inherit; cursor: pointer; }`,
  `.qd-rail-item--selected { background: var(--qd-raised); color: var(--qd-text); box-shadow: inset 3px 0 0 var(--qd-accent); }`,
  `.qd-explorer-main { flex: 1; min-width: 0; overflow: auto; padding: var(--qd-space-md); scroll-padding: var(--qd-space-xs); }`,
  `.qd-explorer-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); margin-bottom: var(--qd-space-sm); }`,
  `.qd-explorer-line { margin-bottom: var(--qd-space-sm); }`,
  `.qd-explorer-group { display: inline-flex; align-items: center; gap: var(--qd-space-xs); white-space: nowrap; }`,
  `.qd-explorer-simplify { flex: 1 1 0; min-width: 28ch; }`,
  `.qd-explorer-sentence { flex: 1 1 0; min-width: 8ch; overflow: hidden; text-overflow: ellipsis; }`,
  `.qd-diff { display: flex; flex-direction: column; gap: var(--qd-space-lg); }`,
  `.qd-diff p { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-diff-run > * + * { margin-top: var(--qd-space-sm); }`,
  `.qd-diff-compare { display: inline-flex; align-items: center; gap: var(--qd-space-sm); }`,
  `.qd-diff-row > * + * { margin-top: var(--qd-space-sm); }`,
  `.qd-diff-affected { overflow-wrap: anywhere; }`,
  `.qd-diff-partial { margin-left: var(--qd-space-xs); }`,
  `.qd-diff-node-lines { margin: var(--qd-space-sm) 0; padding: 0; list-style: none; overflow-wrap: anywhere; }`,
  // The Access tab (ADR-QD-248): regions a flex column `--qd-space-lg` apart; the toolbar wraps by group, never inside one.
  `.qd-access { display: flex; flex-direction: column; gap: var(--qd-space-lg); }`,
  `.qd-access p { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-access-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); }`,
  `.qd-access-group { display: inline-flex; align-items: center; gap: var(--qd-space-xs); white-space: nowrap; }`,
  `.qd-access-question { display: inline-flex; flex: 1 1 0; align-items: center; gap: var(--qd-space-xs); min-width: 8ch; }`,
  `.qd-access-line { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
  `.qd-access-form { margin-bottom: 0; background: var(--qd-raised); }`,
  // A select sizes to its longest option, which can be a whole resource id: the field and its select shrink to the row instead.
  `.qd-access-field { display: inline-flex; align-items: center; gap: var(--qd-space-sm); min-width: 0; max-width: 100%; }`,
  `.qd-access-field > .qd-input { min-width: 0; text-overflow: ellipsis; }`,
  `.qd-access-run { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); font-variant-numeric: tabular-nums; }`,
  `.qd-access-plan { flex: 1 1 32ch; min-width: 0; }`,
  // The port-fault list (ADR-QD-248): one row per port, on one line at a container of 560px or more and, below it, with the port name on a line
  // of its own and the segment wrapping between buttons, never inside one. The strip's faults item keeps its digits aligned and its button at 24px.
  `.qd-faults p { margin: 0 0 var(--qd-space-sm); overflow-wrap: anywhere; }`,
  `.qd-fault-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); font-variant-numeric: tabular-nums; }`,
  `.qd-fault-port { flex: 0 0 calc(var(--qd-space-3xl) * 4); min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-fault-segment { display: inline-flex; flex-wrap: wrap; gap: var(--qd-space-xs); }`,
  `.qd-fault-segment .qd-button { white-space: nowrap; }`,
  `.qd-fault-duration { display: inline-flex; align-items: center; gap: var(--qd-space-xs); }`,
  `.qd-fault-description { flex: 1 1 16ch; min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-fault-live { flex: 1 1 100%; min-width: 0; }`,
  `@container (width < 560px) { .qd-fault-port { flex-basis: 100%; } }`,
  `.qd-strip-item--faults { font-variant-numeric: tabular-nums; }`,
  `.qd-strip-item--upstreams { font-variant-numeric: tabular-nums; }`,
  `.qd-strip-action { min-height: var(--qd-space-xl); padding: 0 var(--qd-space-sm); }`,
  // The Sandbox tab (ADR-QD-248): its sections a column `--qd-space-lg` apart; the on row and a hold row wrap by item, and a segment wraps
  // between buttons, never inside one.
  `.qd-sandbox { display: flex; flex-direction: column; gap: var(--qd-space-lg); }`,
  // The margin reset has no specificity of its own, so a card's own margins (`.qd-card-body`, `.qd-card-fix`) win over it (NEW-09).
  `.qd-sandbox p { overflow-wrap: anywhere; }`,
  `:where(.qd-sandbox) p { margin: 0; }`,
  `.qd-sandbox-section { display: flex; flex-direction: column; gap: var(--qd-space-sm); }`,
  `.qd-sandbox-on { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); }`,
  `.qd-sandbox-detail { flex: 1 1 32ch; min-width: 0; font-variant-numeric: tabular-nums; }`,
  `.qd-access-directory-sentence, .qd-lane-count { font-variant-numeric: tabular-nums; }`,
  `.qd-sandbox-segment { display: inline-flex; flex-wrap: wrap; gap: var(--qd-space-xs); }`,
  `.qd-sandbox-segment .qd-button { white-space: nowrap; }`,
  // The subject select: its label and the select wrap onto two lines at a narrow dock, and the select shrinks to the panel with an ellipsis.
  `.qd-sandbox-select { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); min-width: 0; max-width: 100%; }`,
  `.qd-sandbox-select > .qd-input { flex: 1 1 16ch; min-width: 0; max-width: 100%; text-overflow: ellipsis; }`,
  `.qd-sandbox-holds { margin: 0; padding: 0; list-style: none; }`,
  `.qd-sandbox-hold { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); }`,
  `.qd-sandbox-question { flex: 1 1 24ch; min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-sandbox-lane { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); font-variant-numeric: tabular-nums; }`,
  `@container (width < 560px) { .qd-sandbox-question { flex-basis: 100%; } }`,
  // The Who can view (ADR-QD-248): its regions a column `--qd-space-lg` apart, the limits panel a raised card before the lists, and
  // each row a card whose sentence wraps by word and never widens the panel.
  `.qd-whocan { display: flex; flex-direction: column; gap: var(--qd-space-lg); }`,
  `.qd-whocan p { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-whocan-limits { margin-bottom: 0; background: var(--qd-raised); }`,
  `.qd-whocan-list { display: flex; flex-direction: column; gap: var(--qd-space-sm); }`,
  `.qd-whocan-rows { margin: 0; padding: 0; list-style: none; }`,
  `.qd-whocan-row { margin-bottom: var(--qd-space-sm); }`,
  `.qd-whocan-row--selected { background: var(--qd-select); box-shadow: inset 3px 0 0 var(--qd-accent); }`,
  `.qd-whocan-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); }`,
  `.qd-whocan-sentence { flex: 1 1 24ch; min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-whocan-body { display: flex; flex-direction: column; gap: var(--qd-space-sm); margin-top: var(--qd-space-sm); min-width: 0; }`,
  `.qd-matrix-result { display: flex; flex-direction: column; gap: var(--qd-space-sm); font-variant-numeric: tabular-nums; }`,
  `.qd-matrix-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--qd-space-sm); font-variant-numeric: tabular-nums; }`,
  `.qd-matrix-title { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); }`,
  `.qd-matrix-summary { margin: 0; }`,
  `.qd-matrix-axes { display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); }`,
  // The grid box is the one horizontal scroller of the tab: a wide matrix scrolls inside it on both axes and never widens the panel.
  // The scroll paddings keep the sticky header row and row-header column from covering a cell scrolled into view.
  `.qd-matrix-body { display: flex; flex-direction: column; gap: var(--qd-space-sm); }`,
  `.qd-matrix-scroll { overflow: auto; flex: 1 1 auto; min-height: calc(var(--qd-space-3xl) * 3); max-height: calc(var(--qd-space-3xl) * 10); background: var(--qd-surface); border: 1px solid var(--qd-border); scroll-padding-top: ${ROW_PX}; scroll-padding-left: calc(var(--qd-space-3xl) * 5); }`,
  `.qd-matrix-grid { border-collapse: separate; border-spacing: 0; }`,
  `.qd-matrix-grid th { text-align: left; font-weight: 600; background: var(--qd-raised); }`,
  `.qd-matrix-grid thead th { position: sticky; top: 0; z-index: 1; height: ${ROW_PX}; padding: var(--qd-space-xs) var(--qd-space-sm); border-bottom: 1px solid var(--qd-border); }`,
  `.qd-matrix-grid thead th.qd-matrix-corner { left: 0; z-index: 2; }`,
  `.qd-matrix-column { white-space: nowrap; }`,
  `.qd-matrix-rowhead { position: sticky; left: 0; z-index: 1; min-width: calc(var(--qd-space-3xl) * 3); max-width: calc(var(--qd-space-3xl) * 5); padding: var(--qd-space-xs) var(--qd-space-sm); overflow-wrap: break-word; border-right: 1px solid var(--qd-border); border-bottom: 1px solid var(--qd-border); }`,
  `.qd-matrix-cell { min-width: calc(var(--qd-space-3xl) * 2 + var(--qd-space-lg)); height: ${ROW_PX}; min-height: ${ROW_PX}; padding: var(--qd-space-xs) var(--qd-space-sm); border-bottom: 1px solid var(--qd-border); cursor: pointer; }`,
  `.qd-matrix-mark { white-space: nowrap; }`,
  `.qd-matrix-owes { margin-left: var(--qd-space-xs); }`,
  `.qd-matrix-cell--selected { background: var(--qd-select); box-shadow: inset 3px 0 0 var(--qd-accent); }`,
  `@media (forced-colors: active) { .qd-matrix-cell--selected { border-left: 3px solid Highlight; } }`,
  `.qd-matrix-grid [tabindex]:focus-visible, .qd-matrix-grid [data-programmatic-focus] { outline-offset: -2px; }`,
  `.qd-matrix-pane { display: flex; flex-direction: column; gap: var(--qd-space-sm); min-width: 0; max-height: calc(var(--qd-space-3xl) * 10); padding: var(--qd-space-md); overflow: auto; background: var(--qd-surface); border: 1px solid var(--qd-border); }`,
  `.qd-matrix-pane p { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-matrix-pane-title { overflow-wrap: anywhere; }`,
  `@container (width >= 720px) { .qd-matrix-body { display: grid; grid-template-columns: minmax(0, 1fr) calc(var(--qd-space-3xl) * 8); align-items: start; gap: var(--qd-space-sm); } }`,
  // Below 400px a panel's padding steps down to sm, so the matrix box holds its 144px row header and one whole 112px column (BEH-QD-1078, R2).
  `@container (width < 400px) { .qd-panel { padding: var(--qd-space-sm); } }`,
  `@container (width < 400px) { .qd-matrix-scroll { scroll-padding-left: calc(var(--qd-space-3xl) * 3); } .qd-matrix-rowhead { min-width: calc(var(--qd-space-3xl) * 3); max-width: calc(var(--qd-space-3xl) * 3); } }`,
  // Led by the line, not an explorer rule: the rail's own `< 560px` line is pinned as the only line that starts with one.
  `@container (width < 560px) { .qd-access-line { overflow: visible; text-overflow: clip; white-space: normal; } }`,
  `.qd-replay { display: flex; flex-direction: column; gap: var(--qd-space-lg); }`,
  `.qd-replay p { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-replay-flip > * + * { margin-top: var(--qd-space-sm); }`,
  `.qd-replay-evaluation { overflow-wrap: anywhere; }`,
  `.qd-replay-ids .qd-button { white-space: normal; text-align: left; overflow-wrap: anywhere; }`,
  `.qd-replay-id-list { margin: var(--qd-space-sm) 0 0; padding: 0; list-style: none; overflow-wrap: anywhere; }`,
  `.qd-explorer-over { margin-left: var(--qd-space-xs); }`,
  `.qd-coverage-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); margin-bottom: var(--qd-space-sm); }`,
  `.qd-coverage-row > .qd-explorer-group { flex: none; }`,
  `.qd-coverage-summary { flex: 1 1 24ch; min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-coverage-line { margin: 0 0 var(--qd-space-sm); overflow-wrap: anywhere; }`,
  `.qd-cov--reached { background: var(--qd-reached); }`,
  `.qd-cov-swatch { display: inline-block; flex: none; width: var(--qd-space-sm); height: var(--qd-space-sm); margin-right: var(--qd-space-xs); vertical-align: baseline; }`,
  `.qd-cov--reached > .qd-cov-swatch { background: var(--qd-muted); }`,
  `.qd-cov--unreached > .qd-cov-swatch { border: 1px solid var(--qd-border-strong); background: repeating-linear-gradient(135deg, var(--qd-border-strong) 0 1px, transparent 1px var(--qd-space-xs)); }`,
  `@media (forced-colors: active) { .qd-cov--reached > .qd-cov-swatch { background: transparent; border: 1px solid CanvasText; } .qd-cov--unreached > .qd-cov-swatch { background: transparent; border: 1px dashed CanvasText; } }`,
  `.qd-never-asked { margin-top: var(--qd-space-lg); }`,
  `.qd-never-asked ul { margin: 0 0 var(--qd-space-sm); padding: 0; list-style: none; }`,
  `.qd-explorer-json { width: 100%; min-height: 160px; }`,
  `@container (width < 560px) { .qd-explorer { flex-direction: column; } .qd-rail { width: auto; max-height: 96px; border-right: 0; border-bottom: 1px solid var(--qd-border); } }`,
  // Led by the compare label, not an explorer rule: the rail's own `< 560px` line above is pinned as the only line that starts with one.
  `@container (width < 560px) { .qd-diff-compare { flex-wrap: wrap; } .qd-explorer-views { flex-direction: column; align-items: flex-start; } .qd-explorer-reason { white-space: normal; overflow-wrap: anywhere; } .qd-explorer-group.qd-explorer-simplify { flex-wrap: wrap; min-width: 0; white-space: normal; } .qd-explorer-sentence { flex: 1 1 100%; overflow: visible; text-overflow: clip; } }`,
  `.qd-guards, .qd-sim { flex: 1; min-height: 0; overflow: auto; padding: var(--qd-space-xs); scroll-padding: var(--qd-space-xs); }`,
  `.qd-guards > * + *, .qd-sim > * + * { margin-top: var(--qd-space-sm); }`,
  `.qd-small { font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; }`,
  `.qd-guard-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--qd-space-sm); padding: var(--qd-space-xs) 0; }`,
  `.qd-guard-instance { padding-left: var(--qd-space-md); }`,
  `.qd-guard--picked { background: var(--qd-raised); border-left: 2px solid var(--qd-accent); }`,
  `.qd-hydration-counts { display: flex; flex-wrap: wrap; gap: var(--qd-space-lg); }`,
  `.qd-count { margin-right: var(--qd-space-xs); font-size: ${String(TYPE_SIZE.heading)}px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }`,
  `.qd-count-label { font-weight: 600; white-space: nowrap; }`,
  `.qd-sim-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); margin-bottom: var(--qd-space-sm); }`,
  `.qd-sim-group { display: inline-flex; gap: var(--qd-space-xs); }`,
  `.qd-sim-label { min-width: 130px; }`,
  `@container (width < 400px) { .qd-sim-label { flex-basis: 100%; } }`,
  `.qd-input--wide { min-width: min(320px, 100%); max-width: 100%; }`,
  `.qd-chip { display: inline-flex; align-items: center; gap: var(--qd-space-xs); padding: 0 var(--qd-space-xs) 0 var(--qd-space-sm); background: var(--qd-raised); border: 1px solid var(--qd-border); border-radius: 10px; }`,
  `.qd-chip-remove { min-width: var(--qd-space-xl); min-height: var(--qd-space-xl); padding: 0 var(--qd-space-xs); background: transparent; color: inherit; border: 0; font: inherit; cursor: pointer; }`,
  `.qd-table { width: 100%; border-collapse: collapse; }`,
  `.qd-table th, .qd-table td { padding: var(--qd-space-xs) var(--qd-space-sm); text-align: left; vertical-align: top; border-bottom: 1px solid var(--qd-border); }`,
  `.qd-table th { color: var(--qd-muted); font-weight: 600; font-size: ${String(TYPE_SIZE.label)}px; }`,
  `.qd-trace { display: flex; flex-direction: column; gap: var(--qd-space-sm); min-width: 0; }`,
  `.qd-trace-summary { margin: 0; overflow-wrap: anywhere; }`,
  `.qd-trace-table th, .qd-trace-table td { vertical-align: middle; }`,
  `.qd-trace-table tbody tr { height: ${ROW_PX}; }`,
  `.qd-trace-table :is(th, td):nth-child(2), .qd-trace-table :is(th, td):nth-child(3) { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }`,
  `.qd-trace-table th { background: var(--qd-raised); }`,
  `.qd-trace-table td.qd-trace-track, .qd-trace-table th.qd-trace-track { position: relative; min-width: 96px; width: 40%; padding: 0; }`,
  `.qd-trace-table td.qd-trace-track { background: var(--qd-surface); }`,
  `.qd-trace-bar { position: absolute; top: 50%; left: var(--qd-bar-start); width: max(2px, var(--qd-bar-width)); height: 8px; transform: translateY(-50%); box-sizing: border-box; }`,
  `.qd-trace-bar--evaluate { background: var(--qd-border-strong); }`,
  `.qd-trace-bar--answered { background: var(--qd-muted); }`,
  `.qd-trace-bar--failed { background: var(--qd-warn); }`,
  `.qd-trace-bar--interrupted { background: transparent; border: 1px solid var(--qd-warn); }`,
  `.qd-trace-bar--in-flight { background: transparent; border: 1px dashed var(--qd-muted); }`,
  `@container (width < 400px) { .qd-trace-table .qd-trace-track { display: none; } }`,
  `.qd-trace-sequence { min-width: 0; max-height: calc(var(--qd-space-3xl) * 2); overflow-x: auto; overflow-y: auto; }`,
  `.qd-trace-sequence:focus-visible, .qd-trace-sequence[data-programmatic-focus] { outline-offset: -2px; }`,
  `.qd-trace-lanes, .qd-trace-message { display: grid; grid-template-columns: repeat(var(--qd-lanes), minmax(96px, 1fr)); min-width: calc(var(--qd-lanes) * 96px); }`,
  `.qd-trace-lanes { background: var(--qd-raised); color: var(--qd-muted); font-size: ${String(TYPE_SIZE.label)}px; font-weight: 600; }`,
  `.qd-trace-lanes span { padding: 0 var(--qd-space-xs); overflow-wrap: anywhere; }`,
  `.qd-trace-messages { margin: 0; padding: 0; list-style: none; }`,
  `.qd-trace-message { min-height: ${ROW_PX}; align-content: center; }`,
  `.qd-trace-text { grid-column: 1 / -1; padding: 0 var(--qd-space-xs); overflow-wrap: anywhere; }`,
  `.qd-trace-arrow { position: relative; grid-column: var(--qd-from) / var(--qd-to); height: 0; border-top: 1px solid var(--qd-muted); }`,
  `.qd-trace-arrow--answered { border-top-style: dashed; }`,
  `.qd-trace-arrow--failed { border-top: 1px dashed var(--qd-warn); color: var(--qd-warn); }`,
  `.qd-trace-arrow--inFlight { border-top: 0; }`,
  `.qd-trace-arrow--call::after { content: "→"; position: absolute; right: 0; top: calc(-1 * var(--qd-space-sm)); line-height: 1; }`,
  `.qd-trace-arrow--answered::before, .qd-trace-arrow--failed::before { content: "←"; position: absolute; left: 0; top: calc(-1 * var(--qd-space-sm)); line-height: 1; }`,
  `.qd-whatif-row--changed { background: var(--qd-warn-tint); }`,
  `.qd-direction { margin-right: var(--qd-space-xs); }`,
  `.qd-button--primary, .qd-button--primary:hover { background: var(--qd-accent); color: var(--qd-on-accent); border-color: var(--qd-accent); }`,
  `.qd-button.qd-button--on { background: var(--qd-accent); color: var(--qd-on-accent); font-weight: 600; }`,
  `.qd-stop { margin: 0 0 var(--qd-space-sm); padding: var(--qd-space-sm) var(--qd-space-md); background: var(--qd-warn-tint); border: 1px solid var(--qd-warn); border-radius: 4px; overflow-wrap: anywhere; }`,
  `.qd-stop-text { margin: 0; }`,
  `.qd-stop-lead { font-weight: 600; color: var(--qd-warn); }`,
  `.qd-stop .qd-card-title { color: var(--qd-warn); }`,
  `.qd-stop-restart { margin-top: var(--qd-space-sm); border-color: var(--qd-warn); }`,
  `.qd-stop-summary { margin-top: var(--qd-space-sm); color: var(--qd-muted); cursor: pointer; }`,
  `.qd-stop-reason { margin: var(--qd-space-sm) 0 0; padding: var(--qd-space-sm); max-height: 96px; overflow: auto; background: var(--qd-surface); border: 1px solid var(--qd-border); border-radius: 4px; font: inherit; font-size: ${String(TYPE_SIZE.label)}px; white-space: pre-wrap; overflow-wrap: anywhere; }`,
  `@media (forced-colors: active) { ${PANEL_FORCED.join(" ")} }`,
];

/**
 * The sandbox banner's rules (ADR-QD-248, BEH-QD-1038, T-126-19). The banner's host is the banner's box, so the geometry is on
 * its `:host` rule, reached by the class the host module gives it so the dock's and the overlay's hosts take none of it.
 *
 * An `!important` declaration in a shadow tree wins over the page's `!important` rule for the same host element, so no host
 * rule that targets the banner's host can hide it. The host also carries no `style` attribute: its size travels as a custom
 * property, written with `style.setProperty` (INV-QD-477). The host is its own compositor layer (`will-change: transform`), so
 * what is beneath it, a host modal's backdrop included, cannot change how its pixels are rastered: on Linux Chromium the rounded
 * corners of a button near the viewport's right edge came out different once a modal opened under it. Where the Popover API is absent the host takes the maximum `z-index`.
 */
const BANNER_RULES: ReadonlyArray<string> = [
  `:host(.qd-banner-host) { display: block !important; visibility: visible !important; opacity: 1 !important; position: fixed !important; inset: 0 0 auto 0; margin: 0; border: 0; width: auto; height: auto; overflow: visible; padding: var(--qd-space-xs) var(--qd-space-sm); background: var(--qd-warn); color: var(--qd-surface); box-shadow: var(--qd-shadow); pointer-events: auto; will-change: transform; }`,
  `:host(.qd-banner-host--fallback) { z-index: 2147483647; }`,
  `.qd-banner { display: flex; flex-wrap: wrap; align-items: center; gap: var(--qd-space-sm); min-height: var(--qd-space-2xl); font-variant-numeric: tabular-nums; }`,
  `.qd-banner-text { flex: 1 1 24ch; min-width: 0; overflow-wrap: anywhere; }`,
  `.qd-banner-lead { font-weight: 600; }`,
  `.qd-banner .qd-button { flex: none; white-space: nowrap; }`,
  `.qd-banner .qd-button:focus-visible, .qd-banner .qd-button[data-programmatic-focus] { outline-offset: -2px; }`,
  `@media (forced-colors: active) { :host(.qd-banner-host) { background: Canvas; color: CanvasText; border: 3px solid CanvasText; } }`,
];

/**
 * The shade of a node some decision reached (ADR-QD-247): the text colour at 6% over the surface, declared once on the
 * root so it follows both themes and the system preference from the tokens it is made of, with no token of its own.
 */
const REACHED = `--qd-reached: color-mix(in srgb, var(--qd-text) 6%, var(--qd-surface));`;

/** The one stylesheet: reset, tokens for both themes, the focus ring, wrapping, motion, the shell, the log and the lens. */
export const ISLAND_CSS: string = [
  `:host { all: initial; font-family: ${FONT_FAMILY}; font-size: ${String(TYPE_SIZE.body)}px; font-weight: 400; line-height: 1.5; color: var(--qd-text); box-sizing: border-box; color-scheme: light dark; ${scale} ${sizes} ${declarations(DARK)} ${REACHED} }`,
  `*, *::before, *::after { box-sizing: inherit; }`,
  // The UA sets `code` in a bare `monospace`, which shrinks it; the island is monospace already (NEW-12).
  `code { font: inherit; }`,
  `@media (prefers-color-scheme: light) { ${FOLLOWS_SYSTEM} { ${declarations(LIGHT)} } }`,
  `:host([data-theme="light"]) { color-scheme: light; ${declarations(LIGHT)} }`,
  `:host([data-theme="dark"]) { color-scheme: dark; ${declarations(DARK)} }`,
  `:focus-visible, [data-programmatic-focus] { outline: 2px solid var(--qd-accent); outline-offset: 2px; }`,
  `[role="row"]:focus-visible, .qd-tab:focus-visible, .qd-rail-item:focus-visible, .qd-panel:focus-visible, .qd-panel[data-programmatic-focus], .qd-separator:focus-visible { outline-offset: -2px; }`,
  `${WRAPPING} { overflow-wrap: anywhere; }`,
  `@media (prefers-reduced-motion: reduce) { ${LENS_REDUCED_MOTION} }`,
  ...SHELL_RULES,
  ...LOG_RULES,
  ...PANEL_RULES,
  ...LENS_RULES,
  ...BANNER_RULES,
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
