# ADR-QD-242 — The dock island: a renderer chosen by a pre-registered spike, in its own package

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-242                                                       |
> | Revision       | 1.13                                                               |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-099, ADR-QD-173, ADR-QD-193, ADR-QD-053, ADR-QD-047, ADR-QD-241; amended 2026-12-07 (ADR-QD-245: the `#mount` condition and the reading wrappers); amended 2026-12-07 (ADR-QD-246: the `effect-ui/` import row and the `#timeTravel` condition); amended 2026-12-08 (ADR-QD-247: a second page-storage key); amended 2026-12-10 (ADR-QD-248: the Access tab and the `dock-panel-words` rule); amended 2026-12-10 (ADR-QD-248: the `#sandbox` condition and the `sandbox/` and `banner/` import rows); amended 2026-12-14 (ADR-QD-251: the carried known gap judged against the large-feed benchmark) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.13 (2026-12-15): Renderer import set: the Effect UI wrapper and the time-travel files import effect/ui; the renderer imports none (CCR-QD-622)<br>1.12 (2026-12-15): Reconciled with the code: the shell's fixed position is the pill's and the dock's (section 6), and an as-built note names the island's later names (section 7) (CCR-QD-622)<br>1.11 (2026-12-14): Note: the known gap carried to the large-feed benchmark is judged in ADR-QD-251's Measured section; the rate_500 frame p95 passes there in run 2 (CCR-QD-608)<br>1.10 (2026-12-10): Note: amended by ADR-QD-248, the #sandbox condition, the sandbox/ and banner/ import rows and the effect-ui/ row's reach to the @qadi/effect-ui root (CCR-QD-565)<br>1.9 (2026-12-10): Note: amended by ADR-QD-248, the Access tab and the dock-panel-words rule (CCR-QD-568)<br>1.8 (2026-12-08): Note: amended by ADR-QD-247, a second page-storage key and sessionStorage under the on-demand mount (CCR-QD-561)<br>1.7 (2026-12-07): Note: amended by ADR-QD-246, the effect-ui import row and the #timeTravel condition (CCR-QD-557)<br>1.6 (2026-12-07): Note: amended by ADR-QD-245 (CCR-QD-551)<br>1.5 (2026-12-06): Owner decisions 2026-12-06 (CCR-QD-544): the shell host is position: fixed and only the lens overlay is a popover (section 6 and Host modals amended); the pill's one text node is qadi, its glyph, counts and chord are generated content, and its accessible name is Qadi devtools: counts. Open with chord.<br>1.4 (2026-12-06): records the host-modal behaviour measured in Chromium, and the findings of the plain-page run (CCR-QD-544)<br>1.3 (2026-12-06): records the spike's measurements, the verdict (react) and the renderer's import set (CCR-QD-544)<br>1.2 (2026-12-06): records the peer-range probe gate 14 runs and why the separate package stands (CCR-QD-544)<br>1.1 (2026-12-06): the pre-stated surface list also names gateLinkReason and explanationTopOf (CCR-QD-544)<br>1.0 (2026-12-05): accepted, with the spike's criteria and decision rule pre-registered before any spike code (CCR-QD-544) |

---

## Context

The dock is a React component of `@qadi/devtools`, `DevtoolsDock`, rendered into the host's own DOM. That placement has three
limits a host meets at once (DVISL-01 to DVISL-09).

- **It is light DOM.** A host stylesheet reaches the dock and the dock's styles reach the host, and the dock is part of the
  host's tree, so the host's own React, Effect UI or plain page must carry a React dock to show a panel.
- **It pushes the host's layout.** The dock reserves room with a spacer the host adds, so opening it moves the page it is
  meant to observe.
- **Its tabs are buttons and its log is a list.** There is no `tablist`, no `grid`, no roving focus and no live region with a
  rule, so a keyboard or screen-reader user cannot work a 5,000-record log.

Phase 121 made the model public (`makeDockModel`, [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)),
so a shell that is not the React dock can read every store. What is open is which renderer that shell uses, and where it
lives. Both questions have a plausible wrong answer chosen by taste: Effect UI because it is the house binding, or React because
the dock is React today. `effect/ui` is `@stability unstable` and tilde-pinned, and the React dock has an 89 KB floor against
Effect UI's measured 104 KB, so the choice has a cost either way, and a cost that is argued after it is measured proves
nothing. This record fixes the criteria first, as [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)
point 6 did for the model's benchmarks, and chooses the package home on the peer-range fact that does not depend on the verdict.

## Decision

**The dock becomes an island: one function, `mountDevtools(element, options)`, that mounts it into an open shadow root, in a
new package `@qadi/devtools-ui`. The renderer behind the function is chosen by a spike whose criteria are committed before any
spike code exists, and the choice is a rule applied to the measurements, not a judgement.** Eight points follow, each with
what it rejects.

### 1. One renderer seam, two candidates, the loser deleted

`@qadi/devtools-ui` defines a package-private `IslandRenderer` interface. Given the dock's open `ShadowRoot`, the built
`DockModel`, the shell state and the island's own sessions, it renders into the root inside a `Scope` and returns nothing.
Everything else is written against the seam and does not know which renderer is behind it: `mountDevtools`, the shadow root,
the styles, the preferences, the keyboard toggle, the lens, the model's new stores and the two wrappers.

The spike implements the seam twice. The Effect UI candidate uses `effect/ui`, `effect/ui/html`'s `BrowserHost` and
`effect/ui/kit`'s `VirtualList` and `Tabs`. The React candidate uses `react-dom/client`'s `createRoot` on a child of the shadow
root, with the virtual window computed by a pure function and no virtualization library. Both render the same spike scope: the
pill, the open shell docked bottom and right, the tablist with the seven tabs, a 5,000-row log grid, the status strip and one
empty state. The losing candidate's code is deleted when the verdict is recorded.

Rejected: spiking Effect UI alone and porting to React only on failure, because the fallback would then be measured on a
different harness from the one that judged Effect UI, and the development-versus-production comparison would exist for one
renderer only; keeping both renderers shipped behind an option, because that is two view layers of one dock.

### 2. Pre-registered criteria

These are fixed here, and committed as data in `.planning/phases/QD-122-dock-island/spike/criteria.json` in the same commit as
this record, before any file under `packages/devtools-ui/spike/` exists. Git order is the proof. A criterion fixed after a
measurement proves nothing (the rule of v1.3 and v1.12, and of [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md) point 6).

**The measurement host** is the development host (macOS), Chromium from Playwright 1.65.0 headless, Vite 8.1.5 (`vite build
--lib`, production mode, minified) and the repository's pinned versions only, with no bump. **Every criterion is judged on the
Effect UI candidate**; the React candidate is measured on the same harness for the record, and a value recorded for it is never
judged.

**Bounds are inclusive**, stated with their operator in `criteria.json`: a measured value exactly equal to a bound passes. **A
measure with no value in the results is a miss, never a pass**, and the verdict step prints it as `MISS`. The rule depends on
all five criteria and not on their order, which is C1, C2, C3, C4, C5.

| Criterion | What it judges | Measures (Effect UI candidate) |
| --------- | -------------- | ------------------------------ |
| **C1**, interactive at 50 and 500 records/s | A 5,000-record backlog is accepted through the model's bulk insert, then live records arrive at 50 records/s for 10 s and at 500 records/s for 10 s, through `nextFrame` batching. During each run the harness performs 60 forced scroll steps of 2,000 px and 60 ArrowDown presses on the focused grid row, unthrottled | at each rate: frame duration p95 `<=` 33.4 ms; keypress-to-paint of the newly focused row p95 `<=` 100 ms; no long task over 200 ms (`<=` 200 ms); at most 100 row elements in the shadow root at any sample (`<=` 100); the focused row keeps focus across the run |
| **C2**, gzip budget against the measured floor | The Effect UI candidate's bundle: the spike scope plus the model and `sourceFromStream` | at most 140 KB gzip (`<=` 140), which is 1.35 times the measured 104 KB floor |
| **C3**, Story and Play coverage of the shell | Every shell state of the spike scope has a Story and every listed path has a Play test, under `effect/ui/testing` with no DOM | no required story missing and no required play failing |
| **C4**, keyboard and axe inside the shadow root | In Chromium, a keyboard-only path works with a visible focus indicator inside the open shadow root, and `@axe-core/playwright` scoped into the shadow root reports no violation at the WCAG 2.1 A and AA tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) | on each of the two mount routes: the keyboard path works, and zero axe violations |
| **C5**, development against production on one scenario | One fixed scenario runs against the development build and the production build (`#ui/dev` off) | the two builds are proven different, and no difference changes behaviour |

**C1's recorded run.** A 4x CPU throttle run is recorded and not judged.

**C2's recorded value.** The React candidate's bundle is recorded against its 89 KB floor and not judged.

**C3's lists.** The thirteen required stories are `pill`, `open_bottom`, `open_right`, `resized`, `tab_log`, `tab_inspector`,
`tab_policies`, `tab_roles`, `tab_services`, `tab_simulator`, `tab_guards`, `empty_state` and `lens_on`. The four required
plays are the toggle by key code from pill to open and back (`toggle_key_code_pill_open_back`), ArrowLeft, ArrowRight, Home and
End across the tablist (`tablist_arrows_home_end`), ArrowUp, ArrowDown, Home, End, PageUp and PageDown in the grid with focus kept
by entry key (`grid_keys_focus_by_entry_key`), and Enter to inspect (`enter_inspects`). A state that cannot be expressed fails
C3. The harness computes both counts against these lists and never against a list of its own.

**C4's two mount routes.** `BrowserHost.mountEffect` into a container inside an existing shadow root (what `mountDevtools`
does) and a `defineElement` element with `shadow`. The keyboard path is: Tab to the pill, Enter opens, arrows across tabs, Tab
into the grid, ArrowDown five times, Enter inspects, Escape returns.

**C5's scenario and its validity.** The scenario is a backlog of 5,000, a switch to a source that ends `Refused { status: 403 }`,
and the C4 keyboard path. Recorded: the shadow root serialised after each step, the live-region texts and the console. Pass:
identical DOM and texts; any difference is listed with its explanation, and a difference that changes behaviour fails. This is
a Playwright run against built bundles, not the test suite, so AGENTS.md section 13a's rule never to run the suite under
`NODE_ENV=production` is untouched.

C5 is judged only on a proven pair of builds. The production build is the one with `#ui/dev` off: `#ui/dev` resolves
`effect/dist/ui/internal/devOn.js` by default and `devOff.js` under the `production` condition (`node_modules/effect/package.json`).
The harness therefore proves that the development bundle carries code only `devOn.js` holds, and that the production bundle
carries none of it. Without that proof the two builds may resolve the same file and C5 compares a build with itself, so a missing
or false proof is a `MISS`, never a pass.

**Records are printed and never judged.** The 4x throttle run and the React bundle against its floor are `records` in
`criteria.json`, each carrying `recorded_not_judged: true`; a `measures` entry carries no such marker. The verdict step judges
`measures` only.

### 3. The decision rule

**Effect UI is the renderer if and only if it passes C1 to C5. Otherwise the renderer is React in a shadow root.** Both outcomes
are pre-approved by the roadmap, and the React island is a recorded, acceptable outcome and not a failure. The criteria are not
retuned after a measurement, and a miss is recorded as a miss. If the React candidate itself misses C1, the fallback is still
taken and the miss is carried to the large-feed benchmark of the last phase of the milestone as a known gap, recorded in
this record. The harness prints the verdict computed from `criteria.json` against its `results.json`; nobody reads it off a
chart.

### 4. Where the spike lives

The harness and both candidates live in `packages/devtools-ui/spike/`, outside `src`, outside the package's `files` and outside
`tsconfig.src.json`, run by a package script. The criteria, the raw results and the verdict are committed to
`.planning/phases/QD-122-dock-island/spike/` and summarised in this record's Measured section. At the verdict the spike directory
is deleted, and the harness's shape is described here so the large-feed benchmark can rebuild it. `@axe-core/playwright` 4.14.1 is
added as a development dependency of the spike and of the plain-page example: it is the one new dependency the research cleared.
Playwright and Vite stay at their pinned versions.

### 5. The package home: `@qadi/devtools-ui`, in either outcome

The island is a separate package whichever renderer wins, and gate 14 (`node scripts/check-package-install.mjs`) confirms it. The Effect UI wrapper imports `effect/ui`
whichever renderer wins, and `effect/ui` is `@stability unstable` and tilde-pinned (`catalog:peerUi`, `effect: ~4.2.0`, as
`@qadi/effect-ui` is). One package has one `peerDependencies.effect`, so a subpath of `@qadi/devtools` would either force every
headless consumer (a React host, the command line, a server aggregator) onto `~4.2.0`, or admit an `effect` minor under `^4.0.0`
in which the island's imports break silently. The roadmap's fallback, a subpath only if a published-install probe in gate 14
shows no breakage, is still run: gate 14 installs the packed packages against `effect` 4.2.x (which must pass) and records what a
subpath would admit, and the result is written into this record by amendment when it runs. It cannot pass while any file of the
package imports `effect/ui`, so the separate package stands.

The package has three entry points, a closed list ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)):

| Entry point | Holds |
| ----------- | ----- |
| `@qadi/devtools-ui` | `mountDevtools`, `MountDevtoolsOptions`, `DevtoolsHandle`, `ShellOptions`, `ToggleKey`, `ThemeChoice`, `DockPlacement` |
| `@qadi/devtools-ui/react` | `QadiDevtools` and `QadiDevtoolsProps`, a thin `"use client"` React wrapper over `mountDevtools` |
| `@qadi/devtools-ui/effect-ui` | `devtoolsMount`, an `effect/ui` `Mount` that calls `mountDevtools` in `Effect.acquireRelease` |

`@qadi/devtools-ui/react` keeps React out of the root's graph when the renderer is Effect UI, and
`@qadi/devtools-ui/effect-ui` keeps `effect/ui` out of the root's graph when the renderer is React. Its `package.json` depends on
`@qadi/core` and `@qadi/devtools` as `workspace:^`, peers `effect` at `catalog:peerUi`, and holds `react` and `react-dom`
(`>=19.2.4`) as peers that are optional when the renderer is Effect UI (only `./react` needs them) and required when it is
React (the root needs them). `@qadi/devtools` keeps `catalog:peer`.

The wrapper lives in this package and not in `@qadi/devtools/react`, because the wrapper imports `mountDevtools` and
`@qadi/devtools-ui` depends on `@qadi/devtools`: the other placement is a dependency cycle between the two packages. DVISL-08's
location is rewritten with this record, from `@qadi/devtools/react` to `@qadi/devtools-ui/react`; its intent, a thin React
wrapper beside an Effect UI wrapper with the heavy React dock gone from hosts, holds.

Rejected, each for its own reason:

- **A subpath `@qadi/devtools/island`.** The peer-range reason above.
- **The Effect UI wrapper in `@qadi/effect-ui`.** A production binding would depend on a development tool.
- **Renaming the model package so the island can take the `@qadi/devtools` name.** It undoes the public model at `@qadi/devtools`
  for no gain.
- **`@qadi/devtools-island` and `@qadi/dock` as names.** The first is implementation jargon in an adopter-facing name, the
  second drops the devtools association the documentation and the presets lean on.

### 6. The shadow-root rules

- **An open root only.** `mode: "open"`; a closed root breaks Playwright, axe and the lens. Every ARIA id reference stays inside
  one root.
- **One host element per mount.** `mountDevtools` creates one host element inside the element it is given, attaches the root to
  it, builds the model with `makeDockModel({ nextFrame })` in a scope it owns, and returns `{ configure, unmount }`. A second
  mount on the same element throws with a message naming the element. The record of mounts is a module-scope `const WeakMap`
  keyed by element, with no `let`, so the module-state budget is unchanged, and `unmount` deletes the entry, so React
  StrictMode's mount, unmount, mount works. No branch in `mountDevtools` decides an authorization question.
- **One constructable stylesheet, a fallback, nothing inline.** The island's CSS is one text adopted through
  `adoptedStyleSheets` (a `CSSStyleSheet` built with `replaceSync`) on the dock's root and on the lens overlay's root. When
  `adoptedStyleSheets` is absent or constructing the sheet throws, the same text goes into one `<style>` element in the root,
  carrying the host's CSP nonce when given. No `style` attribute string and no `setAttribute("style", …)` anywhere in the
  package, because a strict `style-src` refuses them: dynamic geometry is written through the CSSOM
  (`element.style.setProperty`), which a content security policy does not govern.
- **No style leaks in or out.** `:host { all: initial; }`, the root restates its font, colour, line height, box sizing and
  colour scheme, sizes are `px` and never `rem`, and the island writes no global style.
- **The top layer.** The shell's two boxes, the pill (`.qd-pill`) and the open dock (`.qd-dock`), are `position: fixed` at the
  maximum `z-index` inside the root, and the host element they sit in takes no position of its own; the lens overlay's host is a `popover="manual"`
  shown with `showPopover()` where the platform has it, so the overlay paints above host content without a z-index contest. A host
  modal opened with `showModal()` makes the dock inert until it closes, whichever of the two the shell is: that is the host's choice,
  measured in Chromium and recorded under "Host modals" below. (Revision 1.4 amends this bullet: it once made the shell host a
  popover as well, which the build never did and the measurement shows would not have kept the dock operable.)

> Superseded 2026-12-15 (CCR-QD-622): "The shell host is `position: fixed` at the maximum `z-index`". The host element `mountIsland`
> creates (`packages/devtools-ui/src/Mount.ts`) carries no style; the fixed position and the maximum `z-index` are the `.qd-pill`
> and `.qd-dock` rules of `packages/devtools-ui/src/styles/Stylesheet.ts`. "Host modals" below keeps the owner's wording of the
> same decision: the shell is not a popover.

Rejected: a fixed `z-index` alone, which loses to any host modal in the top layer; making the dock a modal, which would trap the
host.

### 7. The surface the island reads, stated before it is built

The island is another package, so it imports only the model's public names ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)).
The list of names a file under `packages/devtools/src/react/` imports from `../model/*` that `packages/devtools/src/index.ts`
does not export today, computed from the source before any edit and excluding the hooks that stay in `@qadi/devtools/react`
(`useTimeline`, `useDiagnostics`, `useSimulationSession`, `useStoreSnapshot`, `useConfigured`, `useScoped`), is twenty-six names:

| Module | Names |
| ------ | ----- |
| `model/Catalogue.ts` | `policyLabel` |
| `model/Gates.ts` | `displayOfGateState`, `isLocatable`, `locatableIds` |
| `model/HeldChoice.ts` | `heldIndex`, `heldValue` |
| `model/HydrationView.ts` | `HydrationDropsView`, `unwiredHydration` |
| `model/Inspect.ts` | `readOutcome` |
| `model/PortCards.ts` | `CallsView`, `CardTone`, `PortCardRow` |
| `model/Replay.ts` | `erasedInputOf` |
| `model/RoleTree.ts` | `grantPath`, `roleSummary` |
| `model/StopLedger.ts` | `StopLedger`, `announcesStop`, `noStops`, `recordStop`, `stoppedKey` |
| `model/Verdict.ts` | `DisplayState`, `FAILURE_IS_NOT_A_DENIAL`, `displayOfNodeStatus`, `displayOfVerdict`, `withheldSentence` |
| `model/WhatIf.ts` | `isChanged` |

The names this phase adds to `@qadi/devtools`: `ConnectionView` (the model's closed view of the source's connection),
`DockExplanation` (the closed explanation of an empty or failed dock), `ExplanationText`, `explanationText` and
`explanationFix` (its words and its fix), `GateDecisionLink`, `gateDecisionLink` and `gateLinkReason` (the join from a gate to the decision it
renders, and the words for a gate with no link), `explanationTopOf` (the first level of that decision's explanation),
`redecidedGates` (the gates whose last decision id changed between two snapshots), and `makeExternalStore` and
`ExternalStore`, so that the island's own sessions use the model's store and its listener isolation
([ADR-QD-177](./177-one-throwing-listener-cannot-silence-the-rest.md)) and not a second store implementation.

The removals from `@qadi/devtools/react`: `DevtoolsDock` and `DevtoolsDockProps`, with no alias.

The names of the new package: `mountDevtools`, `MountDevtoolsOptions`, `DevtoolsHandle`, `ShellOptions`, `ToggleKey`,
`ThemeChoice` and `DockPlacement` at the root, `QadiDevtools` and `QadiDevtoolsProps` at `./react`, and `devtoolsMount` at
`./effect-ui`.

Any addition a later plan of the phase records joins this list, and the surface comparison at the end of the phase
(`scripts/surface-diff.mjs`) must equal it.

*As built (2026-12-15, CCR-QD-622).* The lists above are the phase's pre-statement and stay as written. Later phases added to the new
package: `DevtoolsLoad` at the root ([ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md)),
and `devtoolsTimeTravel`, `DevtoolsTimeTravel` and `TimeTravelOptions` at `./effect-ui`
([ADR-QD-246](./246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md)). `spec/overview.md`'s
`@qadi/devtools-ui` rows name the current surface.

### 8. Amendments to older records

[ADR-QD-099](./099-entry-points-are-a-closed-list.md): a new package and its two non-root entry points.
[ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md): the headless interface is the model, and the island is one
shell over it. [ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md): the island drives the lens, and its
overlay lives outside the dock's root. [ADR-QD-053](./053-a-gate-can-be-found.md): the dock is no longer a React component of
`@qadi/devtools`. [ADR-QD-047](./047-a-headless-devtools-model.md): the `@qadi/devtools/react` list loses the dock.
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md):
the model gains a `connection` store and an `explanation` store, so its list of stores grows from thirteen to fifteen, and
BEH-QD-700's list grows with it. Each gets a dated note naming this record, and the gate-instance decision id is its own record.

## Consequences

**Breaking for `@qadi/devtools`**, with a changeset and an upgrade note naming the replacement: `DevtoolsDock` and
`DevtoolsDockProps` leave `@qadi/devtools/react`, and the dock's tabs become a `tablist`.

**The verdict is a computation.** A criterion fixed here cannot be retuned, and a measure with no value cannot pass. A future
reader can read the criteria, the results and the rule, and recompute the verdict without trusting this record's prose.

**The seam outlives the spike.** `IslandRenderer` stays, with one implementation, as the boundary the closed renderer import set
holds; the renderer directory is the one place a renderer's imports are allowed.

**Records amended.** The six records of point 8.

## Alternatives considered

- **Decide the renderer by preference.** Rejected: Effect UI is unstable and costs 104 KB, React is 89 KB and known, and each is
  right for a reason a measurement can confirm or refuse.
- **Fix the criteria after the spike.** Rejected in point 2: a criterion fixed after a measurement proves nothing.
- **Ship both renderers.** Rejected in point 1.
- **Keep the dock in `@qadi/devtools`.** Rejected in point 5 on the peer range, and because the light-DOM and spacer limits are
  properties of that placement.

## What enforces it

`criteria.json` is read by the harness and the verdict step, which prints `MISS` for a measure with no value. The git order of
the first commit that touches `criteria.json` and every commit that touches a spike file is the proof that the criteria came
first. The island's closed renderer import set is held by a house-style rule written in the phase, and the open-root and
no-inline-style rules by tests and an invariant each.

## Peer-range probe

Gate 14 (`scripts/check-package-install.mjs`, `pnpm spec:package`) packs `@qadi/devtools-ui` beside `@qadi/core` and
`@qadi/devtools`, installs the tarballs into a sandbox against the workspace's `effect`, reads the packed manifests and prints
both peer ranges. It fails unless the island's is a plain tilde range that admits the installed `effect` version, and its
reading of a range runs against planted cases first on every run. The result when it ran, on `effect` 4.2.0:

```
@qadi/devtools-ui peer effect ~4.2.0
@qadi/devtools peer effect ^4.0.0
```

The probe passes, and the separate package stands. A subpath of `@qadi/devtools` would put `@qadi/devtools`' caret range
(`^4.0.0`) on files that import `effect/ui`, which is `@stability unstable` and may change in a minor release, so a host on
`effect` 4.3 would install cleanly and have the island's imports break silently. The island's tilde range makes the install
itself refuse that pairing. Widening it past 4.2.x is a change to `catalog:peerUi` made in the same change as the upgrade that
needs it.

## Measured

verdict: react

The renderer is React in a shadow root. The verdict was printed by `verdict.mjs` from the committed `criteria.json` and `results.json`, and the Effect UI
candidate missed two criteria as the criteria were written: C2 (the gzip budget) and C4 (both mount routes). No criterion, bound, measure or rule was changed
after a measurement, and every miss below is a miss.

**Host and inputs.** macOS 26.6.2 on an Apple M3 Pro, Node 26.13.0, Chromium 158.0.8127.18 (headless, from Playwright 1.65.0), Vite 8.1.5 (`vite build --lib`,
minified), `effect` 4.2.0, `react` and `react-dom` 19.3.1, `@axe-core/playwright` 4.14.1. `criteria.json` is the file committed with this record (git blob
`26f438bb522f30f432408492723603a2ef04b14c`, identical at plan 01's commit and at the verdict). The measured state, which holds both candidates and the harness, is commit
`65453d51d991c80e09b8936f174720a1db9f2e02`, and the spike directory is deleted in the commit after the one that records this section; `verdict.json` records the blob shas of both inputs.

**The printed lines.** Columns: criterion, measure, value, operator, bound, PASS or MISS, scope. Records have no verdict.

```
C1  frame_p95_ms             16.700000000000728  <=  33.4  PASS  rate_50
C1  keypress_to_paint_p95_ms 30.200000047683716  <=  100   PASS  rate_50
C1  long_task_max_ms         0                   <=  200   PASS  rate_50
C1  row_elements_max         25                  <=  100   PASS  rate_50
C1  focus_kept               true                ==  true  PASS  rate_50
C1  frame_p95_ms             33.399999999999636  <=  33.4  PASS  rate_500
C1  keypress_to_paint_p95_ms 62.60000002384186   <=  100   PASS  rate_500
C1  long_task_max_ms         0                   <=  200   PASS  rate_500
C1  row_elements_max         25                  <=  100   PASS  rate_500
C1  focus_kept               true                ==  true  PASS  rate_500
C2  effect_ui_gzip_kb        198.94              <=  140   MISS  bundle
C3  stories_missing          0                   ==  0     PASS  story_play
C3  plays_failing            0                   ==  0     PASS  story_play
C4  keyboard_path_ok         false               ==  true  MISS  mountEffect_in_shadow_root
C4  axe_violations           3                   ==  0     MISS  mountEffect_in_shadow_root
C4  keyboard_path_ok         false               ==  true  MISS  defineElement_shadow
C4  axe_violations           3                   ==  0     MISS  defineElement_shadow
C5  dev_build_has_dev_marker true                ==  true  PASS  dev_vs_prod
C5  prod_build_has_dev_marker false              ==  false PASS  dev_vs_prod
C5  behaviour_changing_diffs 0                   ==  0     PASS  dev_vs_prod
RECORD  C1  cpu_4x  cpu_throttle_4x  (the values are in the table below)
RECORD  C2  bundle  react_gzip_kb    213.93
verdict: react
```

**C1, unthrottled, 5,000-record backlog, 10 s per rate.** The `rate_500` frame p95 is 33.399999999999636 against a bound of 33.4: it passes because bounds are
inclusive, by a margin of one frame-timer step, and a rerun on another host could fall either side of it. Effect UI is judged; React is recorded.

| Rate | Candidate | Frame p95 (ms) | Keypress to paint p95 (ms) | Longest task (ms) | Most row elements | Focus kept |
| ---- | --------- | -------------- | -------------------------- | ----------------- | ----------------- | ---------- |
| 50 | Effect UI | 16.7 | 30.2 | 0 | 25 | yes |
| 50 | React | 16.8 | 26.7 | 0 | 24 | yes |
| 500 | Effect UI | 33.4 | 62.6 | 0 | 25 | yes |
| 500 | React | 16.8 | 58.3 | 0 | 24 | yes |

**C1, 4x CPU throttle, recorded and not judged** (the same scenario, one run per rate; a throttled run takes longer than 10 s to finish its 60
scroll steps and 60 presses).

| Rate | Candidate | Frame p95 (ms) | Keypress to paint p95 (ms) | Longest task (ms) | Most row elements | Focus kept | Presses seen to paint |
| ---- | --------- | -------------- | -------------------------- | ----------------- | ----------------- | ---------- | --------------------- |
| 50 | Effect UI | 66.8 | 169 | 92 | 25 | yes | 60 |
| 50 | React | 66.8 | 129 | 105 | 24 | yes | 60 |
| 500 | Effect UI | 133.3 | 10,579 | 149 | 27 | yes | 60 |
| 500 | React | 116.6 | 5,786 | 126 | 25 | no | 44 |

Under the throttle at 500 records/s neither candidate keeps up with its input: key presses queue behind the frame work and the landing row differs from the
unthrottled run (Effect UI ended on row 143, React's focus was lost on some frames and 16 presses never painted a new row). It is not judged, and it is
recorded for the large-feed benchmark of the milestone's last phase, which is where a renderer's behaviour at that load is judged.

**C2, gzip.** Production mode, minified, every dependency bundled, gzip level 9, KB of 1,024 bytes, on the size entry (the renderer, the island's mount and the
model's `sourceFromStream`, with no traffic harness). Effect UI 198.94 KB (bound `<=` 140, so a miss; measured floor 104), React 213.93 KB (recorded, floor 89).
The floors were measured without the model: a one-off build of the island's mount and `sourceFromStream` with no renderer is 131.24 KB gzip, and both
candidates carry it, which is why the floors under-stated both figures by about the same amount. The entries with the traffic harness are 189.57 KB (Effect UI)
and 204.42 KB (React).

**C3.** 13 required stories and 4 required plays, all expressed and passing under `effect/ui/testing` with no DOM: `stories_missing` 0, `plays_failing` 0.

**C4, keyboard path and axe, in production mode.** The path is the one this record states; each step must show a focus indicator (a computed outline of at
least 2 px). "Escape returns" holds when Escape neither traps nor loses focus and leaves the dock open, because the dock gives Escape a meaning only for the
lens and its popover. Both Effect UI routes and the React route behave the same way:

| Route | Keyboard path | Failed steps | Axe violations (rules) |
| ----- | ------------- | ------------ | ---------------------- |
| `mountEffect` in a shadow root (Effect UI) | not ok | `enter_opens`, `arrows_across_tabs` | 3: `label-content-name-mismatch` (the pill), `aria-allowed-attr` and `aria-required-parent` (the open log) |
| `defineElement` with `shadow` (Effect UI) | not ok | `enter_opens`, `arrows_across_tabs` | 3, the same rules |
| `createRoot` in a shadow root (React, recorded) | not ok | `enter_opens`, `arrows_across_tabs`, `enter_inspects`, `escape_returns` | 2: `label-content-name-mismatch`, `aria-required-children` |

`enter_opens` fails because the pill is removed when the dock opens and focus falls to the document, where the focus table of the UI specification puts it on the
selected tab; `arrows_across_tabs` follows from it. Tab into the grid, five ArrowDowns and the inspect step hold on both Effect UI routes. These are gaps of the
spike's candidates as built, recorded as misses because the criterion read them off the candidates as built; the renderer plans own the fixes.

**C5, development against production.** `dev-marker.mjs` ran on the exact bundles the scenario loaded: the development bundle carries 16 of the 17 strings
only `devOn.js` holds, the production bundle none. The scenario (5,000-record backlog, a switch to a stream the page answers with 403, the C4 keyboard path;
nine steps) ran against both builds, and the root's element counts, roles and names, texts, focus and both live regions were identical after every step, as
were the serialised markup and the console lines. `behaviour_changing_diffs` is 0 and no difference was listed.

**Known gap carried to the large-feed benchmark, judged there.** [ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md)'s
Measured section judges both items against criteria it fixed before any measurement, on the plain page's production build of the shipped React dock. The 4x
throttle at 50 records/s is its F4, input under a 4x throttle at 500 records/s is its F5, and the `rate_500` frame p95 is judged again under its F1. In
ADR-QD-251's run 1, the `rate_500` frame p95 missed by a floating-point remainder, as it had sat on its bound here, and F4's frame p95 missed at 116.7 ms
against 66.8. The cause was one defect of the model's sightings rail, not the renderer: each frame deep-compared every held policy. It was fixed, and in run 2
the `rate_500` frame p95 passes, at one frame, in all three repeats. Run 2's third repeat printed:

```text
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F4	frame_p95_ms	66.70000000000073	<=	66.8	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
```

F4 passes (50.1, 66.7 and 66.7 ms), one frame-timer step under its bound in two repeats. F5 passes: no press was dropped. The gap carried here is closed. What
ADR-QD-251 leaves open is its own known gap, F3, the heap measure.

> **Known gap carried to the large-feed benchmark.** The React candidate met every C1 bound at both rates unthrottled, so no unthrottled miss is carried. Two
> items are: the 4x throttle record above (a renderer's input latency at 500 records/s on a slow device), and the `rate_500` Effect UI frame p95 that sits on
> its bound.

**The harness, so the large-feed benchmark can rebuild it.** Every candidate is a `vite build --lib` of one entry in one mode into one file, with the mode
named by explicit `resolve.conditions` (`module`, `browser` and the mode) because `effect` chooses `#ui/dev` from its `package.json` imports and a `NODE_ENV`
define does not reach that choice. Playwright runs one worker on Chromium headless against `http://spike.test/`, routed to an empty page so the island's storage
works, loads each bundle with `addScriptTag`, and opens the dock with `Alt+Shift+KeyQ`. The traffic source is deterministic (record `i` is the same record
in every run): the backlog is the source's `backlog`, and the live stream emits once per animation frame as many records as the rate owes. The frame sampler is
one in-page `requestAnimationFrame` loop that records the frame delta, the row elements in the root (`[role=row][data-index]`, counted in every open root) and
the focused row's index at every frame, beside a `longtask` observer. Keypress to paint is the time from an ArrowDown's `keydown` timestamp to the end of the
first frame whose focused row differs, the end of the frame being a `MessageChannel` task posted from that frame's callback. The 60 scroll steps write
`scrollTop` of the grid's viewport, 2,000 px up from the tail, 80 ms apart, and the 60 ArrowDowns follow on a focused row, 80 ms apart. Axe runs through
`AxeBuilder.include({ fromShadowDom: [host, ...] })` with the four WCAG tags. The C5 comparison serialises the root after each step and judges element counts,
roles and names, texts, focus and live regions as behaviour. The gzip is a script outside `src` with `node:zlib`, run on bundles with no bare import left.

## Renderer import set

The renderer is React in a shadow root. Its directory imports exactly `react` and `react-dom/client` (`createRoot`), and nothing else from either package: no
`react-dom/server`, no `flushSync`, no virtualization library (the virtual window is the island's own pure function). The island's other modules import `effect`
namespace modules and `@qadi/devtools`'s public names, as they did before the verdict. The Effect UI candidate (`effect/ui`, `effect/ui/html` and
`effect/ui/kit`'s `VirtualList` and `Tabs`) is deleted, so no file of the renderer imports `effect/ui`. The package's Effect UI wrapper
does, as section 5 says it would whichever renderer won: `src/effect-ui/DevtoolsMount.ts` imports `effect/ui`'s `Component` and `Mount`,
and the time-travel files `effect/ui` and `effect/ui/html` (ADR-QD-246). What that does to the package's peer
range on `effect` is for the plan that sets the peers, not for this record.

> Superseded 2026-12-15 (CCR-QD-622): "so no file of the package imports `effect/ui` any more". Three files of
> `packages/devtools-ui/src/effect-ui/` import it (`DevtoolsMount.ts`, `TimeTravelLive.ts`, `Recorded.ts`); the renderer directory,
> `src/dock/`, imports none.

## Host modals

*Addendum, plan 28, 2026-12-06. Measured in Chromium on `examples/plain-page` (`e2e/csp-and-modal.spec.ts`).*

A host `<dialog>` opened with `showModal()` makes the dock inoperable until it closes. The plan's assumption, that the top layer would keep
the dock reachable beside a modal, is refuted:

- With the dialog open, a point on the collapsed pill hit-tests to the `dialog` (its backdrop), not to the pill, and a click there opens nothing.
- The toggle chord still toggles the dock. It is a capture-phase listener on `window`, and a keydown inside the dialog reaches it, so the dock
  opens. It is drawn under the backdrop and takes no pointer: a point on one of its tabs hits the `dialog`, and a click there selects nothing.
- Showing a popover after the modal does not change that. A `popover="manual"` host shown with `showPopover()` while the modal is open
  paints above the backdrop and still hit-tests to the `dialog`, because everything outside a modal dialog's subtree is inert, the top layer
  included. By the same rule the lens overlay's popover container, which takes a pointer elsewhere, would take none while a host modal is open (not measured separately).
- **The escape is the host's own: close the host dialog.** The dock is operable again the moment it closes, with its state (open or collapsed,
  selected tab) as the chord and the keys left it. A dock cannot lift a host modal's inertness, and making itself a modal would trap the host,
  which this record rejects above.

**Decided by the owner, 2026-12-06: the shell host stays `position: fixed` at the maximum `z-index`, and only the lens overlay is a
popover.** The shell was never built as a popover. A popover shell would paint above a modal's backdrop and still be inert, so the
interactive outcome is the same either way, and the code is kept as built. Under a host modal the dock is inert until the modal closes, which
is the host's choice. Where the earlier text of this record, or the phase's CONTEXT and UI-SPEC, call the shell host a popover, this
decision supersedes it. Phase 128's hostile-host journey re-checks the behaviour against it.

## Chromium findings

*Addendum, plan 28, 2026-12-06.*

- **A page rule for the host element beat `:host`.** `* { all: unset }` on a page makes the island's host inherit the page's serif, its
  30 px root size, its normal line height and its content-box model, because a page's own rule for an element wins over that element's `:host`
  rule, and everything in the root inherits from the host. The dock's computed styles differed from a reference captured without the page's
  stylesheet in `font-family`, `font-size`, `line-height` and `box-sizing`. The rule "the root restates its font, colour, line height and box
  sizing" is now carried by the first element of each tree (`.qd-root`, and the lens overlay's container), which no page selector reaches.
  The dock now equals the reference, and the page's own elements are unchanged by mounting it.
- **A 320 px dock width overflowed on two tabs.** The Policies tab's 200 px rail left the editor 103 px and both scrolled sideways, and the
  Simulator's wide input kept a 320 px minimum. Under 560 px the rail stacks above the editor, and the input's minimum is bounded by its panel.
  No element of the dock's root but the tablist scrolls sideways at 320 px on any of the seven tabs.
- **Axe, scoped into the dock's root at the four WCAG tags, passes** with the dock collapsed or open on each of its seven tabs and with the
  pick's popover open, in the light and the dark scheme. The collapsed pill first reported `label-content-name-mismatch`, because its visible
  text (`◆ qadi✓ 27✕ 15! 0Alt+Shift+Q`) was not contained in its accessible name. Decided by the owner, 2026-12-06: the button's only text node
  is `qadi`, and the glyph, the three counts, the dropped short form and the chord are generated content (`::before` with `content:
  attr(data-text)`), so axe reads no visible text beyond the word. The accessible name is `Qadi devtools: {allowed} allowed, {denied}
  denied, {failed} failed[, {dropped}]. Open with {chord}.`, which begins with that word and keeps the counts. The rule set and the scope are
  unchanged.

## Related

[ADR-QD-047](./047-a-headless-devtools-model.md), [ADR-QD-053](./053-a-gate-can-be-found.md),
[ADR-QD-099](./099-entry-points-are-a-closed-list.md), [ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md),
[ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md),
[ADR-QD-230](./230-the-effect-ui-binding-asks-for-decisions-as-queries.md),
[ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md),
[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

> **Note (2026-12-07, ADR-QD-245, CCR-QD-551).** The mount resolves through the package's `#mount` import: the on-demand mount under every condition but `development`, the eager mount under it. `QadiDevtools` reads the provider (`useProvidedDevtoolsFeed`) and `devtoolsMount` derives its questions from the gate registry and a catalog, so the wrappers no longer only forward. `@qadi/devtools-ui` gains `@qadi/http` as a dependency (for `devtoolsPath`) and `@qadi/react` as an optional peer used only by `./react`. `MountDevtoolsOptions` loses `unknownParents` and `reading` and gains `url`, `headers`, `subjectKey` and `onLoad`, and `DevtoolsHandle` gains `open`. The text above is history. See [ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).

> **Amended 2026-12-07 by ADR-QD-246 (CCR-QD-557): the `effect-ui/` import row and the `#timeTravel` condition.** The
> `effect-ui/` source row of the `devtools-ui-imports` rule admits `effect/ui/html` as a namespace import, because the page-pause
> unit reads `BrowserHost` and the export map has no deeper subpath; every other `effect/*` import in that directory stays as
> before, and the rule's planted violation for that directory becomes another `effect/ui/html*` path. `#timeTravel` is a second
> package `imports` condition beside `#mount`: the real time-travel layer under `development`, `Layer.empty` under every other
> condition. The pause control renders only when the host provides the time-travel layer, so a React host and a production build
> show none. If the unit is deferred, a dated addendum to ADR-QD-246 says so and this amendment lapses with it.

> **Amended 2026-12-08 by ADR-QD-247 (CCR-QD-561): a second island storage key, and `sessionStorage` under the on-demand mount.**
> The island no longer owns one key. Beside `qadi:devtools-ui:preferences` (placement, size and theme) it owns
> `qadi:devtools-ui:pins`, a versioned envelope decoded only by `decodeStoredPins` in `@qadi/devtools` (through core's
> `untrustedDecoder`), added alongside and not merged, so a refused pin list never takes the preferences with it. The backend is
> chosen by the mount and passed in, never read from an environment: `localStorage` under the `#mount` condition `development`
> (pins survive a restart) and `sessionStorage` under every other condition (pins end with the tab). A value that fails to decode
> is never overwritten until the viewer clears it. Owner-approved 2026-12-08; the "one key the island owns" wording above and the
> tests that state it are superseded. See [ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).


> **Amended 2026-12-10 by ADR-QD-248 (CCR-QD-568): the Access tab, and a rule for a panel's words.** `TabId` gains `"access"` after
> `"pins"`, so the tablist holds ten tabs ending `Pins`, `Access`, `Guards`, and Home and End stay `Log` and `Guards`; `TAB_ORDER`,
> `TAB_LABELS`, `TAB_COUNTS` and the stop card's table each gain their row, a compile error until they do. The tab's panel paints
> the model's words (`dockText.access`, `dockText.matrix`, `dockText.whoCan` and the `matrixText` and `whoCanText` sentences) as
> text nodes and decides nothing, and the house rule `dock-panel-words` holds that for each panel on its closed list: no ASCII
> letter in JSX text, in a string child or in the string value of `aria-label`, `aria-description`, `title`, `placeholder`, `alt`
> or `label`, read from the syntax tree with a planted violation per form on every run (INV-QD-478). The text above is history
> and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Amended 2026-12-10 by ADR-QD-248 (CCR-QD-565): the `#sandbox` condition and the sandbox's import rows.** `@qadi/devtools-ui`'s
> package `imports` map gains `#sandbox`, bound as `#timeTravel` is: `SandboxLive.ts` under `development`, `SandboxOff.ts`, a controller
> that refuses every command, under every other condition, so a production bundle holds no sandbox (INV-QD-501); `@qadi/react` and
> `@qadi/effect-ui` carry the same condition for their own seams. The tablist holds eleven tabs, `Access` and `Sandbox` after `Pins`
> and before `Guards`, and Home and End stay `Log` and `Guards`. The `devtools-ui-imports` rule gains two rows, `src/sandbox/`, the
> headless controller held to the set of `state/` (no `react*`, no `effect/ui*`, and not `@qadi/effect-ui`), and `src/banner/`, the
> banner's framework-free host, and the `src/effect-ui/` row now also reaches the `@qadi/effect-ui` root, an optional peer, and nothing
> else of it. The banner is one host on `body`, outside the dock's open root, written through the CSSOM like the rest of the island's
> geometry. The text above is history and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).
