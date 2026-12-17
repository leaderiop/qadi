---
phase: QD-122-dock-island
plan: 15
subsystem: devtools-ui
tags: [spike, react, createRoot, grid-window, c2, gzip, bundle]

requires:
  - phase: QD-122-dock-island
    provides: "the pre-registered criteria.json (plan 04), the IslandRenderer seam and the island's state modules (plans 06 to 13), the spike harness and the Effect UI candidate (plan 14)"
provides:
  - "packages/devtools-ui/spike/react/: the React candidate over the island's real mount, built and loaded by the same harness"
  - "packages/devtools-ui/spike/bundle/: C2's size entries and measure-gzip.mjs"
  - "partial-react.json: notes.tracer_row_elements and bundle.react_gzip_kb; partial-effect-ui.json: bundle.effect_ui_gzip_kb"
affects: [QD-122 plan 16 (C1, C2, C4, C5 measurement and the verdict)]

actuals:
  tokens: 8000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a candidate renders one snapshot of the island's own state modules and decides nothing", "C2 sizes come from dedicated size entries with no traffic harness, written by a script outside src"]

key-files:
  created:
    - packages/devtools-ui/spike/react/Renderer.tsx
    - packages/devtools-ui/spike/react/entry.tsx
    - packages/devtools-ui/spike/bundle/measure-gzip.mjs
    - packages/devtools-ui/spike/bundle/size-effect-ui.ts
    - packages/devtools-ui/spike/bundle/size-react.ts
    - .planning/phases/QD-122-dock-island/spike/partial-react.json
    - .planning/phases/QD-122-dock-island/122-15-base.sha
  modified:
    - packages/devtools-ui/spike/harness/build.mjs
    - packages/devtools-ui/spike/harness/measure.spec.ts
    - packages/devtools-ui/spike/tsconfig.json
    - .planning/phases/QD-122-dock-island/spike/partial-effect-ui.json

key-decisions:
  - "The React grid positions each row at an absolute top of index times 28 through React's style prop; the dock's height or width is set the same way. Both are CSSOM writes, and a Chromium run under style-src 'self' (no unsafe-inline) raised no securitypolicyviolation, so the plan's fallback to style.setProperty on refs was not needed."
  - "C2 is measured on dedicated size entries (renderer, mountIsland, sourceFromStream, no traffic harness) because plan 14's finding 7 says the mount entry's traffic classes inflate the bundle; the mount entries' sizes are recorded under notes and judge nothing."

patterns-established:
  - "partial files carry both floors (104 and 89) under notes, the bundle file, its bytes and its gzip bytes"

requirements-completed: []

duration: single session
completed: 2026-12-06
status: complete
commits: 2
plan_head_before: 113f28f5ec9998964c8c694aeb718d436c083262
plan_head_after: 181524f7569d83e027de6b2d20dba8b12de70cf5
---

# Phase QD-122 Plan 15: The React candidate and C2's gzip measurement Summary

**The React candidate renders the same spike scope over the island's real mount, built and run by the same harness as the Effect UI candidate; C2 is measured at 198.94 KB gzip for Effect UI (bound 140) and 213.93 KB for React (recorded, floor 89).**

## What was done

- Task 1 (`08bf18b08`): `spike/react/Renderer.tsx` (an `IslandRenderer`: one container in the open root, `createRoot`, one component tree, `unmount` in the release), `spike/react/entry.tsx` (the same `boot` and `window.__spike` handle), the `react-mount` entry in `harness/build.mjs`, `.tsx` in the spike tsconfig, and `measure.spec.ts`'s row-elements test run once per candidate.
- Task 2 (`181524f75`): `bundle/size-effect-ui.ts` and `bundle/size-react.ts`, their two entries in `harness/build.mjs`, and `bundle/measure-gzip.mjs`.

## Pre-registration

- Plan base sha `113f28f5ec9998964c8c694aeb718d436c083262` (`122-15-base.sha`).
- `git diff <base> -- pnpm-lock.yaml .planning/phases/QD-122-dock-island/spike/criteria.json packages/devtools-ui/src` is empty. No criterion, bound, measure or harness rule changed, and no package was installed (`react`, `react-dom` and `vite` were already devDependencies).
- Both candidates are built by the same `harness/build.mjs`, with the same `vite.config.ts` (Vite 8.1.5, `--mode production`, `minify: true`, `resolve.conditions` naming the mode), one `vite build --lib` per entry.

## The React candidate

It renders, from one snapshot of the island's own state modules (`sessions.shell`, the grid session, the announcer, the model's dock and lens), the same scope as the Effect UI candidate: pill, shell, separator, toolbar, tablist driven by `tabKey`, status strip from `stripItems`, the grid, the empty-state card from `explanationText`, and both regions from `makeAnnouncer`. Stores push one snapshot through one microtask into an external store that the component reads with `useSyncExternalStore`. The component decides nothing: each user action calls the state function the Effect UI candidate calls (`grid.key`, `focusRow`, `jumpToLatest`, `sessions.shell.*`, `model.dock.setTab/select`). The spike stylesheet is the Effect UI candidate's own `SPIKE_CSS` (constant text), plus a two-rule sheet for the absolute rows.

**How the React grid positions its rows.** `grid.window` is `makeGridSession`'s `gridWindow` answer (`[start, end)` and the focused `extra`). The component renders exactly those indices, each as a `div[role=row][data-index]` with `style={{ top: index * 28 }}` inside a `.qd-rows` box whose `style={{ height: count * 28 }}`; `.qd-rows > .qd-row { position: absolute; left: 0; right: 0 }`. React's `style` prop writes CSSOM properties, never an attribute string. Verified in Chromium under `Content-Security-Policy: style-src 'self'` (no `unsafe-inline`): zero `securitypolicyviolation` events, rows at the expected computed `top` (`55552px` for index 1984 of 2,000) with `position: absolute`. So the plan's flagged fallback (switch to `style.setProperty` on refs) was not triggered. Note that `outerHTML` of any root shows a `style` attribute once a CSSOM write has happened, in the Effect UI candidate's `--qd-size` write as well, so a serialised-attribute check cannot tell the two apart; the CSP run is the check that can. No virtualization library. `react-dom/client`'s `createRoot` is on a child `div` of the island's open root and is unmounted in the scope's release; `unmount` through `window.__spike` leaves no host behind.

Scroll handling is the candidate's own and is part of what is measured: a layout effect scrolls to the end while following, another honours a scroll request (to a row, "nearest", or to the end) and re-reports the viewport, a `ResizeObserver` reports the scroller's height, and `onScroll` reports offset, height and at-end to the grid session.

## Chromium checks (both modes of `react-mount`, a 2,000-record backlog, CSP above)

| Check | Result |
| ----- | ------ |
| Row elements after Alt+Shift+KeyQ | 16 |
| Click the last row (index 1999), ArrowUp twice | focus on data-index 1997 (the same landing plan 14 recorded for the Effect UI candidate) |
| Enter | the Inspector tab is selected |
| Tab on the tablist: ArrowRight, Home | Policies, then Log |
| Collapse button | focus returns to the pill |
| Page errors and console errors/warnings | none (production and development) |
| `securitypolicyviolation` events | none |
| Unmount | the host element is removed |

`partial-react.json` carries `notes.tracer_row_elements: 16` (a smoke count, not C1's `row_elements_max`) and `notes.tracer_page_errors: []`. The Effect UI candidate's smoke count is unchanged (16).

## C2: bundles, bytes and gzip sizes

Production mode, minified, every dependency bundled (the script fails if any bare specifier is left as an import), gzip level 9, KB = 1024 bytes. The judged entry is the size entry: the renderer, `mountIsland` and the model's `sourceFromStream`, with no traffic harness.

| Candidate | Bundle file (under `packages/devtools-ui/`) | Bytes | Gzip bytes | Gzip KB | Floor | `criteria.json` bound |
| --------- | ------------------------------------------- | ----- | ---------- | ------- | ----- | --------------------- |
| Effect UI (judged) | `spike/dist/effect-ui-size-production.js` | 704,051 | 203,716 | **198.94** | 104 | `<= 140` |
| React (recorded, not judged) | `spike/dist/react-size-production.js` | 805,689 | 219,062 | **213.93** | 89 | none |
| Effect UI, `mountEffect` entry with the traffic harness | `spike/dist/effect-ui-mount-production.js` | 674,683 | 194,116 | 189.57 | | |
| React, entry with the traffic harness | `spike/dist/react-mount-production.js` | 775,800 | 209,324 | 204.42 | | |

Values are in `partial-effect-ui.json` (`bundle.effect_ui_gzip_kb`) and `partial-react.json` (`bundle.react_gzip_kb`), with `notes.floor_effect_ui_kb: 104`, `notes.floor_react_kb: 89`, the file, its bytes and its gzip bytes. Nothing is at the top level beyond `criteria.json` scopes and `notes`.

Facts for plan 16, not judgments:

1. **The Effect UI size, 198.94 KB, is above C2's 140 KB bound as the bound is written.** I did not change the measure or the bound. This plan does not judge.
2. **The floors do not include the model.** A one-off build of `mountIsland` plus `sourceFromStream` with no renderer, through the same config, is 474,459 bytes and 131.24 KB gzip (a diagnostic, not written to any partial file). Both candidates carry that, so most of each figure is the model and `@qadi/core`, and the renderer-attributable difference is what the 104 and 89 floors describe. React is 15 KB gzip larger than Effect UI on the judged entries, where the floors had it 15 KB smaller.
3. The `mountEffect` entry's bundle contains `makeEffectUiRenderer`'s `element` branch (`defineElement`): the route is a runtime argument of plan 14's one `makeEffectUiRenderer`, so it cannot be tree-shaken without changing that candidate. I left it.
4. Dropping the traffic harness makes both size entries about 10 KB gzip larger, not smaller, because the size entries export `sourceFromStream` (the fetch/SSE source), which the mount entries never reference; the spike scope in C2's wording includes it.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm --filter @qadi/devtools-ui spike:build` | 0 |
| `pnpm --filter @qadi/devtools-ui spike -- --grep "row elements"` | 0 (2 tests, one per candidate) |
| `node packages/devtools-ui/spike/bundle/measure-gzip.mjs` | 0 |
| plan 15 task 1 and task 2 verify commands (the `criteria.json` scope check on both partial files) | 0 |
| `pnpm exec tsc -p spike/tsconfig.json` (package root) | 0 |
| `pnpm install --frozen-lockfile --offline` | 0 (`pnpm-lock.yaml` unchanged) |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (repo root) | 0 (427 files, 10,225 tests) |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 (848 files clean) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The first React render held the main thread for 7.5 s**
- **Found during:** Task 1, the first smoke run (the React test took 5 to 8 s against 1 s for Effect UI)
- **Issue:** the dock's size was written as `--qd-size` by `OpenDock`'s layout effect, which React runs after its child `LogGrid`'s layout effects. The grid's scroll-to-end therefore forced a first layout against an unsized dock (`height: var(--qd-size)` unresolved), costing 4.5 s in the `scrollTop` assignment (CDP profile), three times. After open, the same layout took 0 ms.
- **Fix:** the dock's `height` (bottom) or `width` (right) is set through React's `style` prop, which writes the CSSOM property when the element is created, before any child effect. Found before any C1 measurement, so no criterion or result was affected; recorded here because it is a React-candidate authoring trap rather than a property to hide. The smoke run is now 0.7 s.
- **Files modified:** `spike/react/Renderer.tsx`
- **Commit:** `08bf18b08`

**2. [Rule 3 - Blocking] The entry list lives in `harness/build.mjs`, not `vite.config.ts`**
- **Issue:** the plan names `spike/vite.config.ts` for adding the entry, but entries are the `ENTRIES` table in `harness/build.mjs` (the config reads `SPIKE_ENTRY` from the environment).
- **Fix:** the entries were added there; `vite.config.ts` is untouched, which also confirms both candidates share one config. The JSX transform needed no config: the spike's tsconfig already extends `jsx: react-jsx`, and `include` now lists `*.tsx`.
- **Commits:** `08bf18b08`, `181524f75`

**3. [Rule 3 - Blocking] Two files not in the plan's `files_modified`**
- `spike/bundle/size-effect-ui.ts` and `spike/bundle/size-react.ts` are the size entries C2 needs (plan 14 finding 7: C2 must measure the island and not an entry that carries the traffic harness). `spike/tsconfig.json` gained `*.tsx`. The mount entries' sizes are kept under `notes` for comparison.

### Acceptance criterion read literally

`grep -rc "node:" packages/devtools-ui/src | grep -v ":0" | wc -l` prints 1, not 0. The one file is `src/lens/Geometry.ts`, whose TypeScript annotations `node: Node` and `node: Element` contain the characters `node:`; it was not touched by this plan. The criterion's intent holds: `grep -rn 'from "node:'` and `import("node:` over `packages/devtools-ui/src` find 0 matches, and the plan changed nothing under `src`.

## Known Stubs

- `spike/react/Renderer.tsx`: the status strip's wiring, port-calls and guards inputs are `undefined` (as in the Effect UI candidate), and the six non-log tabs render a one-line `<Label> panel` paragraph. Intentional and identical to the other candidate: the spike scope names a strip and the tablist and log grid, not populated panels. No pointer-drag resize in either candidate.

The whole `spike/` directory is deleted at the verdict (plan 16), so none of these is carried forward. The broken-windows ledger was not appended to for the same reason.

## Threat Flags

None. Nothing under `packages/*/src` changed; the spike opens no endpoint and reads no untrusted input. T-122-38: one build script, one Vite version and mode for both candidates, no externals (checked by the script), sizes written by the script, `criteria.json` unchanged. T-122-SC: no package installed, lockfile unchanged against the base sha.

## Self-Check: PASSED

- Created files present: `spike/react/Renderer.tsx`, `spike/react/entry.tsx`, `spike/bundle/measure-gzip.mjs`, `spike/bundle/size-effect-ui.ts`, `spike/bundle/size-react.ts`, `partial-react.json`, `122-15-base.sha`.
- Commits `08bf18b08` and `181524f75` are ancestors of HEAD.
- `criteria.json`, `pnpm-lock.yaml` and `packages/devtools-ui/src` are unchanged against the plan base.
