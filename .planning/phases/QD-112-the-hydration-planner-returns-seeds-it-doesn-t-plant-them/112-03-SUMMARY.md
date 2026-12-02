---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 03
subsystem: testing
tags: [hydration, characterisation, audit, wx-06]

requires:
  - phase: QD-112 plan 02
    provides: the RED test and its adapter markers
provides:
  - the per-file characterisation audit every later test edit of this phase is held to (nine rules)
  - each rule seen failing once on a reverted scratch edit, and the approved edits seen passing
affects: [QD-112 plans 04 through 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: 30ce7b8b76c935aa9846c7ae9241e957340ec4a4
plan_head_after: 5fbc0067a192bbec4a1926d4ceddcfa95f83e399

actuals:
  tokens: 12000
  tasks: 2
  commits: 2

key-files:
  created:
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-characterisation-audit.mjs
  modified:
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md

key-decisions:
  - "The audit compares bytes and leaves out only wholly empty lines; a region an owner approval admits is collapsed to one marker, so everything around it is compared line for line"
  - "R6's requirement that the head seedsOf call planHydration( applies once seedsOf has changed from the base text, so the audit exits 0 on the unchanged tree as the plan requires"

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 03: The characterisation audit Summary

**`112-characterisation-audit.mjs` holds the six editable hydration test files and the RED test to nine byte-level rules against `phase_base`, admitting only OA-1, OA-2, OA-3 and the D-16/D-17 adapters; every rule was seen failing on a reverted scratch edit.**

## Accomplishments

- The audit exits 0 on the unchanged tree: `unchanged 182 files under packages/react/test, features`, one `unchanged` line for each of the seven editable files, and `ok titles of 7 files, 5 new (R9 titles)` (the five are the RED test's describe and four tests).
- Rules: R1 untouched base files; R2 golden outside imports and adapter, with the OA-3 retitle accepted in either form; R3 support declarations byte-identical, `hydration` still carrying its five keys and the payload-entry match, the recording double allowed to go; R4 conformance dehydrate side, fixtures, `HydrateRow` (minus its `seeds` doc), `HYDRATE`, title lines, the in-report test and the re-check side byte-identical, the throwing-reporter body keeping `["x1"]` and the `threw` call; R5 engine title sequence, every test but the six, the imports and the ADR-QD-214 preamble byte-identical, each of the six keeping its literals; R6 seed-field test outside imports and `seedsOf`; R7 type pins additions only and none negative; R8 RED test equal to `NOEFFECT_AT` outside its adapter; R9 no plan-local id in a new title, in the editable files and in any test file added since the base.
- Each rule failed on a scratch edit of one named file (11 scratches: R1 to R9, two each for R5 and R7), reverted with `git checkout -- <file>`; the failing line of each is in `112-RED-EVIDENCE.md` under `## Plan 03: the characterisation audit`. Three approved edits (the OA-3 retitle, a RED-test adapter edit, deleting the recording double and the two lookup checks) were shown to pass, then reverted.
- `git status --porcelain -- packages features` is empty after every commit; no file under `packages/` changed.

## Task Commits

1. Task 1, the audit script: `fdcb4bad`
2. Task 2, the evidence: `5fbc0067`

## Deviations from Plan

None - plan executed exactly as written, with two readings recorded in the evidence:

- R6: the head `seedsOf` must call `planHydration(` only once it has changed from the base text. On the unchanged tree it is the base's own text, which names no planner, and the plan also requires exit 0 there.
- R3 scratch: `good` takes its evaluation id as a parameter and has no prefix, so the scratch prefixed the id with `x-` inside `good`'s body.

## Notes for later plans

- Empty lines are left out of every comparison (a blank line carries no expected value); every other byte, including trailing whitespace and line endings, is compared.
- R5 admits no change outside the six tests, the imports and the ADR-QD-214 describe's preamble, so a real-atom-set helper that plan 06 needs must live in that preamble, in a test body or in the imports.
- R8 compares the RED test's imports as well as its body outside the adapter markers; plan 04 must keep its edit between the markers.
- The audit takes several seconds per run (one `git cat-file` per test file for R9).

## Known Stubs

None.

## Threat Flags

None. No package was installed and `pnpm-lock.yaml` is unchanged.

## Self-Check: PASSED

- `112-characterisation-audit.mjs`, `112-RED-EVIDENCE.md` and this file exist; both task commits are ancestors of HEAD; each carries one `Co-Authored-By` trailer.
- `NOEFFECT_AT` appears once as a 40-hex constant; the evidence holds 11 `### Scratch R` entries, each quoting a `FAIL` line.
- `git status --porcelain -- packages features` is empty and the audit exits 0 on the clean tree.
