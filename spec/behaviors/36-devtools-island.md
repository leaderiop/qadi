# 36 — The Devtools Island

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-36                                    |
> | Revision       | 1.24                                            |
> | Effective Date | 2026-12-06                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.24 (2026-12-16): BEH-QD-942's Log toolbar names the one `Pause` toggle with aria-pressed and states the waiting line and the cleared view's; BEH-QD-1077's unavailable Diff segment is described by its reason and its remedy and the resource cell names the erased description only where its span is drawn; each old sentence kept as a blockquote (CCR-QD-629)<br>1.23 (2026-12-15): Read claim by claim against the code: BEH-QD-933's options listing gains its last three and its handle open(); BEH-QD-940 and BEH-QD-941 count eleven tabs with Sandbox and the dock's horizontal scrollers; BEH-QD-942's Log columns with policy and cause; BEH-QD-945 and BEH-QD-958 name Restart timeline and Restart diagnostics and the stop card's tabs; BEH-QD-948's strip items; each old sentence kept as a blockquote (CCR-QD-617).<br>1.22 (2026-12-15): The lens legend leaves the top centre for the page's bottom edge, above a bottom dock, while it would cover an outlined box there (CCR-QD-616).<br>1.21 (2026-12-15): The Log toolbar's toggle and clear, the Simulator's Run and What if and the Guards tab's Invalidate all are named in sentence case, as every dock button now reads (L-122).<br>1.20 (2026-12-15): BEH-QD-942, BEH-QD-944, the Guards tab's Show decision and BEH-QD-1077: Clear filters keeps focus in the Log, a record summary follows an action's sentence said again, a Simulator run says its verdict, Show decision anchors the grid on its row, and the erased mark's sentence is its resource cell's description too (CCR-QD-612)<br>1.19 (2026-12-14): BEH-QD-1076 Table C: a log row's hover fill is pointer feedback, not a state (CCR-QD-611)<br>1.18 (2026-12-14): BEH-QD-1078: the panel is the one scroller under the toolbar and strip, the Inspector's sub-view panel scrolls in its own box with its focusable blocks bounded, four more scrollers take R4, and the Policy JSON textbox scrolls its whole box into view on focus (CCR-QD-611)<br>1.17 (2026-12-14): BEH-QD-1076: a pressed button opts out of forcing, whose Canvas backplate hid its label, and the forced-colours journey reads the label's pixels (CCR-QD-611)<br>1.16 (2026-12-14): BEH-QD-1078: the five layers as the background shorthand and its longhands, the reflow fixes the narrow journey found, W-1280's Log, and its tests (CCR-QD-603)<br>1.15 (2026-12-14): BEH-QD-1077: the trace copy button, the unavailable Diff segment and the described Lens carry their sentence once; DescriptionCarrier.test.ts reads the whole dock root<br>1.14 (2026-12-14): BEH-QD-1077: the span a Log cell's `aria-describedby` names is out of the cell's name, so Chromium's tree holds the sentence once (ADR-QD-251, DVVER-02, CCR-QD-601)<br>1.13 (2026-12-14): BEH-QD-1076 states its three closed forced-colours tables as built, the classification's line-colour rule, and the rail's aria-current (ADR-QD-251, DVVER-02, CCR-QD-599)<br>1.12 (2026-12-14): BEH-QD-1076 to BEH-QD-1078: forced colours, one description carrier, and reflow with the tablists' overflow cue (ADR-QD-251, DVVER-02, CCR-QD-581)<br>1.11 (2026-12-14): BEH-QD-1079: opening the dock focuses the selected tab after the renderer's first commit, not a frame count (ADR-QD-251, DVVER-02, CCR-QD-581)<br>1.10 (2026-12-13): The options are eighteen, and the link to BEH-QD-963 follows its new anchor (DVCLI-03, ADR-QD-249, CCR-QD-573)<br>1.9 (2026-12-10): The options are seventeen and BEH-QD-941 and the a11y and 320 px lines count ten tabs (ADR-QD-248, CCR-QD-568)<br>1.8 (2026-12-09): BEH-QD-946 counts no number of model stores (ADR-QD-247, CCR-QD-564)<br>1.7 (2026-12-09): The options are sixteen and the a11y and 320 px lines count nine tabs and five sub-views (ADR-QD-247, CCR-QD-564)<br>1.6 (2026-12-08): The title says Devtools, the a11y and 320 px lines count eight tabs and quote the renamed test title, and the Log toolbar's counts line sits under the log beside one shared reason for the point buttons (CCR-QD-558)<br>1.5 (2026-12-08): a programmatic focus keeps `data-programmatic-focus` until blur, not for one task (CCR-QD-558)<br>1.4 "2026-12-07): The island document states what the presets made false: BEH-QD-933's MountDevtoolsOptions block is the shipped fourteen options with open(); the mount resolves through the #mount condition; the dock's mount is asked of the server in production (INV-QD-482); BEH-QD-955's wrapper reads the provider's feed; BEH-QD-956's devtoolsMount takes flat args and derives its questions (ADR-QD-245, CCR-QD-554)<br>1.3 (2026-12-06): ForeignLog counts the other process's port calls newer than a baseline, the newest call its reading held when it was first handed over in the wait, and never compares them with this page's clock (review WR-65, owner-approved 2026-12-06)<br>1.2 (2026-12-06): The status strip leaves out the sink and port calls items when nothing was handed to state them, so a dock given neither shows four items and no placeholder reads unknown (review WR-12, owner-approved 2026-12-06)<br>1.1 (2026-12-06): QadiDevtools compares its props object by identity: the same object configures nothing, a new object from a re-rendering parent reaches configure, which compares per field (review IN-07, CCR-QD-549)<br>1.0 (2026-12-06): the dock island as built: BEH-QD-933 to BEH-QD-958, with INV-QD-476 to INV-QD-480 (ADR-QD-242, ADR-QD-243, CCR-QD-547) |

_Previous: [35 — Effect UI](./35-effect-ui.md)_ · _Next: [37 — The Devtools Presets](./37-devtools-presets.md)_

---

`@qadi/devtools-ui` draws the Qadi devtools dock as an island: one mount into an open shadow root, over the headless dock
model of `@qadi/devtools`, in a renderer a pre-registered spike chose
([ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)). The
spike's verdict is `react`: the Effect UI candidate passed its frame, Story and dev-versus-production criteria and missed
two (its bundle was 198.94 KB gzip against a bound of 140, and its keyboard path and axe run failed inside the shadow
root), so the island's renderer is React, imported only as `react` and `react-dom/client`. This document states what the
island does after phase 122, written from the code and its tests and not from the plans that preceded them; where the
code was more exact than a plan's wording, the code is stated. The headless rules the island projects stay in
[28 — The Devtools Screens](./28-devtools-screens.md) and [27 — The Devtools Timeline](./27-devtools-timeline.md), and
what the dock model publishes for the island (the `connection` and `explanation` stores, the gate link and the flash fold)
is stated here at the seam it is read from.

**A renderer projects and decides nothing** ([INV-QD-478](../invariants.md#inv-qd-478-the-island-reaches-only-its-closed-import-set-and-a-renderer-decides-nothing)).
Which rows exist, which key a press asks for, what a count says and every word of an explanation are calls into
`packages/devtools-ui/src/state/` (pure, renderer-free, mutation-tested) or into a public name of `@qadi/devtools`; the
components in `src/dock/` paint what those answer and forward commands. **The island never decides who may see it**
([INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)): the host
decides whether to mount it, and a dock is development and operator tooling that a host guards like any other route. In every
build but `development` the mount that resolves is the on-demand one, which draws nothing and asks the server's guarded
diagnostics route whether this viewer may have the dock, loading its code only on an exact 200
([BEH-QD-967](./37-devtools-presets.md#beh-qd-967-the-on-demand-mount-draws-nothing-until-the-diagnostics-route-answers-200-then-loads-the-dock-once),
[INV-QD-482](../invariants.md#inv-qd-482-no-dock-code-is-requested-before-an-exact-200-whose-body-decodes)): it reads the
server's answer and still decides nothing itself.

## BEH-QD-933: `mountDevtools` mounts the dock into one open shadow root per element, and returns a handle

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-02 ·
> **Invariant:** [INV-QD-476](../invariants.md#inv-qd-476-the-islands-shadow-roots-are-open-and-every-aria-reference-stays-inside-one-root),
> [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/devtools-ui/src/Options.ts, from "@qadi/devtools-ui"
export interface MountDevtoolsOptions {
  readonly url?: string | undefined;
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  readonly credentials?: RequestCredentials | undefined;
  readonly source?: DockModelInputs["source"];
  readonly catalogue?: DockModelInputs["catalogue"];
  readonly gates?: DockModelInputs["gates"];
  readonly questions?: DockModelInputs["questions"];
  readonly questionsIntervalMillis?: DockModelInputs["questionsIntervalMillis"];
  readonly diagnostics?: DockModelInputs["diagnostics"];
  readonly ports?: DockModelInputs["ports"];
  readonly onInvalidate?: (() => void) | undefined;
  readonly capacity?: DockModelInputs["capacity"];
  readonly shell?: ShellOptions | undefined;
  readonly subjectKey?: string | undefined;
  readonly onLoad?: ((outcome: DevtoolsLoad) => void) | undefined;
  readonly testExport?: { readonly catalog: TestExportCatalog } | undefined;
  readonly subjects?: DockModelInputs["subjects"];
  readonly upstreams?: ReadonlyArray<string> | undefined;
}
export interface DevtoolsHandle {
  readonly configure: (options: MountDevtoolsOptions) => void;
  readonly open: () => void;
  readonly unmount: () => void;
}
export const mountDevtools: (element: Element, options: MountDevtoolsOptions) => DevtoolsHandle;
```

> Corrected 2026-12-15 (CCR-QD-617): the listing above ended at `onLoad`, fifteen options, while the text below says
> eighteen; `testExport`, `subjects` and `upstreams` (BEH-QD-1001, BEH-QD-1021, BEH-QD-1059) are the shipped type's last
> three, as BEH-QD-963 lists them.

```
REQUIREMENT: `mountDevtools` MUST create one host element inside the element it is given, attach one
             `{ mode: "open" }` shadow root to it, build the dock model with `makeDockModel` in a scope
             it owns, and return `{ configure, open, unmount }` synchronously. The first render MUST NOT wait
             for the model's first publish: the collapsed pill is in the root at once.

REQUIREMENT: A second `mountDevtools` on an element that holds a mounted dock MUST throw an `Error` whose
             message names the element, and the first mount MUST stay mounted. `unmount` MUST close the
             model's scope, release every listener and finalizer the renderer registered, remove the host
             and clear the element's record, so a mount, an unmount and a mount (React StrictMode) ends
             with exactly one host. `unmount` twice, and a `configure` after `unmount`, MUST do nothing.

REQUIREMENT: `configure` MUST forward the model's inputs to the model, which compares them field by field
             (BEH-QD-929 states the interval bound it applies). An option that can
             never be right (a `placement` that is not "bottom" or "right", a `theme` that is not "system",
             "light" or "dark", a `toggleKey` without a `KeyboardEvent.code`, a non-string `styleNonce`)
             MUST be refused with an `Error` naming the field, at mount before any host is created and at
             `configure` before anything moves, and so MUST a `url` that is not a non-empty string, `headers` that
             are not an `Effect` and an `onLoad` that is not a function (BEH-QD-963). The model's own inputs (a capacity, an interval) are refused
             by the model, and a capacity it refuses MUST leave no host and no record of the element.
```

> Superseded 2026-12-15 (CCR-QD-617): "…and return `{ configure, unmount }` synchronously." The handle is
> `DevtoolsHandle`, `{ configure, open, unmount }`, since the presets added `open()` (BEH-QD-963).

The record of mounts is a module-scope `const` `WeakMap` keyed by the element, with no rebindable binding, so
`MODULE_STATE_BUDGET` is unchanged. The mount is renderer-agnostic internally (`mountIsland` takes the package-private
`IslandRenderer`); the eager `mountDevtools` is `mountIsland` bound to the React renderer and has no branch of its own, and
`MountDevtools.ts` re-exports whichever mount the `#mount` condition resolves, the eager one under `development` and the on-demand
one under every other ([BEH-QD-968](./37-devtools-presets.md#beh-qd-968-the-mount-import-condition-resolves-the-eager-mount-under-development-and-the-on-demand-mount-under-every-other)).
The options are the eighteen of the client preset, which owns the stream, the diagnostics reading and the role graph from one
`url` ([BEH-QD-963](./37-devtools-presets.md#beh-qd-963-the-client-preset-gives-one-url-the-stream-the-merge-the-diagnostics-reading-and-the-role-graph-and-the-options-are-eighteen)),
and a changed `subjectKey` rebuilds the dock ([BEH-QD-964](./37-devtools-presets.md#beh-qd-964-a-new-subjectkey-closes-the-docks-run-and-draws-the-next-subjects-and-no-record-of-one-subject-shows-under-the-next));
the two inputs the island fills itself, the role graph's dropped parents and the remote diagnostics reading, are no longer options of the public type. A host
that renders React or Effect UI reaches it through the two wrappers
([BEH-QD-955](#beh-qd-955-qadidevtools-is-a-thin-react-wrapper-over-mountdevtools),
[BEH-QD-956](#beh-qd-956-devtoolsmount-is-a-thin-effect-ui-mount-over-mountdevtools)); a plain page calls it directly.

```typescript
import { mountDevtools } from "@qadi/devtools-ui";

// A framework-free page mounts the dock with no spacer and no stylesheet of its own.
export const start = (host: Element) => {
  const handle = mountDevtools(host, { shell: { placement: "right", theme: "system" } });
  // A later change of inputs is one call; the model decides what actually moved.
  handle.configure({ shell: { placement: "right", theme: "dark" } });
  return handle.unmount;
};
```

Pinned by `packages/devtools-ui/test/Mount.test.ts` (one host with an open root, a second mount refused by element,
mount, unmount and mount, unmount twice, an untyped configure refused before anything moves, a capacity the model
refuses leaves no host), `packages/devtools-ui/test/Options.test.ts` (each refusal and its message),
`packages/devtools-ui/test/surface.test.ts` and `packages/devtools-ui/test/surface.tst.ts` (the root exports `mountDevtools`
and its types, and nothing else), and `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` (a plain page, a React
render and an Effect UI element all mount through the one record). Specified in ADR-QD-242.

## BEH-QD-934: The island's one stylesheet is adopted, falls back to one `<style>`, and a style attribute string is never written

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-02, DVISL-05 ·
> **Invariant:** [INV-QD-477](../invariants.md#inv-qd-477-no-style-attribute-string-is-written-anywhere-in-the-island)

```
REQUIREMENT: The island's CSS MUST be one constant text built from its design tokens (`ISLAND_CSS`), holding
             no host-supplied string, and each root MUST take it through `adoptedStyleSheets` (a
             `CSSStyleSheet` built with `replaceSync`). Where `adoptedStyleSheets` is absent, or building
             the sheet throws, the same text MUST go into exactly one `<style>` element in that root,
             carrying the host's `shell.styleNonce` as its `nonce` property when one was given and never
             in the text. A release MUST remove exactly what was added, and no other root, and no page
             style, MAY be touched.

REQUIREMENT: Nothing in the island MAY write a `style` attribute string: no `setAttribute("style", …)`, no
             `cssText`, no `style="…"` markup string. Dynamic geometry (the dock's size, a lens box's
             rectangle, the popover's position, a grid's row count and a row's offset) MUST be a CSS custom
             property written through the CSSOM (`style.setProperty`, which React DOM uses for a style
             object's custom property), and the stylesheet MUST read it. A strict `style-src` governs a
             style attribute string and a `<style>` element and does not govern the CSSOM.

REQUIREMENT: Sizes MUST be in `px` and never `rem` or `em` (a root's font size follows the host page and a
             stored pixel preference must not), no `@font-face` MAY be declared (it does not register in a
             shadow root), the stylesheet MUST import nothing, and it MUST set no rule on the page.
```

The custom properties are `--qd-size`, `--qd-rows`, `--qd-row`, `--qd-depth`, `--qd-x`, `--qd-y`, `--qd-w`, `--qd-h`,
`--qd-popover-x` and `--qd-popover-y`.

Pinned by `packages/devtools-ui/test/styles/Stylesheet.test.ts` (one adopted sheet, the `<style>` fallback with and
without a nonce, the nonce never in the text, `px` only, nothing imported and no page rule, and the text accepted whole
by the platform's parser), `packages/devtools-ui/test/styles/cssRule.test.ts` (the reading the rule tests share),
`packages/devtools-ui/test/dock/ShellStyles.test.ts`, `packages/devtools-ui/test/dock/PanelStyles.test.ts` and
`packages/devtools-ui/test/dock/StopCardStyles.test.ts` (each pinned declaration, by selector and media or container
query), `packages/devtools-ui/test/lens/Overlay.test.ts` (a box's rectangle travels as four custom properties) and
`examples/plain-page/e2e/csp-and-modal.spec.ts` (the pill, the open dock and the overlay render styled under
`style-src 'self'` with no violation, and the policy is shown to bite so a clean run is not vacuous). Specified in
ADR-QD-242.

## BEH-QD-935: Host styles neither leak in nor out

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-02

```
REQUIREMENT: The stylesheet MUST declare `:host { all: initial; }` exactly once, and the first element of
             each tree the island draws (the dock's `.qd-root` and the lens overlay's container) MUST
             restate the monospace font stack, the 12 px size, the 400 weight, the 1.5 line height, the
             colour and `box-sizing: border-box`. A page rule that selects every element, such as
             `* { all: unset }`, MUST leave the dock's computed `font-family`, `font-size`, `line-height`
             and `box-sizing` equal to those of a reference captured without that page stylesheet.

REQUIREMENT: Mounting the dock MUST leave the computed styles of every host element unchanged, and the island
             MUST write no global style.
```

**A page rule for the host element beats `:host`.** `* { all: unset }` makes the island's own host inherit the page's
serif face, its root size, its normal line height and its content-box model, and everything inside the root inherits from
the host, so the first element of each tree restates the five properties itself, where no page selector reaches. The
measurement is in ADR-QD-242's "Chromium findings".

**A known gap, recorded and not closed.** The island restates the five properties above and `color`; it does not restate
`letter-spacing`, `text-transform`, `word-spacing` or the other inherited text properties, so a page rule that sets one on
the host element's ancestors can still reach the dock's text. `:host { all: initial }` is pinned to appear exactly once and
the properties are inherited from the host, not from the page, so the leak is bounded to what the host element itself
computes; closing it is a follow-up and no behaviour here depends on it.

Pinned by `packages/devtools-ui/test/styles/Stylesheet.test.ts` ("resets the host and restates font, colour, line height,
box sizing and colour scheme in px"; "restates font, colour and box sizing on the first element of each tree, which no
host rule for the host can override") and `examples/plain-page/e2e/isolation.spec.ts` (the dock's computed styles equal a
reference captured without the hostile stylesheet, and a host element's computed styles are the same before and after
the dock mounts). The Chromium cases are a manual and `examples/plain-page` check, not a step of `pnpm check`; no real
screen-reader pass has been made. Specified in ADR-QD-242.

## BEH-QD-936: The collapsed pill states its counts, its drops and its chord in one name

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-03

```
REQUIREMENT: The dock MUST start collapsed on every mount and MUST render one `<button type="button">`
             pill, `aria-expanded="false"`, fixed at the bottom-right of the viewport 16 px from each edge
             plus the safe-area inset, whatever the dock's placement, with nothing in the host's light DOM
             but the island's host. The pill MUST move no host content.

REQUIREMENT: The pill's only text node MUST be `qadi`. The glyph, the three counts, the dropped short form
             and the chord MUST be generated content (`::before` with `content: attr(data-text)`), each
             keeping its colour and weight, so the button's visible text is `qadi` and axe reads no
             visible text beyond it.

REQUIREMENT: The pill's accessible name MUST be
             `Qadi devtools: {allowed} allowed, {denied} denied, {failed} failed[, {dropped}]. Open with {chord}.`
             It MUST begin with the visible word (WCAG 2.5.3). `{dropped}` MUST be absent when the drop
             total is exactly zero, `N dropped` when exact, `at least N dropped` when a gap of unknown size
             adds to a known count, and `dropped: unknown` when nothing is known, and it MUST never read
             `0 dropped` for an unknown total. Numbers MUST be grouped in `en-US` whatever the host's
             locale. `{chord}` MUST be the host's own toggle chord, written for the platform: `⌥⇧Q` on
             an Apple platform and `Alt+Shift+Q` elsewhere (`Ctrl+D` for `{ code: "KeyD", ctrl: true }`).
             A count that changes MUST NOT announce: the polite region is the only announcer.
```

The counts are the model's by verdict (`✓` allowed, `✕` denied, `!` failed). The name replaces an earlier
`Open Qadi devtools. …` form, which axe's `label-content-name-mismatch` rejected because the visible text
(`◆ qadi✓ 27✕ 15! 0Alt+Shift+Q`) was not contained in it; the owner decided the form above on 2026-12-06. The pill's
visible content is therefore the one word `qadi` plus drawn decoration, and the first render shows `✓ 0`, `✕ 0`, `! 0`
before any record has arrived.

Pinned by `packages/devtools-ui/test/state/Pill.test.ts` (the name for the counts, the exact and the at-least drop forms,
never `0 dropped` for an unknown total, the grouping, the chord in both platform forms, the name starting with `Qadi`),
`packages/devtools-ui/test/dock/Shell.test.ts` ("the collapsed pill": one pill named with the counts and nothing in the
light DOM but the host, the counts and the drop form drawn as `data-text`, the host's own chord in the hint),
`packages/devtools-ui/test/dock/ShellStyles.test.ts` (the glyph, counts, dropped form and hint are `::before` content
reading `data-text`) and `examples/plain-page/e2e/a11y.spec.ts` (the collapsed pill has no violation in either colour
scheme). Specified in ADR-QD-242.

## BEH-QD-937: The shell resizes and docks within bounds, refuses outside them, and starts collapsed

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-03

```ts
// packages/devtools-ui/src/state/Shell.ts (package-private)
export type ShellState = Data.TaggedEnum<{
  Collapsed: {};
  Open: { readonly placement: DockPlacement; readonly size: number };
}>;
```

```
REQUIREMENT: The open dock MUST overlay the page and push no host layout: bottom placement is full width with
             `height: var(--qd-size)` and right placement is full height with `width: var(--qd-size)`. The
             default size MUST be 320 px (bottom) and 420 px (right).

REQUIREMENT: A resize MUST be refused at the command when it is outside 120 px to 90% of the viewport's axis
             (integer arithmetic, `floor(0.9 * axis)`), or is not finite, and a refusal MUST leave the state
             unchanged and write no preference. It MUST NOT be clamped by the command. The resize
             separator's key step MUST stop at the bound, so the handle and the command agree, and a drag
             MUST be clamped to the bounds before it reaches the command.

REQUIREMENT: The inner edge MUST carry a focusable `role="separator"` named `Resize dock` with
             `aria-orientation` (`horizontal` for the bottom dock, `vertical` for the right dock),
             `aria-valuenow`, `aria-valuemin="120"` and an `aria-valuemax` that follows the window's
             `resize`. Arrow keys MUST move it by 16 px, Shift+Arrow by 64 px, Home to the minimum and End
             to the maximum.

REQUIREMENT: The toolbar MUST carry a `Dock to the right` or `Dock to the bottom` control (the action, not the
             state), a theme control named `Theme: system`, `Theme: light` or `Theme: dark` that cycles in
             that order, and a `Collapse to pill` control, and the lens toggle of BEH-QD-949.
```

Opening focuses the selected tab and collapsing focuses the pill (BEH-QD-945). The open state is never restored: a page
reopened starts collapsed whatever it stored (BEH-QD-939). The pill is replaced by the dock with no animation except a
120 ms opacity fade, drawn as a keyframe animation under `prefers-reduced-motion: no-preference` on `.qd-dock` only, because a
CSS transition on an element that is created never runs.

Pinned by `packages/devtools-ui/test/state/Shell.test.ts` and `packages/devtools-ui/test/state/Shell.property.test.ts`
(the bounds, refusal and the key steps, as properties), `packages/devtools-ui/test/dock/Shell.test.ts` ("the open shell's
toolbar", "the resize separator") and `packages/devtools-ui/test/Mount.test.ts` (starts collapsed, opens with the stored
placement and size, never restores the open state, clamps a stored size into the bounds, writes only on a placed or
resized change). Specified in ADR-QD-242.

## BEH-QD-938: One capture-phase key toggles the dock, matched by code

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-03

```
REQUIREMENT: The mount MUST listen with one `keydown` listener on `window` in the capture phase, so a host
             handler that stops propagation in the bubble phase cannot swallow it. The chord MUST be
             matched on `event.code` and each of `alt`, `shift`, `ctrl` and `meta` exactly (an absent
             modifier meaning false), never on the typed character, which Alt+Shift+Q changes on macOS. The
             default chord MUST be `KeyQ` with Alt and Shift.

REQUIREMENT: A key pressed while the user types MUST be left alone: when the event's first composed path entry
             is an `input`, `textarea`, `select` or content-editable element, found through open shadow
             roots. `preventDefault` MUST run only on a match, and the listener MUST be released with the
             mount's scope.
```

Pinned by `packages/devtools-ui/test/ToggleKey.test.ts` (a match by code and exact modifiers, an editable target in a
shadow root, `preventDefault` only on a match, release on unmount), `packages/devtools-ui/test/Mount.test.ts` (one toggle
per press of the default chord and none for another key, the host's own key instead of the default, the listener
released on unmount) and `examples/plain-page/e2e/keyboard.spec.ts` (the chord opens and collapses the dock with focus
following, is ignored inside a host input and works again outside it). Specified in ADR-QD-242.

## BEH-QD-939: Preferences are three fields, read as untrusted input

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-03

```
REQUIREMENT: The island MUST store one key per origin, `qadi:devtools-ui:preferences`, holding exactly
             `{ v: 1, placement, size, theme }` and nothing else (never the open state, a subject, a record
             or a token). A write MUST build the object from the three fields by name.

REQUIREMENT: The stored text MUST be decoded only through `@qadi/core`'s `untrustedDecoder` with
             `unknownKeys: "refuse"`, because any script on the origin can write that key. Missing or
             throwing storage, non-JSON, deep nesting, another version, an extra key, an unknown placement
             or theme and a non-finite size MUST each read as nothing stored, and every storage access MUST
             run in `Effect.try`, so a blocked storage leaves the defaults and the dock still mounts.
```

Pinned by `packages/devtools-ui/test/Preferences.test.ts` (each refusal, a write that carries only the three fields and a
storage that throws) and `packages/devtools-ui/test/Mount.test.ts` ("hands the renderer the preferences the storage
held at mount", "still mounts when reading or writing the storage throws", "writes the three preferences to the one key").
`UNTRUSTED_DECODE_BUDGET` is unchanged: the file holds no counted token. Specified in ADR-QD-242.

## BEH-QD-940: The dock follows the colour scheme in two themes that each meet AA

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-05

```
REQUIREMENT: The stylesheet MUST declare the dark set as the default and the light set under
             `@media (prefers-color-scheme: light)` for a host that names no theme, and
             `:host([data-theme="light"])` and `:host([data-theme="dark"])` MUST override the system choice
             in both directions with the matching `color-scheme`. The theme cell MUST write the host's
             `data-theme` for `light` and `dark` and remove it for `system`, on the dock's host and the lens
             overlay's host alike.

REQUIREMENT: Every text pair of the contract MUST reach 4.5:1 and every focus ring and control boundary 3:1,
             in both themes, computed from the tokens (a tint composited over its surface first). No dark
             token moves from the value `@qadi/devtools`' old theme held.
```

All 28 light and all 28 dark values equal the UI contract's table to two decimals, so no value in that table was corrected.

Pinned by `packages/devtools-ui/test/styles/theme.contrast.test.ts` (each pair's recorded two-decimal value and its
minimum, both themes), `packages/devtools-ui/test/styles/Stylesheet.test.ts` ("lets data-theme override the system choice
in both directions", "applies the light set under prefers-color-scheme"), `packages/devtools-ui/test/Mount.test.ts`
("sets data-theme on the host for light and dark and removes it for system") and `examples/plain-page/e2e/a11y.spec.ts`
(axe, scoped into the dock's roots at four WCAG tags, passes in the light and the dark scheme with the dock collapsed or
open on each of its eleven tabs and with the pick's popover open); the Inspector's five sub-views are scanned one by one in
`examples/plain-page/e2e/journeys/inspector.spec.ts`. Specified in ADR-QD-242.

> Superseded 2026-12-15 (CCR-QD-617): "…open on each of its ten tabs …; the scan covers the ten section tabs and not the
> Inspector's five sub-views, which phase 128 scans". The scan counts eleven tabs since the Sandbox tab, and phase 128's
> inspector journey scans each sub-view.

## BEH-QD-941: The tabs are a `tablist` with roving focus and arrow keys

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-04

```
REQUIREMENT: The dock MUST render a `role="tablist"` named `Qadi devtools sections` holding eleven
             `role="tab"` controls in the model's closed `TabId` order: `Log`, `Inspector`, `Changes`, `Policies`,
             `Roles`, `Services`, `Simulator`, `Pins`, `Access`, `Sandbox`, `Guards` (BEH-QD-988 added `Changes`, third;
             ADR-QD-248 added `Access` and `Sandbox`, after `Pins`). Each tab MUST carry an `id`, `aria-selected` and
             `aria-controls` to its panel, with a roving `tabindex` (the selected tab `0`, the others `-1`).
             The panel MUST be `role="tabpanel"`, `tabindex="0"` and `aria-labelledby` the selected tab, in
             the same root, and ids MUST be minted per mount.

REQUIREMENT: ArrowRight and ArrowLeft MUST move to the next and previous tab and wrap, Home and End to the
             first and last, and a selection MUST follow focus. The Log tab MAY carry its row count after
             its label (`Log 5,000`) as `aria-hidden` text, `toLocaleString("en-US")`.

REQUIREMENT: The `Guards` tab is the tab that was named `React`. Where the tablist cannot fit, it MUST scroll
             horizontally inside its own box, one of the dock's horizontal scrollers that BEH-QD-1078's R1 names.
```

> Superseded 2026-12-15 (CCR-QD-617): "holding ten `role="tab"` controls … `Pins`, `Access`, `Guards`" and "…and be the
> only element of the dock that does at a 320 px dock width". `TAB_ORDER` holds eleven, `Sandbox` between `Access` and
> `Guards`, and the Inspector's sub-tablist, the matrix and the trace sequence scroll sideways in their own boxes too.

Pinned by `packages/devtools-ui/test/state/Tabs.test.ts` (the order, the labels, the wrap and the end keys over the closed
`TabId`), `packages/devtools-ui/test/dock/Shell.test.ts` ("the tablist": roles, names, roving `tabindex`, selection
following focus, the panel's labelling) and `examples/plain-page/e2e/keyboard.spec.ts` ("the tablist and the grid answer
their keys"). The 320 px rule is measured in `examples/plain-page/e2e/isolation.spec.ts` ("on each of the eleven tabs, with a 300-character resource id in the log").
Specified in ADR-QD-242.

## BEH-QD-942: The log is a virtualized `grid` with one tab stop, keyed by entry

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-04

```
REQUIREMENT: The Log tab MUST render a `role="grid"` named `Decisions` whose `aria-rowcount` is the header row
             plus the filtered row count (never the rendered count) and whose header row is `aria-rowindex`
             1, the first data row 2. Rows MUST be 28 px and fixed, so the window is arithmetic over a
             scroll offset and never a measurement: the rows rendered are
             `[floor(scrollTop / 28) - 8, + visible + 8)`, and the focused row is always rendered. A
             5,000-row log MUST hold a bounded number of row elements (never more than 100; 20 rows under a
             320 px scroller in the test, 25 at most in the spike's runs), and expansion MUST live in the
             Inspector and never inline.

REQUIREMENT: Focus MUST be a row's entry key and never its index, with one tab stop (the focused row
             `tabindex="0"`, the others `-1`). ArrowUp and ArrowDown move one row, PageUp and PageDown one
             window (visible rows minus one), Home and End the first and last row of the window's list and
             Ctrl+Home and Ctrl+End the first and last of the whole filtered list. Enter and Space MUST
             select the row, switch to the Inspector and move focus to its tabpanel. The key `p` on a
             focused row MUST move focus and selection to that row's pair partner exactly as Enter does for
             a row, and do nothing for a row with no partner or whose partner is evicted or hidden by the
             filter; a family of three is walked round so every member is reachable. A key with Alt or Meta
             down MUST be left alone, and typing in the filter input MUST never move grid focus.

REQUIREMENT: If the focused entry is evicted, the roving `tabindex` MUST move to its nearest surviving
             neighbour by timeline order, decided by a pure rule.
```

A paired row's pair cell carries `title` and the row's first cell a visually hidden span reading
`Press p to move to the other row of this pair.`: the sentence (51 characters, once per paired row) is in the row's
accessible text, and whether it is too chatty for a screen reader has not been decided. The pair cue is `⇅ continues`,
`⇅ differs` (600 weight, on a warn tint) or `⇅ continued` for the origin of a pair that agrees, and nothing for a record
alone. The cells are the old dock's: subject, action, the resource's id (or its keys joined with `, ` when it has none),
the duration only a decided record has (blank for a failed one, `withheld` for a withheld one), ` (erased)` after the
resource when the record's own `erased` says something was taken out, the verdict word `NO DECISION` for an obligation
outcome whose decision never arrived, and an evaluation id that ends in an end ellipsis (CSS has no middle one). A cell
is one line with an ellipsis and its full text sits in the cell's text node. The columns (`LOG_COLUMNS` in
`packages/devtools-ui/src/styles/Stylesheet.ts`) are `env` 64 px, `subject` `minmax(0, 1.2fr)`, `action` `minmax(0, 1fr)`,
`resource` `minmax(0, 1.4fr)`, `verdict` 88 px, `ms` 56 px, `pair` 88 px, `evaluation` `minmax(0, 1fr)` and `policy`
`minmax(calc(var(--qd-font-size-label) * 4.1), 0.6fr)` (one floor on every row, sized to the `POLICY` header word), then a `cause` column `minmax(0, 1fr)` while the dock has a join (BEH-QD-1074); at a container
width under 720 px the `policy` and `cause` columns are hidden, under 560 px the `ms` and `evaluation` columns too and under
400 px the `pair` column, in CSS only (`@container`) and never as a second render, and a hidden `differs` or `continues`
is still stated by the visually hidden span.

> Superseded 2026-12-15 (CCR-QD-617): "The columns are `env` 64 px, … `verdict` 72 px, `ms` 56 px, `pair` 88 px and
> `evaluation` 96 px; at a container width under 560 px the `ms` and `evaluation` columns are hidden and under 400 px the
> `pair` column too". The Log gained the `policy` and `cause` columns, and the verdict and evaluation tracks were widened
> (owner-approved item 7, L-121).

> Superseded 2026-12-16 (owner-approved item 11, phase 128): "`policy` `minmax(auto, 0.6fr)`", whose `auto` floor only the
> header raised, so the header's columns slid left of their body columns at 720 px. The floor is now a length every row shares.

A verdict is three visibly distinct tags: ALLOW a tint, DENY solid, ERROR
outlined, from one map (`src/state/VerdictTreatment.ts`, BEH-QD-429) so a Deny and an Error never share a channel
([INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)).

The Log toolbar holds the filter input (`Filter decisions`), the environment and verdict segments (`All` and `Any`, the
verdicts `Allow`, `Deny`, `Error` and `Unknown`), the `Pause` toggle (one name, `dockText.log.pause`, with `aria-pressed` alone saying whether the Log is paused), `Clear view` (the dock's view only, never
a sink's log), the `Mark as point A` and `Compare with A` buttons with one shared muted reason beside them while either cannot
act, and under the log a muted counts line, `N decisions · N denied · N errors` with `· N unattached` only when an outcome has
no decision, read from the whole timeline and not the filtered rows. The toolbar fits one line at a 320 px dock. When records exist and the filter hides them all,
the grid is replaced by `No decision matches this filter.` and a `Clear filters` button, which puts focus on the filter it
emptied as its card leaves, so focus never falls to the document (CCR-QD-612). While a source that answered has delivered no
record the Log says `Waiting for the first decision.` (`dockText.logWaiting`) above its empty grid, and once the viewer has used
`Clear view` it says `View cleared. Waiting for the next decision.` (`dockText.views.log.waitingCleared`), because the next
decision is then not the first; `logWaiting` in `state/LogRow.ts` decides which, and the renderer only draws it (CCR-QD-629).

> Superseded 2026-12-16 (CCR-QD-629, owner-approved item 13, phase 128): "the `Live` and `Paused` toggle". The toggle's accessible
> name was `Live` while the Log followed and `Paused` while it did not, so the name changed with the state it reports; it is now
> the constant `Pause`, and `aria-pressed` says the state, as every other pressed toggle of the dock does.

Pinned by `packages/devtools-ui/test/state/Grid.test.ts` and `packages/devtools-ui/test/state/Grid.property.test.ts` (the
window, every key, the ARIA numbers, the surviving neighbour, the partner key, Space, a bounded window as a property),
`packages/devtools-ui/test/state/GridSession.test.ts` (eviction, keys through the session), `packages/devtools-ui/test/state/LogRow.test.ts`
(the cells, the hint, the counts line), `packages/devtools-ui/test/dock/Log.test.ts` (20 of 5,000 rows rendered under a
320 px scroller, the window, the keys through the DOM, the filtered-empty card), `packages/devtools-ui/test/ported/DecisionLog.test.ts`
(the old dock's row, filter and selection cases, each mapped to its island title) and `examples/plain-page/e2e/keyboard.spec.ts`.
The end ellipsis on an evaluation id and the focus kept after an eviction in a real browser are unchecked handoffs.
Specified in ADR-QD-242.

## BEH-QD-943: The grid follows the tail or is anchored, and the two are independent of the store's pause

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-04

```
REQUIREMENT: The grid MUST be Following (its window at the newest row, new rows scrolling in, no control) or
             Anchored (the user focused a row or scrolled away, and the anchored row holds its offset while
             rows arrive). While Anchored with newer rows, a `Jump to latest · {n} new` button MUST appear
             over the grid at its bottom-right inset 16 px, outside the scroller, and nowhere else.

REQUIREMENT: The grid MUST return to Following on End, Ctrl+End, the jump button, or scrolling to the bottom.
             Anchoring MUST be independent of the store's pause (ADR-QD-191): pause stops accepting records,
             anchoring stops the view moving, and they are two separate controls. Newest rows go at the
             bottom.
```

Pinned by `packages/devtools-ui/test/state/Grid.test.ts` ("followAfter: following and anchored"),
`packages/devtools-ui/test/state/GridSession.test.ts` ("following and anchored") and `packages/devtools-ui/test/dock/Log.test.ts`
(the follow offset, a held offset under arrival, the jump control and its count). Specified in ADR-QD-242.

## BEH-QD-944: One polite live region summarises arrivals at most once in three seconds

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-04

```
REQUIREMENT: The dock root MUST hold one `role="status"`, `aria-live="polite"`, `aria-atomic="true"` region,
             visually hidden, present and empty from the first render, whose text changes at most once per
             3 s however fast records arrive, by `Clock` and `Schedule.spaced` so the throttle is exact under
             `TestClock`. It MUST say nothing while no record arrived, and a single record MUST never
             produce an announcement of its own.

REQUIREMENT: The text MUST be `{n} new: {a} allowed, {d} denied, {f} failed`, with a zero part omitted and the
             singular honoured (`1 new: 1 denied`), followed after a drop by `; {m} dropped` in the drop
             total's short form (`at least 12` when a gap is unknown). It MUST be replaced and never
             appended, and it MUST carry only counts: never a subject id, a resource, a path or a cause.
```

`Reconnecting` and `Connecting` are not announced; only terminal events are (BEH-QD-958).

An action's result (a copy, a mark, a run's end) is said at once, outside the throttle. One equal to the region's last text is
said again after a 250 ms beat with the region empty, and a record summary due in that beat waits for the next tick, so it
follows the action's sentence and never takes its place. A Simulator `Run` or `What if` says its verdict once when it lands,
owed by the press and said whichever tab is open then, in `dockText.simulator`'s words (`Simulation finished: DENY.`, `What
if finished: ALLOW.`, or that nothing was run when the chosen source cannot be used); a run that died with a defect adds
nothing to its card's alert (CCR-QD-612). Pinned too by `packages/devtools-ui/test/dock/Simulator.test.ts`.

Pinned by `packages/devtools-ui/test/state/Announcer.test.ts` ("summarise", "the polite region", "over the real dock
model", "no region carries what it must not"), `packages/devtools-ui/test/dock/Shell.test.ts` ("the live regions": both
regions exist, empty, from the first render) and `packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts`.
Specified in ADR-QD-242.

## BEH-QD-945: Focus is read across the shadow boundary, and moves by a closed table

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-02

```
REQUIREMENT: Focus logic MUST read the dock root's `activeElement` and never `document.activeElement`, which is
             the host. Focus MUST land: on the selected tab when the dock opens (pill pressed or toggle key);
             on the pill when it collapses; on the Inspector tabpanel after Enter or Space on a grid row and
             after `Open in inspector`; on the tabpanel after `Restart timeline` or `Restart diagnostics`, drawn with the focus ring, because
             the button that had focus left the DOM; on the `Lens` toggle after Escape in the lens or the
             popover (the pill where the dock is collapsed); and on nothing the dock owns after unmount
             (`body` receives it if the dock held focus). The first render MUST move nothing.

REQUIREMENT: The dock MUST be non-modal and trap no focus: DOM order is toolbar, status strip, panel, separator,
             Escape is the only key it handles globally and only while the lens or a popover is open, and
             the toggle chord works from the host and from inside the dock.
```

**One focus ring.** `outline: 2px solid var(--qd-accent)` with a 2 px offset (`-2px` inside a scroller or a grid row, so
nothing clips) on every `:focus-visible` element in both roots, from one token. A programmatic focus asks for it with
`focus({ focusVisible: true })` and also sets `data-programmatic-focus` until the element loses focus, which the stylesheet draws too,
so the ring shows where the option is unsupported and stays on a node a pointer press moved focus to. The ring reads at least 5.14:1 against every surface it sits on.

Pinned by `packages/devtools-ui/test/dock/Shell.test.ts` ("focus across the shadow boundary", the collapse and open
focus), `packages/devtools-ui/test/dock/StoppedBox.test.ts` and `packages/devtools-ui/test/dock/StopCard.test.ts` (Restart's
focus and ring), `packages/devtools-ui/test/dock/Popover.test.ts` (Escape and Close return focus), and
`examples/plain-page/e2e/keyboard.spec.ts` (the ring computed solid, 2 px and equal to the accent on the pill, the
selected tab, every tab stop up to the first row and the Lens toggle after Escape). Specified in ADR-QD-242.

## BEH-QD-946: The dock model states what its source is doing

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-06

```ts
// packages/devtools/src/model/Connection.ts, public from "@qadi/devtools"
export type ConnectionView = Data.TaggedEnum<{
  NoSource: {};
  InProcess: {};
  Stream: { readonly state: SourceState };
}>;
// on DockModel
readonly connection: ReadableStore<ConnectionView>;
```

```
REQUIREMENT: `DockModel.connection` MUST publish the source's state as one closed `ConnectionView`: `NoSource`
             when no source is configured, `InProcess` for a source with no connection to state (a record log
             read in this process), and `Stream` carrying the HTTP source's state. Several connections MUST
             read as their most severe one (`Refused`, then `Disconnected`, `Connecting`, `Connected`), so a
             refused member is never hidden by a connected one. The store has a fixed `ModelBounds` row, a
             `reset`, and a merged fold, and it is one of the model's stores
             ([BEH-QD-700](./28-devtools-screens.md#beh-qd-700-the-dock-models-stores-are-listed-once)).
```

The island reads it for the status strip's source item (BEH-QD-948) and, through the explanation (BEH-QD-947), for the
log's empty state; it never reads a source itself.

Pinned by `packages/devtools/test/model/Connection.test.ts` (each state, the severity merge, the reset),
`packages/devtools/test/model/ModelBounds.test.ts` (the `connection` row) and `packages/devtools/test/model/DockModel.test.ts`
(the model's stores are exactly the list). Specified in ADR-QD-242 and ADR-QD-241.

## BEH-QD-947: A dock with nothing to show explains why, in one ranked sentence with its fix

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-06

```ts
// packages/devtools/src/model/Explanation.ts, public from "@qadi/devtools"
export type DockExplanation = Data.TaggedEnum<{
  NoSource: {};
  Refused: { readonly status: number };
  Stopped: { readonly feed: StoppedFeed; readonly reason: string };
  Reconnecting: { readonly cause: DisconnectCause; readonly kept: number };
  Connecting: {};
  SinkAbsent: { readonly environment: string; readonly guards: number };
  ForeignLog: { readonly environment: string; readonly calls: number };
  Silent: { readonly since: number };
  Showing: {};
}>;
// on DockModel
readonly explanation: ReadableStore<DockExplanation>;
```

```
REQUIREMENT: `DockModel.explanation` MUST be one case of the nine above, chosen in this precedence, highest
             first: `NoSource`, `Refused`, `Stopped`, `Reconnecting`, `Connecting`, `SinkAbsent`, `ForeignLog`,
             `Silent`, `Showing`. When a higher case is true no lower case is shown. Its title, body, fix and
             alert sentence MUST be written by the model (`explanationText`, `explanationFix`,
             `explanationAlert`, public) and the island MUST render them and write no explanation of its
             own. A `Stopped` carries the stop's reason for the island's collapsed block, and no word reads it.

REQUIREMENT: `Silent` MUST be chosen when the source is connected, a wiring report says the sink is present
             and nothing has arrived in 30 s, read on the injected `Clock` and exact under `TestClock`; the
             first 30 s of a connected, empty, wired dock read `Showing`. `ForeignLog` MUST join the port
             calls that ran in the other process against the spans this log delivered, by parent span, and
             count only the calls newer than a baseline: the newest call `at` the other process's reading
             held the first time it was handed over in the current wait (no baseline, or none yet, counts
             nothing; a reading with no calls then counts every later call). The comparison MUST be between
             that process's own timestamps and MUST NOT read this page's clock, so a server clock hours
             ahead of or behind the page classifies the same. A clear of the log, or a reconnect, ends the
             wait and starts a new one from the clear with a new baseline. `SinkAbsent` MUST read the in-process report
             for a record log and the supplied reading for a stream.

REQUIREMENT: A `Refused` MUST never imply a retry and `Silent` MUST name both causes. Plurals MUST be
             honoured (`1 port call ran there`, `keeps the 1 record`).
```

The island draws the current case as one card, a `region` labelled by its title (a 14 px title, a body paragraph and a
muted `Fix:` line, in a dashed box, 24 px padding, 70ch at most), in place of the grid, not live, never more than one at
a time. With records present, a `Refused` or `Stopped` case condenses to a one-line notice above the grid (the title
only, a `region`) and the rows stay. `Reconnecting` and `Connecting` are words, never a spinner, and are not announced.
The cases and their words are the model's, pinned there, and the `{cause}` of a `Reconnecting` is one of
`the server answered {status}`, `the request failed before the server answered` and `the server closed the stream`.
Neither the wiring report nor a diagnostics reading carries an environment name, so a record log's reading is named
`browser` and a supplied reading `server` (`IN_PROCESS_ENVIRONMENT`, `ELSEWHERE_ENVIRONMENT`), and a later diagnostics
client supplies the real name without any public change.

Pinned by `packages/devtools/test/model/Explanation.test.ts` (each case in the precedence, all 28 precedence pairs, the
30 s window under `TestClock`, the foreign-log join) and `packages/devtools/test/model/Explanation.words.test.ts` (one test per case
for its words and fix, the plural, disclosure and alert cases, and that no path or message of a reason reaches a word),
`packages/devtools-ui/test/dock/Log.test.ts` (the card in place of the grid, the one-line notice above present rows) and
`packages/devtools-ui/test/ported/Dock.test.ts`. The explanation model's mutation score is 99.16%. Specified in ADR-QD-242.

## BEH-QD-948: The status strip is one plain line of words with a tone

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-06

```
REQUIREMENT: The strip MUST be one ordered list of items, each a dot and its words: the source, the upstreams
             (with two or more), the sink, port calls, guards, what the latest record erased, and drops, then the pins
             tally while a pin is asserted; an active sandbox, an armed port fault and a paused page (with its
             fallback count) each lead the list in that order (`stripItems`,
             `packages/devtools-ui/src/state/StatusStrip.ts`). The sink and port calls items
             MUST be left out when no wiring report and no port-call sample were handed, so a dock given
             neither shows four items. The words MUST state an unhealthy
             state (`sink absent`, never a red dot alone), the dot MUST be `aria-hidden`, and the drops item
             MUST be `describeDrops`' text unchanged (BEH-QD-928), muted for exactly nothing lost and a
             warning otherwise. Every word MUST be a fixed string or a number the model counted: no subject,
             resource, path or cause text from an input reaches an item. The strip MUST NOT be a live region,
             and its items wrap at a 320 px width and keep their words.
```

The items are the source (`no source`, `in-process`, `stream · connecting`, `stream · connected`,
`stream · refused 403`, `stream · reconnecting`, `stream · stopped`), the sink (`sink present` or `sink absent`, and no
item when the wiring says nothing of it, never a placeholder reading `sink unknown`), port calls (`port calls collected`
or `not collected`, and no item when nothing was handed), guards (`guards 4` or `no guard registry`), `erases: …` or `no redaction stated`, and the drops. This
supersedes the four-item table in the phase's UI contract. When no gate registry was handed, the lens toggle's
`aria-describedby` points at the reason item in the strip.

> Superseded 2026-12-15 (CCR-QD-617): "The strip MUST be one ordered list of up to six items … the source, the sink, port
> calls, guards, what the latest record erased, and drops." Phases 124 to 127 added the leading page-pause, faults and
> sandbox items, the upstreams item and the trailing pins item.

Pinned by `packages/devtools-ui/test/state/StatusStrip.test.ts` (each item's words and tone) and
`packages/devtools-ui/test/dock/Shell.test.ts` ("the status strip"). Specified in ADR-QD-242.

## BEH-QD-949: The lens is a toolbar toggle that works from every tab

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-07 ·
> **Decision:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md)

```
REQUIREMENT: The toolbar MUST carry a `Lens` toggle, named `Lens`, with `aria-pressed`, working from every tab
             and not offered while the dock is collapsed. When no gate registry was handed it MUST be
             `aria-disabled` with a description stating why, never a disabled control with no reason, and a
             press MUST be ignored. Run, what-if, highlight and unavailable-source controls MUST use
             `aria-disabled` and ignore the press, so focus stays on them.

REQUIREMENT: Escape MUST close an open popover first and keep the pick, and a second Escape MUST do nothing
             further; leaving the lens removes the overlay and returns focus to the toggle (the pill where
             the dock is collapsed). A pick's popover and a highlight MUST outlive a tab switch, a pick MUST
             keep its guard's box until the popover closes, entering picking again MUST take two presses,
             and a switch to the log while picking MUST keep picking.
```

These five lens behaviours (a popover and a highlight outliving a tab switch, a box kept until the popover closes,
Escape closing the popover first, two presses to pick again, a switch to the log keeping the pick) were approved by the
owner on 2026-12-06; they replace [BEH-QD-738](./28-devtools-screens.md#beh-qd-738-leaving-the-react-panel-ends-picking-and-clears-the-highlight-and-the-pick-is-kept)'s
rule that leaving the panel ends picking, because the lens is no longer a part of one panel. After a pick the session is
idle, so the toggle reads `aria-pressed="false"` while the popover is open. The lens session stays the model's
(`model.lens`, BEH-QD-736): the island drives it.

Pinned by `packages/devtools-ui/test/ported/Lens.dock.characterisation.test.ts` (the five rewritten titles),
`packages/devtools-ui/test/ported/Lens.questions.characterisation.test.ts`, `packages/devtools-ui/test/ported/Lens.dock.test.ts`,
`packages/devtools-ui/test/lens/Driver.test.ts` (three exits and unmount leave no host, fiber or listener; a click on a second
guard re-anchors) and `examples/plain-page/e2e/keyboard.spec.ts` ("Escape leaves the lens and returns focus to the Lens
toggle, ringed"). Specified in ADR-QD-242.

## BEH-QD-950: The lens overlay paints outside the dock's root, outlines by verdict, and hit-tests through open shadow roots

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-07 ·
> **Invariant:** [INV-QD-476](../invariants.md#inv-qd-476-the-islands-shadow-roots-are-open-and-every-aria-reference-stays-inside-one-root)

```
REQUIREMENT: The lens overlay MUST be a second host on `body`, outside the dock's root, with its own open
             shadow root holding the island's stylesheet and the dock's `data-theme`, created when something
             is drawn over the page (picking, a row naming guards to outline, a popover open) and removed
             when that ends or the scope closes with its listeners. Where the platform has the Popover API
             the overlay's host MUST be shown with `popover="manual"` and `showPopover()`, otherwise its
             container MUST take `position: fixed` and the maximum `z-index`. Everything in it MUST take no
             pointer except the popover container, and every box MUST be `aria-hidden` scenery: the lens
             never adds a node to the host's accessibility tree.

REQUIREMENT: Each located guard MUST get one box, 2 px, 2 px outset, with a 1 px halo ring in the surface colour,
             and the line style MUST carry the verdict so it survives forced colours: Allowed solid
             `--qd-allow`, Denied dashed `--qd-deny`, Pending or Rechecking dotted `--qd-warn`, Failed double
             3 px `--qd-warn`. The hovered and the picked box are 1 px thicker. A guard that rendered nothing
             MUST get a zero-area caret box 2 px by 16 px in the same line colour. A label chip (`Allowed`,
             `Denied`, `Checking`, `Failed`, 11 px, 600) sits above the hovered box, below when it would leave
             the viewport. While the lens is on, a one-line legend chip at the top centre reads
             `Lens on. Hover a guard to outline it, click to pick. Esc exits.` and states the four line styles.
             While the chip there would cover an outlined box, it MUST move down to the page's bottom edge, a
             spacing step above a dock that lies across the bottom, if it covers no outlined box there, and
             otherwise stay at the top centre (CCR-QD-616).

REQUIREMENT: A box's rectangle MUST be measured with a `Range` over the guard's contents, so a `display:
             contents` marker has a box, and tracked through four custom properties. Hit-testing MUST start from
             `document.elementsFromPoint`, descend into each open `shadowRoot`, skip the dock's own root and the
             overlay's, and match instances by element identity, never by selector; a guard in a closed shadow
             root MUST be listed and not entered. A keyboard click MUST resolve by `composedPath()[0]`.

REQUIREMENT: A guard that cannot be outlined MUST be listed, never missing: the lens and the Guards tab say
             `not locatable: headless, it has no node of its own` for a guard with no element, and
             `not locatable: inside a closed shadow root` for one the hit-test cannot reach.
```

Pinned by `packages/devtools-ui/test/lens/Geometry.test.ts` (a `Range` over contents, the zero-area caret, a click
placed by its composed path), `packages/devtools-ui/test/lens/ShadowHitTest.test.ts` (descent through open roots, a closed root
reported), `packages/devtools-ui/test/lens/Overlay.test.ts` (the host, the popover top layer and its fallback, a box's classes,
each verdict's line style and colour, the chips, only the popover taking a pointer, forced colours),
`packages/devtools-ui/test/lens/Driver.test.ts` and `packages/devtools-ui/test/lens/Lifecycle.test.ts` (nothing left after the
three exits and unmount), and `examples/plain-page/e2e/keyboard.spec.ts` ("it outlines the marker, takes no pointer, and a
pick's popover takes one"; the halo ring is a computed `box-shadow`). The top layer over a host `z-index`, the chip's flip
near the top, forced colours and the outlines over varied host backgrounds are unchecked in a browser. Specified in
ADR-QD-242.

## BEH-QD-951: A pick opens a non-modal popover that states the verdict, the top of its explanation and its decision

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-07

```
REQUIREMENT: A click on a located guard, or Enter or Space on a focused one, MUST open one popover in the
             overlay's root: a `role="dialog"` named `Guard: {kind}`, `tabindex="-1"`, 280 px wide at most
             and `100vw - 16px`, drawn by a React root of its own created on the overlay's popover container
             while a guard is picked and unmounted when the pick clears, the overlay closes or the scope ends
             (never through a portal). It MUST take focus when it opens, trap none (Tab past the last button
             continues in page order), and clicking another guard MUST re-anchor it and keep one open. It is
             anchored below the box with an 8 px gap, flipped above when it would overflow, and clamped to the
             viewport with 8 px margins.

REQUIREMENT: It MUST state, from `src/state/GuardsView.ts`: the verdict tag and the guard's kind and binding
             (`ALLOW · Can · react`); `State: {Allowed | Denied | Checking | Failed}`; the policy's name or
             `inline policy` and the resource id when not redacted; the top level of the explanation (up to 3
             lines, then `and {n} more in the inspector`), never a tree; and the link of BEH-QD-952. The
             primary action `Open in inspector` MUST exit the lens, open the dock if collapsed, select the
             linked decision, switch to the Inspector and move focus to its tabpanel; where the guard has no
             linkable decision it MUST be replaced by `Open in Guards`, which selects the guard's row on the
             Guards tab, so the action is never a dead end. The secondary action's visible text is `Close` and
             its accessible name `Close guard details`.

REQUIREMENT: Every string MUST reach the DOM as a text node, and no subject, resource attribute or reason text
             of an input MAY reach a line (the resource's id excepted, as the Guards tab has always shown).
```

Pinned by `packages/devtools-ui/test/dock/Popover.test.ts` (the dialog's name and focus, the lines, Escape and Close, a
second guard re-anchoring, `Open in inspector` and `Open in Guards`), `packages/devtools-ui/test/state/GuardsView.test.ts`
(each sentence and its choice) and `examples/plain-page/e2e/a11y.spec.ts` ("the lens popover, in the overlay's root, has no
violation"). Specified in ADR-QD-242.

## BEH-QD-952: A gate instance carries the id of the decision it renders, and the dock joins it to the log by that id

> **Decision:** [ADR-QD-243](../decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md) ·
> **Requirement:** DVISL-07 ·
> **Invariant:** [INV-QD-480](../invariants.md#inv-qd-480-a-gates-decision-id-is-an-identity-for-a-link-never-a-verdict-to-reuse)

```ts
// packages/core/src/GateRegistry.ts, public from "@qadi/core"
//   GateInstance gains: readonly decisionId: string | undefined
// packages/core/src/DecisionOutcome.ts, public from "@qadi/core"
export const decisionIdOf: (outcome: DecisionOutcome) => string | undefined;
// packages/devtools/src/model/GateLink.ts, public from "@qadi/devtools"
export type GateDecisionLink = Data.TaggedEnum<{
  Linked: { readonly evaluationId: string; readonly entryKey: string };
  NotInLog: { readonly evaluationId: string };
  Pending: {};
  Rechecking: {};
  Failed: {};
  Unreported: {};
}>;
```

```
REQUIREMENT: `GateInstance.decisionId` MUST be the `evaluationId` of the decision the instance currently
             renders: an `Allowed` holding an `Allow` or a `Denied` holding a `Deny`, and a settled seed's
             `evaluationId` as well (a `SeededAllow` and a `SeededDeny` carry the server's), and it MUST be
             `undefined` while `Pending` or `Rechecking` and for `Failed`. Both bindings MUST fill it from
             the one `outcomeOf` read their render already makes, through core's `decisionIdOf`, and a
             change of `decisionId` alone MUST be a registry write.

REQUIREMENT: `gateDecisionLink` MUST join an instance to the timeline by that exact `evaluationId`, the key
             pairing already uses: `Linked` when a decision entry of the timeline holds it (the first in
             timeline order wins), `NotInLog` when it does not (an id only an orphan carries included), and
             `Pending`, `Rechecking`, `Failed` or `Unreported` for an instance with no id. `gateLinkReason`
             MUST word the no-link cases (`waiting for its first decision`, `re-checking`, `failed`,
             `this gate reported no decision id`, `not in this log: evicted or not yet arrived`) and answer
             nothing for `Linked`. The line of `explanationTopOf` MUST be `Status: label (qualifier)` and
             MUST carry no reason, so nothing beyond what the Inspector shows leaves the model.
```

**The owner's amendment of 2026-12-06 (plan 05's finding).** The phase first wrote that a seed carries no evaluation id,
so no Effect UI gate would ever link or flash, because `localEvaluation` wraps its real decision as a seed. That premise
is false: `SeededAllow` and `SeededDeny` carry the server's `evaluationId`. A settled seed therefore answers its own
`evaluationId`; a hydrated seed links to the server's record when the dock's log holds it, and reads `NotInLog` until
then. The reason `seeded from the server` is dropped from every word of the popover and the Guards tab, and the
Guards tab's per-guard note reads `this gate reported no decision id` or `waiting for its first decision`.

The Guards tab states the link as a `Show decision` button, which selects the decision in the Log, anchors the grid on its
row (the row is the grid's stop and its anchor, so the grid stops following its tail, draws the row in view and the first Tab
into the grid lands on it, CCR-QD-612) and moves focus to the Log's tabpanel, and a guard with no linkable decision states the model's reason as plain text with no button. The tab
also lists the questions and the guards asking each, the groups the join cannot stand behind (not keyable, hash
collision, BEH-QD-920), the hydration block and `Invalidate all`.

Pinned by `packages/core/test/DecisionOutcome.decisionId.test.ts` (each outcome's id, including a settled seed),
`packages/core/test/GateRegistry.store.test.ts` and `packages/react/test/GateWriter.reconcile.test.ts` (the id travels with the
state, and a change of id alone is a write), `packages/effect-ui/test/GateRegistration.test.ts` (an Effect UI gate's id
from its seed), `packages/devtools/test/model/GateLink.test.ts` (each link arm, the reasons, the first-level lines),
`packages/devtools-ui/test/dock/Guards.test.ts` and `packages/devtools-ui/test/state/GuardsView.test.ts` (`Show decision` and the
reasons as plain text). Specified in ADR-QD-243.

## BEH-QD-953: A re-decided guard flashes for 600 ms, and a flash is scenery

> **Decision:** [ADR-QD-243](../decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md) ·
> **Requirement:** DVISL-07

```
REQUIREMENT: The model's `redecidedGates` MUST answer the gate ids that hold a decision id when the memory holds
             a different one for them, so a re-decision with the same verdict still flashes, which is what
             makes a component that re-asks too often stand out. A first decision MUST NOT flash, an interlude
             with no id (a re-check) MUST keep the earlier id so the id after it flashes, reading the same
             instances again MUST flash nothing, and the memory MUST hold only ids of present gates (a subset
             property).

REQUIREMENT: A flash MUST last 600 ms of the island's `Clock` and not of `animationend`, which a reduced-motion
             reader never receives; one fiber sleeps until the earliest end and a re-decision while flashing
             restarts the 600 ms. Under `prefers-reduced-motion: no-preference` the flash MUST be a ring pulse
             in the verdict colour (`box-shadow` from `0 0 0 0` to `0 0 0 8px`, ease-out); under `reduce` it
             MUST be a static highlight of the same 600 ms (the box's fill at 24% of the verdict colour and
             1 px thicker), with no movement. A flash MUST never announce.
```

Pinned by `packages/devtools/test/model/Redecided.property.test.ts` (the memory is a subset of present gates),
`packages/devtools/test/model/GateLink.test.ts` (the fold), `packages/devtools-ui/test/lens/Flash.test.ts` (the 600 ms under
`TestClock`, a restart, a removed gate), `packages/devtools-ui/test/lens/Overlay.test.ts` ("keeps the element of a gate that
stays, so a running flash is not restarted by a redraw") and `packages/devtools-ui/test/styles/Stylesheet.test.ts` ("fades
the pill and dock in 120 ms and pulses the flash for 600 ms, and reduced motion makes both static"). The animation itself, its
reduced-motion replacement and forced colours are unchecked in a browser. Specified in ADR-QD-243.

## BEH-QD-954: An Effect UI gate renders no marker, so the lens lists it as not locatable

> **Decision:** [ADR-QD-243](../decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md) (as amended
> 2026-12-06) · [ADR-QD-240](../decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md) ·
> **Requirement:** DVISL-07 (a known gap)

```
REQUIREMENT: A registered Effect UI `Can` or `Cannot` MUST hand the registry `element: undefined`, render
             exactly as it does unregistered, and add no marker. The dock MUST list it in the Guards tab and
             the lens list as `not locatable: headless, it has no node of its own`, with its highlight control
             `aria-disabled`, and pressing `Lens` MUST draw no box for it. It still links to its decision
             (BEH-QD-952) and flashes on a re-decision's id change, because its seed carries one.
```

The marker ADR-QD-243 first specified (a `display: contents` element the gate hands to the registry through an
`effect/ui` `Mount`) was not built. `Can` and `Cannot` are headless components: their view is the consumer's closure, so
the gate has no element of its own, `p.part` only decorates an element the consumer applies it to, a view and its parts get
no services and so cannot read whether the gate is registered, and the two workarounds (a wrapper, or a registered flag
through a new query entry or shared owner) break the pinned `Gates.tst.ts` types or the dehydrated output. The owner chose
`unlocatable-effect-ui` on 2026-12-06: Effect UI gates stay unlocatable and nothing about the unregistered render
changes. **DVISL-07's on-page outline of an Effect UI `Can` is therefore a recorded known gap of this phase**, and the
pin that `element` is `undefined` fails if a later change gives a gate a node, which reopens the decision.

Pinned by `packages/effect-ui/test/GateRegistration.test.ts` (a registered `Can` and `Cannot` hand the registry
`element: undefined`; a `Cannot` under the server role registers nothing and renders as with no registry; scope close for
both kinds), `packages/devtools-ui/test/state/GuardsView.test.ts`, `packages/devtools-ui/test/lens/Driver.test.ts` (a gate
with no element is listed with the reason) and `examples/effect-ui-newsroom/e2e/devtools.spec.ts` (the Guards tab lists each
`Can` as not locatable, its highlight is `aria-disabled`, and pressing `Lens` draws no box). Specified in ADR-QD-243.

## BEH-QD-955: `QadiDevtools` is a thin React wrapper over `mountDevtools`

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-08 ·
> **Invariant:** [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/devtools-ui/src/react/QadiDevtools.tsx, from "@qadi/devtools-ui/react" ("use client")
export type QadiDevtoolsProps = MountDevtoolsOptions;
export const QadiDevtools: (props: QadiDevtoolsProps) => JSX.Element;
```

```
REQUIREMENT: `QadiDevtools` MUST render one mount point (a `div` with `display: contents` set through
             `style.setProperty`), call `mountDevtools` on it in a layout effect with an empty dependency
             list, return the handle's `unmount` as that effect's cleanup, and forward each change of its options
             to `configure` in an effect keyed on the options object, which it compares by identity: a render
             that hands back the same object configures nothing, and a parent that renders again hands a new
             object, so `configure` runs on that render and compares per field itself. Its options are the
             props overlaid on the enclosing `QadiProvider`'s feed (`useProvidedDevtoolsFeed`: the registry,
             the asked questions, the invalidation, the diagnostics layer and the subject key), a prop that is
             not `undefined` winning field by field, so the wrapper reads its framework's own values and only
             forwards them ([BEH-QD-965](./37-devtools-presets.md#beh-qd-965-qadidevtools-urlapi--inside-a-qadiprovider-is-the-whole-react-setup)).
             It MUST hold no `useState` and draw nothing of
             its own: the dock lives in the open shadow root the island attaches under the mount point, so a
             host's React tree and the dock's never share a root. Two refs MUST hold the props the island
             was last handed and the latest props, so a remount (StrictMode, `Activity`) reads the props of
             now.
```

React StrictMode's mount, unmount and mount ends with one host. A React `Activity` that hides and shows the host
unmounts and mounts the island from the props of now: a stored placement, size and theme survive and the open state does
not. The package's `@qadi/devtools-ui/react` entry point is separate, so React stays out of the root's module graph when
the host renders something else. The component is a `.tsx` that imports `react` and `@qadi/react` only
(`devtools-ui-imports`, [INV-QD-478](../invariants.md#inv-qd-478-the-island-reaches-only-its-closed-import-set-and-a-renderer-decides-nothing)).

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";

// The host decides who may see the dock; the component decides nothing.
export const Dev = ({ enabled }: { readonly enabled: boolean }) =>
  enabled ? <QadiDevtools shell={{ placement: "bottom" }} /> : null;
```

Pinned by `packages/devtools-ui/test/react/QadiDevtools.test.tsx` (one host with an open root and `display: contents`, a
changed prop reaching the model, unmount removing the host and the element mounting again, StrictMode ending with one
host, a second mount refused, the provider's feed read, an explicit prop winning and a subject switch emptying the log),
`packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` (a static reading that the wrapper imports only what it is
allowed, `react` and `@qadi/react`, with a plant showing the reading flags a stray reach) and
`examples/nextjs-newsroom/e2e/island.spec.ts` (the Next.js newsroom mounts the dock with no spacer, reads the island through
the shadow root, proves the `Refused` explanation, the chord by code and a page that does not move). Specified in
ADR-QD-242.

## BEH-QD-956: `devtoolsMount` is a thin Effect UI `Mount` over `mountDevtools`

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-08 ·
> **Invariant:** [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/devtools-ui/src/effect-ui/DevtoolsMount.ts, from "@qadi/devtools-ui/effect-ui"
// One optional arg per MountDevtoolsOptions key, plus the catalog (BEH-QD-966).
export const devtoolsMount: Mount.Factory<{ readonly [K in keyof MountDevtoolsOptions]?: NonNullable<MountDevtoolsOptions[K]> } & { readonly catalog?: … }>;
```

```
REQUIREMENT: `devtoolsMount` MUST be an `effect/ui` `Mount` issued as `devtoolsMount({ url, gates, subjectKey, catalog })`
             (each arg optional) and given to an element's `onMount`. Its body MUST be `mountDevtools` acquired in
             a scope with `unmount` as the release, so the scope's closing (the element leaving) removes the host,
             and it MUST run on the client only, once the element is committed. A render that changes an arg MUST
             reach the body through `changes`, which forwards it to the island's `configure`. Each arg is declared
             with the narrowest guard for its type and compared by identity, as the framework documents for args
             that hold callbacks and registries, so a view that builds a new value each render forwards a
             configure each render, which the model compares field by field. Given `gates` and `catalog` and no
             `questions`, the wrapper reads the framework's own values and derives the asked questions from them
             ([BEH-QD-966](./37-devtools-presets.md#beh-qd-966-devtoolsmount-url-gates-subjectkey--is-the-effect-ui-setup-and-it-derives-the-asked-questions-from-the-gate-registry)).
```

The server render sees the bare host element and nothing else, so adoption sees the same markup, and a mount never runs on
the server. The wrapper imports `effect/ui`, `@qadi/core` and five `effect/*` namespace modules (`Effect`, `Option`,
`Predicate`, `Schema` and `Stream`) and no React. A host that mounts the dock under an Effect UI app should know
two things the Effect UI newsroom example recorded: its end-to-end specs wait for `POST /__decide` to go quiet, never for
`networkidle`, because the dock's decision stream stays open for as long as the page lives; and a changed `subjectKey` rebuilds
the dock over a stream opened as the new subject, where a subject switch used to need a reload.

> Superseded 2026-12-07 (CCR-QD-554): "`@qadi/effect-ui` has no helper that derives the Guards tab's `questions` from the
> registered gates, so the example derives them …, a **known gap** of the binding; and the stream opens as the session that
> loaded the page, so a subject switch needs a reload to reopen it." The derivation is the wrapper's own now, and a subject
> switch is a rebuild.

```typescript
import * as Schema from "effect/Schema";
import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";
import { Html } from "effect/ui/html";

// The view stays free of effects: the mount is a value the element carries.
export const Page = Html.component({
  name: "Page",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.div.onMount(devtoolsMount({ url: "/api" })),
});
```

Pinned by `packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts` (one host after commit, a changed arg reaching the model,
scope close removing the host, a second mount refused, the derived questions, a changed `subjectKey`),
`packages/devtools-ui/test/effect-ui/Mount.canary.test.ts` (the `effect/ui` `Mount` behaviour the wrapper relies on: the body runs
with the node connected, `changes` starts with the args of now and carries a change, the body's scope releases on scope close),
`packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` and `examples/effect-ui-newsroom/e2e/devtools.spec.ts` (the server
markup carries the bare host, the island draws inside it after the browser mounts it, a reader is refused by the probe and gets no
dock). Specified in ADR-QD-242 and ADR-QD-245.

## BEH-QD-957: A service that is not a port reads `not a port` in a labelled Services region

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-05 ·
> **See:** [BEH-QD-611](./28-devtools-screens.md#beh-qd-611-a-port-card-is-one-model-row-keyed-by-its-wired-service) (CCR-QD-547)

```
REQUIREMENT: The Services tab's activity line for `EvaluationId`, `CurrentSubject`, `DecisionCache` and
             `DecisionSink` MUST read `not a port` where it read `never called`, decided from `isPortName` and
             no list of its own; a port's own `never called` and the unsampled `no activity reading` are
             unchanged. The cards MUST sit in a region labelled `Wired services` under a `Services` heading,
             and a port whose source failed keeps its last count with the feed's stop card shown.
```

The card is `.qd-card` (raised fill, a 1 px border, a 4 px radius, 12 px padding, 8 px between cards); the log's
empty-state card carries the modifier `.qd-card--empty` so each rule declares one look. Long text wraps
(`overflow-wrap: anywhere`) on the consequence, the call rows, the reason and the uncollected note, with no horizontal
overflow at a 320 px dock width. The words come from the model's row, never from the island.

Pinned by `packages/devtools/test/model/PortCards.test.ts` (the four non-ports and the unchanged port line),
`packages/devtools-ui/test/ported/ServicesPanel.test.ts` and `packages/devtools-ui/test/ported/ServicesPanel.characterisation.test.ts`
(the panel's markup, the region and its heading), `packages/devtools-ui/test/dock/Panels.test.ts` and
`packages/devtools-ui/test/dock/PanelStyles.test.ts` (the card and wrap rules). Specified in ADR-QD-242.

## BEH-QD-958: A stop is announced once, in one sentence, and its card is not live

> **Decision:** [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) ·
> **Requirement:** DVISL-06

```
REQUIREMENT: The dock root MUST hold exactly one `role="alert"` region, present and empty from the first render,
             and the announcer MUST set it to the model's one sentence (`explanationAlert`) once per terminal
             event: a `Refused` stream (`The decision stream refused this viewer (403).`, `…asked for a sign-in
             (401).`, `…was refused ({status}).`) or a stopped feed (`Timeline stopped. The source failed with
             an unexpected error and is no longer delivering decisions.`, and the diagnostics forms, sampled
             and unsampled). A text MUST be replaced and never appended, and it MUST never carry a stack trace,
             a subject id or a resource.

REQUIREMENT: A stop card MUST carry no `role="alert"` and no `aria-live` on itself or anything inside it. It MUST
             show the whole of today's text as plain text (the lead, the kept-records sentence), a `Restart timeline`
             or `Restart diagnostics` button that starts the feed again and moves focus into the panel with the ring, and the reason in a
             `details` block closed by default, labelled `Why the timeline stopped` or `Why diagnostics
             stopped`, whose `pre` is a tab stop (`tabindex="0"`) scrolling within 96 px.

REQUIREMENT: The timeline's stop card MUST stand first in the tabpanel on the Inspector, Changes, Policies and
             Simulator tabs, and the Log draws its own; Roles, Services, Pins, Access, Sandbox and Guards MUST draw
             none (`SHELL_DRAWS_TIMELINE_STOP`, `packages/devtools-ui/src/state/StopCard.ts`). The root's one alert
             holds the sentence on every tab.
```

> Superseded 2026-12-15 (CCR-QD-617): "…a `Restart` button …" and "The timeline's stop card MUST stand first in the
> tabpanel on the Inspector, Policies and Simulator tabs, and the Log draws its own; Roles, Services and Guards MUST draw
> none." The button names its feed, and the closed row per tab now holds the Changes, Pins, Access and Sandbox tabs too
> (BEH-QD-945's `Restart` read the same way).

The sentence is today's lead plus the first sentence of the body, byte for byte, and the remainder of the body sits beside
the alert. The alert's words therefore appear twice for a sighted reader, once heard and once seen, by design. The
owner decided the four-tab placement of the card on 2026-12-06 (a notice slot first in the dock body on four screens, now
the card first in the tabpanel on four, the Changes tab since phase 124, plus the Log's own).

Pinned by `packages/devtools-ui/test/state/Announcer.test.ts` ("the alert region"), `packages/devtools-ui/test/state/StopCard.test.ts`
(`timelineStopCardAbove`, one closed row per tab, the card's words), `packages/devtools-ui/test/dock/StopCard.test.ts` and
`packages/devtools-ui/test/dock/StoppedBox.test.ts` (not live, `Restart`, the collapsed reason, the focus ring),
`packages/devtools-ui/test/dock/StopCardStyles.test.ts`, `packages/devtools-ui/test/ported/TimelineNotice.test.ts`,
`packages/devtools-ui/test/ported/StopNotices.characterisation.test.ts` and `packages/devtools-ui/test/ported/DockFrame.stops.characterisation.test.ts`.
A real screen-reader pass has not been made. Specified in ADR-QD-242.

## BEH-QD-1076: Every state the dock draws by colour has a forced-colours rule in system colours, with a cue that is not colour

> **Decision:** [ADR-QD-251](../decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) ·
> **Requirement:** DVVER-02 ·
> **Invariant:** [INV-QD-519](../invariants.md#inv-qd-519-every-state-the-dock-draws-by-colour-has-a-forced-colours-rule)

```
REQUIREMENT: A rule of `ISLAND_CSS` draws a state by colour when it is a state modifier (a `--modifier` class, an
             `[aria-*]` selector, or a `:hover` or `:focus-visible` selector) and it either sets `background`,
             `background-color` or `box-shadow`, or changes only the colour of a border or outline: it sets the
             line's colour and gives it no width or style of its own, so the colour lands on the line its base
             rule draws (from `transparent` included). A state modifier that adds a border or outline of its own,
             with a width and a style, is held by the platform: forcing changes its colour and keeps its line.

REQUIREMENT: Every state drawn by colour that the tables below do not hold by the platform or name as colour that
             is not a state MUST have a rule inside an `@media (forced-colors: active)` block of its stylesheet
             section (shell, log, panels, lens, banner), written in system colour keywords only
             (`Highlight`, `HighlightText`, `CanvasText`, `Canvas`, `ButtonText`, `GrayText`), and MUST carry
             the state by a cue that is not colour: a bar, a line style, a frame, a shape, a weight, or the
             state's own words and ARIA state.

REQUIREMENT: `forced-color-adjust: none` MUST appear only on a pure graphic (a status dot, a trace bar, the resize
             separator's line), on the DENY tag, whose inverted fill is its mark, and on an element whose system
             keyword the forced-colours journey found the platform replaced, and on a pressed button, whose label
             the platform's text backplate hid; each such element sets every colour
             property its rule touches to a system keyword. Text and controls otherwise keep the platform's
             forcing.

REQUIREMENT: Every state modifier of `ISLAND_CSS` that draws its state by colour MUST stand in exactly one of
             three closed tables: a state that gains a forced-colours rule, a state held by the platform, or
             colour that is not a state (with its reason). A state modifier drawn by colour in none of them or
             in two fails, and so does a row naming a selector the stylesheet no longer has outside its
             forced-colours blocks.
```

**Must not**: rest a state's meaning on an author colour; hide the platform scrollbar of either tablist (no
`scrollbar-width: none`, no `::-webkit-scrollbar` rule), which is the overflow cue under forced colours; draw ERROR with
DENY's treatment (INV-QD-006); or put `forced-color-adjust: none` on text or a control the tables do not name.

The three tables, as the stylesheet states them. **Table A: states that gain a forced-colours rule.**

| State (selector) | Forced-colours rule | Cue that is not colour |
|------------------|---------------------|------------------------|
| Focus ring (`:focus-visible`, `[data-programmatic-focus]`) | `outline-color: Highlight` (style, width and offset unchanged) | The 2px solid line itself |
| Selected log row (`.qd-row--selected`), open who-can row (`.qd-whocan-row--selected`), selected rail policy (`.qd-rail-item--selected`) | `border-left: 3px solid Highlight` | The bar; `aria-selected="true"`, the disclosure's `aria-expanded`, and `aria-current="true"` on the selected rail button, the others carrying none |
| Differing pair row (`.qd-row--differs`), flipped node (`.qd-node--flipped`), changed what-if row (`.qd-whatif-row--changed`) | `border-left: 3px dashed CanvasText` | The dashed bar; the `⇅ differs` and `flipped` words |
| Continuation row (`.qd-row--continues`) | `border-left: 3px dotted CanvasText` | The dotted bar; the `⇅` glyph |
| A selected row that also differs or continues | The selected row's solid `Highlight` bar, last in the log's block, wins by source order | As the selected row |
| Pressed toggle or segment (`.qd-button[aria-pressed="true"]`, `.qd-button.qd-button--on`) | `forced-color-adjust: none; background: Highlight; color: HighlightText; border-color: Highlight` (forced, the platform painted a `Canvas` backplate behind the `HighlightText` label and hid it, so the fill opts out; the forced-colours journey reads the label's pixels) | Weight 600; `aria-pressed="true"` |
| Tabs of both tablists (`.qd-tab`, `.qd-tab[aria-selected="true"]`) | Every tab `border-bottom-color: Canvas`; the selected tab `border-bottom-color: Highlight` | The underline's presence; weight 600; `aria-selected="true"` |
| Verdict tag ALLOW (`.qd-verdict--allow`) | `border: 1px solid CanvasText` | The word `ALLOW`; a solid frame |
| Verdict tag DENY (`.qd-verdict--deny`) | `forced-color-adjust: none; background: CanvasText; color: Canvas; border-color: CanvasText` | The word `DENY`; the inverted fill, still the strongest mark; weight 600 |
| Verdict tag ERROR (`.qd-verdict--error`) | `border: 1px dashed CanvasText` | The word `ERROR`; a dashed frame, never DENY's treatment (INV-QD-006) |
| Verdict tag NO DECISION (`.qd-verdict--none`) | `border: 1px dotted GrayText` | The words `NO DECISION`; a dotted frame |
| Status dot Healthy (`.qd-strip-dot--healthy`) | `forced-color-adjust: none; background: CanvasText; border-color: CanvasText` | A filled circle; the item's words |
| Status dot Warn (`.qd-strip-dot--warn`) | `forced-color-adjust: none; background: Canvas; border: 2px solid CanvasText` | A ring; the item's words |
| Status dot Absent (`.qd-strip-dot--absent`) | `forced-color-adjust: none; background: CanvasText; border-color: CanvasText; border-radius: 0` | A filled square; the item's words |
| Status dot Not handed and Muted (`.qd-strip-dot--not-handed`, `.qd-strip-dot--muted`) | `forced-color-adjust: none; background: Canvas; border-color: GrayText` | A thin grey ring; the item's words |
| Resize separator (`.qd-separator`; `:hover`, `:focus-visible` and `.qd-separator--dragging`) | `forced-color-adjust: none; background-color: CanvasText`; while active `background-color: Highlight` | The 4px line; the focus ring when focused; `role="separator"` with its value |
| Trace bar evaluate (`.qd-trace-bar--evaluate`) | `forced-color-adjust: none; background: GrayText` | The row's `outcome` words |
| Trace bar answered (`.qd-trace-bar--answered`) | `forced-color-adjust: none; background: CanvasText` | A solid bar; the `outcome` words |
| Trace bar failed (`.qd-trace-bar--failed`) | `forced-color-adjust: none; border: 1px solid CanvasText; background: repeating-linear-gradient(135deg, CanvasText 0 1px, Canvas 1px var(--qd-space-xs))` | A hatched bar; the `outcome` words |
| Trace bar interrupted (`.qd-trace-bar--interrupted`) | `forced-color-adjust: none; background: Canvas; border: 1px solid CanvasText` | An empty frame; the `outcome` words |
| Trace bar in flight (`.qd-trace-bar--in-flight`) | `forced-color-adjust: none; background: Canvas; border: 1px dashed CanvasText` | A dashed empty frame; the `outcome` words |
| Sequence arrow failed (`.qd-trace-arrow--failed`) | `border-top: 2px dotted CanvasText` | A dotted, heavier line; the message's words |
| Lens flash (`.qd-lens-box--flash`) | `outline-offset: 4px` | The ring stands off the element while it flashes |

**Table B: states held by the platform**, a line of their own surviving forcing, or a forced-colours rule that predates
Table A.

| State (selector) | Why no new rule |
|------------------|-----------------|
| `.qd-pin--fail` | Adds `border-left: 3px solid`; the `FAIL` tag carries the words |
| `.qd-insp-panel--error`, `.qd-notice`, `.qd-stop`, `.qd-stop-restart` | Each draws its own 1px border; the title and words carry the state |
| `.qd-guard--picked` | Adds `border-left: 2px solid`; forcing keeps the line |
| `.qd-trace-arrow--answered`, `.qd-trace-arrow--inFlight` | A dashed line and no line differ by style, not colour |
| `.qd-button[aria-disabled="true"]` | Opacity, which forcing keeps; `aria-disabled` carries it |
| `.qd-node--unreached` | `--qd-muted` ink, which forcing turns to `CanvasText`; its dotted mark and `never resolved` words carry it |
| `.qd-lens-box--allowed`, `--denied`, `--checking`, `--failed`, `--hovered`, `--picked`, `--empty` | The lens's own forced-colours rule: solid `Highlight`, dashed, dotted and double `CanvasText`; hover and pick by width; the empty caret keeps its outline |
| `.qd-matrix-cell--selected` | Its own forced-colours rule: `border-left: 3px solid Highlight` |
| `.qd-cov--reached`, `.qd-cov--reached > .qd-cov-swatch`, `.qd-cov--unreached > .qd-cov-swatch` | The swatches' own forced-colours rule: solid and dashed `CanvasText` frames; the summary's words |
| `:host(.qd-banner-host)` | Its own forced-colours rule: `Canvas`, `CanvasText`, a 3px solid frame; the region's words |

**Table C: colour that is not a state.**

| Selector | Reason |
|----------|--------|
| `.qd-row--even` | Zebra striping is decoration; it carries nothing |
| `.qd-row--header` | Structure: the header row's `columnheader` role and its words carry it |
| `.qd-button:hover`, `:where(.qd-row--body):hover` | Feedback under the pointer, not a state the button or row holds; the row's hover has no specificity of its own and comes before the row states, so a continuing, differing or selected row keeps its fill |
| `.qd-button--primary`, `.qd-button--primary:hover`, `.qd-button--destructive` | Emphasis; the words name the action, and a forced-colours page draws each as every other button |
| `.qd-card--empty` | A card variant: its own dashed frame and title carry it |
| `.qd-tag--muted`, `.qd-ink--allow`, `--deny`, `--error`, `--none`, `.qd-pill-allow`, `.qd-pill-deny`, `.qd-pill-failed`, `.qd-pill-hint`, `.qd-pair--differs` | Text tones beside their own words; forcing turns the ink into `CanvasText` and the words stay |
| `.qd-mark`, `.qd-pill-mark` | The identity mark, not a state |
| `.qd-tablist`, `.qd-subtabs` | Their overflow cue: forcing drops gradients, and the platform's own scrollbar, never hidden, is the cue |

Which keyword survives the platform's forcing is settled by the forced-colours journey's reading of each computed style in
Chromium, not by this text; where it finds a keyword replaced, that one element takes `forced-color-adjust: none` and its
table row says so.

**Tests**:

- `packages/devtools-ui/test/styles/ForcedColours.test.ts`: the three closed tables, read against every state modifier of
  `ISLAND_CSS` that draws by colour, in both directions, with a planted modifier refused, and each Table A rule pinned
  declaration by declaration.
- `packages/devtools-ui/test/dock/PolicyRail.test.ts`: the selected rail button carries `aria-current="true"` and the
  other none, and the mark follows a new selection.
- `examples/plain-page/e2e/journeys/forced-colours.spec.ts`: under `page.emulateMedia({ forcedColors: "active" })`, the
  computed style of each state the journeys reach.

## BEH-QD-1077: An element's description is carried once: an element with `aria-describedby` carries no `title`

> **Decision:** [ADR-QD-251](../decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) ·
> **Requirement:** DVVER-02 ·
> **Invariant:** [INV-QD-476](../invariants.md#inv-qd-476-the-islands-shadow-roots-are-open-and-every-aria-reference-stays-inside-one-root),
> [INV-QD-517](../invariants.md#inv-qd-517-the-islands-roots-carry-no-axe-violation-at-the-five-wcag-tags-in-any-state-the-journeys-reach-in-either-build)

```
REQUIREMENT: An element's description MUST be carried once, by `aria-describedby` naming a span in its own root.
             An element that has `aria-describedby` MUST carry no `title`.

REQUIREMENT: A `title` MAY stay only on an element with no `aria-describedby`, and only where it carries text the
             element does not show whole (the full value of an ellipsized or shortened line).
```

**Must not**: carry the same sentence as both a description and a `title` on one element, or describe an element by
`title` alone where a description span exists for it.

| Element | Before | After |
|---------|--------|-------|
| The Log's id cell (`Cell column="id"`) | `aria-describedby` and `title`, the same sentence | `aria-describedby` only |
| The Log's cause cell (`Cell column="cause"`, development, Effect UI) | `aria-describedby` and `title`, the same sentence | `aria-describedby` only |
| The Log's erased mark (`qadi-erased-mark`) | `aria-describedby` and `title`, the same sentence | `aria-describedby` only, its span named by the mark and by its resource cell (CCR-QD-612) |
| The trace copy button (`qadi-trace-copy`, development) | `aria-describedby` and `title`, the same sentence | `aria-describedby` only |
| The Policies `Diff` segment while unavailable (`qadi-view-diff`) | `aria-describedby` (the visible reason) and `title` (the full reason) | `aria-describedby` only, naming two spans: the visible reason beside it and how to make `Diff` available (CCR-QD-629) |
| The Lens button while the page is paused (`data-focus="lens"`) | `aria-describedby` and `title`, the same sentence | `aria-describedby` only; with no description (the lens available) its `title` stays |
| The Lens button with no guard registry | `aria-describedby` (the strip's guards item) and `title` | `aria-describedby` only |
| `qd-points-reason`, `qadi-access-question`, `qadi-simplify-effect`, the who-can and simulator `why` titles, `WhatIfTable`'s direction | `title` only, the full value of an ellipsized or short line | unchanged: no description names them |
| Status strip items (`qd-strip-item`) | `title` and a visually hidden span with the same sentence, no `aria-describedby` | unchanged |

The status strip items (`qd-strip-item`) keep their `title`: it is the only carrier a pointer user has for those sentences,
and the strip is not focusable, so this rule (which reads `aria-describedby`) does not reach them. A real screen-reader pass
reads one strip item; if it speaks the sentence twice, the change to the strip is made then, as a change the owner sees.

A mouse user loses the hover tooltip on the id, cause and erased cells, the copy button, the `Diff` segment and the described
Lens. Each sentence stays visible elsewhere: the Inspector holds the id, cause and erased lines whole, the copy button's result
line explains itself, the `Diff` reason is shown beside the segment, and the strip's pause and guards items say why the Lens
is unavailable. Pre-phase tests that pinned those `title` attributes, such as the
cause cell's in `packages/devtools-ui/test/dock/CauseColumn.test.ts`, are updated to the no-title state: an owner-approved
expectation change (2026-12-14, item 1). Rejected: `title` as the only carrier, because a description from `title` is
announced inconsistently across screen readers and the hidden span already exists for every case.

A Log cell's name is drawn from its content, so the span its `aria-describedby` names (the id and cause cells') is
`aria-hidden`: a description may name a hidden span, and the sentence is then held once in the accessibility tree, as the
cell's description, and not again as part of its name. The erased mark is a word inside the resource cell, and the description
of the mark alone, a generic span, is one a screen reader may never announce, so the resource cell names the mark's sentence
as its description too, its span hidden from the cell's name as the id cell's is (CCR-QD-612). The cell names that span's id only
where the span is drawn: a record that erased only text or paths has an `erasedDetail` and no mark, so its resource cell
names no description (CCR-QD-629).

The unavailable `Diff` segment is described by two spans, read in this order through the one `aria-describedby`: the reason
drawn beside it (`dockText.diff.unavailable.visible`, `Needs a draft or a second revision.`) and a hidden span that says how to
make `Diff` available (`dockText.diff.unavailable.remedy`, `Load or simplify a draft to compare it.`), which is never drawn so
the reason stays one short line (CCR-QD-629).

> Superseded 2026-12-16 (CCR-QD-629): "`aria-describedby` only; the visible reason stays beside it", the `Diff` segment's one
> description. The reason alone told a keyboard or screen-reader user why `Diff` was unavailable and not what to do about it, so
> the remedy sentence the first design had became a second description id.

**Tests**:

- `packages/devtools-ui/test/dock/DescriptionCarrier.test.ts`: `doubleCarriers` shown to report a planted element that
  carries both, then the whole dock root read in every described state: the Log with an id description, the cause column and
  an erased resource (each cell's description span hidden from its name, the pair cell's `title` kept), the Trace sub-view
  of a traced entry (the copy button), Policies with `Diff` unavailable (the visible reason and the remedy its two descriptions), and the
  shell with the page paused and with no guard registry (the Lens): no element with both `aria-describedby` and `title`.
  The strip items and the collapse button keep their `title`, which no description names.
- `packages/devtools-ui/test/dock/CauseColumn.test.ts`: the cause cell described once, with no `title`.
- `packages/devtools-ui/test/dock/TraceChip.test.tsx`, `DiffPanel.test.ts` and `PagePause.test.ts`: the copy button, the
  unavailable `Diff` segment (by its reason and its remedy) and the paused Lens described once, with no `title`.
- `examples/plain-page/e2e/journeys/log.spec.ts`: Chromium's accessibility tree read for the oldest row's id cell and its
  resource cell (the fixture's decision 0 has its resource id erased) in both builds, each description sentence found exactly
  once in the cell's name and description together; the cause cell's read is
  the Effect UI newsroom's development journey, where a Command causes a decision.

## BEH-QD-1078: The dock reflows at 320 px and in the 280 px side dock, and both tablists show that they scroll

> **Decision:** [ADR-QD-251](../decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) ·
> **Requirement:** DVVER-02 ·
> **Invariant:** [INV-QD-518](../invariants.md#inv-qd-518-every-tab-and-every-control-the-dock-draws-is-reachable-by-keyboard-alone-with-focus-visible-and-never-lost-in-both-builds)

| Name | Viewport | Dock |
|------|----------|------|
| W-320 | 320×640 | Bottom, the default 320 px height (the 400% reflow width of a 1280 px window) |
| W-280 | 1280×800 | Right, sized to 280 px by keyboard: `Dock to the right`, then the separator's keys |
| W-LOG | 720×800, 800×800, 900×800 | Bottom, default; the Log tab only, with and without the `cause` column |

```
REQUIREMENT: R1, no sideways scroll. At W-320 and W-280, on every tab and in every state the journeys reach, the
             document's `scrollWidth` MUST equal its `clientWidth`, and no element in the dock's root MUST have a
             right edge past the dock's right edge. The only horizontal scrollers are `.qd-tablist`,
             `.qd-subtabs`, `.qd-matrix-scroll` and `.qd-trace-sequence`, each in its own box; their descendants
             are measured against their scroller, not the dock.

REQUIREMENT: R2, the focused control is wholly in view. After every journey step the focused element's border box
             MUST lie wholly inside the client box of every scrolling ancestor and of the viewport; for a focused
             tab that is the existing `scrollIntoView({ block: "nearest", inline: "nearest" })` on focus, and the
             `Policy JSON` textbox makes the same call, because Chromium reveals only a textbox's caret.

REQUIREMENT: R3, the ring is never cut. Inside a scroller, a row, a tab, a rail item, a panel, a sub-panel, the
             sequence view, the matrix grid and the banner's buttons MUST keep `outline-offset: -2px`, and for
             every focused element the ring box (its border box grown by `outline-width` plus a non-negative
             `outline-offset`) MUST lie inside every scrolling ancestor's client box.

REQUIREMENT: R4, where R3 fails, the scroller whose edge cuts a ring with a positive offset takes
             `scroll-padding: var(--qd-space-xs)`. No offset is changed to make a step pass.

REQUIREMENT: R5, both tablists show that they scroll. `.qd-tablist` and `.qd-subtabs` MUST carry a CSS-only edge
             shade on each side that has more tabs, and none on a side the list has reached: five background
             layers, a start and an end cover in `--qd-raised` attached `local`, over a start and an end shade
             from `--qd-border-strong` to `transparent`, `--qd-space-md` wide, attached `scroll`, over the base
             `--qd-raised`, declared as the `background` shorthand for the base and its longhands after it for
             the four gradients. No script, observer or class toggle draws it.

REQUIREMENT: R6, the Log's headers at 720 to 900 px. At W-LOG every Log column header's text MUST be wholly shown
             (each `columnheader` cell's `scrollWidth` at most its `clientWidth`), with nine columns and with ten.
             A header found cut is fixed in the column's track in `LOG_COLUMNS`, never by a smaller header; a
             body cell may ellipsize, and its whole value is in the Inspector.
```

**Must not**: scroll a root sideways, clip a focused control or its ring, hide a tablist's overflow without a cue, or
shrink a header or an outline offset to make a step pass.

The edge shade's solid stop is the one token already pinned at 3:1 on the tablists' fill (`--qd-border-strong` on
`--qd-raised`), and it is no wider than a tab's inline padding, so it never lies under a tab's text. The covers move with
the content and hide a shade exactly when that end is reached; a tab clipped mid-word (`Explanation` at 320 px) now always
sits under a visible shade on its side, so the clip reads as more tabs that way. In forced colours the shade is dropped and
the platform scrollbar is the cue (BEH-QD-1076).

What the narrow journey found and the island now does: the Log grid keeps a header and four rows (`.qd-grid-wrap`'s
`min-height`, the matrix box's 144 px floor), so a 320 px dock whose toolbars wrap scrolls its body to the grid instead of
drawing it 0 px tall; a filter segment wraps its buttons (`.qd-segment`) instead of passing a 280 px dock's edge; below a
400 px container a panel's padding is `--qd-space-sm`, so the matrix box holds its 144 px row header and one whole 112 px
column; `.qd-dock-body`, `.qd-inspector` and `.qd-pins` take R4's `scroll-padding`; and a chip editor (the Access form's and
the subject card's) scrolls its focused input back into its scroller's view, the nearest way, after a new chip wraps its row
and moves it, because the browser does not scroll a focused element that layout moved (R2).

What the fix wave of the phase's UI review changed (CCR-QD-611): the panel (`.qd-panel`) is the one scroller under the
toolbar and the status strip, so a focus deep in a tab never scrolls the section tabs, Lens, Theme or Close away, and its
block-end padding is the room after a tab's last control; it keeps a 144 px floor, below which a short dock scrolls its body
as before. The Inspector is a column whose sub-view panel takes what is left and scrolls in a box of its own, with a 120 px
floor (the Inspector of a 320 px dock at W-320), and the focusable blocks inside it (the sequence region, the Raw JSON block
and the `Test` export's text) are at most 96 px tall and scroll in themselves, so each is wholly in view when focused. The
panel, the Inspector's sub-view panel, `.qd-changes`, `.qd-explorer-main` and `.qd-guards, .qd-sim` take R4's
`scroll-padding`, and `.qd-changes` and `.qd-pins` take a `--qd-space-xs` padding, so a control at their edge (`Clear
points`, a pin card's first button) keeps its ring before any scroll.

At W-1280, with the default 320 px bottom dock, the Log toolbar is one control row and the grid shows at least four whole
rows.

**Tests**:

- `packages/devtools-ui/test/styles/Reflow.test.ts`: the tablists' five-layer background, no rule hiding the scrollbar, the
  Log grid's floor, the wrapping segment, the panel's padding below 400 px, every `scroll-padding` R4 added, the panel as the
  one scroller under the toolbar and strip, and the Inspector's sub-view panel and its bounded blocks.
- `packages/devtools-ui/test/dock/PolicyRail.test.ts`: the `Policy JSON` textbox asks to be scrolled into view, the nearest
  way, when it takes focus.
- `packages/devtools-ui/test/styles/Stylesheet.test.ts`: the `-2px` offsets.
- `packages/devtools-ui/test/dock/ChipInView.test.ts`: a chip editor's focused input asks to be scrolled into view after
  Enter adds a chip, and an unfocused one never does.
- `examples/plain-page/e2e/journeys/narrow.spec.ts`: in both builds, R1 to R3 at W-320 and W-280 (reached by keyboard) across
  every section tab, the Log's grid, the Inspector's sub-tablist and `Test` toolbar, a Pins card and the Access grid; the
  sub-tablist scrolling at W-320 and four gradients in both tablists' computed `background-image`; R6 at W-LOG with nine
  columns; and the Log toolbar and grid at W-1280. The ten-column case of R6 is read where a page has a join, in the Effect
  UI newsroom's journeys.

## BEH-QD-1079: Opening the dock focuses the selected tab after the renderer's first commit

> **Decision:** [ADR-QD-251](../decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) ·
> **Requirement:** DVVER-02 ·
> **Invariant:** [INV-QD-518](../invariants.md#inv-qd-518-every-tab-and-every-control-the-dock-draws-is-reachable-by-keyboard-alone-with-focus-visible-and-never-lost-in-both-builds)

```
REQUIREMENT: When the dock opens, by any of its three opening gestures (the pill pressed, the toggle chord pressed,
             or the on-demand mount's first open after the diagnostics route's exact 200), focus MUST land on the
             selected tab (`role="tab"`, `aria-selected="true"`), wearing the ring, once the renderer has
             `committed` the render that draws that tab, whatever the backlog holds: a 5,042-row log opens
             exactly as an empty one does.

REQUIREMENT: The wait MUST be for the renderer's first commit, a signal the renderer owns inside `src/dock/` and
             hands to `mount/` through the existing render input, so `Mount.ts` and `Eager.ts` import no
             framework. No frame MUST be counted and no timer MUST wait.

REQUIREMENT: At the commit, focus MUST move only if `focusIf()` still holds: a viewer who moved to a host field
             while the on-demand mount was probing keeps that field.

REQUIREMENT: A renderer that never commits (its chunk failed to load) MUST move no focus and leave no waiting
             fiber: the wait belongs to the mount's scope and ends when that scope closes.
```

**Must not**: count frames, wait on a timer, or pull focus from a host field the viewer moved to during the probe.

This replaces the ten-frame wait `mountOpened` had (`FOCUS_FRAMES` in `packages/devtools-ui/src/mount/Eager.ts` and its
`shortcut:` comment, which asked for the count to be raised once a slow first draw was measured); a 5,000-record backlog is that
measurement, and the count goes rather than grows. The user-visible bound is the benchmark's F2 in ADR-QD-251: at most 1,000 ms
from the chord's `keydown` to the focused selected tab on a 5,042-row log, production build, unthrottled. The pre-phase pin on
the ten-frame cap (`packages/devtools-ui/test/OnDemand.subject.test.ts`, its `FOCUS_FRAMES` and `framesPass`) becomes a pin on
the first-commit behaviour, an owner-approved expectation change (2026-12-14, item 2).

**Tests**:

- `packages/devtools-ui/test/FocusOnCommit.test.ts`: the signal; focus at the first commit with an empty and a 5,042-row
  backlog; nothing moved and no fiber left when the renderer never commits.
- `packages/devtools-ui/test/OnDemand.subject.test.ts`: the on-demand open focuses the selected tab at the commit, and a host
  field focused during the probe keeps focus.
- `examples/plain-page/e2e/journeys/shell.spec.ts`: the pill, the chord and the on-demand open, on 5,042 rows, in both builds.
