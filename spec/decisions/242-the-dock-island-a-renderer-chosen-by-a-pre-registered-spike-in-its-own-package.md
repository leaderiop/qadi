# ADR-QD-242 — The dock island: a renderer chosen by a pre-registered spike, in its own package

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-242                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-099, ADR-QD-173, ADR-QD-193, ADR-QD-053, ADR-QD-047, ADR-QD-241 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-06): records the peer-range probe gate 14 runs and why the separate package stands (CCR-QD-544)<br>1.1 (2026-12-06): the pre-stated surface list also names gateLinkReason and explanationTopOf (CCR-QD-544)<br>1.0 (2026-12-05): accepted, with the spike's criteria and decision rule pre-registered before any spike code (CCR-QD-544) |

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
- **The top layer.** The shell host and the lens overlay host use `popover="manual"` and `showPopover()` where the platform has
  it, so they paint above host content and host modals without a z-index contest, and otherwise `position: fixed` at the
  maximum `z-index`. A Chromium check opens a host `<dialog>` with `showModal()` and records whether the dock stays operable, and
  this record states the result.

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

Filled by plan 16.

## Renderer import set

Filled by plan 16.

## Related

[ADR-QD-047](./047-a-headless-devtools-model.md), [ADR-QD-053](./053-a-gate-can-be-found.md),
[ADR-QD-099](./099-entry-points-are-a-closed-list.md), [ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md),
[ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md),
[ADR-QD-230](./230-the-effect-ui-binding-asks-for-decisions-as-queries.md),
[ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md),
[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).
