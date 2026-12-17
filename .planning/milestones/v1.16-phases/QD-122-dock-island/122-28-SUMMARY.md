---
phase: QD-122-dock-island
plan: 28
subsystem: example-plain-page
tags: [plain-host, chromium, axe, csp, style-isolation, keyboard, lens, host-modal, dvisl-02, dvisl-03, dvisl-04, dvisl-07]
status: complete

requires:
  - phase: QD-122-dock-island
    provides: "the dock island, its tokens and one adopted stylesheet (plans 07-12), the pill (plan 10), the toggle chord and tablist (plans 13, 17), the grid and eviction (plan 18), the Guards tab (plan 20), the paired-row hint (plan 21), the React and Effect UI hosts (plans 26, 27), the lens (plans 31-33)"
provides:
  - "examples/plain-page: a framework-free Vite page with a hostile stylesheet, a host widget with an open shadow root, a 40-record log and a Server/Client disagreeing pair, mounted under a strict style-src 'self' policy"
  - "four Chromium specs (21 cases): isolation, keyboard, a11y, csp-and-modal"
  - "the root example script runs the page's check"
  - "ADR-QD-242 revision 1.5 with the Host modals and Chromium findings addenda, and the owner's two decisions"
affects: [QD-122 plan 30 (UI-SPEC pill name, CONTEXT and UI-SPEC popover wording), plan 34, QD-128 (hostile-host journey)]

key-files:
  created:
    - examples/plain-page/package.json
    - examples/plain-page/tsconfig.json
    - examples/plain-page/vite.config.ts
    - examples/plain-page/playwright.config.ts
    - examples/plain-page/.gitignore
    - examples/plain-page/index.html
    - examples/plain-page/README.md
    - examples/plain-page/src/main.ts
    - examples/plain-page/src/HostWidget.ts
    - examples/plain-page/src/hostile.css
    - examples/plain-page/e2e/dock.ts
    - examples/plain-page/e2e/isolation.spec.ts
    - examples/plain-page/e2e/keyboard.spec.ts
    - examples/plain-page/e2e/a11y.spec.ts
    - examples/plain-page/e2e/csp-and-modal.spec.ts
    - .planning/phases/QD-122-dock-island/122-28-base.sha
  modified:
    - package.json
    - pnpm-lock.yaml
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/src/state/Pill.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/test (Stylesheet, PanelStyles, ShellStyles, Shell, Pill and the pill-querying dock tests)
    - features/features/devtools-screens/devtools-screens.steps.test.ts
    - scripts/check-package-install.mjs
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md

key-decisions:
  - "Owner, 2026-12-06: the pill button's only text node is qadi; the glyph, counts, dropped form and chord are generated content (::before, content: attr(data-text)); the name is `Qadi devtools: {allowed} allowed, {denied} denied, {failed} failed[, {dropped}]. Open with {chord}.`"
  - "Owner, 2026-12-06: the shell host stays position: fixed at the maximum z-index and only the lens overlay is a popover; ADR-QD-242 section 6 and Host modals amended; D-16's popover wording is superseded"
  - "Under a host showModal() the dock is inert until the modal closes; that is the host's choice, measured, not worked around"
  - "The island's first element per tree (.qd-root and the lens overlay container) restates font, colour, line height and box sizing, because a page rule for the host element beats :host"
  - "The chord in the pill's name is the platform form the visible hint uses (⌥⇧Q on Apple, Alt+Shift+Q elsewhere)"

requirements-completed: []

commits: 5
plan_head_before: a20c68e760a61b78178b9eb141b44c1d896b6d48
plan_head_after: 57e6eb1fa28b9ebedb229dea46e84e8a09f678c2

actuals:
  tokens: 25000
  tasks: 3
  commits: 5

metrics:
  duration: "about 5 hours, including the checkpoint"
  completed: 2026-12-06
---

# Phase QD-122 Plan 28: The plain host and the Chromium checks Summary

A framework-free hostile page mounts the dock under `style-src 'self'`, and 21 Chromium cases check style isolation both ways, the 320 px rule, the keyboard path, the lens through a host shadow root, axe (four WCAG tags, both colour schemes, every tab) and a host modal.

## Performance

- **Tasks:** 3 of 3 (tracer, isolation and keyboard, axe and modal), plus one fix commit found in Chromium and one owner-decision commit
- **Commits:** 6d0334bd1, 49cdcf95f, c0d70916f, d3cce7e47, 57e6eb1fa

## Accomplishments

- `examples/plain-page` builds with Vite, serves with `vite preview` on 127.0.0.1:3231 under `style-src 'self'; script-src 'self'`, and `pnpm example` ends with its check.
- The dock under the policy renders styled and logs no `securitypolicyviolation`; a control (an injected inline `<style>`) shows the policy fires, so a clean run is not vacuous.
- A hostile `* { all: unset }` page and the dock leave each other's computed styles alone, against a reference captured with `?hostile=off`.
- Axe, scoped into the dock's root at wcag2a, wcag2aa, wcag21a and wcag21aa, has zero violations in the light and dark schemes for the collapsed pill, the open dock on each of its seven tabs, and the lens popover (overlay root and dock root).

## Precondition

`spike/axe-playwright-registry.json` has `"version": "4.14.1"` with `dist.integrity` `sha512-cSN1ijrWLnlOof22sPN4RtWGSoPpt7GzOVyOKomyhnPsy1fPNoRdBiJAUziuCRs8KoK50kKufiMUFt7itAuwOg==`; `122-14-SUMMARY.md` records "the integrity matches", and the new `pnpm-lock.yaml` entry carries the same integrity. The lockfile diff is 48 added lines (the `examples/plain-page` importer, `@axe-core/playwright@4.14.1`, `axe-core@4.14.1`). `pnpm install` also re-resolved `@napi-rs/wasm-runtime` 1.2.4 to 1.2.7; that line was reverted by hand. `pnpm install --frozen-lockfile` exits 0.

## Host-modal observation (Chromium)

After `showModal()` on a host `<dialog>`: a point on the pill hit-tests to the `dialog`, and a click there opens nothing. The chord still toggles the dock (a capture-phase window listener), and the open dock sits under the backdrop, its tab hit-testing to the `dialog`, so a click selects nothing. A popover shown after the modal is also inert. Closing the dialog makes the dock operable again with its state intact. Recorded in ADR-QD-242 "Host modals".

## Owner decisions applied (2026-12-06)

**1. The pill.** The finding was axe `label-content-name-mismatch` on `.qd-pill`. The button's only text node is now `qadi`; the glyph (`◆ `), the three counts, the dropped short form and the chord are `::before` generated content reading `data-text`, with the same colours, weights and size. The rule set and scope are unchanged, and `test.fail()` is removed from `a11y.spec.ts`; the pill scans clean in both schemes. A screenshot confirmed the pill's look is unchanged: `◆ qadi ✓ 27 ✕ 15 ! 0 Alt+Shift+Q`.

**New accessible name, for plan 30's UI-SPEC:**

`Qadi devtools: {allowed} allowed, {denied} denied, {failed} failed[, {dropped}]. Open with {chord}.`

with `{dropped}` the plan 10 short form (`N dropped`, `at least N dropped`, `dropped: unknown`; absent when exactly zero), in the same position after the counts, and `{chord}` the host's own toggle chord written for the platform (`⌥⇧Q` on Apple, `Alt+Shift+Q` elsewhere; `Ctrl+D` for `{ code: "KeyD", ctrl: true }`). It replaces `Open Qadi devtools. {allowed} allowed, {denied} denied, {failed} failed[, {dropped}].`

**Pins changed under this decision:**

| File | Title | Old | New |
|------|-------|-----|-----|
| `packages/devtools-ui/test/state/Pill.test.ts` | states the counts, the exact drop total and the hint in one accessible name | `Open Qadi devtools. 12 allowed, 3 denied, 0 failed, 1,284 dropped.` | `Qadi devtools: 12 allowed, 3 denied, 0 failed, 1,284 dropped. Open with ⌥⇧Q.` |
| same | omits the dropped clause and short form when exactly nothing was dropped | `Open Qadi devtools. 12 allowed, 3 denied, 0 failed.` | `Qadi devtools: 12 allowed, 3 denied, 0 failed. Open with ⌥⇧Q.` |
| same | says at least n when a gap is of unknown size | `Open Qadi devtools. 12 allowed, 3 denied, 0 failed, at least 1,284 dropped.` | `Qadi devtools: 12 allowed, 3 denied, 0 failed, at least 1,284 dropped. Open with ⌥⇧Q.` |
| same | never says 0 dropped when the total is unknown | `Open Qadi devtools. 12 allowed, 3 denied, 0 failed, dropped: unknown.` | `Qadi devtools: 12 allowed, 3 denied, 0 failed, dropped: unknown. Open with ⌥⇧Q.` |
| same | groups thousands the same in every locale | `Open Qadi devtools. 5,000 allowed, 1,234,567 denied, 1 failed.` | `Qadi devtools: 5,000 allowed, 1,234,567 denied, 1 failed. Open with ⌥⇧Q.` |
| `packages/devtools-ui/test/dock/Shell.test.ts` | renders one pill named with the counts, and nothing in the light DOM but the host | queried by name `Open Qadi devtools. 0 allowed, 0 denied, 0 failed.` | `Qadi devtools: 0 allowed, 0 denied, 0 failed. Open with Alt+Shift+Q.` |
| same | follows pillView: counts by verdict, and the drop short form only after a drop | aria-label `Open Qadi devtools. 3 allowed, 2 denied, 1 failed.`; `textContent` contains `✓ 3`, `✕ 2`, `! 1`, not `dropped` | aria-label `Qadi devtools: 3 allowed, 2 denied, 1 failed. Open with Alt+Shift+Q.`; `textContent` is `qadi`; the drawn `data-text` is `✓ 3`, `✕ 2`, `! 1`, and no dropped part |
| same | (the lossy source, in the same test) | aria-label `...1 failed, 4 dropped.`; `textContent` contains `4 dropped` | aria-label `Qadi devtools: 3 allowed, 2 denied, 1 failed, 4 dropped. Open with Alt+Shift+Q.`; dropped `data-text` is `4 dropped` |
| same | says an unknown gap as `dropped: unknown`, never as zero | `textContent` contains `dropped: unknown` | the dropped `data-text` is `dropped: unknown` |
| same | reads the toggle hint from the platform; shows the host's own toggle key in the hint | `.qd-pill-hint` `textContent` was `⌥⇧Q`, `Alt+Shift+Q`, `Ctrl+D` | the same values, read from the hint's `data-text` |
| `packages/devtools-ui/test/{support/fixtures.ts, dock/*, react/QadiDevtools.test.tsx, effect-ui/DevtoolsMount.test.ts}` and `features/.../devtools-screens.steps.test.ts` | every locator of the pill | `/^Open Qadi devtools/` and `startsWith("Open Qadi devtools")` | `/^Qadi devtools/` and `startsWith("Qadi devtools")` |
| `scripts/check-package-install.mjs` | the packed mount's pill name | `Open Qadi devtools. 0 allowed, 0 denied, 0 failed.` | `/^Qadi devtools: 0 allowed, 0 denied, 0 failed\. Open with (Alt\+Shift\+Q\|⌥⇧Q)\.$/`, because the sandbox's jsdom reports the platform and the check must not depend on it |

New pins, not changes: `Pill.test.ts` (the name ends with the host's chord in both platform forms; the name starts with `Qadi`) and `ShellStyles.test.ts` (the glyph, counts, dropped form and hint are `::before` content reading `data-text`, and keep their colours and weights).

**2. The shell host.** Amended, not changed in code: ADR-QD-242 section 6's top-layer bullet and the "Host modals" addendum now state what is built and measured. The shell is `position: fixed` at the maximum `z-index`; only the lens overlay is a popover; under a host modal the dock is inert until the modal closes, which is the host's choice. The ADR was bumped 1.4 to 1.5 with `scripts/spec-revise.mjs`. **D-16's popover wording (for the shell host) is superseded by this owner decision; plan 30 fixes the CONTEXT and UI-SPEC wording.**

## Observations

- **Cascade rule (Chromium).** A page rule for the host element beats `:host`, and everything in the root inherits from the host, so a `* { all: unset }` page changed the dock's font, root size, line height and box model. Fixed by restating them on `.qd-root` and the lens overlay's container (`49cdcf95f`). Properties the page can still reach and the island does not restate (`letter-spacing`, `text-transform`) are a known gap, because `:host { all: initial }` is pinned to appear exactly once.
- **320 px.** The Policies rail and the Simulator's wide input overflowed; the rail now stacks under 560 px and the input's minimum is bounded by its panel. At 320 x 640 the dock's own toolbars leave the grid a sliver and a pointer click on a row is intercepted, so the spec uses the keyboard there. Not changed.
- **Focus ring.** Solid, 2 px, equal to the computed `--qd-accent` on the pill, the selected tab, every Tab stop up to the first grid row, the grid row and the Lens toggle after Escape.
- **Plan 21 hint.** A paired row's accessible text is `⇅ differs Press p to move to the other row of this pair. Server alice read doc-pair ALLOW 1 ev-pair`; the 51-character sentence sits in the first cell once per paired row. Axe does not flag it. Whether it is too chatty for a real screen reader is not decided.
- **Lens.** The box has a solid 2 px outline, `pointer-events: none` on the box, the overlay container and the legend; the overlay host is 0 x 0 and `elementFromPoint` at the marker answers `host-widget`; the popover takes the pointer, sits inside the viewport and does not cover the marker; Escape returns focus to the Lens toggle. The box's halo is a computed `box-shadow` of `<dock surface> 0px 0px 0px 1px inset`; no visual check over varied host backgrounds was made.
- **Tool note.** Axe measured mid-fade colours until the dock's 120 ms fade was awaited through each root's `getAnimations()`; the spec waits for it.

## Deviations from Plan

**1. [Rule 1 - Bug] The island's roots did not restate their text.** Found by the isolation spec (the dock took the page's Times font, 30 px size, `normal` line height and content-box model). Fixed in `Stylesheet.ts` with two unit tests. Commit `49cdcf95f`.

**2. [Rule 1 - Bug] Two tabs overflowed at 320 px** (Policies, Simulator). Fixed in the same commit, with a container query and a bounded input minimum.

**3. [Rule 3 - Blocking] `@types/node ^22.12.0` added to the example's devDependencies**, because its tsconfig names `types: ["node"]`; it is already in the lockfile.

**4.** `test-results/.last-run.json` was committed by accident in `6d0334bd1` and removed from the index in `49cdcf95f` with a `.gitignore`; no history was rewritten.

**5. Owner decisions (above)** changed the pill's text, its name and 20-odd pins, and the ADR, after a checkpoint. Added `e2e/dock.ts` as a shared helper (not a spec).

## Handoffs not checked

- Plan 18: DOM focus after eviction of a focused row (needs a live source; the page's records are static), and the evaluation id's end ellipsis (ids are too short).
- Plan 13: the flash animation, its reduced-motion replacement, forced colours, the top layer over a host `z-index`, and the chip's flip below a box near the top.
- A real screen-reader pass.

## Known Stubs

None. The page's records are fixed fixtures by design (`stored()` in `src/main.ts`), not stubs.

## Gates (final tree)

| Gate | Exit |
|------|------|
| `pnpm install --frozen-lockfile` | 0 |
| `pnpm build` | 0 |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run --maxWorkers=6 --testTimeout=120000` | 0 (479 files, 10,848 tests) |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `pnpm --filter @qadi/example-plain-page check` | 0 (21 e2e cases) |

The default-settings `vitest run` fails time-sensitive tests under this host's load (load average 250 to 540 from another project), as recorded at the checkpoint; with `--maxWorkers=6` and a longer timeout it passes.

## Threat Flags

None. The page adds no network endpoint; the only listener is `vite preview` on 127.0.0.1:3231.

## Self-Check: PASSED

All created files exist, and commits 6d0334bd1, 49cdcf95f, c0d70916f, d3cce7e47 and 57e6eb1fa are ancestors of HEAD.
