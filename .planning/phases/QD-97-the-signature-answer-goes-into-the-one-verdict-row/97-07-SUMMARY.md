---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 07
subsystem: testing
tags: [earlier-phase-checks, ledger, computed-rows, scratch-copies, tree-clone, plant-and-measure]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-check.mjs shared and phase modes, the subject table of 97-01-PLAN.md (plans 01 to 06)"
provides:
  - "97-earlier-checks.mjs: 121 runs of Phases 85 to 96, re-run from scratch copies and a Phase 96 tree clone, judged against a ledger measured at phase_base (92 self-test cases)"
  - "ten computed rows keyed on the seven table subjects, each measured by planting an approximation of the commit in a scratch clone"
  - "Phase 96's own 23 runs as rows, all at exit 0 at phase_base, four of them computed"
affects: [97-08, 97-11, 97-12, 97-14, 97-15, 97-16, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: cdb27eb676d984999697e22537f3e60cd39e308b
plan_head_after: 691e293a80be16a25f56bf5cfe812d84b4ba7305
commits: 1
script_commit: 691e293a

actuals:
  tokens: 39800
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a row this phase moves is the base set plus per-subject changes (change(subject, drops, adds)), so each commit moves its own lines whichever of the others exist", "a mode that refuses to run outside the repository's layout runs in a git clone --shared of the repository at its HEAD, with the earlier-wave branch, the node_modules link and the copied files made in it"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-earlier-checks.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-07-SUMMARY.md
  modified: []

key-decisions:
  - "Phase 96's tree-reading modes run in tree96, a shared clone of HEAD on arch-wave-17 with a local arch-wave-16 branch, because 96-check.mjs refuses a table path that climbs or sits outside the tracked layout at startup; a plain copy under the temporary directory (as for Phases 90 to 95) is refused before any mode runs."
  - "A run is computed only if a planted clone showed a commit moves it; the pin commit, the upgrade-guide commit and every other commit of the phase moved no run, so they are keyed on nothing, and the ledger holds the seven table subjects only."
  - "A computed row is its base set plus what each present subject drops and adds (rowAfter/change), not a list of states, so the self-test reads every one of the 128 subsets of the seven subjects."
  - "The records counts follow the plans' text (five notes on the five decisions, three banners in 06-services, five in the invariants), measured by planting those counts, and are the first thing plan 08's rehearsal checks."

requirements-completed: []
requirements-addressed: [WX-01]

duration: about 75 min since the last recorded start (the start time was not kept across a context reset)
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 07: the earlier-phase checks Summary

**`97-earlier-checks.mjs` re-runs 121 runs of Phases 85 to 96 from scratch copies (Phase 96's modes from a shared tree clone), compares each with a ledger measured at `phase_base`, and makes the ten runs this phase's commits move computed rows keyed on the seven table subjects.**

## Performance

- **Tasks:** 2 (the tracer and the full port share the one commit the plan's table lists)
- **Files:** 1 script created, this summary
- **Commit:** `691e293a chore(97-07): add the earlier-phase checks` (the `commit` judge accepts it: one trailer, one path)

## What was built

- The port of `96-earlier-checks.mjs`: the same copies, the same `--measure` (prints every row, judges nothing), `--self-test` and no-argument run (judges the 121 runs against `resolve(LEDGER, subjects)`, the subjects being those of `phase_base..HEAD`), `--base <rev>`, and a directory found by `QD-NN-` under `.planning/phases` or `.planning/milestones/*-phases`. No earlier file is edited or staged; the only rewrite is the branch pin of Phases 90 and 91, once per script.
- **Rows: 121.** The 98 rows of Phases 85 to 95 as they stood at the end of Phase 96 (measured at `phase_base`: 0 differences), and Phase 96's 23: 13 modes of `96-check.mjs` (`base`, `shape`, `comments`, `rule`, `unchanged`, `records`, `proof`, `rows`, `net-held`, `base-pins-held`, `literals`, `stryker`, `changesets`), 7 `evidence --plan NN` runs (05, 06, 08, 10, 11, 13, 15, each with the tokens its plan's `close` runs) and the three `--self-test`s. All 23 are at exit 0 at `phase_base`.
- **The self-test passes 92 cases** (the generic judge, placeholder and copy cases are the earlier script's; the subject, ledger-shape, move, pinned, rule, changesets and records cases are new), and `oxlint` is clean.
- **The ledger runs green at three states:** `phase_base` (a clone of it, `--base`, 121 runs all matching), a scratch clone with an approximation of every table commit planted (121 matching), and this repository's HEAD (121 matching). Each of the nine stage measurements was also judged offline against the ledger resolved for the subjects it holds, and each matched.

## The computed rows (10) and the commit that moves each

Measured by planting an approximation of each table commit, in landing order, in a scratch clone of the base and measuring all 121 runs after each plant.

| Row | Subject | Change |
| --- | ------- | ------ |
| `96-check.mjs rule` | rule (`chore(97-11)`) | exit 0 to 1: 21 `RULES` entries not 19 plus one, and `AGENTS.md` adds 2 lines, not Phase 96's one |
| `96-check.mjs unchanged` | rule; move | rule: `AGENTS.md adds 2 lines against phase_base, not 1`; move: `spec/overview.md differs from phase_base` |
| `90-pinned-check.mjs`, `--all-applied` | move (`refactor(97-12)!`) | +7 `differs from its base text at line <n>`: `DecisionHistory.test.ts`, `DecisionHistory.tst.ts`, `LeafNeeds.tst.ts`, `PortRemote.test.ts`, `SignatureHistory.test.ts`, `SignatureHistory.tst.ts`, `fixtureJudgement.ts` |
| `91-pinned-check.mjs`, `--all-applied` | move | the same 7 and `LeafNeeds.test.ts`, `PortFacts.characterisation.test.ts`: +9 |
| `96-check.mjs changesets` | changesets (`chore(97-14)`) | exit 0 to 1, 4 lines: 3 changesets added, the two new files named, the edited pending one named |
| `93-check.mjs records` | decision; behaviours | README and traceability revision lists gain `1.423` / `1.342` (decision); the invariants' gain `1.242` and its five banner lines name it (behaviours); stays 8 lines |
| `94-check.mjs records` | decision, amendments, behaviours | +2 (two revision lines swapped, ADR-QD-210 defined twice), +5 dated notes, +15 (three services banners, five invariants banners, BEH-QD-821 to 825, INV-QD-439 and 440, revision lines swapped); 50 to 72 lines |
| `96-check.mjs records` | decision, amendments, behaviours | exit 0 to 1: +8, +5, +17 lines (30 in all) |

**Measured to move nothing (fixed rows):** the pin commit (`LeafRowAgreement.test.ts` is a new file no earlier check holds), the upgrade-guide commit, and the edits to `packages/core/test/surface.test.ts` (Phase 91 already reports it as added by another commit), `LeafNeeds.ts` and `ScopedLeaf.ts` (Phase 90's base set already holds both), `SignatureHistory.ts`, `DecisionHistory.ts`, `Walk.ts`, `PortAccess.ts`, `Predicate.ts`, the barrel, `scripts/check-package-install.mjs` and `Remedies.ts`. The header of the script states this prediction by file.

## Phase 96's modes not run, and why

`commit`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `circular`, `barrel`, `close` and `records --close`, with `scratch`, `scratch-clean`, `variant` and `seen-failing`: each judges this phase's commits by Phase 96's rules (its subject table, paths, ids, trailers, changeset), or runs `pnpm`, a build or a clone; `97-check.mjs` states those rules over this phase's commits and its `close` runs them all. `rows --close` and `--inventory` are not run (`rows` plain reads the same ledger and tree); the `--stage` flags of `shape` and `comments` keep their default.

## Deviations from Plan

**1. [Rule 3 - Blocking] Phase 96's modes run in a shared tree clone, not a scratch copy**
- **Found during:** Task 1 (the tracer)
- **Issue:** a copy of `96-check.mjs` under the temporary directory, run from the repository root as Phases 90 to 95's are, is refused at startup (`.../96-01-PLAN.md does not give the phase's commit table`): it reads its own directory as `D` and refuses a path that climbs or sits outside the tracked layout.
- **Fix:** `tree96`, a `git clone --shared` of the repository at its HEAD, checked out on `arch-wave-17` with the local `arch-wave-16` branch made (a clone copies only remote-tracking refs), the repository's `node_modules` linked and excluded from the clone's status, and the eight files Phase 96's modes read copied into `tree96/.planning/phases/QD-96-earlier/`. The three Phase 96 `--self-test`s still run from a repository-shaped copy `p96`. Documented in the script's header, covered by self-test cases (the clone's branch, head, earlier branch, link and status; a source with no such branch).
- **Commit:** 691e293a

No other deviation; no auth gate; no architectural change.

## Rehearsal caveats for plan 08

- The dated-note and banner counts of the three records commits come from the plans' text (five notes on the five decisions; three banners in `06-services.md`; five in the invariants, `INV-QD-353` among them taking the same opener). If plan 15 writes another count, the records rows of 93, 94 and 96 move by that many lines and plan 08's rehearsal is where it shows.
- The changesets row names the three `.changeset/` files of plan 14 byte for byte.
- A plant is an approximation of a commit: it moves a pinned row only by the files it edits, so a plan 12 file list that differs from the plant's would change the 90 and 91 rows.

## Threat Flags

None: the script reads files and spawns `node` and `git` on scratch copies; it adds no endpoint, auth path or schema.

## Known Stubs

None.

## Self-Check: PASSED

- `97-earlier-checks.mjs` exists and is committed (`691e293a`, ancestor of HEAD); `97-check.mjs commit` accepts it.
- `--self-test` prints `self-test: 92 passed`; `oxlint` exits 0; the ledger run is green at `phase_base`, on the all-commits plant and at HEAD (121 runs each).
- No earlier file edited or staged; no scratch file left in the repository; the scratch clones under the temporary directory are removed.
