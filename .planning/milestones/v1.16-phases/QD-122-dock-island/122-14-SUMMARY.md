---
phase: QD-122-dock-island
plan: 14
subsystem: devtools-ui
tags: [spike, effect-ui, harness, playwright, vite, virtual-list, tabs, define-element, c3, c5]

requires:
  - phase: QD-122-dock-island
    provides: "the pre-registered criteria.json (plan 04, commit 83e36c23); the IslandRenderer seam, mountIsland, the shell/pill/tabs/grid/strip/announcer state modules and the lens driver (plans 06 to 13)"
provides:
  - "packages/devtools-ui/spike/: Vite builds of the Effect UI candidate on both mount routes in a development and a production mode, a Playwright harness, a deterministic traffic source, and the C5 marker proof"
  - "spike/effect-ui/Dock.ts: the dock as one Effect UI component (pill, shell, separator, tablist over makeTabs, status strip, VirtualList grid, empty-state card, live regions)"
  - "spike/effect-ui/Renderer.ts: the IslandRenderer over the island's real mount, for BrowserHost.mountEffect and for defineElement with shadow"
  - "C3 measured: 13 Stories and 4 Plays under effect/ui/testing, no DOM, all expressed and passing"
  - "C5 precondition measured: the development bundles carry a #ui/dev marker and the production bundles carry none"
  - ".planning/phases/QD-122-dock-island/spike/partial-effect-ui.json: dev_vs_prod and story_play scopes plus notes"
affects: [QD-122 plan 15 (React candidate on the same harness), plan 16 (C1, C2, C4, C5 measurement and the verdict)]

actuals:
  tokens: 17500
  tasks: 3
  commits: 4

tech-stack:
  added: ["@axe-core/playwright 4.14.1 (devDependency, registry-checked)", "@playwright/test 1.65.0 (devDependency)", "vite 8.1.5 (devDependency)"]
  patterns: ["a candidate is a pure projection of one snapshot, events out, applied to the island's own state modules", "dynamic geometry and focus as Mounts (CSSOM setProperty, focus()), never inline style text", "partial results merged by one helper, never written by hand"]

key-files:
  created:
    - packages/devtools-ui/spike/README.md
    - packages/devtools-ui/spike/tsconfig.json
    - packages/devtools-ui/spike/vite.config.ts
    - packages/devtools-ui/spike/vitest.config.ts
    - packages/devtools-ui/spike/playwright.config.ts
    - packages/devtools-ui/spike/harness/build.mjs
    - packages/devtools-ui/spike/harness/run.mjs
    - packages/devtools-ui/spike/harness/dev-marker.mjs
    - packages/devtools-ui/spike/harness/partial.mjs
    - packages/devtools-ui/spike/harness/partial.d.mts
    - packages/devtools-ui/spike/harness/traffic.ts
    - packages/devtools-ui/spike/harness/page.html
    - packages/devtools-ui/spike/harness/measure.spec.ts
    - packages/devtools-ui/spike/effect-ui/Dock.ts
    - packages/devtools-ui/spike/effect-ui/Renderer.ts
    - packages/devtools-ui/spike/effect-ui/ShellHost.ts
    - packages/devtools-ui/spike/effect-ui/Shell.stories.test.ts
    - packages/devtools-ui/spike/effect-ui/Styles.ts
    - packages/devtools-ui/spike/effect-ui/boot.ts
    - packages/devtools-ui/spike/effect-ui/entry.ts
    - packages/devtools-ui/spike/effect-ui/entry-element.ts
    - .planning/phases/QD-122-dock-island/spike/axe-playwright-registry.json
    - .planning/phases/QD-122-dock-island/spike/partial-effect-ui.json
    - .planning/phases/QD-122-dock-island/122-14-base.sha
  modified:
    - packages/devtools-ui/package.json
    - pnpm-lock.yaml

key-decisions:
  - "The marker set is every devOn.js literal of at least 12 characters absent from devOff.js and absent from every other file of effect's dist; the first rule alone let in two generic literals a production bundle also carries (harness fix, criteria untouched)."
  - "The toggle key is read by code through HtmlSubscription.onDocument, because HtmlSubscription.shortcuts matches on key; the island matches on event.code."
  - "The package's own vitest is a separate copy at the base lock, so the spike's Stories run from the repo root."

patterns-established:
  - "C3 reads required_stories and required_plays from criteria.json when the file runs, so a state the file does not express is counted missing"
  - "A Story acknowledges each mount the view started (expectMount) or the end check fails"

requirements-completed: []

duration: multi-session
completed: 2026-12-06
status: complete
commits: 4
plan_head_before: 73750a90b46318d7c6c90531d28f7336145c82bc
plan_head_after: 104ef4113ac388ae42026d403e000f72b90f28a6
---

# Phase QD-122 Plan 14: The spike harness and the Effect UI candidate Summary

**The Effect UI candidate renders the island's real shell on both mount routes (`BrowserHost.mountEffect` and `defineElement` with `shadow`), with a Vite/Playwright harness, a C5 dev-versus-production marker proof, and every C3 Story and Play expressed and passing with no DOM.**

## What was done

- Task 1 (`8ebc9eed6`): `npm view @axe-core/playwright@4.14.1` recorded before any install, then the lockfile integrity compared to it.
- Task 2 (`b121d6cda`): the harness, the candidate and the tracer slice, through Chromium.
- Task 3 (`4735d42aa`): the candidate's remaining states, the C3 Stories and Plays, both routes checked in Chromium in both modes.
- Fix (`104ef4113`): the lockfile reduced to the three devDependencies (see Deviations).

## Registry gate (Task 1)

`spike/axe-playwright-registry.json`, from `npm view @axe-core/playwright@4.14.1`:

```json
{
  "version": "4.14.1",
  "dist.integrity": "sha512-cSN1ijrWLnlOof22sPN4RtWGSoPpt7GzOVyOKomyhnPsy1fPNoRdBiJAUziuCRs8KoK50kKufiMUFt7itAuwOg==",
  "repository.url": "git+https://github.com/dequelabs/axe-core-npm.git",
  "maintainers": ["dqlabs <labs@deque.com>", "wilcofiers <wilcofiers@gmail.com>", "dylanb <dylan@barrell.com>", "npmdeque <axe@deque.com>", "stephendeque <stephen.mathieson@deque.com>"],
  "dependencies": { "axe-core": "~4.14.1" }
}
```

The repository is Deque's own (`dequelabs/axe-core-npm`), the maintainers are Deque accounts, and the only dependency is `axe-core`. The `pnpm-lock.yaml` entry for `@axe-core/playwright@4.14.1` carries the identical `sha512-cSN1ijrWLnlOof22sPN4RtWGSoPpt7GzOVyOKomyhnPsy1fPNoRdBiJAUziuCRs8KoK50kKufiMUFt7itAuwOg==`: the integrity matches, checked by the Task 1 script and again after the lockfile was rebuilt. The install did not fail, so no package-legitimacy checkpoint was needed. The new lockfile entries are `@axe-core/playwright@4.14.1` and `axe-core@4.14.1` only.

## Pre-registration

- Criteria commit: `83e36c23173da98e2b36dcb84c21c1bf312cccaf`. It precedes every spike file by git order.
- Plan base sha: `73750a90b46318d7c6c90531d28f7336145c82bc` (`122-14-base.sha`).
- `git diff <base> -- .planning/phases/QD-122-dock-island/spike/criteria.json` is empty. `git diff --stat <base> -- packages/devtools-ui/src` is empty. `files` in `packages/devtools-ui/package.json` is unchanged (`lib`, `src`, `README.md`), and `spike/` is outside `tsconfig.src.json`.

## `effect/ui/kit` members used

- `VirtualList` (headless; parts `table`, `viewport`, `list`, `item`, `items`; props `count`, `itemSize`, `measure: false`, `keys`, `overscan`, `initialCount`, `trackScroll`, `followEnd`, `firstPosition`, `setSize`, `scrollTo`; event `Scrolled`).
- `makeTabs({ value })` (parts `root`, `list`, `tab`, `panel`; prop `activateOnFocus`; event `Selected`).

Also from `effect/ui`: `Component`, `Mount`, `UiSchema`; from `effect/ui/html`: `Html`, `HtmlSubscription`, `BrowserHost`; from `effect/ui/testing` and `effect/ui/html/testing`: `Locator`, `TestHost`, `HtmlScene`, `HtmlPlay`, `HtmlLocator`.

## C5 precondition: markers `dev-marker.mjs` found per bundle

`#ui/dev` resolves `devOff.js` under the `production` condition and `devOn.js` under every other one; Vite's `resolve.conditions` is named explicitly per mode in `vite.config.ts`. Marker set: 17 literals of at least 12 characters in `devOn.js`, absent from `devOff.js` and from every other file of effect's `dist`. Six literals that failed the second rule are recorded in `notes.literals_shared_with_other_modules`: `./queryCore.js`, ` places its slot `, ` twice, in the view it gives `, `preventDefault`, ` on one element`, `[effect/ui] `.

| Bundle | Size | Markers found |
| ------ | ---- | ------------- |
| `effect-ui-mount-development.js` | 706,095 B | 16 of 17 |
| `effect-ui-element-development.js` | same set | 16 of 17 |
| `effect-ui-mount-production.js` | 674,683 B | 0 of 17 |
| `effect-ui-element-production.js` | same set | 0 of 17 |

The 16 found in each development bundle: `: two siblings share the key `, ` renders a child at `, `, which it binds`, `: a part of `, ` was applied outside its view`, `: two owners set the `, ` isn't available, because a Layer above it is still building or failed. Pass `fallback`.`, ` places the slot `, `, and is a root`, ` in a component with a view and bind that one in its parent's children`, `bind it in its parent's children with Component.child`, ` unmounted and mounted again in the same flush, as a new instance`, `. Its Model was reset, and these Commands were stopped: `, `. To keep the work, `, `, or issue the Commands from a component that stays mounted.`, ` If these are two different children, give each its own key.`

`partial-effect-ui.json` records `dev_vs_prod: { dev_build_has_dev_marker: true, prod_build_has_dev_marker: false }`. The production bundle is 31 KB smaller than the development one, which agrees. This is only the precondition: the five-step scenario itself is plan 16's.

## C3: Story and Play coverage

`spike/effect-ui/Shell.stories.test.ts` reads `required_stories` (13) and `required_plays` (4) from `criteria.json` when it runs, and writes `story_play: { stories_missing: 0, plays_failing: 0 }` plus the name lists under `notes`.

- Stories (`HtmlScene` over the real view, no DOM): pill, open_bottom, open_right, resized, tab_log, tab_inspector, tab_policies, tab_roles, tab_services, tab_simulator, tab_guards, empty_state, lens_on.
- Plays (`HtmlPlay` on `TestHost`, through the real handlers): toggle by key code pill to open and back (typed character `Ω`, code `KeyQ`, so only the code can match), tablist ArrowLeft/ArrowRight/Home/End, grid ArrowUp/ArrowDown/PageDown/Home/End with focus held by entry key, Enter to inspect (selects the row and moves to the Inspector tab).
- The assertions bite: two assertions were broken on purpose, both Plays failed, and the file was restored.
- State that could not be expressed: none. Two limits of the expression, recorded for the verdict: the `Dock` is a pure projection, so the toggle, placement and grid decisions are exercised through the spike's `Shell` parent (`ShellHost.ts`) using the island's own pure modules, not through the real `IslandSessions`; and `ApplyGeometry` and `FocusOn` are acknowledged as started in a Story, their DOM effect is checked in Chromium only.

## Tracer and both routes in Chromium

Production bundle, 5,000-record backlog, Alt+Shift+KeyQ: 16 row elements (`notes.tracer_row_elements`), no page errors. This is a smoke count and not C1's `row_elements_max`, which only the C1 run writes. A scripted check of all four bundles (both routes, both modes) over a 2,000-record backlog: 16 rows each, focus on the last row then ArrowUp twice lands on the entry two before the end, Enter selects the Inspector tab, zero page and console errors.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (repo root) | 0 (427 files, 10,225 tests) |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 (848 files clean) |
| `pnpm exec vitest run --config packages/devtools-ui/spike/vitest.config.ts` | 0 (17 tests) |
| `pnpm exec tsc -p spike/tsconfig.json` (package root) | 0 |
| `pnpm --filter @qadi/devtools-ui spike -- --grep "row elements"` | 0 (1 test) |
| `node spike/harness/dev-marker.mjs` | 0 |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] dev-marker.mjs flagged two production literals**
- **Found during:** Task 2
- **Issue:** with the set defined as devOn-only against devOff, the production bundles matched `preventDefault` and `[effect/ui] `, generic literals other effect modules also spell, so the check exited 1 although `#ui/dev` resolved to `devOff.js`.
- **Fix:** the set additionally excludes any literal found in another file of effect's dist (C5's own wording is "code only devOn.js holds"); the excluded literals are recorded in the results. criteria.json is untouched.
- **Files modified:** `spike/harness/dev-marker.mjs`
- **Commit:** `b121d6cda`

**2. [Rule 1 - Bug] The first dependency install broke the repo's test run**
- **Found during:** Task 3, repo-wide verify
- **Issue:** `pnpm install` re-resolved unrelated entries (`@types/node` 22 to 25 variants) and split `vitest` into two copies, so `describe` from `@effect/vitest` and the runner disagreed and 357 test files failed to collect with `Cannot read properties of undefined (reading 'config')`.
- **Fix:** rebuilt `pnpm-lock.yaml` as the base lock plus only the `packages/devtools-ui` importer entries and the two axe packages; `pnpm install --frozen-lockfile --offline --force` then relinked. `pnpm exec vitest run` passes (427 files).
- **Files modified:** `pnpm-lock.yaml`
- **Commit:** `104ef4113`

**3. [Rule 3 - Blocking] The package's own `vitest` cannot collect at the base lock**
- **Found during:** Task 3 verify
- **Issue:** the plan's `pnpm --filter @qadi/devtools-ui exec vitest run --config spike/vitest.config.ts` fails with the same `reading 'config'` error; at the base lock `packages/devtools-ui` resolves a second `vitest` copy next to `@effect/vitest`'s. This is pre-existing: `pnpm --filter @qadi/devtools-ui exec vitest run` fails the same way, and only the repo-root runner is supported.
- **Fix:** the spike's vitest config and README use the repo-root command `pnpm exec vitest run --config packages/devtools-ui/spike/vitest.config.ts`. The package's own runner was not changed (out of scope).
- **Commit:** `104ef4113`

## Findings for plan 16

1. `Html` `.style()` writes an inline `style` attribute through `setAttribute("style", ...)`. The candidate never uses it: dynamic geometry is `style.setProperty("--qd-size", ...)` in a `Mount` and all other styling is a constructed stylesheet, so a `style-src` nonce policy holds. Any candidate view using `.style()` would break the CSP rule.
2. `VirtualList` gives the viewport its own tab stop unless the grid avoids it; the candidate keeps the one tab stop on the focused row, or the first rendered row while none is, and a row reports `focus` so DOM focus and the session agree. Without that the grid was unreachable by Tab and ArrowUp from a DOM-focused row jumped to the first record.
3. `defineElement` registers one build per tag name (`qadi-dock`); the development and production bundles must each load in their own page. The element route needs the island's sheet and the spike sheet in its own `shadow.styles`, because a root does not inherit another root's adopted sheets.
4. `HtmlScene` and `HtmlPlay` come from `effect/ui/html/testing`, `Story` and `TestHost` from `effect/ui/testing`; a Scene fails its end check on any started mount until it is named with `expectMount`.
5. `HtmlSubscription.shortcuts` matches on `key`, so the toggle by code uses `onDocument("keydown")` with the island's own `matchesToggleKey`.
6. Pointer-drag resize is not implemented in the candidate (the separator is keyboard-only, through `separatorStep`). C1, C4 and C5 do not name a drag; flag it if plan 16 adds one.
7. The candidate's bundle is 674,683 B minified production (not gzipped); C2's gzip figure is plan 16's. The traffic classes (`@qadi/core` records the harness builds) are in the same bundle and inflate it relative to the shipped island, so C2 must measure the island entry and not `entry.ts`.
8. `defineElement` events reach the renderer as lowercase-tag `CustomEvent`s on the host; the renderer iterates `Object.keys(DockEvents.cases)`.

## Known Stubs

- `spike/effect-ui/Renderer.ts`: the status strip's wiring report, port-calls and guards inputs are `undefined`, so the strip reads `sink unknown`, `port calls unknown` and `no guard registry`. Intentional: the spike scope names a strip, not a populated one.
- `spike/effect-ui/Dock.ts`: the six non-log tabs render a one-line `<Label> panel` paragraph. Intentional: the spike scope is the tablist and the log grid.
- `spike/effect-ui/Dock.ts`: no pointer-drag resize (finding 6).

The whole `spike/` directory is deleted at the verdict (plan 16), so none of these is carried forward. The broken-windows ledger was not appended to for the same reason.

## Threat Flags

None. No file added to `packages/*/src`; the spike opens no endpoint, reads no untrusted input and holds no secret. The one external dependency is `@axe-core/playwright@4.14.1`, registry-checked above and used only by plan 16's run.

## Self-Check: PASSED

- Created files present: spike harness, candidate, stories, registry record, `partial-effect-ui.json`, `122-14-base.sha`.
- Commits `8ebc9eed6`, `b121d6cda`, `4735d42aa`, `104ef4113` are ancestors of HEAD.
- `criteria.json` and `packages/devtools-ui/src` are unchanged against the plan base.
