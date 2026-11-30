---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 06
subsystem: testing
tags: [phase-check, barrel, stryker, changesets, house-style-rule, quotes, spec-records, red-evidence]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-check.mjs shared, net, rows, shape and proof modes and the rows ledger (plans 03 to 05)"
provides:
  - "97-check.mjs barrel, stryker, changesets, rule, quotes, records and close modes, each a pure judge with a thin reader and planted self-test cases (1140 passed)"
  - "commit mode reads a subject as the first line of the raw message, so a trailing space is a difference"
  - "97-RED-EVIDENCE.md ## Plan 06: 21 blocks covering the 15 tokens of the plan, each seen failing on a scratch clone"
affects: [97-07, 97-08, 97-09, 97-10, 97-11, 97-12, 97-13, 97-14, 97-15, 97-16, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 27e38cf92efe7662b08153736931a7f9626b76e9
plan_head_after: 4f68e2e5befe76ee81f38c84e64e8e9f5a77a1ca
commits: 2
script_commit: 01f0f255
evidence_commit: 4f68e2e5

actuals:
  tokens: 34700
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a judge that decides what a record says reads the deciding declaration from the record's own field, so a declaration named elsewhere in the record cannot satisfy it", "a mode that needs the clone's own history is run through env -u QD97_MAIN_TREE while variant writes the block to the main tree"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-06-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "A commit subject is the first line of the raw %B message, not %s, because %s drops trailing whitespace; the self-test plants a --cleanup=verbatim commit with a trailing space both ways."
  - "A record's deciding declaration is read from the record's own field (an invariant's Source paragraph, a behavior's Decided by sentence), never from anywhere in its text."
  - "RESTATED is INV-QD-353 alone and the title requirement is the one behavior BEH-QD-716, as the plans' records name them."

requirements-completed: []
requirements-addressed: [SROW-01, WX-06]

duration: about 3 h
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 06: the barrel, stryker, changesets, rule, quotes, records and close modes Summary

**`97-check.mjs` now judges the move's built surface, mutation configuration, changesets, house-style rule, old names, spec records and the whole phase in order, the `commit` mode reads a subject exactly, and every phase mode has been seen failing once on a scratch clone.**

## Performance

- **Duration:** about 3 h
- **Tasks:** 3 (two commits; tasks 1 and 2 share the script commit)
- **Files:** 1 created (this summary), 2 modified

## Accomplishments

- Seven modes added and registered: `barrel` (built entry, source barrel and exports map against the base snapshot with the move's nine differences, gate 13 at 946, house-style and package-install gates), `stryker` (both configurations equal the base, no scratch configuration, no disable directive), `changesets` (the Breaking minor for core, the devtools patch and the edited pending changeset, ASCII, no ids), `rule` (the `signature-row-leaf` entry read through the syntax tree: file list, raw, nine refused lines and three allowed, its self-test messages, the `[rule-file-missing]` loop and one `AGENTS.md` sentence), `quotes` (no old name or title outside a home; the two renamed titles quoted), `records` (dated notes, ids, order, decisions, fences, change row; `--close` also requires every record written and runs the doc-example gate and `spec:verify:strict`) and `close` (each judge as its own process in order, stopping at the first non-zero exit).
- The records judge reads each record's deciding declaration from the record's own field (`decidingFieldOf`). The `records-decider-field` evidence plants INV-QD-439 with `signatureOutcomeOf` in its text and absent from its Source paragraph: `INV-QD-439 does not name signatureOutcomeOf, the declaration that decides it, in its **Source**: paragraph`; the same record with the declaration in the Source paragraph raises no INV-QD-439 line.
- `commit` fix: `commitsSince` takes the subject as the first line of the raw message. The self-test plants, on the planted repository, a `--cleanup=verbatim` commit whose subject ends in a space (read with the space; the row's subject finds 0 commits) and a commit with the exact subject (passes).
- `--self-test` ends `1140 passed`; oxlint is clean; the judges that check the script's own writes and its literal directory name still pass.
- `## Plan 06` of `97-RED-EVIDENCE.md` holds 21 blocks: `commit` (a real trailing-space commit on a scratch clone, which replaces the plan-05 limit), `shape` (red on the base by design), `net-held`, `base-pins-held`, `rows` x2, `rows-removed-assertion` x3, `proof` x2, `stryker`, `changesets` x2, `rule`, `quotes`, `records` x2, `records-decider-field`, `close` and `barrel`. `evidence --plan 06` over the 15 tokens passes; `scratch-clean` and `scratch-clean --check` leave nothing.
- Mode results on the unchanged tree, as the plan asks: `stryker` passes (both configurations are the base's, no scratch configuration, no disable directive); `changesets` is red with three missing pieces (the core changeset and the devtools changeset are not added, the pending changeset is not edited).

## Task Commits

1. **Tasks 1 and 2: the late modes and their self-test:** `01f0f255` `chore(97-06): add the phase check's barrel, stryker, changesets, rule, quotes, records and close modes`, holding exactly `97-check.mjs`, with the one trailer; `commit` passes.
2. **Task 3: the phase modes seen failing:** `4f68e2e5` `docs(97-06): record the phase check's phase modes seen failing`, holding exactly `97-RED-EVIDENCE.md`, with the one trailer; `commit` passes.

**Plan metadata:** the `docs(97-06): complete the phase modes plan` commit that carries this summary, STATE.md and ROADMAP.md.

## Verification

- `--self-test` 1140 passed; `oxlint` clean; `trailers` (15 commits) passes; `evidence --plan 06` passes for all fifteen tokens; `scratch-clean --check` passes; no `.stryker-tmp/` or `.vitest/` remains.
- Each mode was seen failing on a clone made by `scratch p06 --clone <sha>` and reset with `checkout -B` between variants; the clone-bound commands ran under `env -u QD97_MAIN_TREE` while `variant` wrote to the main tree.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The `commit` mode missed a subject that differs by trailing whitespace**
- **Found during:** plan 05, left to this plan by the orchestrator
- **Issue:** `git log --format=%s` drops trailing whitespace.
- **Fix:** `commitsSince` reads `%B` and takes the first line; self-test planted both ways; the `commit` block is re-recorded from a real `--cleanup=verbatim` commit.
- **Files modified:** `97-check.mjs`
- **Commit:** `01f0f255`

### Judgement calls

- `close` runs the commit check for each table row that exists as a child process of its own; `97-earlier-checks.mjs` does not exist yet, so `close` cannot be green until plan 07 adds it.
- The change-history CCR rows of the spec README count as history, and the upgrade guide's new section outside a code fence is a home for old names.
- A decision's Status clause is checked in each ADR's own Status line, and the Stryker mutate-list logic of the 96 check was dropped because this phase's configurations must equal the base byte for byte.
- A scratch variant that edits a decision file adds the dated note in the plan's shape; the amends entry is what the judge then misses.
- The evidence script was amended into the script commit (`git commit --amend`, unpushed) to list `commit` in plan 06's labels after the self-test showed the list needed it; the commit holds only the script.

**Total deviations:** 1 auto-fixed bug. **Impact on plan:** none on the outputs.

## Issues Encountered

- `records --close` takes about 75 s (doc-example gate and `spec:verify:strict`); it was run in the background only.
- A stray write to a wrong scratch path was removed at once; the repository was left clean of scratch files.

## Known Stubs

None.

## Next Phase Readiness

- Plan 07 adds the earlier-phase checks that `close` runs last; the move plans fill each mode's inputs (the changesets, the rule entry, the records), and each mode now has a failing run on record under `## Plan 06`.

## Self-Check: PASSED

- `97-06-SUMMARY.md`, `97-check.mjs` and `97-RED-EVIDENCE.md` exist.
- `01f0f255` and `4f68e2e5` are ancestors of HEAD, each carries the one trailer, and `97-check.mjs commit` passes for both.
- `plan_head_before..HEAD` counts 2 commits; the repository holds no `.stryker-tmp/`, no `.vitest/` and no scratch directory.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
