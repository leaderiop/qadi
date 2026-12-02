---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 12
subsystem: testing
tags: [phase-close, audits, check-pr]
requires: ["109-11"]
provides:
  - "109-RED-EVIDENCE.md section 'Plan 12: the phase close' with the five audits and the pnpm check:pr result"
affects: []
status: complete
plan_head_before: 7360b23e68641ddb88c3144f0c72fb1c1251a48b
plan_head_after: 271d5bfb
actuals:
  tokens: 4000
  tasks: 2
  commits: 1
key-files:
  created: []
  modified:
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
key-decisions:
  - "Plan 12's glob pathspec 'packages/*/src' matches nothing in git; the audits ran with 'packages/*/src/*' and the evidence says so"
requirements-completed: []
duration: 20min
completed: 2026-12-01
---

# Phase 109 Plan 12: The phase close Summary

The phase closes green: the five phase-scoped audits pass over the 39 commits since `phase_base` and `pnpm check:pr` exits 0 at head `7360b23e` (18 of 19 steps; mutation is the one `check:pr` skips and plan 11 recorded it).

## Results

- Characterisation audit exit 0 (approved moves only); join golden `retained` exit 0 (`kept 48 now 48`).
- WX-07: no phase id in the 88 added src lines, in `features`, or in the 31 added test-title lines.
- WX-04: no forbidden token in added src lines; the one ` as ` hit is the prose "as a list or as a thunk" in a doc comment. `AGENTS.md`, `scripts/check-house-style.mjs` and `pnpm-lock.yaml` are byte-identical to `phase_base`.
- D-01/D-04: each of the 39 commits has exactly one `Claude Opus 5.5 <noreply@anthropic.com>` trailer; no forbidden path appears in any.
- GOWN: `joinSourcesOf`, `JoinSources`, `QUESTIONS_UNSAMPLED` absent from `packages/devtools`; `pnpm circular` clean (246 files).
- `pnpm check:pr < /dev/null`: exit 0, run alone on the tree.

## Commits

- `271d5bfb` docs(109-12): the phase closes green (the evidence section only)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan's `'packages/*/src'` pathspec selects no file**
- **Found during:** Task 1, step 2/3 (the first run reported 0 added lines, which looked too good)
- **Issue:** git's glob pathspec needs `'packages/*/src/*'`; as written, the id and house-rule counts run over an empty diff and print 0 vacuously. The verify command's own `packages/devtools/src` is a literal directory and is unaffected.
- **Fix:** reran every count over `'packages/*/src/*'`, `'packages/*/test/*'` and `'features/*'` (88 added src lines, 31 added title lines); all still 0 apart from the doc-comment word. Recorded in the evidence.
- **Files modified:** none beyond the evidence
- **Commit:** 271d5bfb

Otherwise: none. No gate failed, so nothing was fixed and no budget, threshold, base record or characterisation value was touched.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- FOUND: `109-RED-EVIDENCE.md` section `## Plan 12: the phase close`
- FOUND: commit 271d5bfb (`docs(109-12): the phase closes green`), one trailer
- `git status --porcelain -- packages spec scripts apps examples .changeset` prints nothing
