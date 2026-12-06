---
phase: QD-122-dock-island
plan: 01
subsystem: spec
tags: [adr, spike-criteria, pre-registration, devtools-ui, gate-instance, decision-id]

requires:
  - phase: QD-121-model
    provides: the public dock model (makeDockModel, ADR-QD-241) and the gate registry contract in core (ADR-QD-239, ADR-QD-240)
provides:
  - ADR-QD-242, the dock island, with its pre-registered criteria C1 to C5 and the decision rule
  - spike/criteria.json, committed before any spike file (commit 83e36c231)
  - ADR-QD-243, GateInstance.decisionId and the effect-ui marker
  - eight amended ADRs, each with a dated note naming its amender
  - DVISL-08 and roadmap success criterion 5 naming @qadi/devtools-ui/react
  - the 38-row id ledger and the computed pre-stated surface list
affects: [QD-122 plans 02 to 35, spike harness (plan 16), decision-id plans (05, 06), surface compare (plan 31)]

actuals:
  tokens: 52000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["criteria committed as data before the code they judge; a measure with no value is a miss"]

key-files:
  created:
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md
    - .planning/phases/QD-122-dock-island/spike/criteria.json
    - .planning/phases/QD-122-dock-island/122-01-base.sha
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/047-a-headless-devtools-model.md
    - spec/decisions/053-a-gate-can-be-found.md
    - spec/decisions/099-entry-points-are-a-closed-list.md
    - spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md
    - spec/decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md
    - spec/decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md
    - spec/decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - spec/traceability.md
    - spec/README.md
    - .planning/REQUIREMENTS.md
    - .planning/ROADMAP.md

key-decisions:
  - "Thirty-eight spec ids reserved once with scripts/next-id.mjs before any text named them: ADR-QD-242 to 244, BEH-QD-933 to 958, INV-QD-476 to 480, CCR-QD-544 to 547; ADR-QD-244 (adr-kit) is written only on the Effect UI verdict and is a recorded gap on the React verdict"
  - "criteria.json judges exactly 20 measures (C1 10, C2 1, C3 2, C4 4, C5 3) and separates the two recorded-only quantities as records entries carrying recorded_not_judged: true"
  - "The island reads 26 @qadi/devtools names that are not public today; plan 31's surface compare must equal that list plus the 10 names the phase adds"

requirements-completed: [DVISL-01, DVISL-08]

duration: 54 min
completed: 2026-12-05
plan_head_before: 1c7f04d1e00b588c011df618c7138e5c2fba1085
plan_head_after: 1cacbe559b4f0da9dd042dd7650c376ee028639e
commits: 3
status: complete
---

# Phase QD-122 Plan 01: Spec first, the island ADR with pre-registered criteria Summary

**ADR-QD-242 records the dock island (an `IslandRenderer` seam, the new package `@qadi/devtools-ui`, five pre-registered spike criteria and the rule Effect UI iff C1 to C5 pass), with `spike/criteria.json` committed first; ADR-QD-243 adds `GateInstance.decisionId`.**

## Performance

- **Duration:** 54 min
- **Tasks:** 3 of 3 (task 1 a tracer, verified end to end before expansion)
- **Files:** 17 created or modified, none under `packages/`

## Accomplishments

- All 38 ids reserved and ledgered below before any text named one.
- ADR-QD-242 states C1 to C5 with every number, rate, step count, tag set and tool version, the inclusive-bound and missing-is-a-miss rules, C5's validity condition (the two builds must be proven different through `devOn.js`), the decision rule, the package home, the shadow-root rules and the pre-stated surface list.
- `criteria.json` and the ADR were committed together in `83e36c231`. `git log` proves the order: that commit is the first to touch `criteria.json`, and no commit touches `packages/devtools-ui/` at all yet.
- ADR-QD-243 records `GateInstance.decisionId: string | undefined`, read from the one `outcomeOf` read, plus the `display: contents` marker for a registered effect-ui gate, and amends ADR-QD-239 and ADR-QD-240.
- Six ADRs (047, 053, 099, 173, 193, 241) carry a dated note naming ADR-QD-242; two (239, 240) name ADR-QD-243. Status line, Change History, Revision and `index.yaml` follow.
- DVISL-08 and success criterion 5 name `@qadi/devtools-ui/react` and `@qadi/devtools-ui/effect-ui`, in a commit that names ADR-QD-242.

## Id ledger (38 rows)

| Role | Kind | Id |
| ---- | ---- | -- |
| adr-island | ADR | ADR-QD-242 |
| adr-decision-id | ADR | ADR-QD-243 |
| adr-kit | ADR | ADR-QD-244 (written only on the Effect UI verdict; on the React verdict a recorded gap). **Amended by plan 24 (verdict: react): ADR-QD-244 is an unused number and stays a gap; no kit ADR is written.** |
| beh-island-mount | BEH | BEH-QD-933 |
| beh-island-styles | BEH | BEH-QD-934 |
| beh-island-isolation | BEH | BEH-QD-935 |
| beh-shell-pill | BEH | BEH-QD-936 |
| beh-shell-resize-placement | BEH | BEH-QD-937 |
| beh-toggle-key | BEH | BEH-QD-938 |
| beh-preferences | BEH | BEH-QD-939 |
| beh-theme | BEH | BEH-QD-940 |
| beh-tablist | BEH | BEH-QD-941 |
| beh-log-grid | BEH | BEH-QD-942 |
| beh-grid-follow | BEH | BEH-QD-943 |
| beh-live-region | BEH | BEH-QD-944 |
| beh-focus-boundary | BEH | BEH-QD-945 |
| beh-connection | BEH | BEH-QD-946 |
| beh-explanation | BEH | BEH-QD-947 |
| beh-status-strip | BEH | BEH-QD-948 |
| beh-lens-toolbar | BEH | BEH-QD-949 |
| beh-lens-overlay | BEH | BEH-QD-950 |
| beh-lens-popover | BEH | BEH-QD-951 |
| beh-gate-decision-id | BEH | BEH-QD-952 |
| beh-gate-flash | BEH | BEH-QD-953 |
| beh-effect-ui-marker | BEH | BEH-QD-954 |
| beh-react-wrapper | BEH | BEH-QD-955 |
| beh-effect-ui-wrapper | BEH | BEH-QD-956 |
| beh-not-a-port | BEH | BEH-QD-957 |
| beh-stop-alert | BEH | BEH-QD-958 |
| inv-open-root | INV | INV-QD-476 |
| inv-no-inline-style | INV | INV-QD-477 |
| inv-island-imports | INV | INV-QD-478 |
| inv-mount-decides-nothing | INV | INV-QD-479 |
| inv-decision-id-is-identity | INV | INV-QD-480 |
| ccr-adrs | CCR | CCR-QD-544 (row written; plans 12, 16, 24, 28 extend it) |
| ccr-surface | CCR | CCR-QD-545 (no row yet; the plan that cites it writes the row) |
| ccr-claims | CCR | CCR-QD-546 (no row yet) |
| ccr-behaviors | CCR | CCR-QD-547 (no row yet) |

ADR-QD-242 and 243 cite BEH-QD-952 to 954 and INV-QD-480 before those documents exist. No gate checks a BEH or INV citation for existence (only CCR ids are checked, against the register), and the plans that write them are named in the ledger.

## Pre-stated surface list (computed from source before any edit)

Twenty-six names that a file under `packages/devtools/src/react/` (the six kept hooks excluded) imports from `../model/*` and `packages/devtools/src/index.ts` does not export:

- `Catalogue`: `policyLabel`
- `Gates`: `displayOfGateState`, `isLocatable`, `locatableIds`
- `HeldChoice`: `heldIndex`, `heldValue`
- `HydrationView`: `HydrationDropsView`, `unwiredHydration`
- `Inspect`: `readOutcome`
- `PortCards`: `CallsView`, `CardTone`, `PortCardRow`
- `Replay`: `erasedInputOf`
- `RoleTree`: `grantPath`, `roleSummary`
- `StopLedger`: `StopLedger`, `announcesStop`, `noStops`, `recordStop`, `stoppedKey`
- `Verdict`: `DisplayState`, `FAILURE_IS_NOT_A_DENIAL`, `displayOfNodeStatus`, `displayOfVerdict`, `withheldSentence`
- `WhatIf`: `isChanged`

Added by this phase: `ConnectionView`, `DockExplanation`, `ExplanationText`, `explanationText`, `explanationFix`, `GateDecisionLink`, `gateDecisionLink`, `redecidedGates`, `makeExternalStore`, `ExternalStore`. Removed from `@qadi/devtools/react`: `DevtoolsDock`, `DevtoolsDockProps`. New package: `mountDevtools`, `MountDevtoolsOptions`, `DevtoolsHandle`, `ShellOptions`, `ToggleKey`, `ThemeChoice`, `DockPlacement`; `QadiDevtools`, `QadiDevtoolsProps`; `devtoolsMount`.

The scan was a TypeScript-AST read (a scratch script, not committed) of 84 distinct imported names, 26 of them not public. It saw no namespace import or `import()` type of `../model/*`.

## Task Commits

1. **Task 1 (tracer): ids, the island ADR, criteria.json** - `83e36c231`
2. **Task 2: decision-id ADR and eight amendments** - `bda9582a7`
3. **Task 3: DVISL-08 and success criterion 5** - `1cacbe559`

The metadata commit for this SUMMARY, STATE.md, ROADMAP.md and `122-01-base.sha` follows.

**Tracer gate:** after task 1, `spec-revise --check` and `verify-traceability --strict` were re-run on the committed tree (PASS 21, FAIL 0), the criteria check passed on 20 measures, and the git-order check exited 0. Expansion proceeded.

## Verification

- `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0, SKIP 0), `node scripts/check-doc-examples.mjs` (126 blocks compile) and `node scripts/check-house-style.mjs` (790 files clean) all exit 0.
- `git diff 1c7f04d1e..HEAD -- packages pnpm-lock.yaml package.json` is empty: no package installed, no `packages/` file changed (T-122-SC).
- The git-order command from Task 1's acceptance criteria exits 0 and `git ls-files packages/devtools-ui` prints nothing.

## Deviations from Plan

**Total deviations:** 0 auto-fixed, 2 plan-wording discrepancies recorded.

1. **The plan says 19 judged measures; the plan's own verify requires 20.** D-02 as written gives C1 10 (five per rate, two rates), C2 1, C3 2, C4 4 (two per mount route) and C5 3, which is 20. `criteria.json` has 20 and the Task 1 verify passes on it. Nothing was added or dropped: the prose count was off by one. Files: `criteria.json`.
2. **Acceptance "`grep -c QD-NEXT spec/README.md` prints 0" cannot hold as worded.** Two pre-existing Change History rows (CCR-QD-403 at line 342 and CCR-QD-192 at line 498) quote the placeholder, which AGENTS.md section 11 exempts. This plan adds none: `git diff -U0 spec/README.md | grep -c QD-NEXT` prints 0, and `traceability.md` and `index.yaml` print 0.

The commit trailer is the one the dispatch's standing constraints name (`Claude Opus 5.5`), which differs from the model name in the session's attribution reminder; the owner's rule won.

## Flagged assumptions (carried from the plan)

- ADR-QD-241 is amended as well as the five ADRs the phase decision names, because the model's store list (13 to 15) is that ADR's subject. Its note says BEH-QD-700's list grows with it.
- `makeExternalStore` and `ExternalStore` join the pre-stated public list so the island's sessions reuse the model's store and its listener isolation (ADR-QD-177). Decided autonomously.
- `adr-kit` (ADR-QD-244) is reserved and unwritten. Plan 24 amendment: the verdict is `react`, so it stays an unused number, a recorded gap.
- DVISL-08 has no probe category in the coverage report; it is carried by the requirement rewrite here and the wrapper tests in plan 25.

## Known Stubs

Two intentional section placeholders in ADR-QD-242, both resolved by plan 16: `## Measured` and `## Renderer import set`, each reading "Filled by plan 16." They hold no behaviour and block nothing in this plan.

## Threat Flags

None. No endpoint, auth path, file access or schema changed; no file under `packages/` changed.

## Self-Check: PASSED

- Files exist: ADR 242, ADR 243, `criteria.json`, `122-01-base.sha`.
- Commits `83e36c231`, `bda9582a7`, `1cacbe559` are ancestors of HEAD (`git merge-base --is-ancestor`).
- `commits: 3` is `git rev-list --count 1c7f04d1e..1cacbe559`.
