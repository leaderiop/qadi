---
phase: QD-126-exploring
plan: 26
subsystem: devtools-ui
tags: [sandbox, banner, popover, shadow-root, contrast, gate-14, ends]
status: complete

requires:
  - phase: QD-126-exploring
    provides: plan 25's Sandbox tab, the controller's state and Reset command; plan 24's sandbox ends and the stub seam; plan 20's SandboxText.banner
provides:
  - "banner/BannerHost.ts: a framework-free host on body outside the dock root, an open shadow root of its own, the island sheet and the dock's data-theme, popover=manual with showPopover (position: fixed and the maximum z-index where the API is absent), one ResizeObserver writing --qd-banner-block on the dock host and the lens overlay host, and a capture-phase document toggle re-show over a host modal"
  - "dock/SandboxBanner.tsx: the region 'Devtools sandbox' with SandboxText's words and Reset sandbox, which runs the controller's reset and returns focus (open dock: the tabpanel request; collapsed: the pill)"
  - "the live sandbox module alone imports the host, so no default static closure holds it; gate 14's check 3e requires lib/banner/BannerHost.js absent from it and plants a closure that reaches it"
  - "the dock (right and bottom) and the lens legend start under the banner; a pick's popover is held below it (popoverPosition inset, bannerInsetOf); LensSessions.host publishes the overlay's host"
  - "contrast row: surface on warn, the banner's ink on its fill (dark 8.02, light 6.51)"
affects: [QD-126 plan 32 (browser proof over host !important rules and a host modal), plan 34 (AGENTS.md section 13 notes)]

requirements-completed: []

actuals:
  tokens: 62000
  tasks: 3
  commits: 4

plan_head_before: 71f5a52df884051e442bcb3c8d3cab20a6dd6bf8
plan_head_after: d83ceffe6634d4ba56cd4b3fa213aa373de85240
commits: 4

tech-stack:
  added: []
  patterns:
    - "a second island host driven by the live sandbox module through a slot (SandboxBannerSlot) the renderer fills with its content, so the host never imports React and the renderer never imports the host"
    - "a rule that must beat a page's !important sits in the shadow tree as :host(.class) with the four declarations marked !important"
    - "a dock yields to a banner through one custom property written with style.setProperty, never a style attribute"

key-files:
  created:
    - packages/devtools-ui/src/banner/BannerHost.ts
    - packages/devtools-ui/src/dock/SandboxBanner.tsx
    - packages/devtools-ui/test/banner/BannerHost.test.ts
    - packages/devtools-ui/test/banner/BannerEnds.test.ts
    - packages/devtools-ui/test/styles/BannerStyles.test.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools-ui/src/{Mount.ts,dock/Popover.tsx,dock/Renderer.tsx,lens/Driver.ts,lens/Geometry.ts}
    - packages/devtools-ui/src/sandbox/{Sandbox,SandboxLive,SandboxService}.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools-ui/test/lens/{Driver,Geometry}.test.ts
    - packages/devtools-ui/test/styles/theme.contrast.test.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - stryker.devtools-ui.mjs
    - spec/traceability.md
    - .changeset/devtools-ui-exploring.md

key-decisions:
  - "The banner host is opened by SandboxLive.ts alone, from a slot the mount creates and the renderer fills; SandboxOff and every production closure never reach it"
  - "The dock's right edge yields through an additive .qd-dock.qd-dock--right rule rather than the base .qd-dock--right rule, because a pre-phase pin states top: 0 there (reported for the owner)"
  - "The banner's region label is dockText.sandbox.bannerRegion, since no model string existed for it and a panel writes no English word"

patterns-established:
  - "banner/ is a directory row of devtools-ui-imports: no react*, no effect/ui*, with planted violations"

metrics:
  duration: "about 4h across two sessions"
  completed: 2026-12-10
---

# Phase 126 Plan 26: The sandbox banner Summary

The sandbox banner: a host on `body`, outside the dock, in its own open shadow root on the top layer, that no host rule can hide, that ends the sandbox in one press, and that goes with every way the sandbox ends.

## What was built

**Task 1 (tracer, `11322fd65`).** `openBanner` creates the host, adopts the island stylesheet, binds the dock's theme, lets the renderer draw into the root, shows it as a manual popover (or the fixed fallback), and writes `--qd-banner-block` from one border-box `ResizeObserver` on the dock host and the lens overlay host (and on an overlay opened later). `SandboxLive.followWithBanner` opens it while `state.sandbox` is defined and a content slot is set, and closes it on the controller's scope finalizer. `SandboxBanner.tsx` paints `sandboxText.banner` and `Reset sandbox`. `dockText.sandbox.bannerRegion` is the region label. House-style: a `src/banner/` import row with six plants, `SandboxBanner.tsx` in `PANEL_WORDS_FILES`, and the host in the Stryker `mutate` list. The tracer test mounts the whole dock and proves host placement, root, region, words, popover calls and the Reset press end to end.

**Task 2 (`6ac71cdfa`).** The host rule is `:host(.qd-banner-host)` with `display`, `visibility`, `opacity` and `position` `!important`, the geometry beside them, the fallback z-index, a forced-colours rule, the banner's own rules, and the three rules that read `--qd-banner-block` (the legend, the bottom dock's `max-height`, the right dock's `top`). The popover is held below the banner by `popoverPosition`'s inset. The contrast row `surface on warn` joins the closed pair list.

**Task 3 (`46394c21a`).** `BannerEnds.test.ts` drives the five ends (Reset, dock unmount, `subjectKey` change, a fresh mount, scope close), each leaving no banner host and no property on either host; a collapsed dock keeps the banner and Reset from there lands focus on the pill; an open dock's Reset returns focus to the tabpanel; with every port faulted and two holds the banner's button answers a click and the platform's keyboard click. Gate 14's check 3e requires `lib/banner/BannerHost.js` absent from the default static closure and first plants a closure that reaches it and one that does not.

**Docs (`d83ceffe6`).** BEH-QD-1038's traceability row and the three new test-file rows, revision 1.506, and the changeset sentence.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 150 files, 2056 tests pass (before the final spec edits, no source change after); `DockText.test.ts` 16 pass.
- `pnpm typecheck` (src and tests), `pnpm circular`, `node scripts/check-house-style.mjs`, oxlint on the touched files (one pre-existing warning in an unrelated test).
- `pnpm test:tstyche packages/devtools` and `packages/devtools-ui`, both passes: pass.
- `pnpm build && node scripts/check-package-install.mjs` (gate 14): pass, eleven tabs, banner host out of the static closure.
- `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail. `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`, `node scripts/check-api-surface.mjs`: pass. Surface snapshot compared with the phase base: the same ADDED lines as `126-surface-expected.txt`, no `KIND` or `ENTRY` line.
- Plain page e2e (production build, port 3231, a11y and isolation specs): 35 passed. `INCOMPLETE_ACCEPTED` untouched.
- A real-Chromium probe (a throwaway script outside the repo, using the built stylesheet) with `body > * { display: none !important; visibility: hidden !important; opacity: 0 !important }` computed the host `display: block`, `visible`, opacity 1, `position: fixed`, 40 px high, full width. A rule hiding `html` itself reduced it to zero size, which is the stated limit.
- Test mutation check: injecting a `style` attribute write into the banner made the no-inline-style test fail; restored.
- Stryker was not run (only configured for the new file).

## Deviations from Plan

### Auto-fixed / plan-directed

**1. [Rule 2 - missing] `dockText.sandbox.bannerRegion` added.** No model string named the region, and a panel writes no English word (`dock-panel-words`). Added with its test. A type member of an already public record, so no surface line.

**2. [Rule 3 - blocking] The popover's top inset and `LensSessions.host`.** The UI-SPEC says the popover takes the banner's block size as a top inset; that needed the overlay's host. `LensSessions` (a package-private type) gained `host`, and `popoverPosition` an `inset` argument with `bannerInsetOf`. Tested in `Geometry.test.ts` and `Driver.test.ts`.

**3. Right dock's `top` through an additive rule.** UI-SPEC says `.qd-dock--right { top: var(--qd-banner-block, 0px) }`. A pre-phase pin (`test/dock/ShellStyles.test.ts`, added in `ffba4980b`) states `top: 0` for that rule and I did not change it. `.qd-dock.qd-dock--right { top: var(--qd-banner-block, 0px) }` has the same runtime effect. **Owner decision needed**: approve folding it into the base rule and updating that pin.

**4. Item (8) record.** `theme.contrast.test.ts`: the closed list of pairs gains `surface on warn` and its count pin moves 28 to 29 (title "twenty-nine pairs"): a pre-phase pin that only adds a planned member to a closed list, weakening nothing.

### Enter on the banner button

happy-dom does not turn Enter on a native button into its click, so the unit test asserts the control is a native, enabled, tabbable `button` and dispatches the keyboard-made click (`detail` 0). The real key press is for plan 32's browser run.

### Carry-notes

- The banner's Reset reuses the reset command; `controller.reset()` already runs `model.faults.reset()`, so the faults are disarmed in the same press (pinned).
- Known limit, not closed: a binding-announced end immediately followed by a rebuild can lose the old run's announcement. This plan adds no new end, so it does not touch it.
- Tab-count pins were already eleven.

## Authentication gates

None.

## Known Stubs

None.

## Threat Flags

None: the banner adds no network, auth or storage surface. It writes custom properties through `style.setProperty` only (INV-QD-477) and its host is reached only from the development-only live module (T-126-14 held by gate 14's check 3e).

## Deferred

- The browser proof over host `!important` rules and an open host modal, dock open and collapsed, belongs to plan 32 (the plan says so). Until then only the rule text, the calls and my one-off probe cover it.
- ADR-QD-248 got no amendment note from this plan: it states the banner already and no decision changed.

## Self-Check: PASSED

Created files exist (`BannerHost.ts`, `SandboxBanner.tsx`, `BannerHost.test.ts`, `BannerEnds.test.ts`, `BannerStyles.test.ts`) and commits `11322fd65`, `6ac71cdfa`, `46394c21a`, `d83ceffe6` are on the branch.
