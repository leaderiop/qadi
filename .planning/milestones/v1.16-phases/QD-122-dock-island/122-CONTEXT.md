# Phase 122: Dock island - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning (run `/gsd-ui-phase 122` first, as the roadmap note says; the UI-SPEC starts from
`.planning/devtools-enhancement/index.html` and is bound by the decisions below)
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`; the owner's standing rule: decide,
prefer the complete and clean option, breaking changes are fine because nothing is released, closed unions over widening,
no `Record<string, unknown>` widening, Effect-native modules from the installed `effect@4.2.0` first and named, no `node:*`
in `packages/*/src`, never release or publish). Each decision records what was rejected and why. Expectation changes are
listed under "Owner approvals needed" and are NOT approved by this file: the orchestrator asks the owner once, before
execution. No ADR, BEH, INV or CCR number is written here: the planner reserves each once with `scripts/next-id.mjs`.

<domain>
## Phase Boundary

A host on React, Effect UI or a plain page mounts the dock with `mountDevtools(element, options)` into an open shadow
root. The renderer is chosen by a spike whose criteria are committed before it runs. The dock is usable by keyboard and
screen reader, follows the colour scheme, explains every empty or error state from the `Wiring` report and the source's
state, and finishes the lens. Requirements: DVISL-01..09.

In the phase:
- The renderer spike, with criteria and a decision rule committed before any measurement, and an ADR recording the
  outcome, the package home and the `effect` peer range (DVISL-01).
- A new package for the island, `@qadi/devtools-ui`, with `mountDevtools`, the lens, the shell, a thin React wrapper and
  an Effect UI wrapper (DVISL-01, 02, 08).
- The shell: collapsed pill, resize, bottom or side placement, keyboard toggle by key code, no host spacer, light and
  dark, the earlier UI-review leftovers (DVISL-03, 05).
- `tablist`, a virtualized `grid` log with roving focus and `aria-rowcount`/`aria-rowindex`, a throttled live region
  (DVISL-04).
- The status strip and the self-explaining states: no source, connected but silent, refused, sink absent, another
  process's log (DVISL-06).
- The lens: toolbar toggle, hover outline by verdict, pick popover, "Open in inspector", gate-to-decision link, a flash
  on re-decide, overlay outside the dock's shadow root, hit-testing through open shadow roots (DVISL-07).
- A closed renderer import set enforced by a new house-style rule, and no `effect/ui` import in `@qadi/devtools`
  (DVISL-09).

Not in this phase:
- `devtoolsServer`, the client preset (`<QadiDevtools url=… />` owning feed and source), on-demand loading behind the
  diagnostics probe, production gating of the examples, the frozen surface (Phase 123)
- why-not, trace view, timeline diff, and the Effect UI time-travel pause (124); pins and the pinned-check strip, export,
  policy diff, impact replay, coverage (125); matrix, who-can, view-as and fault injection, with their strip items (126)
- the CLI's pre-bundled island asset and `qadi devtools <url>` (127)
- Playwright journeys joining `pnpm check` beyond what `pnpm example` already runs, axe on every tab, the large-feed
  benchmark, the final UI review, the website docs pass (128)

Phase 121 supplied: the public `makeDockModel` with `DockModelOptions.nextFrame`, every model member type public,
`LensSession`/`LensSnapshot`/`pickedOf`/`isPicking` reachable through `model.lens` (ADR-QD-193 amended), `drops` with
`describeDrops`, `bounds` (`ModelBounds`, a compile-enforced row per store), the gate registry contract in core
(`GateInstance`, `GatePolicy`, `gateKeyOf`, `gateWriterFor`, ADR-QD-239) and Effect UI registration through
`decisionLayer({ gates })` with `element: undefined` (ADR-QD-240). Phase 120 supplied `SourceState`
(`Connecting | Connected | Refused { status } | Disconnected { cause }`) on `sourceFromStream`, the `WiringRead` reading
(`NotHanded | Failed | Read { report }`), the diagnostics route and its client, and the Playwright host route
(`CONTRIBUTING.md` platform notes).

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-05 under the owner's standing instruction (see the Mode line).

### Area 1: The renderer spike (DVISL-01)

- **D-01 — One renderer seam, two candidates, the loser deleted.** `@qadi/devtools-ui` defines a package-private
  `IslandRenderer` interface: given the dock's open `ShadowRoot`, the built `DockModel`, the shell state (D-17) and the
  island's own sessions, it renders into the root in a `Scope` and returns nothing. Everything else (`mountDevtools`,
  the shadow root, styles, preferences, the keyboard toggle, the lens, the model's new stores, the wrappers) is written
  against the seam and does not know which renderer is behind it. The spike implements the seam twice, once with
  Effect UI (`effect/ui`, `effect/ui/html` `BrowserHost`, `effect/ui/kit` `VirtualList` and `Tabs`) and once with React
  19 (`react-dom/client` `createRoot` on a child of the shadow root, the virtual window computed by the pure function of
  D-21, no virtualization library). Both candidates render the same spike scope: the pill, the open shell docked bottom
  and right, the tablist with the seven tabs, the 5,000-row log grid, the status strip and one empty state. The losing
  candidate's code is deleted when the verdict is recorded.
  - Rejected: spiking Effect UI alone and porting to React only on failure (the fallback would then be measured on a
    different harness from the one that judged Effect UI, and the dev-versus-production diff would exist for one
    renderer only); keeping both renderers shipped behind an option (two view layers of one dock).

- **D-02 — The criteria are fixed and committed before the spike runs, in this exact form.** The spike plan's first
  commit writes them into the island ADR's "Pre-registered criteria" section and into
  `.planning/phases/QD-122-dock-island/spike/criteria.json`, before any spike code is committed; git order is the proof.
  Measurement host: the dev host (macOS), Chromium from Playwright 1.65.0 headless, Vite 8.1.5 (`vite build --lib`,
  production mode, minified), the repo's pinned versions only (no bump). Every criterion is judged on the Effect UI
  candidate; the React candidate is measured on the same harness for the record.
  - **C1, interactive at 50 and 500 records/s.** A 5,000-record backlog is accepted through the model's bulk insert,
    then live records arrive at 50 records/s for 10 s and at 500 records/s for 10 s, through `nextFrame` batching
    (121 D-16). During each run the harness performs 60 forced scroll steps of 2,000 px and 60 ArrowDown presses on the
    focused grid row. Pass at both rates, unthrottled: frame duration p95 at most 33.4 ms; keypress-to-paint of the
    newly focused row p95 at most 100 ms; no long task over 200 ms; at most 100 row elements in the shadow root at any
    sample; the focused row keeps focus across the run. A 4x CPU throttle run is recorded, not judged.
  - **C2, gzip budget against the measured floor.** The Effect UI candidate's bundle (the spike scope plus the model
    and `sourceFromStream`) is at most 140 KB gzip, which is 1.35 times the measured 104 KB floor. The React candidate
    is recorded against its 89 KB floor. Measured by a script outside `packages/*/src` (`node:zlib` is allowed there).
  - **C3, Story/Play coverage of the shell.** Every shell state of the spike scope has a Story (pill; open bottom; open
    right; resized; each of the seven tabs selected; the empty state; lens on) and Play tests drive: the toggle by key
    code from pill to open and back, ArrowLeft/ArrowRight/Home/End across the tablist, ArrowUp/ArrowDown/Home/End/
    PageUp/PageDown in the grid with focus kept by entry key, and Enter to inspect. Pass: every listed state and path
    is expressed and passes under `effect/ui/testing` with no DOM. A state that cannot be expressed fails C3.
  - **C4, keyboard and axe inside the shadow root.** In Chromium, a keyboard-only path (Tab to the pill, Enter opens,
    arrows across tabs, Tab into the grid, ArrowDown five times, Enter inspects, Escape returns) works with a visible
    focus indicator inside the open shadow root, and `@axe-core/playwright` scoped into the shadow root reports zero
    violations at the WCAG 2.1 A and AA tags. The spike checks both mount routes: `BrowserHost.mountEffect` into a
    container inside an existing shadow root (what `mountDevtools` does) and a `defineElement` element with `shadow`.
  - **C5, dev versus production on one scenario.** One fixed scenario (backlog of 5,000, a switch to a source that ends
    `Refused { status: 403 }`, the C4 keyboard path) runs against the development build and the production build
    (`#ui/dev` off). Recorded: the shadow root serialised after each step, the live-region texts and the console.
    Pass: identical DOM and texts; any difference is listed and explained, and a difference that changes behaviour
    fails. This is a Playwright run against built bundles, not the test suite, so AGENTS.md section 13a's "never run the
    suite under `NODE_ENV=production`" is untouched.
- **D-03 — The decision rule.** Effect UI is the renderer if and only if it passes C1 to C5. Otherwise the renderer is
  React in a shadow root. Both outcomes are pre-approved by the roadmap; the React island is a recorded, acceptable
  outcome and not a failure. The criteria are not retuned after a measurement and a miss is recorded as a miss (the v1.3
  and v1.12 rule, 121 D-18). If the React candidate itself misses C1, the fallback is still taken and the miss is carried
  to Phase 128's large-feed benchmark as a known gap in the ADR. The harness prints the verdict computed from
  `criteria.json` against its `results.json`; nobody reads it off a chart.
- **D-04 — Where the spike lives.** The harness and both candidates live in `packages/devtools-ui/spike/` (outside
  `src`, out of `files`, out of `tsconfig.src.json`), run by a package script. The criteria, the raw results and the
  verdict are committed to `.planning/phases/QD-122-dock-island/spike/` and summarised in the ADR's "Measured" addendum.
  At the verdict the spike directory is deleted; the harness shape is described in the ADR so Phase 128 can rebuild it
  for its benchmark. `@axe-core/playwright` is added as a dev dependency of the spike and of the plain-page example
  (D-36); it is the one new dependency research cleared. Playwright and Vite stay at their pinned versions.
- **D-05 — The ADR.** One island ADR, "The dock island: a renderer chosen by a pre-registered spike, in its own
  package", written before the spike (criteria, decision rule, package home D-07, peer range D-08, shadow-root rules) and
  completed after it ("Measured" addendum, verdict, the renderer's closed import set). It amends ADR-QD-099 (a new
  package and its entry points), ADR-QD-173 (the headless interface is the model; the island is one shell over it),
  ADR-QD-193 (the lens is driven by the island; its overlay lives outside the dock's root), ADR-QD-053 (the dock is no
  longer a React component of `@qadi/devtools`) and ADR-QD-047 (the `@qadi/devtools/react` list loses the dock). If
  Effect UI wins, a second short ADR states the `effect/ui/kit` widening and its named members (DVISL-09, D-34).

### Area 2: Package home and surface (DVISL-01, 08)

- **D-06 — The island is a separate package in either outcome, and the gate-14 probe confirms it.** The Effect UI
  wrapper (DVISL-08) imports `effect/ui` whichever renderer wins, and `effect/ui` is `@stability unstable` and
  tilde-pinned (`peerUi ~4.2.0`, as `@qadi/effect-ui` is). One package has one `peerDependencies.effect`, so a subpath of
  `@qadi/devtools` would either force every headless consumer (a React host, the CLI, a server aggregator) onto
  `~4.2.0`, or admit an `effect` minor under `^4.0.0` in which the island's imports break silently. The roadmap's
  fallback ("a subpath only if a published-install probe in gate 14 shows no breakage") is still run: gate 14 installs
  the packed packages against `effect` 4.2.x (must pass) and records what a subpath would admit; the result is written
  in the ADR. It cannot pass while any file of the package imports `effect/ui`, so the separate package stands.
  - Rejected: the subpath `@qadi/devtools/island` (research ARCHITECTURE's first choice), for the peer-range reason;
    putting the Effect UI wrapper in `@qadi/effect-ui` (a production binding would depend on a dev tool); renaming the
    model package so the island can take the `@qadi/devtools` name (it undoes Phase 121's public model at
    `@qadi/devtools` for no gain).
- **D-07 — Name and entry points: `@qadi/devtools-ui`.** Three entry points:
  - `.`: `mountDevtools`, `MountDevtoolsOptions`, `DevtoolsHandle`, `ShellOptions`, `ToggleKey`, `ThemeChoice`,
    `DockPlacement` (names of the option types at Claude's discretion, the shape decided in D-13).
  - `./react`: `QadiDevtools` and its props type (D-32).
  - `./effect-ui`: the Effect UI wrapper (D-33).
  `spec/overview.md`'s "Entry points" table gains rows for `@qadi/devtools-ui/react` (React stays out of the root's
  graph when the renderer is Effect UI) and `@qadi/devtools-ui/effect-ui` (`effect/ui` stays out of the root's graph
  when the renderer is React); its `@qadi/devtools/react` row is rewritten (the hooks only, D-11). Root named barrel,
  added to `NAMED_BARRELS` with its planted self-tests; `test/surface.test.ts` and `test/surface.tst.ts` for the new
  package (the sixth package with surface tests, AGENTS.md section 9 updated).
  - Rejected: `@qadi/devtools-island` (implementation jargon for an adopter-facing package); `@qadi/dock` (drops the
    devtools association the docs and the presets lean on).
  - **DVISL-08's wording changes in the same change.** The requirement says "`@qadi/devtools/react` keeps a thin
    `<QadiDevtools>`". With the island in its own package, `@qadi/devtools/react` cannot import `mountDevtools`
    without a dependency cycle between the two packages, so the wrapper is `@qadi/devtools-ui/react`. The requirement's
    intent (a thin React wrapper beside an Effect UI wrapper, the heavy React dock gone from hosts) holds; the planner
    rewrites DVISL-08's location in `REQUIREMENTS.md` and the roadmap's success criterion 5 text in the same commit as
    the ADR, and the traceability matrix follows.
- **D-08 — `package.json`.** `@qadi/devtools-ui`: `dependencies` `@qadi/core: workspace:^` and
  `@qadi/devtools: workspace:^`; `peerDependencies` `effect: catalog:peerUi`; `react` and `react-dom` (`>=19.2.4`) as
  peers, optional when the renderer is Effect UI (only `./react` needs them) and required when it is React (the root
  needs them); `sideEffects: false`; `exports` in `@qadi/devtools`' shape (`types`, `bun`, `import`, `default`); `files`
  `lib`, `src`, `README.md`; `engines.node >=22.12.0`. `pnpm-workspace.yaml`'s `peerUi` comment names the second package.
  `@qadi/devtools` keeps `catalog:peer`.
- **D-09 — Build, gates and records edits (AGENTS.md sections 9, 15, 16).** The package goes into `tsconfig.build.json`
  and `tsconfig.json` (both graphs, ADR-QD-033); gate 13 (`scripts/check-api-surface.mjs`) learns the package and its
  two subpaths; gate 14 (`scripts/check-package-install.mjs`) packs it, installs it with `@qadi/core` and
  `@qadi/devtools`, imports every export of all three entry points, type-checks a consumer that mounts through each
  wrapper, runs `mountDevtools` and `unmount` once under `happy-dom` in the consumer if the consumer can host a DOM
  (otherwise an import-and-type probe, stated in the script), records the peer-range probe (D-06) and refuses a packed
  declaration that names a path outside the package (check 3c). Gate 12 (`scripts/check-devtools-claims.mjs`): every
  claim of absence in `spec/devtools-spec/` that this phase makes false (the lens popover, "Open in inspector", the
  tablist, the pill) is corrected, the superseded text kept as a blockquote. `stryker.devtools-ui.mjs` joins
  `pnpm mutation` (D-35). Coverage threshold 90%.
- **D-10 — Whatever the island reads from the model becomes public in `@qadi/devtools`.** The island is another
  package, so it can import only the model's public names (ADR-QD-099). Before the spike, a renderer-agnostic plan
  lists every `../model/*` name the current `src/react/**` files import, plus the new stores of D-24 and D-27, and makes
  each public (named-barrel line, `spec/overview.md` row, `surface.test.ts` value line for a value, a packed gate-14
  probe for every name, not a sample). `node scripts/surface-diff.mjs snapshot` is taken before the first edit and the
  phase's last plan compares; the output equals the list the ADR pre-states.
- **D-11 — `DevtoolsDock` leaves `@qadi/devtools`.** `DevtoolsDock` and `DevtoolsDockProps` are removed from
  `@qadi/devtools/react`, with no alias (one dock, one name: `mountDevtools`, wrapped by `QadiDevtools`).
  `@qadi/devtools/react` keeps the hooks over the feeds (`useTimeline`, `useTimelineStore`, `useDiagnostics`, the
  simulation session's hooks) and their types. The panels, `Lens.ts`, `useLens.ts`, `theme.ts`, `focusRing.ts` and the
  private hooks they use leave `packages/devtools/src/react/`:
  - React renderer: they move into `packages/devtools-ui/src/` (the panels under the renderer directory, the lens under
    `src/lens/`), re-pointed to the model's public names (D-10).
  - Effect UI renderer: the panels are rebuilt as Effect UI components and the React panel files are deleted; the lens
    moves to `src/lens/` either way.
  Breaking for `@qadi/devtools`, with a changeset and an upgrade note naming the replacement.

### Area 3: Shadow root, styles and the shell (DVISL-02, 03, 05)

- **D-12 — The mount.** `mountDevtools(element, options)` is synchronous and returns `{ configure, unmount }`. It
  creates one host element inside `element`, attaches an **open** shadow root to it (`mode: "open"`; a closed root breaks
  Playwright, axe and the lens), builds the model with `makeDockModel({ nextFrame })` in a scope it owns, hands the root
  to the renderer and returns. `nextFrame` is `requestAnimationFrame` wrapped in `Effect.callback` with
  `cancelAnimationFrame` as its cancel. The program runs with `Effect.runFork`; `unmount` interrupts that fiber, which
  closes the scope (model, listeners, overlay root, stylesheet) and removes the host. `configure(options)` forwards to the
  model's `configure` and the shell; an invalid option throws before anything moves (the `effectiveCapacity` and
  ADR-QD-191 precedent, and 121 D-27's interval bound). A second mount on the same element throws with a message naming
  the element; the record is a module-scope `const WeakMap` keyed by element (no `let`, `MODULE_STATE_BUDGET`
  unchanged), and `unmount` deletes the entry, so React StrictMode's mount, unmount, mount works. No branch in
  `mountDevtools` decides an authorization question (the AGENTS.md section 14 discipline). Effect-native modules named:
  `Effect.runFork`, `Fiber.interrupt`, `Scope`, `Effect.callback`, `Effect.acquireRelease` for each listener and root.
- **D-13 — The options shape.** `MountDevtoolsOptions` is `DockModelInputs` plus the two host props `DevtoolsDockProps`
  carried (`unknownParents`, `onInvalidate`) plus `shell?: ShellOptions`: `placement` (`DockPlacement = "bottom" |
  "right"`, default `"bottom"`), `toggleKey` (`ToggleKey { code, alt, shift, ctrl, meta }`, default
  `{ code: "KeyQ", alt: true, shift: true }`), `theme` (`ThemeChoice = "system" | "light" | "dark"`, default
  `"system"`), `styleNonce` (a CSP nonce for the `<style>` fallback only). Closed literal unions, no string widening.
- **D-14 — Styles: one constructable stylesheet, a `<style>` fallback, nothing inline.** The island's CSS is one text
  adopted through `adoptedStyleSheets` (a `CSSStyleSheet` built with `replaceSync`) on the dock's root and on the lens
  overlay's root. When `adoptedStyleSheets` is absent (older Safari) or constructing the sheet throws, the same text goes
  into one `<style>` element in the root, carrying `styleNonce` when given. No `style` attribute string and no
  `setAttribute("style", …)` anywhere in the package, because a strict `style-src` refuses them: dynamic geometry (lens
  boxes, the dock's size) is written through the CSSOM (`element.style.setProperty`), which CSP does not govern. Today's
  `Lens.ts` writes `setAttribute("style", …)`; that goes. Phase 123 asserts the CSP behaviour under a strict policy; this
  phase runs one Chromium check under `style-src 'self'` that the dock and the overlay render styled.
- **D-15 — No style leaks in or out.** `:host { all: initial; }` and the root restates `font` (a system monospace stack,
  no `@font-face`, which does not register inside a shadow root), `color`, `line-height`, `box-sizing` and
  `color-scheme`; sizes are `px`, never `rem` (which follows the host's root). The island writes no global style. Proof:
  on the plain-page example (D-36) a hostile host stylesheet (`* { all: unset; color: red !important; box-sizing:
  content-box }`, a host custom property collision, a host `font-size: 30px` root) leaves the dock's computed styles
  equal to a reference, and mounting the dock leaves a host element's computed styles unchanged.
- **D-16 — Above host modals: the top layer.** The shell host and the lens overlay host use `popover="manual"` and
  `showPopover()` where the platform has it, so they paint above host content and host modals without a z-index war;
  otherwise `position: fixed` with the maximum `z-index`. A Chromium check opens a host `<dialog>` with `showModal()` and
  records whether the dock stays operable; if the platform makes it inert, the ADR records the behaviour and the escape
  (close the host dialog, or the toggle still reaches the dock), and Phase 128's hostile-host journey re-checks it.
  - Rejected: a fixed `z-index` only (loses to any host modal in the top layer); making the dock a modal (it would
    trap the host).
- **D-17 — The shell's state is pure and renderer-free, in `packages/devtools-ui/src/state/`.** A `ShellState`
  (`Collapsed | Open { placement, size }`, the closed union read with `Match.tagsExhaustive`), with commands: toggle,
  place, resize (bounded: at least 120 px, at most 90% of the viewport on that axis, refused outside at the command, not
  clamped silently), theme. It always starts `Collapsed` (the success criterion's "starting as a collapsed pill");
  preferences restore placement, size and theme, never the open state.
  - **Preferences per origin**, one `localStorage` key versioned in its value, decoded through `@qadi/core`'s
    `untrustedDecoder` (AGENTS.md section 7a; no new `UNTRUSTED_DECODE_BUDGET` row because no new decode token is
    written), every storage access in `Effect.try` so a blocked or throwing storage leaves defaults and the dock still
    renders. Nothing but placement, size and theme is stored: no subject, no record, no token.
  - **Toggle by key code**: one `keydown` listener on `window` in the capture phase (host handlers that stop
    propagation in the bubble phase cannot swallow it), matched on `event.code` and the modifiers of `toggleKey`, never
    `event.key` (Alt+Shift+Q types another character on macOS); ignored when `event.composedPath()[0]` is editable
    (`input`, `textarea`, `select`, `contenteditable`), through open shadow roots. The pill is always a visible button, so
    the shortcut is never the only way in.
  - **No host spacer**: the dock overlays the page (fixed or top layer) and never pushes host layout. The resize handle
    is a `separator` with `aria-orientation`, `aria-valuenow`/`min`/`max`, arrow keys and pointer drag.
  - **The pill**: one `<button>` showing allowed, denied, failed and dropped counts (dropped is `describeDrops`' short
    form, never "0 dropped" when unknown, 121 D-21), its accessible name stating the same counts.
  These modules are under the island's Stryker config (D-35).
- **D-18 — Light and dark.** Colour tokens are CSS custom properties in the one stylesheet: a dark set (today's
  `theme.ts` values, kept) and a new light set, chosen by `@media (prefers-color-scheme)` under `"system"` and by a
  `data-theme` attribute on the host for an override. `color-scheme: light dark`. Every text and verdict pair meets
  WCAG AA in both sets, pinned by the contrast test growing light rows beside the existing dark ones. A verdict is never
  colour alone (text tag, and line style on the lens); `prefers-reduced-motion` turns the pill transition and the lens
  flash animation into a static highlight; forced colours keep system colours (verified in Phase 128).
- **D-19 — The UI-review leftovers, as a closed list** (DVISL-05's "earlier UI-review leftovers"; the planner confirms no
  other open item in the devtools UI reviews of phases 25, 26, 34, 36, 47, 49, 55 and 56 and records each line fixed or
  kept with its reason):
  1. A visible focus ring after a programmatic focus (Restart) and on every tab stop including the Restart button and
     the reason `<pre>`, from one focus token, never the browser default on the amber surface (34 #1; 36 #1 to #3).
  2. A stop's `role="alert"` holds one sentence; the `Cause.pretty` reason sits outside the alert, collapsed by default
     (34 #2).
  3. Live regions exist empty from the first render and only their text changes (34, minor).
  4. The lens toggle has an accessible name and `aria-pressed` (49 #1; it becomes the toolbar toggle, D-27).
  5. No blank first render: the shell renders at mount, before the model's first publish (49 #3).
  6. Long text wraps (`overflow-wrap: anywhere`) on port-call rows, consequences and reasons, with no horizontal
     overflow at a 320 px dock width (55 #1, 47 #2, 56 #2).
  7. A non-port card (`EvaluationId`, `CurrentSubject`, `DecisionCache`, `DecisionSink`) reads "not a port", not
     "never called" (55 #2) — a model text change in `PortCards.ts`.
  8. One spacing scale; the Services cards region has a heading and a label (55 #3).
  Kept, with the reason recorded: `invalidate all` gets no confirmation (49 #2: it drops cached answers, which are
  recomputed, and the checker accepted it); the questions fallback wording stays the code's (56 #1: the code is the more
  accurate text, and the spec line is corrected to match).

### Area 4: Accessibility: tabs, the grid, the live region (DVISL-04)

- **D-20 — Tabs are a `tablist`.** `role="tablist"` with a label, `role="tab"` per tab with `aria-selected`,
  `aria-controls` to its `role="tabpanel"` (labelled by its tab), roving `tabindex`, automatic activation on
  ArrowLeft/ArrowRight with wrap, Home and End. Every ARIA id reference stays inside the dock's shadow root (a reference
  cannot cross a root); ids are minted per mount from a counter held in the mount's closure (no module `let`). The tab
  set stays the closed `TabId` of `DockSession`; the tab labelled "React" is relabelled **"Guards"**, because Effect UI
  `Can`/`Cannot` are listed there too since Phase 121 (the UI example's "words for any host"). The key handling is a pure
  function in `src/state/` over `TabId`, mutation-tested.
- **D-21 — The log is a virtualized `grid` with roving focus.** `role="grid"` with `aria-rowcount` (header row plus the
  filtered row count, not the rendered count), a header `row` of `columnheader`s, each rendered `row` with
  `aria-rowindex`, `gridcell`s inside; one tab stop (the focused row has `tabindex="0"`, the others `-1`); ArrowUp/
  ArrowDown, PageUp/PageDown, Home/End (Ctrl+Home/End), Enter opens the inspector on that decision. Rows are fixed
  height (expansion lives in the inspector, never inline), so the window is a pure function
  `[floor(scrollTop / rowHeight) - overscan, + visible + overscan)` in `src/state/`, fast-check tested.
  - **Focus is keyed by entry key (`entryKey`), never by index.** Arrow keys move the key, scroll it into the window and
    mount it before moving DOM focus; the focused row is always rendered. If the focused entry is evicted, focus moves
    to its nearest surviving neighbour by timeline order, a rule in the pure module.
  - **Follow or anchored.** A closed `GridFollow = Following | Anchored { key }`: the window follows the tail until the
    user focuses a row or scrolls away, then holds the anchored row at its offset while records arrive, and returns to
    following on End or on a "jump to latest" control. Independent of the store's pause (ADR-QD-191), which stops
    accepting records; anchoring only stops the view moving.
  - The Effect UI renderer feeds `VirtualList` (`measure: false`, `itemSize`, `keys`) from the same window and focus
    state; the React renderer renders the window directly. Either way the pure module decides.
- **D-22 — One throttled, polite live region, and one alert.** A `role="status"` region (polite) exists empty from mount
  and announces summaries at most once per 3 s: counts by verdict since the last announcement ("12 new: 9 allowed, 3
  denied"), and nothing while no record arrived. Terminal events (the source refused, a feed stopped) go to the one
  `role="alert"` region once each, by the existing once-per-stop rule (the `DockFrame.announce` characterisation's
  rule, kept). The throttle is an `Announcer` in `src/state/` driven by `Clock` and `Schedule` (exact under
  `TestClock`), never `setTimeout`. A record never produces an announcement of its own.
- **D-23 — Focus across the shadow boundary.** Focus logic reads `shadowRoot.activeElement`, never
  `document.activeElement` (which is the host). Escape in the lens or the pick popover returns focus to the lens toggle;
  collapsing the dock returns focus to the pill; opening it focuses the selected tab. Real-browser checks of these run
  in the spike (C4) and in the examples' e2e; Phase 128 adds the hostile-host journeys.

### Area 5: The status strip and the self-explaining states (DVISL-06)

- **D-24 — The model learns the source's state.** `DockModel` gains a `connection` store (name at Claude's
  discretion): a closed `ConnectionView = NoSource | InProcess | Stream { state: SourceState }`, fed by the timeline feed
  from the current source's state stream (Phase 120's `SourceState`; a records source reads `InProcess`; no source reads
  `NoSource`). It resets with the source, like the drop ledger (121 D-21). Public (D-10), with a `ModelBounds` row
  (`Fixed`), so the model test's store list grows (owner approval row 8).
- **D-25 — One explanation, a closed union, computed in the model.** A derived store (name at Claude's discretion)
  answers a closed `DockExplanation`, read by the empty log, the status strip and the pill, and later by the CLI. Its
  cases and their precedence, highest first:
  1. `NoSource` — no source was handed to the dock.
  2. `Refused { status }` — the stream ended refused; 401 and 403 get their own words (sign in; the session lacks the
     devtools permission), any other refusing 4xx names its status. Terminal: no retry is implied.
  3. `Stopped { reason }` — a feed stopped (today's stop notices, kept).
  4. `Reconnecting { cause }` — `Disconnected`, retried with backoff (Phase 120 D-18).
  5. `Connecting`.
  6. `SinkAbsent { environment }` — a wiring report says `DecisionSink` is not present: the in-process report, or a
     server's reading (the supplied reading or the diagnostics client), named by its environment.
  7. `ForeignLog { environment, calls }` — connected, no record has arrived, and a reading from another process shows
     port calls since the connection opened whose decisions this stream never delivered (Phase 120's parent-span join):
     decisions are being made there and reach another log.
  8. `Silent { since }` — connected, sink present, nothing received within 30 s (a `Clock`-driven window in the
     model). Its text names both causes it cannot tell apart without a server reading: nothing has asked a question yet,
     or this page reads another process's log.
  9. `Showing` — records are present; no explanation is needed.
  Each case carries its text and its fix as model functions (`Match.tagsExhaustive`, a missing arm a compile error),
  mutation-tested, one test per case asserting its words and its fix. The texts start from the UI example's cards. The
  empty log renders the explanation in place of today's single "No decisions to show." (BEH-QD-218: a blank panel is
  indistinguishable from a broken one).
  - Rejected: detecting "another process's log" by matching log epochs (the stream would need a hello frame and the
    diagnostics wire the sink's log identity; Phase 123's `devtoolsServer` owns the per-process log and removes the cause
    itself); a heuristic on port activity alone with no join (it would call a cache-hit-only page foreign).
- **D-26 — The status strip.** One plain line under the tabs, not a live region (D-22's region is the only polite
  one), each item text plus a dot, never colour alone: the source and its state (in-process, or the stream with its
  status), what is wired (sink, port-call collector, gate registry with its guard count), what records erase (from the
  latest record's `erased` classes, or "no redaction stated"), and the drop total (`describeDrops`). Pins, faults and
  view-as items join in Phases 125 and 126. The strip renders the same `DockExplanation` the empty log does.

### Area 6: The lens (DVISL-07)

- **D-27 — A toolbar toggle that works from any tab.** The lens toggle moves from the React tab's pick button to the
  dock's toolbar, a button with `aria-pressed` and a name, reachable with the dock open on any tab or collapsed (the pill
  has none; opening the dock first is one keystroke). The lens session stays the model's (`model.lens`, ADR-QD-193 as
  amended in 121): its transition table, reveal and unmount exit are unchanged; the island drives it.
- **D-28 — Gate instances carry their decision id.** Core's `GateInstance` gains `decisionId: string | undefined`: the
  `evaluationId` of the client decision the instance currently renders (`Allowed` or `Denied` holding an `Allow` or a
  `Deny`), `undefined` while `Pending` or `Rechecking`, for a seed (a `SeededAllow`/`SeededDeny` carries no evaluation
  id) and for `Failed`. Both bindings fill it from the same `outcomeOf` read their render uses (one read, ADR-QD-228):
  react's reconcile writes it with the state, and effect-ui's registration (`GateRegistration.ts`) through the same
  `readKeyed` (ADR-QD-240). A change of `decisionId` alone is a registry write. This gives:
  - **The gate-to-decision link**: an exact join to the timeline by `evaluationId`, the key pairing already uses
    (121 D-13). A gate with no decision id says why ("seeded from the server", "re-checking", "failed").
  - **The flash on re-decide**: a pure model function compares consecutive questions snapshots and answers the gate ids
    whose last defined `decisionId` changed; a re-decision with the same verdict still flashes, which is what makes a
    component that re-asks too often stand out.
  An amendment ADR to ADR-QD-239 (and ADR-QD-240 for effect-ui) records the field; Breaking for writers that build a
  `GateInstance`.
  - Rejected: joining by `gateKeyOf` against records (a redacted resource changes its canonical key, and a same-verdict
    re-decision would not show); flashing on a state change only.
  - **Amended by the owner on 2026-12-06 (plan 05's finding):** the premise "a seed carries no evaluation id" is false.
    `SeededAllow`/`SeededDeny` carry the server's `evaluationId`, and every effect-ui gate renders a seed, because
    `localEvaluation` wraps its real decision as one. As first written, no effect-ui guard would ever link or flash. So
    `decisionIdOf` answers a **settled seed's `evaluationId` as well**. It stays `undefined` while `Pending` or
    `Rechecking` and for `Failed`. A hydrated seed links to the server's record when the dock's log holds it. Plan 07
    makes the change (`decisionIdOf`, the seeded test cases in core and effect-ui, and ADR-QD-243's bullet). The
    "seeded from the server" no-id reason is dropped.
- **D-29 — Effect UI gates become locatable when registered.** A registered effect-ui `Can`/`Cannot` (only on the
  client, only with `decisionLayer({ gates })`, only through `GateRegistration.ts`) renders inside a `display: contents`
  marker element whose node it hands to the registry as `element`, through an `effect/ui` `Mount` (in the allowed
  `effect/ui` import, AGENTS.md section 13a). Unregistered, the gate renders exactly as today: off means absent
  (ADR-QD-053). The planner checks the mechanism against the installed `Component.define`/`Mount` declarations in the
  first effect-ui plan; if a headless gate cannot gain a marker without changing its unregistered render, that plan
  stops and the orchestrator asks the owner (it would change pinned effect-ui render output).
- **D-30 — The lens geometry is pure DOM in `packages/devtools-ui/src/lens/`, renderer-free.** Moved from
  `packages/devtools/src/react/Lens.ts` and `useLens.ts`; it imports no React and no `effect/ui` (the import rule,
  D-34), only its siblings and types from `@qadi/core`/`@qadi/devtools`, and is mutation-tested.
  - **Hit-testing through open shadow roots**: from `document.elementsFromPoint(x, y)`, descend into each open
    `shadowRoot` (`root.elementsFromPoint`) to the innermost element, then walk composed ancestors (`parentElement`,
    else the root's `host`) matching instances by element identity (as today, never by selector). The dock's own root
    and the overlay root are skipped. A guard inside a closed shadow root cannot be reached and is listed as "not
    locatable: inside a closed shadow root". A keyboard click keeps today's target-based rule (`gateIdOfClick`), using
    `composedPath()[0]`.
  - **Measuring** keeps the `Range`-over-contents rule (a `display: contents` marker has no box) and the zero-area caret
    for a guard that rendered nothing; it works inside nested open roots because a `Range` measures within its root.
- **D-31 — The overlay paints outside the dock's shadow root.** A separate overlay host appended to the page's `body`,
  with its own open shadow root and the same adopted stylesheet, in the top layer when available (D-16), `pointer-events:
  none` except the pick popover; created when the lens turns on and removed when it turns off or the dock unmounts.
  - **Outline by verdict**: `Allowed` solid, `Denied` dashed, `Pending`/`Rechecking` dotted amber, `Failed` double; the
    line style carries the verdict for forced colours and colour-blind readers; overlays are `aria-hidden` scenery.
  - **The pick popover** (non-modal, `role="dialog"` with a label, in the overlay root): the gate's kind, binding and
    state, the decision's verdict and the top of its explanation (the explanation tree's first level, read from the
    linked timeline entry; the full why-not is Phase 124), "Open in inspector" (exits the lens, opens the dock if
    collapsed, selects the linked decision in the inspector tab, moves focus there) and the gate-to-decision link; Escape
    closes it and returns focus to the lens toggle.
  - **The flash**: an outline pulse of about 600 ms on each re-decided gate (D-28), a static highlight of the same
    length under `prefers-reduced-motion`.
  - The Guards tab keeps highlight-from-panel (a row shows where its instances are) and gains "Show decision" per
    instance with a decision id.

### Area 7: Wrappers and the closed import set (DVISL-08, 09)

- **D-32 — `QadiDevtools`, the React wrapper, at `@qadi/devtools-ui/react`.** `"use client"`; it renders one empty
  `display: contents` element as the mount point, calls `mountDevtools` in a layout effect and `unmount` in its cleanup,
  and forwards changed props to `configure` in an effect. Props are `MountDevtoolsOptions`. No state, no decision, no
  rendering of its own; a test pins that it calls `mountDevtools` once per mount (StrictMode included), `configure` on a
  prop change and `unmount` on unmount. Phase 123's preset (`url`) extends this component, not a second one.
- **D-33 — The Effect UI wrapper, at `@qadi/devtools-ui/effect-ui`.** An `effect/ui` `Mount` (name at Claude's
  discretion, default `devtoolsMount`) placed on any element: its body calls `mountDevtools(node, args)` inside
  `Effect.acquireRelease` with `unmount` as the release, and forwards its `changes` stream to `configure`; the element's
  scope closing unmounts. It runs only on the client, after commit. The same thin-wrapper test as D-32. The Effect UI
  example (`examples/effect-ui-newsroom`) mounts the dock through it.
  - Rejected: no Effect UI wrapper, an Effect UI host mounting the island `Component` directly (research ARCHITECTURE;
    DVISL-08 requires the wrapper, and with a React renderer there is no `Component` to mount).
- **D-34 — One new house-style rule, `devtools-ui-imports`, read from the syntax tree** (`scripts/lib/
  signature-leaf-scan.mjs`, as `effect-ui-imports` reads; an import, `import type`, `export … from`, `import()`,
  `require()`, an `import("…")` type, a triple-slash reference; a specifier compared whole; a non-literal specifier
  refused), with planted self-tests in both directions:
  - `packages/devtools/src/**` (the headless model and the hooks): no `effect/ui*` at all. `effect-ui-imports`' sibling
    list gains `devtools` so the two rules agree.
  - `packages/devtools-ui/src/lens/**` and `src/state/**`: no `react*`, no `effect/ui*`.
  - `packages/devtools-ui/src/react/**` (the wrapper): `react` only, no `effect/ui*`.
  - `packages/devtools-ui/src/effect-ui/**` (the wrapper): `effect/ui` only (named import, AGENTS.md section 1), no
    `react*`.
  - The renderer directory, by verdict. Effect UI: exactly `effect/ui`, `effect/ui/html` and `effect/ui/kit`, never an
    `internal` path or a deep module path, never `runSync`; the named members taken from `effect/ui/kit` are a closed
    allow-list in the rule (at least `VirtualList` and `Tabs`, the final list from the spike), so a new kit widget is an
    edit to the rule and to the kit ADR together. React: `react` and `react-dom/client`, no `effect/ui*`.
  - Tests: the island's tests may also reach `effect/ui/testing` and `effect/ui/html/testing` (Effect UI renderer) or
    `@testing-library/react` (React renderer).
  - Any other file of `packages/devtools-ui/src` (the mount, styles, preferences): no `react*`, no `effect/ui*`.
  A new AGENTS.md section **13b "Devtools island"** (lettered like 13a, so nothing renumbers) states the rule, the
  package home, the open-root rule, the no-inline-style rule (D-14), off-means-absent for the effect-ui marker, and "the
  island reads the model's public names only". Section 13's bullets that place every DOM call in `@qadi/devtools`
  (`react/Lens.ts`, `useLens.ts`, `QuestionsPanel.tsx`'s `scrollIntoView`) are rewritten to the island's files; section
  9's named-barrel and surface-test package lists and section 16's `workspace:^` count are updated. If Effect UI wins,
  a drift canary per `effect/ui` behaviour the island uses (the v1.15 `v4-ui-smoke` precedent) joins the island's tests;
  either way one canary pins the `Mount` behaviour the Effect UI wrapper relies on.
- **D-35 — View logic stays headless and mutation-tested.** Everything that decides what the dock shows lives in the
  model (`@qadi/devtools`, already under `stryker.devtools.mjs`) or in `devtools-ui/src/state/` and `src/lens/`, which
  `stryker.devtools-ui.mjs` covers together with the mount, styles and preferences modules. The renderer directory and
  the two wrappers are outside Stryker, as `src/react` is today, and stay projections: a branch in a renderer file that
  decides what to show is a review finding.

### Area 8: Hosts, examples, process and records

- **D-36 — Three hosts, each proved in the gate.** `pnpm example` (which `pnpm check` runs) proves each host kind:
  - React: `examples/nextjs-newsroom` replaces `DevtoolsDock` with `<QadiDevtools>` and deletes its `45vh` spacer; its
    e2e (`decision-log.spec.ts`, `lens.spec.ts`) moves to shadow-piercing locators, and gains the empty-state and
    keyboard toggle checks.
  - Effect UI: `examples/effect-ui-newsroom` mounts the dock through the Effect UI wrapper and its e2e asserts the lens
    outlines a `Can` (the research proof) and the pick popover opens the inspector.
  - Plain page: a new `examples/plain-page` (a Vite-built static page, no framework) mounts with `mountDevtools` on a
    hostile host (D-15's stylesheet, a host component with its own open shadow root holding a marker the lens must find,
    a host modal), and its e2e checks style isolation both ways, the keyboard toggle by code, the tablist and grid keys,
    and axe scoped into the dock's root. `pnpm example` gains its `--filter`; the DoD table (gate 11) changes only if the
    command list `pnpm check` runs changes.
  Each example's dock mount stays development-only by its own build mode only where it is today; production gating is
  Phase 123.
- **D-37 — Plan order, and exactly which plans branch on the verdict.**
  1. **Spec and criteria (renderer-agnostic).** Reserve every ADR, BEH, INV and CCR id once with `scripts/next-id.mjs`;
     write the island ADR with the pre-registered criteria and decision rule, commit `spike/criteria.json`, rewrite
     DVISL-08's location (D-07); write the decision-id amendment ADR. No `src` edit.
  2. **Model surface and new stores (renderer-agnostic).** Surface snapshot; publish what the views read (D-10); the
     `connection` store, the explanation (D-24, D-25), the non-port wording (D-19.7), the lens link and flash function
     (D-28), each with its `ModelBounds` row.
  3. **Core and bindings (renderer-agnostic).** `GateInstance.decisionId` in core, react's reconcile, effect-ui's
     registration, the effect-ui marker (D-28, D-29).
  4. **Package scaffold (renderer-agnostic).** `@qadi/devtools-ui` with `package.json`, both tsconfig graphs, the
     renderer seam, `mountDevtools`, the shadow root, styles and fallback, preferences, the key-code toggle, the
     `src/state/` modules (shell, tabs keys, grid window and focus, announcer), the `devtools-ui-imports` rule with every
     section but the renderer row, gates 13 and 14, the surface tests, the Stryker config.
  5. **The lens (renderer-agnostic).** `src/lens/` moved and extended (open-root hit-test, CSSOM boxes, overlay root,
     popover container, flash), with its tests.
  6. **The spike.** Both candidates on the seam, the harness, the verdict, the "Measured" addendum; the spike directory
     deleted.
  7. **Renderer plans — these branch, and each carries both task lists; the executor runs the one the ADR's verdict
     names and strikes the other in its SUMMARY:**
     - 7a the shell, tablist, grid, status strip and empty states in the renderer;
     - 7b the panels (Effect UI: rebuilt as components, the React panel files deleted; React: moved into the renderer
       directory and re-pointed to public model names);
     - 7c the island's view tests (Effect UI: Story/Play plus happy-dom for mount and focus; React: Testing Library
       queries scoped into the shadow root), porting every pinned text of the deleted or moved tests (owner approval
       rows);
     - 7d the renderer row of `devtools-ui-imports`, and on the Effect UI branch the kit ADR and the drift canaries.
  8. **Wrappers (renderer-agnostic).** `QadiDevtools`, the Effect UI `Mount`, `DevtoolsDock`'s removal from
     `@qadi/devtools/react` (D-11).
  9. **Hosts (renderer-agnostic).** The three examples (D-36) and the UI-review leftovers' remaining view fixes (D-19).
  10. **Records last.** BEH and INV text (a new behaviour document for the island, `spec/behaviors/28-devtools-screens.md`
      and `25-inspection.md` amended where the dock's screens and the gate contract change), CCR rows, `index.yaml`,
      traceability, `spec/overview.md` rows and the entry table, `spec/devtools-spec/` claims (gate 12), AGENTS.md
      (13b, 13, 9, 16), README for both packages, the website pages and compiled fences that name `DevtoolsDock`, the
      `pnpm-workspace.yaml` comment, changesets with upgrade notes, gate 13 and 14 probes, the surface compare (D-10), a
      re-verify of Phase 120 and 121 for any file this phase touched (`DockModel.ts`, `TimelineFeed.ts`,
      `GateRegistry.ts`, `GateRegistration.ts`, `PortCards.ts`), and `pnpm check:pr` green.
  Every plan before 6 and every plan after 7 holds for both outcomes.
- **D-38 — Breaking changes ship as changesets with upgrade notes; no release.**
  - `@qadi/devtools-ui`: new package (minor).
  - `@qadi/devtools`: `DevtoolsDock`/`DevtoolsDockProps` removed (use `mountDevtools` or `QadiDevtools` from
    `@qadi/devtools-ui`); the dock's tabs are a `tablist` and "React" is "Guards"; the empty log explains its cause;
    non-port cards read "not a port"; the model gains `connection` and the explanation; more model names public.
  - `@qadi/core`: `GateInstance.decisionId` (Breaking for a writer that builds an instance).
  - `@qadi/react`: guards write `decisionId`.
  - `@qadi/effect-ui`: registered gates write `decisionId` and render a marker.
- **D-39 — Owner approvals.** A changed existing expectation (RED, characterisation, value or type pin) needs the
  owner's approval before it changes, even in autonomous mode. The rows below are foreseen; an executor that meets any
  other change of an existing expectation stops and the orchestrator asks. The phase 120 and 121 standing rule holds: a
  type, shape or version pin may change only to the exact shape a decision in this file states.

### Owner approvals

**Rows 1-17 approved by the owner on 2026-12-05** ("Approve all"). The owner also approved D-07's move of the
`<QadiDevtools>` wrapper to `@qadi/devtools-ui/react`, which rewrites DVISL-08's location and success criterion 5's text. Any change
outside these rows still stops for the owner.

As originally listed: Each row is an existing expectation the decisions above would change; the executor lists
every change it makes under a row in its SUMMARY (file, title, old, new). Rows marked **[React]** or **[Effect UI]**
apply only on that verdict.

1. **`DevtoolsDock` leaves the public surface** (D-11): `packages/devtools/test/surface.test.ts` loses `"DevtoolsDock"`
   from the `@qadi/devtools/react` value list; `packages/devtools/test/surface.tst.ts` loses the `DevtoolsDockProps`
   pin; `packages/devtools/test/manifest.test.ts`'s statement naming `react/DevtoolsDock.test.tsx` is re-pointed;
   `scripts/check-package-install.mjs`'s consumer drops `expect("devtools dock", typeof DevtoolsDock, "function")` and
   `const dockProps: DevtoolsDockProps = …` for the same probes against `@qadi/devtools-ui` (`mountDevtools`,
   `QadiDevtools`, the Effect UI wrapper). Why: one dock, one name.
2. **[React] Every test that renders `<DevtoolsDock>` mounts the island instead**, its queries scoped into the dock's
   shadow root, every expected text and value kept except where rows 3 to 7 say: `test/react/DevtoolsDock.test.tsx`,
   `DockFrame.announce.characterisation.test.tsx`, `DockFrame.stops.characterisation.test.tsx`,
   `DockFrame.renders.test.tsx`, `Lens.dock.test.tsx`, `Lens.dock.characterisation.test.tsx`,
   `QuestionsPanel.characterisation.test.tsx`, `QuestionsPanel.feed.characterisation.test.tsx`,
   `QuestionsPanel.hydration.characterisation.test.tsx`, `QuestionsPanel.thunk.test.tsx`, `questionsProp.ts`,
   `TimelineNotice.test.tsx`, `TimelineNotice.drops.test.tsx`, `ServicesPanel.characterisation.test.tsx`,
   `DiagnosticsLifetime.test.tsx`, `DiagnosticsScreens.test.tsx`, `useStopNotice.test.tsx`, and
   `features/features/devtools-screens/devtools-screens.steps.test.ts`. The files move to `packages/devtools-ui/test/`
   with their subjects. Several carry "held byte for byte" headers (the `DockFrame.announce` file says so); this row is
   a dated exception for the mount and query lines only.
3. **[Effect UI] The React panel tests are deleted with the React panels** (`packages/devtools/test/react/*.test.tsx`
   for `DecisionLog`, `DevtoolsDock`, `DockFrame.*`, `Inspector`, `Lens.dock*`, `Lens.questions*`, `PolicyExplorer`,
   `QuestionsPanel*`, `RoleViewer`, `ServicesPanel*`, `Simulator*`, `StopNotices`, `TimelineNotice*`, `VerdictTreatment`,
   `WhatIfTable`, `DiagnosticsNotice`, `DiagnosticsScreens`, `DiagnosticsLifetime`, `TimelineLifetime`,
   `ConfigureFirstRender`, `DockRegistryReads`, and their helpers), and `devtools-screens.steps.test.ts` mounts the
   island. Each deleted file's pinned behaviours are re-expressed in the island's Story/Play or happy-dom tests; plan 7c
   commits a mapping table (deleted test title to the new test that pins the same text or rule) and the deletion is
   approved against that table. The hook tests (`useTimeline*`, `useDiagnostics`, `useSimulationSession`,
   `useStoreSnapshot`, `useConfigured`) stay in `@qadi/devtools`.
4. **Tabs become a `tablist`** (D-20): every `getByRole("button", { name: <tab label> })` becomes
   `getByRole("tab", …)`, and every `aria-pressed` assertion on a tab becomes `aria-selected`; e.g.
   `DevtoolsDock.test.tsx` around lines 711 to 1278 and `Lens.dock.test.tsx` line 81. Why: a tab is not a toggle button.
5. **"React" is relabelled "Guards"** (D-20): `DevtoolsDock.test.tsx` line 711's tab list
   `["Log", "Inspector", "Policies", "Roles", "Services", "React"]` becomes `[…, "Guards"]`, and the `name: "React"`
   queries at lines 786, 830, 1089, 1101, 1195, 1212 and 1278, and `Lens.dock.test.tsx` line 81, become `"Guards"`;
   `QuestionsPanel.feed.characterisation.test.tsx`'s `GOLDEN` markup strings and any feature text naming the "React" tab
   change only in that label. Why: Effect UI gates are listed there.
6. **Log rows become grid rows with one tab stop** (D-21): tests in `DecisionLog.test.tsx` (or its island successor)
   that tab through rows or query a row as a `button` query `row`/`gridcell` and assert roving `tabindex`; the
   "No decisions to show." text (`DecisionLog.tsx` lines 43 to 48) is replaced by the explanation's words for the case
   the test sets up (D-25).
7. **The lens toggle moves to the toolbar** (D-27, D-30, D-31): `Lens.questions.characterisation.test.tsx` and
   `Lens.dock.characterisation.test.tsx` press the toolbar toggle instead of the Guards tab's pick button; `Lens.test.ts`,
   `Lens.click.test.ts` and `Lens.adapter.test.tsx` move to `packages/devtools-ui/test/lens/`, and their assertions that
   overlays are appended to `document.body` with a `style` attribute string become assertions on the overlay root's
   children and their CSSOM properties. Geometry values are kept.
8. **The model's store list grows** (D-24, D-25): `packages/devtools/test/model/DockModel.test.ts`, "a built model's
   members with subscribe and getSnapshot are exactly this list", gains the two new stores (13 to 15), and
   `ModelBounds.test.ts`' row set gains their rows. Why: new public stores; BEH-QD-700's list changes with it.
9. **`GateInstance.decisionId`** (D-28): instance literals gain `decisionId` with every other value unchanged, in
   core's `GateRegistry` tests, `packages/react/test/support/gates.ts` and react's recording writer doubles,
   `packages/devtools/test/gateRegistryDouble.ts`, `test/helpers.ts`, `test/react/gatesProp.ts`,
   `test/react/questionsPanelInput.ts`, `features/features/gate-instances/gate-instances.steps.test.ts`,
   `examples/nextjs-newsroom/test/dock-wiring.test.tsx` and gate 14's consumer literal; and the expected records of
   `packages/react/test/GateWriter.reconcile.test.ts` "registers the policy and resource its identity carries" and of
   effect-ui's registration tests gain `decisionId` (the decision's `evaluationId`, or `undefined` for a pending,
   seeded or failed instance). Any registration-count assertion that moves because a same-state re-decision is now a
   write is listed under this row.
10. **[conditional] The effect-ui marker** (D-29): if any existing effect-ui test that hands `decisionLayer({ gates })`
    pins rendered markup, its markup gains the `display: contents` marker. Unregistered render pins must not move; if
    one does, the executor stops (D-29).
11. **Non-port cards read "not a port"** (D-19.7): `PortCards.ts`' `"never called"` for `EvaluationId`,
    `CurrentSubject`, `DecisionCache` and `DecisionSink` rows becomes "not a port" in
    `packages/devtools/test/model/PortCards.test.ts`, `Wiring.test.ts`, `DockModel.test.ts`,
    `DockModel.questions.test.ts`, `test/react/ServicesPanel.characterisation.test.tsx` and `test/react/servicesInput.ts`;
    a port's own "never called" is unchanged.
12. **A stop alert holds one sentence** (D-19.2): `StopNotices.characterisation.test.tsx`, `DiagnosticsNotice.test.tsx`
    and the `DockFrame.stops` rows that read the alert's whole text read the sentence in the alert and the reason in its
    collapsed block; the texts themselves are kept.
13. **Live announcements become throttled summaries** (D-22): any existing assertion that a single record, run or
    refusal produces its own polite announcement changes to the summary rule; the once-per-stop alert rule pinned by
    `DockFrame.announce.characterisation.test.tsx` is kept.
14. **The drops line moves into the status strip** (D-26): `TimelineNotice.drops.test.tsx` reads `describeDrops`' text
    from the strip; the words are unchanged.
15. **Theme**: `test/react/theme.contrast.test.ts` (moving with the theme) gains light rows; its dark rows and
    thresholds are kept. If any dark token value has to move to meet AA beside the light set, it is listed here.
16. **The examples**: `examples/nextjs-newsroom/test/dock-wiring.test.tsx` and its e2e specs (`decision-log.spec.ts`,
    `lens.spec.ts`, `ssr.spec.ts` where it touches the dock) re-point from `DevtoolsDock` and light-DOM locators to
    `QadiDevtools` and shadow-piercing CSS locators, and lose the spacer; expected texts change only per rows 4 to 7 and
    14.
17. **Compiled docs**: `packages/devtools/README.md`, `packages/react/README.md` and the website's devtools and upgrading
    pages name `DevtoolsDock` in compiled fences (`pnpm spec:examples`, `pnpm spec:website-examples`); they are rewritten
    to `mountDevtools`/`QadiDevtools`. Not test expectations, listed so the review sees them.

### Claude's Discretion
- Names: the two new model stores and the explanation union's spelling (D-24, D-25, within the cases and precedence
  given); `MountDevtoolsOptions`, `ShellOptions`, `ToggleKey`, `ThemeChoice`, `DockPlacement`, `DevtoolsHandle`; the
  Effect UI wrapper's name (D-33); the preferences key; the internal renderer seam's name (D-01).
- The explanation's exact words, starting from the UI example's cards, within D-25's rules (each names its cause and a
  fix; `Refused` never implies a retry; `Silent` names both causes).
- The light palette's values, within AA in both sets (D-18).
- The overscan, the 600 ms flash and the 3 s throttle may move by a small amount if a test or the spike shows a reason,
  stated in the SUMMARY; the 30 s silence window and the 120 px / 90% size bounds stay.
- How the timeline feed hands the source's state to the `connection` store (a stream fork in the feed's scope or a
  reading in `runSource`), within D-24.
- The harness mechanics of the spike (how traffic is injected, how frames are sampled), within D-02's measured
  quantities.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/devtools/src/model/DockModel.ts`: the public `makeDockModel(options)` with `nextFrame`, configure-only
  inputs, the derived stores, `bounds`, `drops`, `lens`; `DockSession.ts` (closed `TabId`, selection); `LensSession.ts`
  (`LensSnapshot`, `pickedOf`, `isPicking`); `DropLedger.ts` (`describeDrops`, `dropTotal`); `ModelBounds.ts`;
  `FrameBatch.ts`.
- `packages/devtools/src/model/Source.ts` (`SourceState`, `current`/`changes`), `StreamSource.ts` (`sourceFromStream`,
  `Refused`/`Disconnected`), `Diagnostics.ts` (`WiringRead`, `DiagnosticsReading`, `mergeReading`), `Wiring.ts`
  (`WiringReport`, `PortReport.present`, the `DecisionSink` row), `PortCalls.ts` (the parent-span join),
  `PortCards.ts` (the "never called" text at line ~233), `TimelineFeed.ts` (`TimelineStatus`, `runSource`).
- `packages/devtools/src/react/`: `DevtoolsDock.tsx` (the `TABS` list, `readsTimeline`), `DecisionLog.tsx` (the empty
  text), `Lens.ts` (`boxOf`/`boxesOf`/`drawLens`/`clearLens`/`gateIdAt`/`gateIdOfClick`, `Range` measuring),
  `useLens.ts` (document listeners), `QuestionsPanel.tsx` (pick button, highlight, `scrollIntoView`), `theme.ts` (dark
  tokens), `focusRing.ts`, `StoppedBox.tsx`, `TimelineNotice.tsx`, `DiagnosticsNotice.tsx`, `useStopNotice.ts`.
- `packages/core/src/GateRegistry.ts` (`GateInstance`, `GatePolicy`, `gateKeyOf`, `gateWriterFor`, the leaf rule
  `gate-registry-leaf`), `DecisionOutcome.ts` (`Allowed`/`Denied` carry `Allow | SeededAllow` / `Deny | SeededDeny`),
  `Decision.ts` (`evaluationId`), `SeededDecision.ts` (no evaluation id), `UntrustedDecode.ts` (`untrustedDecoder`).
- `packages/react/src/GateWriter.ts` (`reconcile`, `KIND_FACTS`), `QadiProvider.tsx` (`instrument`, the marker span).
- `packages/effect-ui/src/Gates.ts` (headless `Can`/`Cannot`), `GateRegistration.ts` (`gateRegistrationLayer`,
  `readKeyed`), `Reading.ts` (`gate`, `readKeyed`).
- Installed `effect@4.2.0`: `effect/ui` (`Mount`, `Component`, `Virtualizer`), `effect/ui/html` (`BrowserHost` with
  `shadow` on `defineElement`, `mountEffect`; `HtmlKeyboard`, `HtmlSubscription`), `effect/ui/kit` (`VirtualList`,
  `Tabs`, `ListNavigation`, `Popover`, `Toolbar`), `effect/ui/testing` (Story/Play). Only `./ui`, `./ui/html`,
  `./ui/kit`, `./ui/testing`, `./ui/html/testing` are entry points apart from `internal`.
- Research evidence: `.planning/research/STACK.md` (the 104 KB and 89 KB floors, the 5,000-row `VirtualList` pre-check
  at 16.2 ms/frame, the harness shape), `PITFALLS.md` (C9, M4, M5, m5).
- `scripts/check-house-style.mjs` (`effect-ui-imports`, `react-free-write-side`, `NAMED_BARRELS`, `MODULE_STATE_BUDGET`,
  `no-ambient-console`), `scripts/lib/signature-leaf-scan.mjs`, `scripts/surface-diff.mjs`,
  `scripts/check-package-install.mjs`, `scripts/check-api-surface.mjs`, `scripts/check-devtools-claims.mjs`.

### Established Patterns
- Off means absent (ADR-QD-053): no instrumentation, no marker, no registration unless the host asked.
- A registry holds who is asking and its render state, never a verdict to reuse (ADR-QD-017, AGENTS.md section 13); the
  decision id is an identity for a link, not a cached answer.
- One read of a decision: `outcomeOf` (ADR-QD-228); no `AsyncResult` field read outside the budget.
- Constructors and `configure` throw for an input that can never be right, before anything moves (ADR-QD-191).
- Closed unions through `Data.taggedEnum` read with `Match.tagsExhaustive`; tables over a closed union with no default
  row (AGENTS.md section 5a).
- Allow-list rules read from the syntax tree, checked in both directions, with planted self-tests.
- Pre-registered measurements, a miss recorded as a miss (v1.3, v1.12, 121 D-18).
- The model is headless and mutation-tested; React views are outside Stryker and stay projections.

### Integration Points
- New: `packages/devtools-ui/` (package, `src/`, `src/state/`, `src/lens/`, `src/react/`, `src/effect-ui/`, the
  renderer directory, `test/`, `spike/` during the spike), `stryker.devtools-ui.mjs`, `examples/plain-page/`.
- `packages/devtools/src/index.ts` (named barrel lines for the published model names), `src/react/index.ts` (loses the
  dock), `src/model/DockModel.ts`, `TimelineFeed.ts`, `PortCards.ts`, `ModelBounds.ts`.
- `packages/core/src/GateRegistry.ts`, `packages/react/src/GateWriter.ts`, `packages/effect-ui/src/GateRegistration.ts`
  and `Gates.ts`.
- `tsconfig.build.json`, `tsconfig.json`, `pnpm-workspace.yaml` (comment), root `package.json` (`example`, `mutation`).
- `spec/overview.md` (entry table, rows), `spec/behaviors/`, `spec/invariants.md`, `spec/devtools-spec/`, AGENTS.md.
- `examples/nextjs-newsroom/src/client/Dock.tsx` and its tests and e2e; `examples/effect-ui-newsroom`.

</code_context>

<specifics>
## Specific Ideas

- The UI example `.planning/devtools-enhancement/index.html`: "The dock, redesigned" (pill with counts, bottom or side,
  status strip, real tabs, light and dark, "Guards" for any host), the empty-state cards (`refused`, `nosink`, `quiet`)
  and the status-strip items, and N1 "The lens, finished" (outline styles by verdict, popover with "Open in inspector",
  the gate-to-decision link from each instance's last decision id, the flash).
- Research: `.planning/research/SUMMARY.md` ("Phase 122: Island", "Island home vs peer range"), `ARCHITECTURE.md`
  (the island component rows, `mountDevtools` in the `@qadi/promise` shape, the `const WeakMap` mount record),
  `STACK.md` (floors, `VirtualList` pre-check, harness), `PITFALLS.md` (C9, M4, M5, m5). Departures from research, with
  reasons above: the island is a separate package rather than the `/island` subpath (D-06); an Effect UI wrapper exists
  rather than mounting a `Component` directly (D-33); both renderers are spiked on one seam (D-01); "another process's
  log" is detected through the port-call join, not log epochs (D-25).
- The installed `effect@4.2.0` source is the reference (`node_modules/effect/dist/ui/**`), not external docs.

</specifics>

<deferred>
## Deferred Ideas

- **Exact log identity** (an epoch in the stream's opening frame and in the diagnostics reading) to name "another
  process's log" with certainty — Phase 123, where `devtoolsServer` owns the per-process log.
- **The client preset** (`<QadiDevtools url=… />` owning feed, source, merge and rebuild), **on-demand loading** behind
  the diagnostics probe, and the strict-CSP assertion — Phase 123.
- **The full why-not in the pick popover** (beyond the top of the explanation) and the Effect UI time-travel pause —
  Phase 124.
- **Pins, faults and view-as items in the status strip** — Phases 125 and 126.
- **The pre-bundled island asset for `qadi devtools <url>`** — Phase 127.
- **Keyboard journeys on a 5,000-record backlog in development and production builds, axe on every tab, forced colours
  and 400% zoom, the large-feed benchmark, the UI review** — Phase 128.
- **A left placement and a pushed (non-overlay) layout** — not requested; `bottom | right` overlay covers DVISL-03.
- **A confirmation on `invalidate all`** — kept out (D-19).

</deferred>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` (Phase 122: goal, success criteria, notes)
- `.planning/REQUIREMENTS.md` (DVISL-01..09; DVISL-08's location is rewritten by D-07)
- `.planning/PROJECT.md`, `.planning/STATE.md`
- `.planning/phases/QD-121-model/121-CONTEXT.md`, `.planning/phases/QD-121-model/121-VERIFICATION.md`
- `.planning/phases/QD-120-data-plane/120-CONTEXT.md`, `.planning/phases/QD-120-data-plane/120-VERIFICATION.md`
- `.planning/devtools-enhancement/index.html`
- `.planning/research/SUMMARY.md`, `.planning/research/ARCHITECTURE.md`, `.planning/research/STACK.md`,
  `.planning/research/PITFALLS.md`
- `.planning/milestones/v1.3-phases/34-diagnostics-as-the-dock-model-s-seventh-store/34-UI-REVIEW.md`,
  `.planning/milestones/v1.3-phases/36-carried-spec-debt-and-stale-records/36-UI-REVIEW.md`,
  `.planning/milestones/v1.5-phases/QD-47-port-facts-read-from-the-description/47-UI-REVIEW.md`,
  `.planning/milestones/v1.5-phases/QD-49-gates-as-the-dock-model-s-eighth-store-one-gate-state-vocabulary/49-UI-REVIEW.md`,
  `.planning/milestones/v1.6-phases/QD-55-a-port-card-is-a-model-row-not-a-view-join/55-UI-REVIEW.md`,
  `.planning/milestones/v1.6-phases/QD-56-the-gate-registry-watch-becomes-the-dock-model-s-third-feed/56-UI-REVIEW.md`,
  `.planning/milestones/v1.2-phases/25-session-only-simulator/25-UI-REVIEW.md`,
  `.planning/milestones/v1.2-phases/26-headless-dock-model/26-UI-REVIEW.md`
- `AGENTS.md` (sections 1, 5a, 6, 7a, 9, 13, 13a, 14, 15, 16)
- `spec/overview.md` ("Entry points"), `spec/behaviors/28-devtools-screens.md`, `spec/behaviors/25-inspection.md`,
  `spec/behaviors/35-effect-ui.md`, `spec/devtools-spec/01-shell.md`, `spec/devtools-spec/02-screens.md`
- `packages/devtools/package.json`, `packages/devtools/src/index.ts`, `packages/devtools/src/react/index.ts`,
  `packages/devtools/src/react/DevtoolsDock.tsx`, `packages/devtools/src/react/DecisionLog.tsx`,
  `packages/devtools/src/react/Lens.ts`, `packages/devtools/src/react/useLens.ts`,
  `packages/devtools/src/react/QuestionsPanel.tsx`, `packages/devtools/src/react/theme.ts`
- `packages/devtools/src/model/DockModel.ts`, `packages/devtools/src/model/DockSession.ts`,
  `packages/devtools/src/model/LensSession.ts`, `packages/devtools/src/model/Source.ts`,
  `packages/devtools/src/model/StreamSource.ts`, `packages/devtools/src/model/Diagnostics.ts`,
  `packages/devtools/src/model/Wiring.ts`, `packages/devtools/src/model/PortCalls.ts`,
  `packages/devtools/src/model/PortCards.ts`, `packages/devtools/src/model/TimelineFeed.ts`,
  `packages/devtools/src/model/ModelBounds.ts`, `packages/devtools/src/model/DropLedger.ts`
- `packages/core/src/GateRegistry.ts`, `packages/core/src/DecisionOutcome.ts`, `packages/core/src/Decision.ts`,
  `packages/core/src/SeededDecision.ts`, `packages/core/src/UntrustedDecode.ts`
- `packages/react/src/GateWriter.ts`, `packages/react/src/QadiProvider.tsx`
- `packages/effect-ui/src/Gates.ts`, `packages/effect-ui/src/GateRegistration.ts`, `packages/effect-ui/src/Reading.ts`,
  `packages/effect-ui/package.json`
- `node_modules/effect/dist/ui/Mount.d.ts`, `node_modules/effect/dist/ui/html/BrowserHost.d.ts`,
  `node_modules/effect/dist/ui/kit/VirtualList.d.ts`, `node_modules/effect/dist/ui/kit/Tabs.d.ts`
- `pnpm-workspace.yaml` (`peerUi`), `tsconfig.build.json`, `tsconfig.json`, `package.json` (`check`, `example`,
  `mutation`), `stryker.devtools.mjs`
- `scripts/check-house-style.mjs`, `scripts/lib/signature-leaf-scan.mjs`, `scripts/check-api-surface.mjs`,
  `scripts/check-package-install.mjs`, `scripts/check-devtools-claims.mjs`, `scripts/check-dod-table.mjs`,
  `scripts/surface-diff.mjs`, `scripts/next-id.mjs`
- `examples/nextjs-newsroom/src/client/Dock.tsx`, `examples/nextjs-newsroom/test/dock-wiring.test.tsx`,
  `examples/nextjs-newsroom/e2e/lens.spec.ts`, `examples/nextjs-newsroom/e2e/decision-log.spec.ts`,
  `examples/effect-ui-newsroom/`
- `CONTRIBUTING.md` (Playwright host routes, Phase 120 D-23)

</canonical_refs>
