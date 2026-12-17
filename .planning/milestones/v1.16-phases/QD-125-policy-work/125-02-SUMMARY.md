---
phase: QD-125-policy-work
plan: 02
subsystem: spec
tags: [spec, behaviours, invariants, adr-amendments, surface-diff, traceability]

requires:
  - phase: QD-125-policy-work
    provides: ADR-QD-247, the id ledger, the base sha and the surface snapshot (plan 01)
provides:
  - spec/behaviors/39-devtools-policy-work.md with BEH-QD-994 to BEH-QD-1017 as decided, each with its signature in a ts fence
  - INV-QD-490 to INV-QD-496, each naming the test or rule that will hold it
  - Dated 2026-12-08 amendments naming ADR-QD-247 in ADR-QD-246, 245, 242 and 241
  - 125-surface-expected.txt (64 lines) and 125-surface-expected-stopped.txt (52 lines), and ADR-QD-247's Surface section
affects: [125-03 to 125-34]

actuals:
  tokens: 40000
  tasks: 3
  commits: 3

plan_head_before: 6a584c38177d0e0b99a34eea4bf0ad9bb566a1c6
plan_head_after: 106f709dd5d0347987175555fa185c2bbeca0af2

tech-stack:
  added: []
  patterns: [behaviours written as decided with ts-fence signatures before any code, surface lines pre-stated for both paths of a deferral unit]

key-files:
  created:
    - spec/behaviors/39-devtools-policy-work.md
    - .planning/phases/QD-125-policy-work/125-surface-expected.txt
    - .planning/phases/QD-125-policy-work/125-surface-expected-stopped.txt
  modified:
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
    - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
    - spec/behaviors/38-devtools-explaining.md
    - spec/behaviors/index.yaml
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "ExportedTest.Exported.left is { noExpectation, unresolved }: an asserted pin whose policy is unresolved is left out and counted apart from a pin with no expectation"
  - "PolicyDiffState gains Unavailable and Failed beside Planned, Running, Finished and Cancelled, so every state the UI-SPEC words has a member"
  - "ReplaySeed is Calibrated { input } | Unreplayable { reason }: replaySeed includes the calibration run, so it is an Effect"
  - "PinSession gains an update command (Update pin writes the Simulator's edited question back), beyond D-06's list"

patterns-established:
  - "Spec ids rendered from one ids.json by a scratch expander, so every link anchor equals its heading slug by construction"

requirements-completed: []

coverage:
  - id: D1
    description: "Four ADR amendments naming ADR-QD-247, and the behaviour document with 24 sections, 7 invariants and their traceability rows"
    requirement: "DVPOL-01"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0) && pnpm spec:examples (161 blocks compile)"
        status: pass
    human_judgment: true
    rationale: "Whether each section states its decision faithfully is a reading, not an assertion a script makes"
  - id: D2
    description: "The pre-stated surface diff for both paths of the replay unit, equal in the ADR and in the two files"
    requirement: "DVPOL-04"
    verification:
      - kind: other
        ref: "the plan's Task 3 verify: 64 and 52 ADDED lines, the stopped file equals the expected file minus the 12 replay lines, no packages or examples path changed"
        status: pass
    human_judgment: false
  - id: D3
    description: "Four-digit behaviour ids are read correctly by every script and the index"
    verification:
      - kind: other
        ref: "git grep -nE 'BEH-QD-\\[0-9\\]\\{3\\}' -- scripts spec/scripts prints nothing; node scripts/next-id.mjs BEH prints 1018"
        status: pass
    human_judgment: false

duration: 35min active (the run paused for a usage limit between the first commit and the rest)
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 02: Spec first, part two Summary

**The policy-work behaviours (BEH-QD-994 to BEH-QD-1017, as decided), seven invariants, four dated ADR amendments and the 64-line (52 if replay stops) pre-stated surface diff exist before any code changes.**

## Performance

- **Duration:** about 35 min of work; the run paused for a usage limit after Task 1 and finished on 2026-12-09
- **Started:** 2026-12-08T15:28:02Z
- **Completed:** 2026-12-09
- **Tasks:** 3
- **Files:** 3 created, 10 modified (13 changed paths, spec and planning only)

## Accomplishments

- `spec/behaviors/39-devtools-policy-work.md` (Rev 1.1) holds 24 sections in D-39's order, each with ADR-QD-247, its DVPOL requirement, its invariant links and its signature in a `ts` fence (no `typescript` or `tsx` fence), with the replay sections (BEH-QD-1010 to BEH-QD-1014) marked as the unit the spike may stop.
- INV-QD-490 to INV-QD-496 are in `spec/invariants.md`, each naming the test or rule that will hold it, and each is traced with its source and no test path.
- ADR-QD-246 (the remedies grant also gates the diff's strengthenings), 245 (`testExport`, the sixteenth option), 242 (the second storage key, `sessionStorage` under the on-demand mount) and 241 (the pin, diff, replay and coverage stores, `storedPins` and `coverageNodes`, with their bounds) each carry a dated note naming ADR-QD-247.
- `125-surface-expected.txt` (64 lines) and `125-surface-expected-stopped.txt` (52, the same minus the 12 replay-unit lines) match ADR-QD-247's Surface section, which also lists the shape changes the comparison cannot see.

## Task Commits

1. **Task 1 (tracer): BEH-QD-994 end to end, the four ADR amendments, file 38's next link, CCR-QD-564 row** - `4fff0223b` (docs). The tracer's verify (`spec-revise --check`, `verify-traceability --strict`, `pnpm spec:examples`) was re-run after the commit and passed, so Tasks 2 and 3 expanded.
2. **Task 2: BEH-QD-995 to BEH-QD-1017 and INV-QD-490 to INV-QD-496** - `1622a91b2` (docs)
3. **Task 3: the pre-stated surface diff for both paths** - `106f709dd` (docs)

**Plan metadata:** the commit that adds this SUMMARY, STATE.md and ROADMAP.md (docs: complete plan)

## Four-digit id check (Task 2)

`git grep -nE "BEH-QD-\[0-9\]\{3\}|BEH-QD-\\\\d\{3\}" -- scripts spec/scripts` printed nothing. `scripts/next-id.mjs` reads `^## BEH-QD-(\d+)\b` and prints 1018 next. `spec/scripts/verify-traceability.sh` reads no BEH id. The behaviour index lists file 39, and file 38's next link names it.

## Decisions Made

- `ExportedTest.Exported.left` counts two causes (no expectation, unresolved policy); `exportTestText` must word the unresolved count (the UI-SPEC words only the no-expectation sentence).
- `PolicyDiffState` carries `Unavailable` and `Failed`; `ReplaySeed` is `Calibrated | Unreplayable` because the source includes its calibration run; `PinSession` has an `update` command. All four are written in ts fences as decided and rewritten as built by plan 32.
- Signatures in ts fences are statements of intent; later plans that rename or add a public name edit both surface files and ADR-QD-247's Surface section in the same commit.

## Deviations from Plan

None - plan executed exactly as written. No owner-approved expectation change was exercised (no test or code changed).

## Issues Encountered

- `verify-traceability.sh` and `pnpm spec:examples` ran slowly on the busy host (over 120 s once); they passed.
- `.planning/config.json` carries the owner's uncommitted change and was never staged.

## User Setup Required

None - no external service configuration required.

## Notes for later plans

- Plans 125-03 onward: BEH rows in `spec/traceability.md` read "not yet written (the tests plan adds the paths)"; the records plan (32) rewrites each BEH as built, adds test paths, and bumps file 39, `spec/invariants.md` and `spec/traceability.md` with `spec-revise.mjs` citing CCR-QD-564.
- CCR ids: CCR-QD-561 (ccr-adrs), 562 (ccr-surface) and 564 (ccr-behaviors) now have README rows. CCR-QD-563 (ccr-claims) is still reserved with no row: the first plan citing it under `spec/` or AGENTS.md adds its row in the same commit.
- The pre-stated surface lines are the plan-34 comparison target. A plan that adds or renames a public name edits `125-surface-expected.txt`, `125-surface-expected-stopped.txt` and ADR-QD-247's Surface section together.
- ADR-QD-247's Surface table now lists `DockModelOptions` (gains `pinStorage`) and `DockText` (five new groups) as shape changes.
- BEH-QD-700's and BEH-QD-926's store lists grow when the stores are built (stated in the ADR-QD-241 note).
- STATE.md: keep the single `Current Plan` and `Total Plans in Phase: 34` lines and one progress bar after `state.advance-plan`.
- Requirements DVPOL-01 to DVPOL-05 are not marked complete (the orchestrator marks them at phase close).

## Next Phase Readiness

Ready for 125-03. Every behaviour has a section and a row before its code.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
