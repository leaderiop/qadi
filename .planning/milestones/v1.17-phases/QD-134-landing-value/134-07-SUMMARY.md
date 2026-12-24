---
phase: QD-134-landing-value
plan: 07
subsystem: ui
tags: [astro, landing, motion, accessibility, playwright]

requires:
  - phase: QD-134-landing-value
    provides: "split landing components, the [landing-budget] rules for regions and motion (plans 01-03), pages.css and Mark.astro (plans 04-06)"
provides:
  - "PauseControl.astro: the one hidden-until-script pause button, used by both regions"
  - "Region arch-scenarios: scenario 1 server-rendered in full, alternation started from it"
  - "Region hero-walkthrough: every code line server-rendered, steps lit in turn by data-lit"
  - "Static divider and status stars, the Why one Schema panel in proof, the three closing actions in status"
  - "landing-motion.spec.ts: no-JS content, reduced motion, pause names, aria-live and aria-pressed rules"
affects: [QD-134 plan 09 (restructure: marquee, canvas, cycles, renumbering, hero copy), plan 11 (wires [landing-budget] to the built page)]

status: complete
actuals:
  tokens: 52000
  tasks: 3
  commits: 3
plan_head_before: 8f0dbbaa5454531856f40a3560b1dc9cf07d32d3
plan_head_after: 70f84f4e6c2113c8bb2723fbc98a30cd43862a6d

tech-stack:
  added: []
  patterns:
    - "Server renders the whole state; the script reads those nodes into the refs its updaters write to"
    - "A region's pause control is hidden in the HTML, un-hidden by the script, renamed (never aria-pressed) as it toggles"

key-files:
  created:
    - apps/website/src/components/landing/PauseControl.astro
    - apps/website/e2e/landing-motion.spec.ts
  modified:
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/src/components/landing/Hero.astro
    - apps/website/src/components/landing/Proof.astro
    - apps/website/src/components/landing/Status.astro
    - apps/website/src/components/SectionDivider.astro
    - apps/website/src/scripts/landing.js
    - apps/website/src/data/landing-content.js
    - apps/website/src/styles/landing.css
    - apps/website/e2e/landing.spec.ts
    - apps/website/playwright.config.ts
    - apps/website/DESIGN.md
    - apps/website/PRODUCT.md

key-decisions:
  - "A paused architecture shows the whole scenario (step 4), not the step it was on: the plan's own rule 'paused is a complete state' beats 'stop on the step it is on' for a trace that otherwise hides its later rows"
  - "The lit state is a data-lit attribute, not an is-lit class, so every line stays class=\"line\" and the acceptance count of 17 holds"
  - "The unattended tour stops after scenario 1 then scenario 2 (the existing tour cap), and the hero walkthrough stops after one pass; both end paused and complete with the control reading Play"
  - "The Why one Schema snippet is labelled by its shape (the fields list of a HasPermission node), an example of the failure and not a quote of the predecessor's code"

requirements-completed: []

duration: about 1 h
completed: 2026-12-06
---

# Phase QD-134 Plan 07: Server-rendered motion regions Summary

**The hero code and the architecture trace are complete in the server HTML, each with one pause control, nothing else on the landing rotates, and the proof section now carries the one-Schema story.**

## Accomplishments

- **Region `arch-scenarios`.** `Architecture.astro` renders scenario 1 at its last step (chips, arrows, both service rows, Allow/Deny, output, all five trace lines, the last caption). The grid is the region (`id="arch-region"`), its `PauseControl` sits at the scenario row's right end, pins carry `aria-pressed` and a 44 px height, `aria-live` is gone from trace and caption and is set on both only while a scenario is pinned.
- **Region `hero-walkthrough`.** `Hero.astro` renders one `span.line[data-step]` per entry of `lines`, tokens coloured by `codeColors`, step 1 lit, step 1's caption filled, `aria-live` removed from `#cap-body`. The four step buttons are 44x44 around a 16x4 bar with `aria-current="step"` on the lit one; pressing one lights it and pauses. The pause control replaces the pause and replay buttons in the chrome bar.
- **Pause control.** `PauseControl.astro` is a `<button type="button" hidden data-pause-for aria-controls>`; `landing.js` un-hides it, and `showPaused` keeps the name (`Pause the code walkthrough` / `Play the code walkthrough`, `Pause the decision scenarios` / `Play the decision scenarios`), the word and the icon in step. It never sets `aria-pressed` and never moves focus. Both regions start paused under reduced motion.
- **Static stars.** `starSpin` is removed from the divider and the status watermark, and the keyframes are deleted; `@keyframes blink` is deleted with the caret.
- **Proof and status.** A static "Why one Schema" panel (h3, three sentences, a two-line Void snippet in Seal Gold, "Read the full story" to `/blog/introducing-qadi/`, 220 px cap asserted at 1440). Status ends with Get started, Open the playground, GitHub as a text link.
- **Notes.** `DESIGN.md`: static divider star, static status watermark, server-rendered code panel with a step highlight (two places). `PRODUCT.md`: server-rendered walkthrough whose steps light in turn.
- **Check glyphs.** The `arch` service texts and one caption now read in words (`matched`, `fields → [id, title]`, `failed: no roles held`, "a failed match"); every `allow` and each trace's last line is unchanged.

## landing.js: removed and changed

Removed: `buildTypedCodeRows`, `renderTypedCode`, the replay handler, the pause and replay lookups by id, `makeChip`, `makeArrow`, `makeSvcRow`, `makeDecChip`, `buildArchDiagram`, `buildArchTrace` (with its `animation:blink … infinite` caret), `ARCH_FIRST_STEP_MS` and the `firstView` dwell, the old arch pause handler, `MONO`, and the `codeColors` and `lines` imports.

Added: `pauseControlFor`, `showPaused` (shared by both regions), `renderCodeStep`, `readArchDiagram`, `readArchTrace`. Changed: `startCycle`, `setCodePaused`, `initTypedCode` (now `initCodeWalkthrough`), `startArch`, `setArchPaused`, `initArchitecture`, `renderArch`; `archState` starts at scenario 1, step 4, and `traceAnimState` at the same point so the first render replays nothing.

## Server-rendered states

No JS: every hero line, step 1 lit, step 1 caption; scenario 1 diagram, five trace lines, last caption; both pause controls `hidden`. Reduced motion: both controls visible and reading Play, nothing moves for 6 s, a pin switches the scenario in full. Motion allowed: the walkthrough and the alternation run while on-screen; off-screen they stop without changing the control's word.

## Task Commits

1. **Task 1: architecture region and pause control** - `2f5d1f7c9` (feat)
2. **Task 2: hero walkthrough region** - `dfd861176` (feat)
3. **Task 3: static stars, Why one Schema, closing actions, notes** - `70f84f4e6` (feat)

## Verification (exit codes captured to scratchpad files)

- `pnpm --filter @qadi/website typecheck`: 0 errors; `pnpm --filter @qadi/website exec tsc --noEmit -p .`: 0.
- `pnpm website`: 0 (461 passed, 2 skipped across both Playwright projects, including the 17 landing specs).
- `node scripts/check-website-claims.mjs`: 0; `node scripts/check-website-links.mjs`: 0; `pnpm spec:website-examples`: 0; `oxlint` on the touched scripts, data and specs: 0.
- Acceptance greps: region and control each 1 in `dist/index.html`; `class="line"` 17; `starSpin` 0 in both components; no glyph in `arch`; DESIGN.md and PRODUCT.md patterns 0.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `lines` untyped for the hero's colour lookup**
- **Found during:** Task 3 (`astro check`, ts7053 in `Hero.astro`)
- **Issue:** `codeColors[tag]` failed because the `lines` export was inferred as `string[][]`.
- **Fix:** a `@type` JSDoc on `lines` using the existing `Tag` typedef; no cast.
- **Files modified:** `apps/website/src/data/landing-content.js`
- **Commit:** `70f84f4e6`

### Decisions where the plan left a choice

- **`data-lit` instead of an `is-lit` class.** The acceptance count `grep -o 'class="line"'` equals the number of lines only if no line carries a second class; the plan's "mark lines lit (`is-lit`)" is met by an attribute.
- **Pause completes the architecture.** The plan says both "pausing stops on the step it is on" (UI-SPEC) and "paused is a complete state" (E3); for a trace whose later rows are hidden until reached, pausing renders step 4. The hero keeps its step.
- **Visitor control under reduced motion.** `startArch` and `startCycle` now read only the region's own `paused`, so pressing Play under reduced motion is honoured (UI-SPEC).
- **Section numerals untouched.** Eyebrows and watermarks keep their current numbers; renumbering is plan 09's.
- **Constraint conflicts:** none. The scratchpad ledger replaced the `.git` sentinel because the sandbox refuses compound git commands.

## Known Stubs

None.

## Issues Encountered

`// @ts-check` is not present in `landing.js` (the plan assumed it); it was not added, since the file is outside the strict JS check and adding it would surface unrelated errors.

## Threat Flags

None. T-134-18 and T-134-19 are mitigated and asserted by `landing-motion.spec.ts`.

## Self-Check: PASSED

Files found: PauseControl.astro, landing-motion.spec.ts, this SUMMARY. Commits found in `HEAD` history: 2f5d1f7c9, dfd861176, 70f84f4e6.
