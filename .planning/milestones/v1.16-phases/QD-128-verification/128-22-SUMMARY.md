---
phase: QD-128-verification
plan: 22
subsystem: testing
tags: [playwright, axe-core, keyboard, a11y, cli, devtools-ui, effect-ui-newsroom]

requires:
  - phase: QD-128-verification
    provides: "plan 21's newsroom Journey.ts and Axe.ts (the judge and the axe scan), and the cross-host pass shape"
  - phase: QD-127
    provides: "qadi devtools serving the production dock, QadiProcess.ts and EdgeUpstream.ts"
provides:
  - "A keyboard pass over every tab of the dock `qadi devtools` serves, each stop judged and each tab scanned in both schemes"
  - "The two-upstream strip, the Inspector with no pause, the Sandbox tab's production sentence, no fault control and no live-sandbox script, reached by keyboard"
  - "The newsroom's Journey.ts and Axe.ts take a dock host selector (default unchanged)"
  - "Axe.ts raises no style-src-attr violation of its own on a page served under style-src 'self'"
affects: [128-27, 128-37, 128-40]

actuals:
  tokens: 98800
  tasks: 3
  commits: 3

plan_head_before: 4929d60aea3e69ae2446e20fa9bb1e6446ff896b
plan_head_after: 89332ac8b

tech-stack:
  added: []
  patterns:
    - "A journey on a page whose island host is not the newsroom's passes `{ dockHost }` to startJourney; scanned() hands it to scanBoth"

key-files:
  created:
    - .planning/phases/QD-128-verification/128-22-base.sha
  modified:
    - examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts
    - examples/effect-ui-newsroom/e2e/support/Journey.ts
    - examples/effect-ui-newsroom/e2e/support/Axe.ts
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The served page opens its dock itself on load (focus on the selected Log tab), so 'open by the chord' is: the chord closes the dock to its pill, and the chord opens it again, focus back on the Log tab; each stop is judged"
  - "The strip is not focusable (128-UI-SPEC description-carrier row), so its upstreams item is read and scanned in the keyboard-opened dock, not focused"
  - "Axe.ts strips style attributes from axe's copy of an element before parsing it: parsing one in any document of the page is a style-src-attr violation under the served page's style-src 'self'"
  - "CCR-QD-606 extended a third time (spec/README.md Rev 1.689) for the CLI-served page, following plan 21's convention"

patterns-established:
  - "Served-dock host selector: `body > div:not(.qd-lens-host, .qd-banner-host)`"
  - "Proxied grant probes the production upstream does not mount are passed to finish() as devtoolsPath(route, \"/u/0\")"

requirements-completed: [DVVER-01, DVVER-02]

coverage:
  - id: D1
    description: "Every tab of the CLI-served production dock reached once by keyboard from the chord, every stop judged by step, every tab scanned by axe in light and dark"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts#every tab of the served dock once by keyboard from the chord, each stop judged and each tab scanned in both schemes"
        status: pass
    human_judgment: false
  - id: D2
    description: "With two upstreams the strip's upstreams item lists both labels and is scanned; by keyboard the Inspector offers no pause, the Sandbox tab is sandboxText.tab.production, no fault control is drawn and no loaded script holds qadi-sandbox-live"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts#with two upstreams the strip lists both, and by keyboard the dock offers no pause, the Sandbox tab is its one sentence and no fault control is drawn"
        status: pass
    human_judgment: false
  - id: D3
    description: "INV-QD-517 and INV-QD-518 trace rows name cli-devtools.spec.ts; the newsroom's two projects pass whole"
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
      - kind: e2e
        ref: "cd examples/effect-ui-newsroom && pnpm exec node scripts/e2e.mjs (79 passed, chromium and development)"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 22: The CLI-served dock by keyboard and axe Summary

**The production dock `qadi devtools` serves is walked tab by tab by keyboard from its toggle chord with axe in both schemes at each tab, and with two upstreams its strip, its pause-less Inspector and its one-sentence Sandbox tab are reached by keyboard and scanned.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-14T09:41:47Z
- **Completed:** 2026-12-14T09:54:32Z
- **Tasks:** 3
- **Files modified:** 6 (5 plus the base sha)

## Accomplishments

- `cli-devtools.spec.ts` gains a second describe of two cases beside the six existing ones (none of their expectations changed): the bin is spawned on port 0 against the newsroom's production server (3221), and for the second case also the in-test `Edge` upstream on port 0.
- Case 1: the served dock, which opens itself once loaded, is closed to its pill and opened again by the chord, then ArrowRight walks all eleven section tabs; `step` after every key, `scanBoth` at every tab, `finish()` with the three proxied grant probes the production server does not mount (`/u/0/__remedies`, `/u/0/__who-can`, `/u/0/__why-not`).
- Case 2: the strip's upstreams item reads `cliText.upstreamsStrip(2)` and both labels in order and is scanned; Tab to a Log row and Enter opens it in the Inspector, with no `Pause page here`/`Resume page`; Shift+Tab and ArrowRight reach the Sandbox tab, whose panel is exactly `sandboxText.tab.production` with no control; no fault control in the dock; no loaded script holds `qadi-sandbox-live`, with the dock's own chunk (`qadi-dock-renderer`) as the control.
- The newsroom's `Journey.ts` (`startJourney(page, { dockHost })`) and `Axe.ts` (`scanBoth(page, where, { dockHost })`) take the dock host's selector; the newsroom's default is unchanged.

## Task Commits

1. **Task 1: The served dock end to end, every tab by keyboard with axe (tracer)** - `2ee3483c2` (test)
2. **Task 2: Two upstreams in the strip, and the production absences** - `20f1c0df2` (test)
3. **Task 3: The trace rows and the newsroom's suites** - `89332ac8b` (docs)

The tracer gate re-ran task 1's verify after its commit (7 passed) before task 2 was added.

## Files Created/Modified

- `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts` - the two keyboard and axe cases, the served host selector, the served-dock focus reading, `openByChord`
- `examples/effect-ui-newsroom/e2e/support/Journey.ts` - `JourneyOptions.dockHost`, read by every dock-root step and by `scanned`
- `examples/effect-ui-newsroom/e2e/support/Axe.ts` - `ScanOptions.dockHost` for `scanBoth`; the animation wait also asks the scanned root's host; axe's node html parsed without `style` attributes
- `spec/traceability.md` (Rev 1.552) - INV-QD-517 and INV-QD-518 rows cite `cli-devtools.spec.ts`, run by gate 16 (`pnpm --filter @qadi/example-effect-ui check`)
- `spec/README.md` (Rev 1.689) - CCR-QD-606 extended to the CLI-served page
- `.planning/phases/QD-128-verification/128-22-base.sha` - the phase-plan base (4929d60ae)

## Decisions Made

- Opening "by the chord": the served page calls `handle.open()` itself on load (focus on the selected Log tab), so a chord on load would close it. The journey judges that first stop, presses the chord to close the dock to its pill (focus on the pill, judged), and presses it again to reopen (focus on the selected Log tab, judged).
- The strip's upstreams item is not focusable (128-UI-SPEC's status-strip carrier row: "the strip is not focusable"), so it is read and scanned in the keyboard-opened dock rather than reached by Tab.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The newsroom's axe helper raised CSP violations of its own on a strict page**
- **Found during:** Task 1
- **Issue:** both new cases reached `finish()` with every step and scan passing, then failed on ten `style-src-attr` policy violations per scan. A probe showed axe itself raised none; `Axe.ts`'s `elementsMatching` (plan 21's added reading) parsed axe's `node.html` into a `<template>` with `innerHTML`, and parsing a `style` attribute is a `style-src-attr` violation under the served page's `style-src 'self'` (an inert `createHTMLDocument` document inherits the policy too; tried and seen failing). The newsroom's own pages carry no CSP, so the suite never saw it.
- **Fix:** strip `style="…"` attributes from the html before parsing; no `INCOMPLETE_ACCEPTED` row names a style attribute.
- **Files modified:** `examples/effect-ui-newsroom/e2e/support/Axe.ts`
- **Verification:** the probe read 10 violations after `scanBoth` before, 0 after; both new cases pass; the newsroom's 79 tests pass in both projects.
- **Committed in:** `2ee3483c2`

**2. [Rule 2 - Missing critical] spec/README.md's CCR row**
- **Found during:** Task 3
- **Issue:** the plan names only `spec/traceability.md`, but the trace rows' earlier extensions each cite and extend CCR-QD-606 in `spec/README.md`; a revision citing a CCR whose row does not mention it would be a dangling reference.
- **Fix:** CCR-QD-606 extended a third time (Rev 1.689), and the traceability revision cites it.
- **Files modified:** `spec/README.md`
- **Committed in:** `89332ac8b`

---

**Total deviations:** 2 auto-fixed (1 bug, 1 missing critical)
**Impact on plan:** both needed for a correct gate and a consistent spec; no scope added.

## Issues Encountered

- `pnpm exec playwright test --project chromium e2e/…` treats the path as a second project name; `--project=chromium` is the form that works.
- `node scripts/e2e.mjs` still needs `pnpm exec` to find `playwright` (carry note for plan 27/37, unchanged here).

## Verification

- `pnpm build && pnpm --filter @qadi/example-effect-ui build:e2e && pnpm --filter @qadi/example-effect-ui build:dev`: exit 0 (rebuilt because plan 21's stylesheet change was newer than the builds).
- `playwright test --project=chromium e2e/cli-devtools.spec.ts`: 8 passed (44 s); no `qadi` process left after.
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0.
- `cd examples/effect-ui-newsroom && pnpm exec node scripts/e2e.mjs`: 79 passed (46 chromium, 33 development), 129 s wall time, load averages 3.10 / 15.80 / 37.12 at the end (60-70 earlier in the plan).
- `node scripts/check-house-style.mjs`: clean. `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`: pass. `pnpm typecheck`, `pnpm test:tstyche` (whole repo): exit 0. The newsroom's own `pnpm typecheck` and `oxlint` on the three files: clean.
- Acceptance: no `3211`/`3212` in `cli-devtools.spec.ts`; removed `expect(` lines against `128-22-base.sha`: 0; the production sentence is `sandboxText.tab.production` from `@qadi/devtools`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- For a later plan that scans another page served under a strict CSP with the newsroom's `Axe.ts`: the scan is now policy-clean. The plain page's `Axe.ts` has no `elementsMatching` and so no such parse.
- Plan 27/37: `examples/effect-ui-newsroom/scripts/e2e.mjs` still needs `pnpm exec` (existing carry note).

## Self-Check: PASSED

- FOUND: examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts, support/Journey.ts, support/Axe.ts, spec/traceability.md, spec/README.md, 128-22-base.sha
- FOUND: 2ee3483c2, 20f1c0df2, 89332ac8b (ancestors of HEAD)

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
