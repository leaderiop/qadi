---
phase: QD-122-dock-island
plan: 30
subsystem: spec-records
tags: [spec, behaviours, invariants, traceability, devtools-spec, ui-spec, gate-11, gate-12, gate-13, gate-14, dvisl-02, dvisl-03, dvisl-04, dvisl-05, dvisl-06, dvisl-07, dvisl-08, dvisl-09]
status: complete

requires:
  - phase: QD-122-dock-island
    provides: "the island and its tests (plans 03-29), the old dock deleted (plan 34), the owner decisions recorded in the SUMMARYs of plans 04, 05, 06, 13, 17, 18, 21, 23, 27, 28"
provides:
  - "spec/behaviors/36-devtools-island.md: BEH-QD-933 to BEH-QD-958 (26 behaviours), each with its decision, requirement block, prose and the tests that pin it"
  - "INV-QD-476 to INV-QD-480 in spec/invariants.md, each stating honestly what enforces it"
  - "amendments to behaviour docs 25, 27, 28, 29 and 35, ADR-QD-243, traceability (section 1, 2 and 4), the spec README (CCR-QD-546, CCR-QD-547) and index.yaml"
  - "devtools-spec corrections (00, 01, 02) and 122-UI-SPEC.md reconciled with what was built"
affects: [QD-122 plan 31 (changeset and surface compare), plan 35 (AGENTS.md section 13b and the new house-style records)]

key-files:
  created:
    - spec/behaviors/36-devtools-island.md
    - .planning/phases/QD-122-dock-island/122-30-base.sha
  modified:
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/behaviors/index.yaml
    - spec/behaviors/25-inspection.md
    - spec/behaviors/27-devtools-timeline.md
    - spec/behaviors/28-devtools-screens.md
    - spec/behaviors/29-devtools-simulator.md
    - spec/behaviors/35-effect-ui.md
    - spec/decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md
    - spec/devtools-spec/00-overview.md
    - spec/devtools-spec/01-shell.md
    - spec/devtools-spec/02-screens.md
    - .planning/phases/QD-122-dock-island/122-UI-SPEC.md
    - spec/process/definitions-of-done.md
    - spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md
    - spec/roadmap.md
    - README.md
    - scripts/check-dod-table.mjs
    - scripts/check-house-style.mjs
    - .github/workflows/check.yml

key-decisions:
  - "BEH-QD-954 records the owner choice unlocatable-effect-ui: an Effect UI gate has no marker, is listed as 'not locatable: headless, it has no node of its own', and DVISL-07's on-page outline of an Effect UI Can is a recorded known gap"
  - "BEH-QD-952 records the amended D-28: a settled seed's evaluationId links; Pending, Rechecking and Failed carry undefined; the 'seeded from the server' reason is dropped"
  - "BEH-QD-210's inline-styling requirement is superseded (shadow root and one adopted stylesheet); no house-style rule enforces INV-QD-477, so its enforcement text names the tests and the Chromium CSP spec and says no scan exists"
  - "The shell is position: fixed at the maximum z-index and only the lens overlay is a popover (plan 28); recorded in the UI-SPEC correction, ADR-QD-242 already Rev 1.5"

requirements-completed: []

commits: 3
plan_head_before: 43e43ed9f443158edd61935047f66ca3ed4a0eea
plan_head_after: 2abf4695baf3c114aaa8a0091e074288252811b9

actuals:
  tokens: 169000
  tasks: 2
  commits: 3

duration: about 2h
completed: 2026-12-06
---

# Phase 122 Plan 30: The island's spec records Summary

The island now has normative records: one new behaviour document (26 behaviours, five invariants), the five older behaviour docs and ADR-QD-243 amended where the island moved or changed them, traceability and README rows, the devtools-spec corrected with the old text kept as blockquotes, and the phase's UI-SPEC reconciled with what was built.

## Task 1 (tracer): the behaviour records (commit 37b284805)

`spec/behaviors/36-devtools-island.md` holds BEH-QD-933 to BEH-QD-958, one per ledger role:

| BEH | Subject | Main tests |
|-----|---------|------------|
| 933 | `mountDevtools`: one open shadow root per element, a handle | `Mount.test.ts`, `host-kinds/HostKinds.test.tsx`, `surface.test.ts` |
| 934 | one adopted stylesheet, the `<style>` fallback, no style string | `styles/Stylesheet.test.ts`, `examples/plain-page/e2e/csp-and-modal.spec.ts` |
| 935 | host styles neither leak in nor out | `Stylesheet.test.ts`, `e2e/isolation.spec.ts` |
| 936 | the pill's name | `state/Pill.test.ts` |
| 937 | shell placement, size, collapsed start | `state/Shell.test.ts`, `Shell.property.test.ts`, `dock/Shell.test.ts` |
| 938 | one capture-phase toggle key, by code | `ToggleKey.test.ts`, `Options.test.ts` |
| 939 | preferences read as untrusted input | `Preferences.test.ts` |
| 940 | two themes, each AA | `styles/theme.contrast.test.ts` |
| 941 | the tablist and its keys | `state/Tabs.test.ts` |
| 942, 943 | the virtualized grid, tail and anchor | `state/Grid*.test.ts`, `GridSession.test.ts`, `dock/Log.test.ts` |
| 944 | the polite arrivals line | `state/Announcer.test.ts` |
| 945 | focus across the shadow boundary | `dock/Shell.test.ts`, `dock/Popover.test.ts` |
| 946, 947 | the model's `connection` and `explanation` stores | `packages/devtools/test/model/Connection.test.ts`, `Explanation*.test.ts` |
| 948 | the status strip | `state/StatusStrip.test.ts` |
| 949-951 | the lens: toolbar toggle, overlay, pick popover | `lens/Driver.test.ts`, `Overlay.test.ts`, `ShadowHitTest.test.ts`, `dock/Popover.test.ts` |
| 952 | `decisionId` and the link to the log | `DecisionOutcome.decisionId.test.ts`, `GateLink.test.ts`, `state/GuardsView.test.ts` |
| 953 | the 600 ms flash | `Redecided.property.test.ts`, `lens/Flash.test.ts` |
| 954 | Effect UI gates are not locatable | `packages/effect-ui/test/GateRegistration.test.ts`, `e2e/devtools.spec.ts` |
| 955, 956 | `QadiDevtools` and `devtoolsMount` are thin | `react/QadiDevtools.test.tsx`, `effect-ui/DevtoolsMount.test.ts`, `Mount.canary.test.ts` |
| 957 | `not a port` in a labelled Services region | `PortCards.test.ts`, `ported/ServicesPanel.test.ts` |
| 958 | one alert, a card that is not live | `state/StopCard.test.ts`, `dock/StopCard.test.ts`, `dock/StoppedBox.test.ts` |

BEH-QD-955 and BEH-QD-956 (the known item) are defined with the exact headings the earlier cross-links name. Every BEH and INV id cited in `spec/` and the tracked sources resolves to a definition, except BEH-QD-262, which was already undefined before this plan and is untouched.

Invariants: INV-QD-476 (open roots, ARIA references inside one root), INV-QD-477 (no style attribute string), INV-QD-478 (closed imports, a renderer decides nothing), INV-QD-479 (no authorization decision in a mount or wrapper), INV-QD-480 (a gate's decision id is an identity for a link). INV-QD-477 and the "decides nothing" half of INV-QD-478 are enforced by tests and review only, and the records say so; no scan was added.

Owner decisions recorded as built: D-28 as amended, `unlocatable-effect-ui`, plan 21's keys and copy, plan 23's five lens behaviours, plan 28's pill name and shell host, plan 27's three host notes (quiet `/__decide`, derive `questions` from the gates as a known gap, a subject switch needs a reload), plan 34's port of the seven VerdictTreatment cases.

Amendments:

- BEH-QD-700 and BEH-QD-926 now count fifteen stores and nineteen bound rows (they said thirteen and seventeen).
- BEH-QD-210's inline styling requirement is superseded; the old text stays as a blockquote.
- BEH-QD-738 is amended for the toolbar lens; BEH-QD-196 and BEH-QD-921 carry pointers; ADR-QD-243's marker bullet records `unlocatable-effect-ui` (Rev 1.2).
- The DevtoolsDock names outside blockquotes in 27, 28, 29 and the invariants were rewritten (27 had none left after the BEH-QD-210 rewrite; 28 had about 20).
- Traceability: a section 1 range row and 26 BEH rows, five section 2 INV rows, 46 section 4 test rows. README: the document-36 row, CCR-QD-546 (new) and CCR-QD-547 (extended).

## Task 2: devtools-spec claims and the UI-SPEC (commit 397da6b4c)

devtools-spec corrections (CCR-QD-546), each old sentence kept as a `>` blockquote:

1. `01-shell.md` form factor: "`DevtoolsDock` ... inline objects" became the island in an open shadow root with one adopted stylesheet.
2. `01-shell.md` tabs: "Log, Inspector, Policies, Roles, Simulate, Services, React; Log and Inspector are built" became the seven tabs in order, all built, the React tab being Guards.
3. `01-shell.md` lens note: the toolbar lens, and the Effect UI "not locatable" case.
4. `02-screens.md` screen 7: the Guards tab, the link, the flash.
5. `00-overview.md` row 7: names the Guards tab and BEH-QD-952.

Gate 12 (`check-devtools-claims.mjs`) is unchanged at eight claims: the island resolved no claims-of-absence row and added none.

`122-UI-SPEC.md` corrections, with their source:

| Section | Source |
|---------|--------|
| shell host: `position: fixed`, only the overlay is a popover (supersedes D-16) | plan 28 |
| the pill's accessible name and its one text node | plan 28 |
| Reconnecting `{cause}`, ForeignLog singular, Silent title, record counts, `browser`/`server` names | plan 04 |
| the 120 ms fade is a keyframe animation on `.qd-dock` | plan 17 |
| end-ellipsis on the evaluation id; `continued` pair cue; the jump control as a grid overlay | plan 18 |
| Space and `p` keys, the `p` hint copy, the counts line, the stop card on four tabs | plan 21 |
| the legend's four line styles and chip words | plan 13 |
| the five lens behaviours | plan 23 |
| the Guards reasons, linkable settled seeds, Effect UI gates not locatable | plans 05, 06 |

Plan 09 reported no contrast value that differs, so the contrast table is unchanged. The UI-SPEC ends with a reconciliation table naming each change. CONTEXT's D-16 wording was not edited (it is history; the UI-SPEC note states the supersession).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The definitions-of-done table was missing step 17** - Found during the gate run. Plan 28 (`6d0334bd1`) added `pnpm --filter @qadi/example-plain-page check` to the root `example` script without a row, so `check-dod-table.mjs` failed with 30 drifts before this plan began. Fix: inserted row 17, renumbered later rows by one, moved the stale step and gate numbers named in `spec/process/definitions-of-done.md`, ADR-QD-059, `spec/roadmap.md`, a comment in `.github/workflows/check.yml` and one in `scripts/check-house-style.mjs`, the README's "thirty-two gates", and added "thirty-two" to the checker's word list. Commit 2abf4695b.

**2. [Rule 1 - Bug] BEH-QD-700 and BEH-QD-926 counts** - stale (thirteen/seventeen); corrected to fifteen/nineteen as the plan listed.

**3. [Rule 1 - Bug] BEH-QD-210** - its "styling MUST be inline" requirement was false once the island adopted a stylesheet; superseded, old text kept.

**4. [Rule 1 - Bug] Defects in my own first draft of file 36** - a stale "sibling rule" citation in BEH-QD-933, "four" lens behaviours in BEH-QD-949 (five), a wrong anchor for BEH-QD-611, a flash rule that said "last defined id changed" (the fold also keeps the earlier id through a re-check), and test titles quoted from memory; each checked against the source or test and corrected.

## Not done, by owner scope

- **Plan 13's redundant `.qd-pill, .qd-dock { transition: opacity 120ms linear; }` rule and its reduced-motion pins** are untouched and still pinned; deleting them changes a value pin and waits for the owner (plan 17's question, repeated in the UI-SPEC).
- **Unchecked Chromium handoffs are not claimed as verified.** The flash animation, its reduced-motion and forced-colours replacements, the lens popover and top layer, the screen-reader pass, the host-modal inert behaviour and the e2e specs under `examples/*/e2e` were written by their plans and are not part of `pnpm check`; the behaviour records say "unchecked in a browser" where that is the case.
- **Letter-spacing and text-transform gap** (plan 28): recorded as a known gap in BEH-QD-935 (the island restates font, colour, line height, box sizing and colour scheme, not `letter-spacing`, `text-transform` or `word-spacing`, so a page rule on an ancestor of the host can still reach the dock's text); no behaviour was changed.
- **AGENTS.md** is plan 35's and is untouched.

## Verification

All twelve commands exit 0 on the working tree after the last commit:

| Gate | Command | Result |
|------|---------|--------|
| 1 | `pnpm typecheck` | 0 |
| 2 | `pnpm exec vitest run --maxWorkers=6` | 0, 439 files, 10396 tests |
| 3 | `pnpm test:tstyche` | 0 |
| 4 | `node scripts/check-house-style.mjs` | 0, 870 files clean |
| 5 | `pnpm spec:api` | 0, 1157 exports documented |
| 6 | `pnpm spec:package` | 0, 11 packages |
| 7 | `pnpm test:bdd` | 0, 1308 passed, 6 skipped |
| 8 | `node scripts/spec-revise.mjs --check` | 0 |
| 9 | `bash spec/scripts/verify-traceability.sh --strict` | 0, 21 pass |
| 10 | `pnpm spec:examples` | 0, 129 blocks compile |
| 11 | `node scripts/check-devtools-claims.mjs` | 0, 8 claims |
| 12 | `node scripts/check-dod-table.mjs` | 0, 32 steps |

`pnpm-lock.yaml` is unchanged against the base sha. No new stubs; `.planning/WINDOWS.md` is untouched.

## Commits

- `37b284805` docs(122-30): specify the devtools island, its five invariants and the amended behaviours (Task 1)
- `397da6b4c` docs(122-30): the devtools-spec and the UI-SPEC say what the island is (Task 2)
- `2abf4695b` fix(122-30): the definitions-of-done table lists the plain-page example check as step 17 (Deviation 1)

## Self-Check: PASSED

- `spec/behaviors/36-devtools-island.md` and `122-30-base.sha` exist; all 26 BEH headings and the five INV headings resolve and every cross-link anchor into them resolves.
- Commits 37b284805, 397da6b4c and 2abf4695b are ancestors of HEAD.
