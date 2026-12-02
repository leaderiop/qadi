---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 03
subsystem: testing
tags: [characterisation, audit, forecast, owner-decision, devtools]
requires: ["109-02"]
provides:
  - "109-characterisation-audit.mjs: holds every characterisation under packages/devtools/test to D-17, reads the owner's decision"
  - "The forecast of every value the change moves, measured under a scratch join and recorded before any src change"
  - "109-owner-decision.json: the owner's approval of the three moves D-17 does not name"
affects: [109-04, 109-05, 109-06, 109-07, 109-12]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: 5a5ae946b90a67894f945af8119ddd01a2c36373
plan_head_after: 830447c8fc0dc2a7d275337eccaef6fb7f884cb6
commits: 2
actuals:
  tokens: 24000
  tasks: 3
  commits: 2
tech-stack:
  added: []
  patterns: ["a phase-local node script that diffs the tree against phase_base, one rule per named file"]
key-files:
  created:
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-characterisation-audit.mjs
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-owner-decision.json
  modified:
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
key-decisions:
  - "The owner approved all three uncovered characterisation moves on 2026-12-01 (\"Approve all (Recommended)\"); plans 109-04 onward may run"
requirements-completed: []
duration: 40min
completed: 2026-12-01
---

# Phase 109 Plan 03: The characterisation audit and the forecast Summary

An audit now holds all 17 characterisation files to D-17, the forecast of what the change moves is measured and recorded before any src edit, and the owner's approval of the three moves D-17 does not name is on file.

## Commits

- `340c9ff7` docs(109-03): the characterisation audit and the forecast
- `830447c8` docs(109-03): record the owner's decision on three characterisation moves

No file under `packages/` changed (`git diff --quiet -- packages` exits 0).

## The audit

`109-characterisation-audit.mjs` prints one line per characterisation file and exits 1 on any FAIL. The 12 unnamed files must be byte-identical to `phase_base`. The five named files each have their own rule (feed panel cells 3, 5, 6 plus approved keys; panel golden approved keys only; ConfigureFirstRender's `STARTING`/`STARTING_B` to the recorded value; the lens file's imports, `snapshotOf` and header; the join golden `retained` or `halves` with exactly the 12 unsampled cells moved). Seen exit 0 on the tree, exit 1 on a scratch edit of the feed panel's `"1 thunk rows, live poll"` value (`GOLDEN key moved without approval: 1 thunk rows, live poll`), exit 0 after the revert. A second scratch on ConfigureFirstRender's `OFF` line also failed it.

## Forecast (scratch `fromAsked` ignoring `unsampled`, reverted)

2196 tests, 21 failed. Characterisation files that move: exactly three.

| File | Test or key | Base value | Forecast value | Covered by |
| ---- | ----------- | ---------- | -------------- | ---------- |
| `QuestionsPanel.feed.characterisation` | cell 3, thunk handed, poll starting | no rows | three question blocks (rows of `ASKED`) | D-17 |
| `QuestionsPanel.feed.characterisation` | cell 5, no thunk, poll starting | no absent note | `qadi-questions-absent` paragraph | D-17 |
| `QuestionsPanel.feed.characterisation` | cell 6, thunk handed, stopped before a sample | no rows | the same three question blocks | D-17 |
| `QuestionsPanel.characterisation` | questions absent, unsampled | no absent note | `qadi-questions-absent` paragraph | owner decision |
| `ConfigureFirstRender.characterisation` | `STARTING`, `STARTING_B` | `…questions=Unsampled` | `diag=Starting unsampled=true gates=Listed[a] questions=Rows` (and `[b]`) | owner decision |
| `DiagnosticsScreens.test` | D5 | not-handed copy withheld | not-handed copy shown | owner decision |

The remaining failures are plan 02's regressions (precedence, J6), D-16's rows (M32 b, the "moves once per key field" table, J4) and `Gates.test.ts`'s unsampled row. No other characterisation moves; the join golden passes.

Cadence scratch (plus `intervalMillis: undefined` in `feedInputsOf`): 25 failed. No characterisation fails that did not fail before, so no cadence-only input addition to a characterisation cell is needed. Plan 109-07's inventory of newly failing non-characterisation tests: `ConfigureRule.test.ts` CR24, `DockRegistryReads.test.tsx` "a re-render that moves an input of the gates feed reads the registry once", `QuestionsPanel.thunk.test.tsx` Q1 and Q4.

## Owner's decision

Answered through the orchestrator's AskUserQuestion on 2026-12-01 before execution: "Approve all (Recommended)". Recorded in `109-owner-decision.json` as `decision: approve`, `approvedKeys: ["questions absent, unsampled"]`, `startingLine: questions=Rows`, `d5: approved`. The forecast fell within the answer's scope, so Task 2 passed.

## Deviations from Plan

None - plan executed exactly as written. Two notes: the plan's rule 5 reads "through the first line ending `;` at column 0", which does not describe `snapshotOf`'s multi-line declaration; the audit takes the declaration as running to the line before the next blank one. The plan's second verify command (the three-file check on `reports/109-forecast.json`) exits 0.

## Known Stubs

None.

## Threat Flags

None. The scratch edits to `Gates.ts` and `DockModel.ts` were reverted each time (`git diff --quiet -- packages` exits 0).

## Self-Check: PASSED

Files exist: the audit, the decision file, this SUMMARY. Commits 340c9ff7 and 830447c8 are ancestors of HEAD. The audit exits 0 on the tree. `reports/109-forecast.json` and `reports/109-forecast-cadence.json` exist (untracked scratch).
