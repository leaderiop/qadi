branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 17
subsystem: devtools-ui
tags: [island, react, renderer, shell, pill, tablist, separator, status-strip, live-regions, mountDevtools, gate-14]

requires:
  - phase: QD-122-dock-island
    provides: "the verdict (react, plan 16), the shell, tab, pill, strip and announcer state (plans 09 to 11), the import rule's general rows (plan 12), declarationsOf (plan 13)"
provides:
  - "mountDevtools(element, options), the island's one public runtime export: mountIsland bound to the React renderer"
  - "the src/dock/ row of devtools-ui-imports (react and react-dom/client only, no effect/ui*), with planted self-tests"
  - "src/dock/Renderer.tsx and Shell.tsx: the pill, the open dock with toolbar, separator, tablist, status strip, tabpanel frame, and both live regions"
  - "the shell's rules in ISLAND_CSS, each pinned by declarationsOf and by a DOM class assertion"
  - "gate 14's runtime mount probe, and gates 13 and 14 with mountDevtools documented"
affects: [QD-122 plans 18 to 24 (they fill the tabpanel and add the toolbar's lens toggle), plan 28 (Chromium and axe checks), plan 30]

key-files:
  created:
    - packages/devtools-ui/src/MountDevtools.ts
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/test/support/mountDock.ts
    - packages/devtools-ui/test/dock/act.ts
    - packages/devtools-ui/test/dock/Shell.test.ts
    - packages/devtools-ui/test/dock/ShellStyles.test.ts
    - .planning/phases/QD-122-dock-island/122-17-base.sha
  modified:
    - packages/devtools-ui/package.json
    - packages/devtools-ui/README.md
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/index.ts
    - packages/devtools-ui/src/state/Shell.ts
    - packages/devtools-ui/src/state/Tabs.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/Mount.test.ts
    - packages/devtools-ui/test/state/Shell.test.ts
    - packages/devtools-ui/test/state/Tabs.test.ts
    - packages/devtools-ui/test/surface.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - spec/overview.md

key-decisions:
  - "Each store is read with its own useSyncExternalStore rather than one snapshot pushed through a microtask (the spike's design): a record batch re-renders only the parts that show it, and no derived snapshot object has to keep its identity."
  - "The dock's size is the custom property --qd-size written through React's style prop (CSSOM setProperty) at element creation, as plan 15 found; the placement classes read it."
  - "Focus follows the shell state change, not a click handler: a Collapsed to Open change focuses the selected tab and Open to Collapsed the pill, so the toggle key behaves like the pill and the toolbar. The first render, and a StrictMode remount, move nothing."
  - "The renderer carries no copy of its own: the placement control's name and text, the Log count, the drag size and the pill hint are state functions (placementControl, tabCount, dragSize, toggleHint)."

patterns-established:
  - "A shell test reads the open root by role and accessible name through test/support/mountDock.ts, and wraps every step in inAct (test/dock/act.ts), which lives under test/dock/ because only the renderer's import row reaches react"

metrics:
  duration: "about one session"
  completed: 2026-12-06

actuals:
  tokens: 32000
  tasks: 3
  commits: 3

status: complete
commits: 3
plan_head_before: 3b5f79741cb4969268d657ba83399897bcc2a355
plan_head_after: 1b79ce84fdfdc72f479a370b34fc7c3355bf39e7
---

# Phase QD-122 Plan 17: The verdict's shell, and mountDevtools made public Summary

**`mountDevtools` now renders the React shell into the island's open root: the collapsed pill, and on a click an open `Qadi devtools` region with toolbar, resize separator, seven-tab tablist, status strip, tabpanel frame and both live regions, with focus read across the shadow boundary and every shell rule pinned.**

## What changed

- **Import rule.** `DEVTOOLS_UI_ROWS` gained the `src/dock/` row before any renderer file landed, written as:
  `prefix: packages/devtools-ui/src/dock/`, `description: "react and react-dom/client only among react*, no effect/ui*"`, `refuses: (specifier) => (underReact(specifier) && specifier !== "react" && specifier !== "react-dom/client") || underEffectUi(specifier)`.
  It is more specific than the general `src/` row, so it also governs `test/dock/`. The `src/dock/` plants were replaced: `react` and `react-dom/client` are now allowed, `react-dom/server`, `react-dom` and `effect/ui` are refused, `src/support/` (general row) still refuses `react`, and a test of `src/dock` may import `react`.
- **Renderer.** `dockRenderer` builds the announcer, mints the tab and panel ids with `sessions.ids`, builds the window's size as stores, appends one container to the open root and runs one `createRoot` on it; release unmounts the React root first, then removes the container, then the announcer's listeners go.
- **Shell.** `Dock` picks the pill or `OpenDock` with `ShellState.$match`; both live regions render beside either. `OpenDock` is a `role="region"` named `Qadi devtools` holding the toolbar (mark, tablist, theme, placement, collapse), the strip, the tabpanel frame and, last in DOM order, the separator (so Tab reaches the separator after the panel, as the UI contract orders it).
- **State additions** (so the renderer decides nothing, D-35): `tabCount`, `placementControl`, `dragSize`; `IslandSessions` now carries `toggleKey`.
- **Styles.** `SHELL_RULES` in `Stylesheet.ts`. The separator's box is its 12 px hit area and its 4 px line is the content box's background; the 120 ms fade is a `@keyframes` on `.qd-dock` under `prefers-reduced-motion: no-preference`.
- **Gates.** `TYPES_ONLY_ROOTS` is empty (the island left it in the commit that added the export); `spec/overview.md` has the `mountDevtools` row and revision 1.218; the surface value list and a type pin name it; check 3d of gate 14 runs the packed island.
- **package.json.** `peerDependenciesMeta` removed, so `react` and `react-dom` are required peers; the lockfile is byte-identical to the base.

## Facts the plan asked for

- **Gate-14 probe kind: runtime.** Check 3d runs the packed `@qadi/devtools-ui` in a child process of its own under `happy-dom` (the sandbox links `happy-dom` out of the island's own devDependencies, so nothing is installed): one mount, the pill read out of the open root, one click, the region and seven tabs, one unmount, the element empty. It is a child process rather than part of the consumer fixture because copying a window's globals would reach every other probe of that script. `@happy-dom/global-registrator` is not a dependency of the workspace, so the probe copies the window's properties onto `globalThis` itself. A mutation (the expected tab count changed) was seen to fail the gate. The consumer fixture also holds `mountDevtools`'s declared signature as a type.
- **Test helper query mechanism: root-scoped role and name reader.** `@testing-library/dom` is not in the catalog (it is only a transitive dependency of `@testing-library/react`), and adding it would change the lockfile, so `within(root)` in `test/support/mountDock.ts` finds elements by an explicit `role` (or the native `button`) and an accessible name from `aria-label`, then `aria-labelledby` resolved in the same root, then the element's text without anything `aria-hidden`.
- **Struck branch.** No Effect UI file, import or dependency was added. `git grep "effect/ui" -- packages/devtools-ui/src` finds one match, a doc comment in `lens/Geometry.ts` saying that module imports none.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (429 files, 10,277 tests) | 0 |
| `pnpm test:tstyche` (108 files) | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm install --frozen-lockfile --offline` | 0 |
| `pnpm lint`, `pnpm circular`, `pnpm build`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` | 0 each |

Acceptance greps: `document.activeElement` in `packages/devtools-ui/src` 0; `navigator` only in `Mount.ts`; one `Renderer.tsx` and one `Shell.tsx` in `src/dock/`; `mountDevtools` in `src/index.ts` 1. `git diff <base> -- pnpm-lock.yaml` is empty.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] `IslandSessions.toggleKey`**
- **Found during:** Task 1
- **Issue:** the pill's hint must show the chord the mount listens for; `sessions` carried only `isMac`, and the spike read `DEFAULT_SHELL.toggleKey`, which would print `Alt+Shift+Q` for a host whose key is `Ctrl+D`.
- **Fix:** the mount resolves `options.shell?.toggleKey ?? DEFAULT_SHELL.toggleKey` once, hands it to the listener and to `sessions.toggleKey`; a Mount test pins both.
- **Files modified:** `packages/devtools-ui/src/Mount.ts`, `test/Mount.test.ts`
- **Commit:** 0126877c7

**2. [Rule 2 - Missing critical functionality] Three state functions so the renderer decides nothing**
- **Issue:** the placement control's name and next placement, the per-tab count, and the size a drag asks for (clamped to the bounds, so the handle never leaves them) would otherwise be branches in `src/dock/`.
- **Fix:** `placementControl`, `tabCount` and `dragSize` in `src/state/`, each with tests.
- **Commit:** 0126877c7

**3. [Rule 3 - Blocking] The `src/dock/` plants of `devtools-ui-imports`**
- **Issue:** two plants expected `react` and `effect/ui` in `src/dock/` to be refused "under the general src row"; adding the renderer row, as the plan requires, makes the first one false by design.
- **Fix:** the plants now state the renderer's row (and add the `react-dom/client`, `react-dom/server`, `react-dom`, `src/support` and test-of-`src/dock` cases). This is the rule's own self-test list, not a RED test or a value pin; plan 24 still adds its own.
- **Commit:** 0126877c7

**4. [Rule 1 - Process] No RED commit for Task 2**
- **Issue:** the tracer commit already carried the whole shell (writing a pill-only slice and then rewriting it would have been churn), so the Task 2 behaviour tests were written against working code and no RED state was committed. Each test was checked to be able to fail (one planted mutation in the gate-14 probe, and two of my own expectations failed on first run and were corrected in the test, not the code).
- **Commit:** ffba4980b

### Interpretations recorded

- **The 120 ms fade.** The plan says the fade is on `.qd-dock` only under `no-preference`. A CSS `transition` on an element that is created never runs, so the fade is a keyframe animation under that media query, and `.qd-pill` has none. Plan 13's pinned line `.qd-pill, .qd-dock { transition: opacity 120ms linear; }` and its reduced-motion `transition: none` remain untouched, because changing a value pin is the owner's. They are now redundant for the dock and meaningless for the pill. **Owner decision wanted:** delete both lines (and amend the plan 13 test that pins them) in plan 30's UI-spec pass, or keep them.
- **Pressed and disabled buttons.** `.qd-button[aria-pressed="true"]` and `[aria-disabled="true"]` are pinned by `declarationsOf`, but no element carries either state until the lens toggle of plan 20, so their DOM assertions cannot exist yet; the three toolbar buttons are asserted to carry `.qd-button`.
- **The pill's visible content is `aria-hidden`.** Its name (`aria-label`) already states the counts, and the spike's axe run flagged `label-content-name-mismatch` on the pill. This is meant to clear that violation but was not run through axe here; plan 28's Chromium check decides.
- **C4 finding (focus on open).** Fixed and pinned: a Collapsed to Open change focuses the selected tab (not the document), through the shell state, so click and toggle key both do it; collapse focuses the pill.
- **The first render is scheduled by React.** `mountDevtools` returns before the pill is in the DOM; in tests it is flushed by `act`. Whether the pill precedes the model's first publish in a real page is plan 28's measurement.
- **`aria-valuemax` follows the window.** The separator subscribes to the window's `resize`, so its maximum is not stale after a resize; a drag is clamped to the bounds before it reaches the refusing command.
- **Left for later plans, as planned:** the toolbar's lens toggle (plan 20), the log grid and its scroll, `Jump to latest` and Alt/Meta key filtering (plan 18), the Inspector, stop cards and panels (plans 19, 20, 33).

## Known Stubs

Both recorded in `.planning/WINDOWS.md` (entries 1 and 2):

| File | Stub | Resolved by |
| ---- | ---- | ----------- |
| `packages/devtools-ui/src/dock/Shell.tsx` (`Strip`) | `wiring`, `portCallsCollected`, `guards` and `erased` are `undefined`, so the strip reads `sink unknown`, `port calls unknown` and `no guard registry` (the last with an absent-red dot) even when the host handed a registry | plans 19 and 20, with the panels that read the wiring |
| `packages/devtools-ui/src/dock/Shell.tsx` (`OpenDock`) | the tabpanel is an empty frame for every tab | plans 18, 19, 20 and 33 |

The plan's goal (the shell and its state) is met with both; neither hides data a later plan does not own.

## Threat Flags

None new. T-122-42: every string reaches the DOM as a React text node, and `src/dock` has no `innerHTML` or `dangerouslySetInnerHTML` (grep). T-122-43: ids come from `sessions.ids` once per mount, and a test resolves every `aria-controls` and `aria-labelledby` with the root's `getElementById` and asserts the ids are unique. T-122-44: `mountDevtools` is one call with no branch. T-122-SC: no package installed; the lockfile diff against the base is empty.

## Self-Check: PASSED

- Files: `src/MountDevtools.ts`, `src/dock/Renderer.tsx`, `src/dock/Shell.tsx`, `test/support/mountDock.ts`, `test/dock/Shell.test.ts`, `test/dock/ShellStyles.test.ts`, `test/dock/act.ts` and `122-17-base.sha` exist.
- Commits `0126877c7`, `ffba4980b` and `1b79ce84f` are ancestors of HEAD.
