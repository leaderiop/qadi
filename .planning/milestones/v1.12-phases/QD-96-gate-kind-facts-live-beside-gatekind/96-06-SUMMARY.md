---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 06
subsystem: testing
tags: [phase-check, barrel, stryker, changesets, standing-rule, records, close, seen-failing, scratch-clone]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the shared modes, the rows mode, the evidence file and the variant mode of 96-check.mjs
provides:
  - "96-check.mjs: the late phase modes barrel, stryker, changesets, rule, records and close, each a pure judge behind a thin reader, with 866 self-test checks"
  - "96-RED-EVIDENCE.md ## Plan 06: the fourteen modes of the phase seen failing, each with its failing text"
affects: [96-07, 96-08, 96-11, 96-13, 96-15, 96-18, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: c6584fe00a63f8b8de7fcde4a04824fde9510291
plan_head_after: 3ef85f34f96b3a94a36c86c185c54fb35b4c0f69
commits: 2
check_commit: ed7490e1

actuals:
  tokens: 60000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a mode is judged by a pure function over values the reader gathers, and trusted only after a scratch clone shows it refusing, with the evidence written to the main tree through the variant mode"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The standing rule is judged by evaluating its own pattern against four planted refused import forms and three accepted lines, not by reading its text, so a pattern that merely names the file cannot pass."
  - "The close mode runs its children as separate processes in order and stops at the first failure, and checks first that every table commit exists, so it fails at the table before any child runs on an unfinished phase."
  - "ADR-QD-209's Status line is pinned verbatim in the judge (em dash included), so no later commit can edit it."

requirements: [GKIND-02, GKIND-05, WX-02, WX-03, WX-06]
requirements-completed: []

duration: about 2 h
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 06: The late phase modes and their seen-failing record Summary

**`96-check.mjs` gains `barrel`, `stryker`, `changesets`, `rule`, `records` and `close`, and every one of the fourteen modes planned for this plan is seen failing on a scratch clone and written under `## Plan 06`.**

## Accomplishments

- Late modes (commit `ed7490e1`), each a pure judge plus a thin reader:
  - `barrel` holds `packages/react/src/index.ts` equal to the base, builds, compares the built surface with the base snapshot and runs gate 13.
  - `stryker` holds `stryker.react.mjs` and the definitions-of-done table equal to the base, keeps both gate files out of the `mutate` list and refuses any tracked scratch Stryker configuration.
  - `changesets` requires exactly one added changeset, the react patch with the pinned body, and no other changeset edit.
  - `rule` reads `scripts/check-house-style.mjs` through the syntax tree: the `react-free-write-side` entry, its pattern evaluated against planted import forms, the `[rule-file-missing]` loop and the AGENTS.md sentence.
  - `records` judges every dated note (two shapes), id adjacency, ASCII and reservation of every id defined, the pinned ADR-QD-209 Status, the amends index entries, the restated records and, with `--close`, runs the doc-example and spec gates.
  - `close` checks the table's commits exist, then runs the checks in order as children and judges that HEAD and the tree did not move.
- Self-test grew to 866 checks, covering each judge with planted values; oxlint is clean on the file.
- Seen failing (commit `3ef85f34`), on `git clone --shared` scratch clones with `QD96_MAIN_TREE` so `variant` wrote to the main tree: `shape` (and the derived variants), `net-held`, `base-pins-held`, `literals`, `comments`, `rows` (a lost row, a deleted fate with no reason), `proof` (a table commit with no block, a block for a commit outside the table that touches packages), `barrel` (a changed root index), `stryker` (a mutate entry for the write side), `changesets` (none, and a `minor` changeset), `rule` (the unchanged tree), `records` (an unreserved BEH-QD-815 heading, and an ADR-QD-209 note on ADR-QD-186 with no amends entry) and `close` (the unchanged tree, 20 table commits missing).
- `evidence --plan 06` over the fourteen tokens exits 0; `scratch-clean` removed the scratch root and `scratch-clean --check` passes.

## Verification

| Check | Result |
| ----- | ------ |
| `96-check.mjs --self-test` | 866 passed |
| `96-check.mjs evidence --plan 06` over the fourteen tokens | exit 0 |
| `96-check.mjs commit "docs(96-06): record the phase check's phase modes seen failing" <evidence>` | exit 0 |
| `96-check.mjs stryker` on the main tree | exit 0 |
| `trailers` (14 commits), `stray` (14), `unchanged` (142 files) | exit 0 |
| `scratch-clean --check` | exit 0 |

## Deviations from Plan

None - plan executed exactly as written.

Working notes, not deviations:

- `net-held` was first recorded from a clone whose commit had failed (an unsplit zsh variable held the git command), so its block described the wrong refusal. The block was deleted and recorded again from a real clone commit.
- The first `shape-derived` block's first three lines did not name `wraps`, so a second `shape-derived` block filters the output to the `wraps` lines and says so; it keeps the mode's exit code.
- `comments --stage derived` and `shape` already fail on the unchanged base for reasons outside this plan; the planted lines are visible in the recorded output.
- The `records` variant for the BEH heading used BEH-QD-815 as the plan names it; the mode refuses it as not reserved (the reserved ids are BEH-QD-816 to 820).
- The attribution trailer is the one the phase check pins (`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`), kept for consistency with the earlier commits of the phase and because `trailers` fails any other. The harness reminder named a different model; this is reported for the orchestrator.

## Known Stubs

None.

## Threat Flags

None. No file outside `.planning/` was edited, no network surface, no dependency.

## Issues Encountered

None blocking.

## Next Phase Readiness

- Ready for plan 07: the earlier-phase checks. The `close` mode lists plan 06's own evidence commit among the table commits, so it passes that part now.
- Plan 11 records the pattern-level variants of the `rule` mode.
- Requirements GKIND-02, GKIND-05, WX-02, WX-03 and WX-06 are not marked complete; they close at verification.

## Self-Check: PASSED

- `96-check.mjs` is the only file of commit `ed7490e1` and `96-RED-EVIDENCE.md` the only file of commit `3ef85f34`; both are ancestors of HEAD, each is the only commit with its subject and ends with the one trailer.
- `evidence --plan 06` (fourteen tokens), `--self-test`, `stryker`, `trailers`, `stray`, `unchanged` and `scratch-clean --check` pass; nothing outside `.planning/` changed.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
