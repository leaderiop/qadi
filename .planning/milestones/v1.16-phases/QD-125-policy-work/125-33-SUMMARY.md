---
phase: QD-125-policy-work
plan: 33
subsystem: docs
tags: [readme, changeset, devtools, devtools-ui, pins, export, diff, coverage, replay]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "the as-built behaviours (125-32), the named-pin and diff-witness fixes (e04f05c89..da2dd32a5)"
provides:
  - "packages/devtools/README.md: a `Policy work` section after `Explaining a decision`, with five compiled fences (pins, export, the diff, coverage, replay)"
  - "packages/devtools-ui/README.md: the Pins tab, the Inspector's Test sub-view, the Policies tab's Diff view with replay and coverage, the pins storage per mount, a compiled testExport mount"
  - "two changesets, each minor and `**Breaking.**`, each ending with an inline `Upgrade:` paragraph and no website link"
affects: [125-34]

requirements-completed: [DVPOL-01, DVPOL-02, DVPOL-03, DVPOL-04, DVPOL-05]

estimate:
  tokens: 70000
  tasks: 3
actuals:
  tokens: 21000
  tasks: 3
  commits: 3

plan_head_before: da2dd32a5c29d7e5f2c6b5c7d9af3728edd3cdef
plan_head_after: 40b4a2c6407d7d18321fbf6c95c7bcef2567cc49

tech-stack:
  added: []
  patterns:
    - "a README fence reuses the compiled example the behaviour spec already carries, so the two cannot drift"

key-files:
  created:
    - .changeset/devtools-policy-work.md
    - .changeset/devtools-ui-policy-work.md
  modified:
    - packages/devtools/README.md
    - packages/devtools-ui/README.md

key-decisions:
  - "Replay is documented as shipped by the owner's override (ADR-QD-247 Owner decision), with its measured reach stated in the README and both changesets: denied HasRelationship/HasActed and every HasNotActed record read Unreplayable and are never answered"
  - "The changesets carry no release number in their lead (the pending 0.13 note exists and the fixed group decides the version), unlike the 0.13 pair"

duration: 25 min
completed: 2026-12-09
---

# Phase 125 Plan 33: READMEs and changesets Summary

Both package READMEs document the phase's policy work with five compiled examples in `@qadi/devtools` and one in `@qadi/devtools-ui`, and each package carries a breaking minor changeset with its migrations inline.

## Accomplishments

- `@qadi/devtools` README, `## Policy work`: pins (`PinSession`, `decodeStoredPins`, `encodeStoredPins`, a stored-envelope example including the newer-version refusal), export (`exportTest`, with a named pin resolved through `declared` as its badge is), the diff (`policyDiff`, its closed limits, the remedies grant gating strengthened questions, the one subject phrase naming every witness), coverage (`neverAsked`) and replay (`impactReplay`, calibration, the measured reach).
- `@qadi/devtools-ui` README: nine tabs with `Pins` eighth, five Inspector sub-views with `Test`, the Policies tab's `Tree | JSON | Diff` segment, replay and coverage, the pins key `qadi:devtools-ui:pins` in `localStorage` under the eager mount and `sessionStorage` under the on-demand mount. The options table already said sixteen and `testExport` (plan 13); a compiled mount with `testExport` was added.
- Two changesets, each `minor`, each opening `**Breaking.**` and ending `Upgrade:`: the shape changes (`TabId` gains `"pins"`, `ExplorerView` gains `"Diff"`, `DockModel` gains `pins`, `policyDiff`, `impactReplay`, `coverage`, `declared`, `ModelBounds` gains six rows, `DockModelOptions` gains `pinStorage`, `DockText` gains five groups; for the island, nine tabs, five sub-views, the segment, `testExport`, the second storage key).

## Task Commits

1. Task 1, the devtools README: `7965590a5`
2. Task 2, the devtools-ui README: `5158b2dcd`
3. Task 3, the two changesets: `40b4a2c64`

## Verification

- `pnpm build && pnpm spec:examples`: 172 blocks compile (171 after Task 1, one added by Task 2).
- `pnpm exec changeset status`: exits 0; each changeset passes the plan's head/Breaking/Upgrade check; neither contains `/docs/`.
- `node scripts/check-house-style.mjs`: 1069 files clean.
- `grep -n "^## Policy work" packages/devtools/README.md`: line 618. `grep -n "qadi:devtools-ui:pins" packages/devtools-ui/README.md`: one line. No "fifteen options" left in the island README.
- `impactReplay` appears in the devtools README because `125-25-STOP.md` no longer exists (renamed `125-25-STOP-overridden.md` by the owner's override); the plan's `grep -c impactReplay == 0 when STOP exists` guard is therefore vacuously satisfied.

## Deviations from Plan

None - plan executed as written. Notes on two plan wordings: the changeset truths name `ModelStoreName` and `ModelAccumulatorName`, which are not exported by name, so the changeset says `ModelBounds` gains the six rows (`pins`, `policyDiff`, `impactReplay`, `coverage`, `storedPins`, `coverageNodes`); and `DockModel` also gained `declared` in the named-pin fix, which the changeset states.

## Owner-approved expectation changes

None in this plan (no test touched).

## Known Stubs

None.

## Threat Flags

None. T-125-87 is held: replay is described as shipped only because the stop file was overridden by the owner, and its measured reach is stated beside the claim.

## Next Phase Readiness

Plan 125-34 (the regression and surface gate): both READMEs and changesets exist; `.changeset` now holds two more files, so a `changeset status` run lists them. The surface compare is still against the full `125-surface-expected.txt` (81 lines).

## Self-Check: PASSED

- FOUND: packages/devtools/README.md, packages/devtools-ui/README.md, .changeset/devtools-policy-work.md, .changeset/devtools-ui-policy-work.md
- FOUND commits: 7965590a5, 5158b2dcd, 40b4a2c64
