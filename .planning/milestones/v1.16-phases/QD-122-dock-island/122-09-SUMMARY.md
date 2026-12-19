---
phase: QD-122-dock-island
plan: 09
subsystem: devtools-ui
tags: [island, stylesheet, theme, contrast, preferences, toggle-key, untrusted-decode]

requires:
  - phase: QD-122-dock-island
    provides: "the package scaffold, mountIsland and the IslandRenderer seam (plan 08)"
provides:
  - "Tokens.ts: closed DARK and LIGHT sets over TokenName, the spacing scale and the type sizes, all in px"
  - "Stylesheet.ts: ISLAND_CSS and adoptIslandStyles (adopted CSSStyleSheet, or one nonce-carrying style element)"
  - "Preferences.ts: PREFERENCES_KEY, readPreferences, writePreferences, pageStorage, decoded through untrustedDecoder"
  - "ToggleKey.ts: matchesToggleKey, isEditableTarget, toggleListener (capture phase on window)"
  - "IslandSessions gains preferences, toggles and writePreferences"
  - "The contrast test, moved with the theme, with the UI contract's 28 light rows"
affects: [QD-122 plan 10 (shell consumes sessions.toggles, sessions.preferences and writePreferences), plans 20 and 28 (flash and hostile-host proofs), plan 30 (UI-SPEC), plan 34 (deletes theme.ts)]

actuals:
  tokens: 13300
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "a token is a closed union name; both colour sets are Record<TokenName, string>, so a new token is a compile error until both state it"
    - "a sheet is added in Effect.try and released with the mount's scope, falling back to one style element"
    - "an untrusted stored value is decoded only through untrustedDecoder; any refusal reads as nothing stored"

key-files:
  created:
    - packages/devtools-ui/src/styles/Tokens.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/src/Preferences.ts
    - packages/devtools-ui/src/ToggleKey.ts
    - packages/devtools-ui/test/styles/Stylesheet.test.ts
    - packages/devtools-ui/test/styles/contrast.ts
    - packages/devtools-ui/test/styles/theme.contrast.test.ts
    - packages/devtools-ui/test/Preferences.test.ts
    - packages/devtools-ui/test/ToggleKey.test.ts
    - .planning/phases/QD-122-dock-island/122-09-base.sha
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/test/Mount.test.ts

key-decisions:
  - "readPreferences answers undefined for anything unusable, and sessions.preferences is that value: 'the defaults' are what the shell applies when nothing was stored, so the shell (plan 10) can still tell a stored choice from the host's option"
  - "A closed set of wrapping classes is named here (.qd-prose, .qd-port-call, .qd-consequence, .qd-reason), plus .qd-pill, .qd-dock and .qd-flash for motion; later plans apply them"
  - "The system theme follows the page through :host(:not([data-theme=light]):not([data-theme=dark])), so data-theme=system and an absent attribute behave alike"
  - "The toggle key is read once at mount; configure validates a new shell but does not rebind the listener"

requirements-completed: [DVISL-02, DVISL-03, DVISL-05]

duration: 40 min
completed: 2026-12-05
plan_head_before: e040d01c4e2bdf7b9d9e2747d8d983313831e7b7
plan_head_after: e6cf1883fb57af617b00570915ba30fdba01bf72
commits: 3
status: complete
---

# Phase QD-122 Plan 09: Styles, theme, preferences and the toggle key Summary

**The mounted root takes one isolated stylesheet (an adopted sheet, or a nonce-carrying style fallback) with both themes at AA, preferences are read as untrusted input and survive a broken storage, and the toggle key works by code from the capture phase except inside editable fields.**

## Tasks

1. **Task 1 (tracer): one stylesheet end to end** - `d8cd0eff7`. `Tokens.ts`, `Stylesheet.ts`, the mount adopting the sheet before the renderer runs, and four cases: one adopted sheet carrying `--qd-surface` and dropped on unmount; with `adoptedStyleSheets` unavailable, exactly one `<style>` whose `nonce` is `n1`; the same fallback when the constructor throws; the nonce never in the CSS text. Tracer gate: the task's `<verify>` (the Stylesheet test and `tsc -b packages/devtools-ui`) passed on the committed tree before expansion.
2. **Task 2: the contrast test moves and gains light rows** - `1bc1c8f17`. 58 contrast cases plus nine stylesheet-rule cases (see below).
3. **Task 3: preferences, the toggle and the mount's sessions** - `e6cf1883f`.

No RED commit for task 2: it only adds tests over task 1's tokens and stylesheet, and every computed value already equalled the UI contract's, so there was no failing state to commit first.

## Owner approval row 15

The contrast test moved with the theme; the old file in `packages/devtools/test/react/` stays until plan 34 deletes `theme.ts`.

| Move | File | Title | Old | New |
|------|------|-------|-----|-----|
| contrast helper | `packages/devtools/test/react/contrast.ts` | n/a | read by the old test | copied unchanged to `packages/devtools-ui/test/styles/contrast.ts` |
| CT1 | `theme.contrast.test.ts` | "CT1 body and Restart text on the notice tint" | 12.10, need 4.5 | 12.10, need 4.5 |
| CT2 | same | "CT2 the amber lead and the Restart border on the notice tint" | 6.57, need 4.5 | 6.57, need 4.5 |
| CT3 | same | "CT3 the focus ring on the surface" | 6.78, need 3 | 6.78, need 3 |
| CT4 | same | "CT4 the focus ring on a raised surface" | 6.18, need 3 | 6.18, need 3 |
| CT5 | same | "CT5 the focus ring on the notice tint" | 5.56, need 3 | 5.56, need 3 |
| CT6 | same | "CT6 the helper's own fixed points" | 21.00, 1.00, `#2d2718`, "not a dock colour: red" | identical |

The only change to CT1 to CT6 is the source of the colours: `DARK` tokens instead of `colors` and `withAlpha(colors.error, 0.12)` (the same `rgba(227,160,8,0.12)`).

Rows added under row 15 (all in `theme.contrast.test.ts`): 28 light rows, one per pair of the UI contract's table, titled `light: <pair>`; and 23 dark rows for the table's pairs that CT1 to CT5 do not already pin, titled `dark: <pair>`; plus one case pinning the table's size (28 pairs, 5 shared with the CT rows). Every row pins its two-decimal value and its minimum (4.5 text, 3 ring or boundary).

**Contrast values that differ from the UI-SPEC: none.** All 28 light and all 28 dark values equal the table to two decimals, so plan 30 has nothing to correct. No dark token moved.

## Dark tokens equal `theme.ts`

Confirmed by a one-off comparison (not kept as a test, because plan 34 deletes `theme.ts`): `surface`, `raised` (`surfaceRaised`), `border`, `text`, `muted` (`textMuted`), `accent`, `allow`, `allow-tint`, `deny` (`denyInk`), `deny-solid` (`denySolid`), `on-deny-solid` (`deny`), `warn` (`error`), `warn-tint` (`disagree`), the font family and the 12 and 11 px sizes are equal, modulo the space after commas in `rgba(...)`. `on-accent` is `surface`, as `theme.ts`'s active button used. `border-strong`, `select`, `continue`, `halo` and `shadow` are the UI contract's additions to the dark set, not moves.

## What was built

- **Stylesheet.** `:host { all: initial; ... }` restates the monospace stack, 12 px size, 400 weight, 1.5 line height, `color`, `box-sizing: border-box` and `color-scheme: light dark`, and declares the dark set, the spacing scale and the type sizes. The light set sits under `@media (prefers-color-scheme: light)` for a host that does not name a theme and under `:host([data-theme="light"])`; `:host([data-theme="dark"])` restores dark. One focus rule draws the 2 px accent ring (offset 2 px, -2 px on a row). The four wrapping classes use `overflow-wrap: anywhere`. The pill and dock fade 120 ms; the flash is a 600 ms ring pulse; under `prefers-reduced-motion: reduce` the transition and animation go and the flash is a 24% fill plus a 1 px ring. No `rem`, `@font-face` or `@import`, and no `style` attribute is written anywhere in `src`.
- **Preferences.** One key, `qadi:devtools-ui:preferences`, value `{ v: 1, placement, size, theme }`, decoded with `untrustedDecoder(..., { unknownKeys: "refuse" })` (no new decode token: `UNTRUSTED_DECODE_BUDGET` is unchanged). A storage that throws, a missing one, non-JSON, deep nesting, another version, an extra key, an unknown placement or theme and a non-finite size (`1e999`) all read as `undefined`. A write builds the object from the three fields by name, so nothing else can reach storage.
- **Toggle.** One `keydown` on `window` with `{ capture: true }`, matched on `code` and each modifier exactly (never the typed character), ignored when `composedPath()[0]` is an `input`, `textarea`, `select` or content-editable element (an input inside an open shadow root is tested), `preventDefault` only on a match, removed with the mount's scope.
- **Mount.** Adopts the stylesheet with `shell.styleNonce`, reads storage once, and hands the renderer `sessions.preferences`, `sessions.toggles` (a `Stream<void>` over a `PubSub` owned by the mount) and `sessions.writePreferences`.

## Verification

`pnpm vitest run --project devtools-ui` (6 files, 116 tests), `pnpm exec tsc -b packages/devtools-ui`, `pnpm typecheck` (both graphs) and `node scripts/check-house-style.mjs` (810 files clean) pass. Full-repo coverage run exits 0 (`packages/devtools-ui/src` 99.15% statements, 96.66% branches, threshold 90). Acceptance greps: `all: initial` 1, `rem|@font-face|@import` 0, `setAttribute("style"` 0, `CT[1-6] ` 6, `untrustedDecoder` in `Preferences.ts` 3, `JSON.parse|Schema.decode|.key` in the two modules 0, `capture: true` 1, lockfile diff 0 lines. The Stryker run was not executed here: it is the plan-08 configuration, first run by the phase gate.

## Deviations from Plan

None - plan executed as written. Judgement calls inside the plan's latitude are under key-decisions: the class names for wrapping and motion, `undefined` for unusable preferences, and the toggle key read once at mount.

## Known Stubs

None.

## Threat Flags

None. T-122-20 to T-122-23 are mitigated as planned: stored text goes through `untrustedDecoder` and every storage access is in `Effect.try` (pinned by the throwing-storage cases and a mount that still succeeds); only three fields are written (the key-set case); the listener matches only the exact chord, skips editable targets through open roots, prevents default only on a match and is released on unmount (pinned); the nonce is set on the element's `nonce` property only and the CSS is a module constant. T-122-SC holds: no package installed, the lockfile diff against the base is empty.

## Hand-offs

- Plan 10's shell consumes `sessions.toggles`, `sessions.preferences` and `sessions.writePreferences`, decides stored-versus-option precedence, and sets `data-theme` on the host for `light` or `dark`; this plan writes no attribute on the host.
- A renderer must set `--qd-flash-color` on a flashing element (plan 20) and apply the class names above.

## Self-Check: PASSED

- Files exist: `Tokens.ts`, `Stylesheet.ts`, `Preferences.ts`, `ToggleKey.ts`, `test/styles/{Stylesheet.test.ts,contrast.ts,theme.contrast.test.ts}`, `test/{Preferences,ToggleKey}.test.ts`, `122-09-base.sha`.
- Commits `d8cd0eff7`, `1bc1c8f17`, `e6cf1883f` are ancestors of HEAD; `commits: 3` is `git rev-list --count e040d01c4..e6cf1883f`.
