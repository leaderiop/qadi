---
phase: QD-99-the-review-s-small-finds
plan: 03
subsystem: testing
tags: [phase-judges, self-test, evidence, typescript-parse, history-checks]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-01's table, 99-mutation.mjs and phase_base; 99-02's base counts (madge, vitest per project, tstyche, house style, oxlint, surface, gate 13)"
provides:
  - "99-check.mjs: Phase 98's shared modes ported to phase 99 (base, commit, unchanged, trailers, stray, scratch, scratch-clean, variant, seen-failing, evidence, circular, scan-ids, scan-forbidden, net-held, rows, proof, records, close, --self-test)"
  - "99-RED-EVIDENCE.md: the header, the Measurement block (plan 02's counts and the free RED phrase) and plan 03's base probe counts"
affects: [99-04, 99-05, 99-07, 99-08, 99-09, 99-10, 99-11, 99-14, 99-15]

actuals:
  tokens: 82624
  tasks: 3
  commits: 1
plan_head_before: 2c3092906c4a5afb305542e940e5bbeb1f3ece68
plan_head_after: d98c40c696828beca64cf1f7da3bc02bed4096fa

tech-stack:
  added: []
  patterns:
    - "Pure judges over facts, thin git readers; every judge planted both ways in the self-test, planted repositories under the scratch root"
    - "Comment-only files are compared by their syntax tree's shape (kinds and leaf texts), so a comment edit passes and any code edit fails"
    - "Importer commits may change a test file only in its import declarations: every other statement keeps its shape and order"
    - "A review fix is admitted on a held file only when 99-REVIEW-DISPOSITION.md's table names its sha, never on a judge, and on a rows-ledger file only when its titles stay the same"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md
  modified: []

decisions:
  - "The bench, landed, typing, names and shape modes of 98-check.mjs are dropped; the second build plan's modes (timing, vocabulary, sources, identity, copy, members, budgets, surface, revert) are named in CLOSE_ORDER and reported by close as that plan's until they land"
  - "proof --record also refuses when HEAD's subject is not the commit being recorded, so a block is never written against another tree"
  - "records judges what exists and lists what is not written yet; --close requires every part. The two amended sections (BEH-QD-695, INV-QD-387) exist at phase_base, so their absence is refused even without --close"

metrics:
  duration: 24 min (recorded start 22:10:39Z, end 22:34:26Z; the run spanned a context compaction, so the wall time is longer than this)
  completed: 2026-11-29
---

# Phase 99 Plan 03: The phase check's shared modes Summary

**`99-check.mjs` carries Phase 98's history, hygiene, evidence, ledger, proof, records and close judges, retargeted at phase 99's 40-row table, its reserved ids, its held paths, the three comment-only files, the barrel's three edits, the importer rule and the review-fix disposition. Its self-test passes 721 cases and oxlint is clean. `99-RED-EVIDENCE.md` starts with its header, plan 02's counts and the base probes plan 04's modes are written against, each read through TypeScript's parse at `phase_base`.**

## Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1-3 | `d98c40c6` `chore(99-03): add the phase check's shared modes` | `99-check.mjs`, `99-RED-EVIDENCE.md` |

The plan commits its three tasks as one commit: the table row lists both files under one subject. The commit judge (`99-check.mjs commit "chore(99-03): add the phase check's shared modes" <both files>`) exits 0, and the commit carries exactly one trailer.

## Verification on the tree

| Check | Result |
| ----- | ------ |
| `99-check.mjs --self-test` | `self-test: 721 passed` |
| `pnpm exec oxlint 99-check.mjs` | no output, exit 0 |
| `base` | phase_base `90292c45` descends from `2902beed` with nothing outside `.planning/` changed, on `arch-wave-17`, `arch-wave-16` kept; 40 rows, 33 required and 7 optional |
| `stray`, `trailers` | 6 commits since phase_base, each explained, each with the one trailer |
| `unchanged` | 476 files over 34 held paths equal phase_base; 23 files with an allowance have no change outside their allowed commits; none with no allowance was changed by a review fix |
| `net-held` | 451 test files of phase_base under the core, react and devtools tests and `features` are byte-identical, none deleted or renamed |
| `scan-ids` | nothing to flag in the lines added since phase_base |
| `scan-forbidden` | judged zero lines (nothing to scan in this range), and the output says so |
| `records` | what exists is as stated; 16 parts not written yet, each named |
| `rows` | refuses: `99-ROWS.md` does not exist yet (a later plan writes it) |

## Base probes (plan 03, at phase_base)

They are recorded in `99-RED-EVIDENCE.md` under `## Plan 03`, each with its expected and its measured figure. Every count matched the plan except two placements:

- `IDLE_TIMELINE` is declared in `packages/devtools/src/model/TimelineFeed.ts`, not in `QuestionsPanel.tsx`, which declares `NO_HYDRATION` and `UNWIRED` once each.
- `StoppedBoxProps` is declared in `packages/devtools/src/react/StoppedBox.tsx` with 8 members. Neither notice file declares it.

What matched: `SIGNALS` has 8 rows, 7 of them with entries and `ReporterThrew` with none, making 8 entry pairs and 8 `resolved:` properties. Each of the six declarations sits in its expected file. The re-exports are 2 in `HydrationEngine.ts`, 1 in `QadiAtoms.ts` and 3 barrel lines. Three overview rows name the five. Each history module holds one leaf copy built with a `_tag` literal. The three first-parameter types are recorded verbatim.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The decider check matched nothing on the real tree**
- **Found during:** Task 3 self-test
- **Issue:** `deciderExists` used `\b` in a `git grep -E` pattern and the pathspec `packages/*/src`. The macOS build supports neither, so `SIGNALS` read as undeclared.
- **Fix:** the pattern now ends in `([^A-Za-z0-9_$]|$)` and the pathspec is `packages/*/src/*`. The self-test pins a real declaration, a real path and an invented name.
- **Commit:** d98c40c6

**2. [Rule 2 - Missing check] proof --record now requires HEAD to be the commit recorded**
- **Found during:** Task 3
- **Fix:** `judgeProofRecord` refuses a HEAD whose subject differs from the subject given. The self-test plants it both ways.
- **Commit:** d98c40c6

**3. [Rule 3 - Blocking] Unused AST helpers removed so oxlint is clean**
- `unwrapped`, `declsNamed`, `someNode`, `callsNamedIn`, `textAt`, `nodesWhere`, `walkTree` and `topDecls` served only the dropped 98 modes. The second build plan adds back any it needs.

**4. Old test cases retargeted at phase 99**
- The scan-ids "reserved, so not an id" cases now use phase 99's reserved ids.
- The seen-failing cases now use react, devtools and core.

## Known Stubs

None. The modes the second build plan owns (`timing`, `vocabulary`, `sources`, `identity`, `copy`, `members`, `budgets`, `surface`, `revert`) are not stubs. `close` reports each as "a mode of the second build plan, not defined yet" until plan 04 lands them.

## Notes for later plans

- `scratch-clean --check` fails on the tree today. Plans 01 and 02 left their coverage, mutation and log directories and their `phase_base` file under the scratch root (`<tmpdir>/qd99`). This plan did not remove them: they are earlier plans' outputs, and the close needs the scratch root empty only when it runs.
- No requirement is marked complete. WX-01, WX-04, WX-06 and WX-07 stay open for the phase close.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs
- FOUND: .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md
- FOUND: d98c40c6 (ancestor of HEAD)
