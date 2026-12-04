---
phase: QD-119-example-app
plan: 08
subsystem: merge-gate
tags: [definitions-of-done, check-dod-table, pnpm-check, effect-ui, example, ccr]

requires:
  - phase: QD-119-example-app
    provides: "plan 07: the example's own check (typecheck, 70 vitest tests, build, 18 Playwright specs), green"
provides:
  - "root `example` script runs both examples, so `pnpm check` and `pnpm check:pr` run the Effect UI example as step 16"
  - "Definitions of Done: step 16 row and paragraph, steps 17 to 29, every present-tense step and gate reference renumbered"
  - "README says `all twenty-nine gates, in order` and lists `examples/effect-ui-newsroom`; CONTRIBUTING gains the example's row"
  - "CCR-QD-514 row in spec/README.md, with revisions dated 2026-12-04 of the eight spec documents edited"
affects: [QD-119-09]

status: complete
requirements-completed: []
# EXAPP-04 is declared by this plan and by plan 09: not marked complete here (orchestrator rule).
commits: 2
plan_head_before: 0b4e583dc2e84e30c223745966f43cd1ae7a8170
plan_head_after: 809dfa1b01e60a4ba6ef0942f5b5e0bc2aee89c0

actuals:
  tokens: 56000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a workspace example is one merge-gate step: the `example` script chains `pnpm --filter` steps, which check-dod-table.mjs does not expand"
    - "step numbers are renumbered in present-tense prose and left alone in CCR rows, Change History cells and `>` blockquotes"

key-files:
  created:
    - reports/119-08-ccr-id.txt
    - reports/119-08-steprefs-before.txt
    - reports/119-08-steprefs-classified.txt
    - reports/119-08-steprefs-after.txt
    - reports/119-08-check-pr.log
  modified:
    - package.json
    - spec/process/definitions-of-done.md
    - spec/README.md
    - spec/roadmap.md
    - README.md
    - CONTRIBUTING.md
    - scripts/check-house-style.mjs
    - .github/workflows/check.yml
    - spec/decisions/056-audit-companion-package.md
    - spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md
    - spec/decisions/093-a-decision-is-read-once.md
    - spec/decisions/098-mutation-runs-stay-sequential.md
    - spec/decisions/206-hydration-is-tested-through-its-plan.md

key-decisions:
  - "CCR-QD-514 reserved once (reports/119-08-ccr-id.txt); plan 09 extends its row and must not reserve another."
  - "Present-tense `Step N is new in CCR-X` lead sentences in the Definitions of Done follow CCR-QD-096's precedent and move to the current number; the clauses that record a past move (`what were steps 21 and 22 to 22 and 23`, `moved again, to 23, 24 and 25`, `moved to 24 through 28`, `steps 1–20 kept their numbers`) are history and stay."
  - "ADR-QD-098's range becomes 17–24 as the plan states; its `seven Stryker configurations` count was already behind the eight suites and is not touched."
  - "One sentence of step 15's paragraph said its Playwright half was `the only place in this repository where a real browser runs`; it now says `with step 16's below, is where a real browser runs`, because step 16 makes the old claim false."

patterns-established:
  - "A step paragraph that cites another step by number must also name that step's command (check-dod-table.mjs REFERENCES): step 14 is named with `node scripts/check-package-install.mjs`."

duration: ~45 min
completed: 2026-12-04
---

# Phase QD-119 Plan 08: The Gate Runs the Example Summary

**`pnpm check` now runs `examples/effect-ui-newsroom` as step 16 beside the Next.js example, the Definitions of Done table, its paragraphs, every step reference, the README count and CCR-QD-514 all agree, and `pnpm check:pr` is green.**

## Performance

- **Duration:** ~45 min
- **Started:** 2026-12-04T00:25:00Z (approximate)
- **Completed:** 2026-12-04T01:10:00Z
- **Tasks:** 2
- **Files modified:** 13 tracked (plus the `reports/` records, untracked by rule)

## Accomplishments

- Root `package.json`: `example` is `pnpm --filter @qadi/example-nextjs check && pnpm --filter @qadi/example-effect-ui check`; `check`, `check:pr` and `scripts/run-check.mjs` untouched (`FAST_DROPS` still drops `pnpm example` as one alias). The `check:pr` log shows step 13 of 18 running both and the example's 70 vitest tests and 18 Playwright specs passing.
- `spec/process/definitions-of-done.md`: row 16, rows 17 to 29, the step-16 paragraph citing CCR-QD-514 (one step for the reason step 15 is one; beside step 15 because it consumes the packages as step 14 packed them; the place the binding is served, hydrated and enforced in a real browser), and 25 present-tense references renumbered. `node scripts/check-dod-table.mjs`: `29 step(s) match pnpm check, 221 reference(s) resolve`.
- `README.md`: `all twenty-nine gates, in order` and an `examples/effect-ui-newsroom` entry; `CONTRIBUTING.md`: step 15 and 16 both install Chromium, a row for the Effect UI example, merge gate 27; `spec/roadmap.md`: twenty-nine steps and four references; five ADR lines; two `check.yml` comments; the `check-house-style.mjs` scan-scope doc comment.
- CCR-QD-514 row in `spec/README.md` (dated 2026-12-04, ends "This row grows in place as the test file map and the evidence lines land."), plus `spec-revise` entries dated 2026-12-04 for `spec/README.md` (1.537), the Definitions of Done (1.25), `spec/roadmap.md` (1.37) and the ADRs 056 (1.22), 059 (1.4), 093 (1.5), 098 (1.2), 206 (1.2).

## BASE and the id reserved

- `BASE` = `0b4e583dc2e84e30c223745966f43cd1ae7a8170` (also `plan_head_before`).
- CCR id reserved: `CCR-QD-514` (`node scripts/next-id.mjs CCR` run once; printed `514`).
- Date: the orchestrator corrected the brief's 2026-12-03 to 2026-12-04 before anything was written; every date this plan wrote is 2026-12-04.

## Task Commits

1. **Task 1 (tracer): `pnpm check` runs the Effect UI example** - `f1312b1a` (chore)
2. **Task 2: the CCR row and the revisions** - `809dfa1b` (docs)

Commits is 2, measured with `git rev-list --count 0b4e583d..HEAD` before this SUMMARY's own commit. The Task 1 tracer's `<verify>` (`node scripts/check-dod-table.mjs && pnpm example`) was run end to end before Task 2 expanded: exit 0, example suite 43 and 70 tests, 18 Playwright specs passing (`reports/119-08-example.log`).

## Reference renumbering (reports/119-08-steprefs-*.txt)

The before search found 61 hits; 38 are present tense and moved by one, 23 are history or below 16 and are unchanged (CCR rows, Change History cells, the `>` blockquotes in ADR-QD-025, and the two doc-comment quotes in `check-dod-table.mjs`, which the gate skips). Changed lines by file (line numbers in the post-change files for Definitions of Done are those of the before list plus the one inserted row and 12 inserted paragraph lines):

- `.github/workflows/check.yml`: `:101` step 25 to 26; `:157` steps 16–23 to 17–24.
- `scripts/check-house-style.mjs`: scan-scope doc comment (`:119-125`) names both example steps by command (15 and 16) and the website build as step 26.
- `CONTRIBUTING.md`: `:64` step 15 and step 16; a row for the Effect UI example added beside the Next.js one; `:160` merge gate 26 to 27.
- `spec/roadmap.md`: `:50` twenty-nine; `:53` steps 25–26; `:55` step 28; `:57` step 29; `:200` step 17.
- ADRs: 059 `:35` gate 25 to 26; 093 `:104` step 22 to 23; 056 `:291` gate 20 to 21; 098 `:21` steps 16–22 to 17–24; 206 `:148` step 22 to 23.
- Definitions of Done: rows 16 to 28 to 17 to 29 (and the `scored by step 16` inside row 23 to 17); the `Step 24/25/26/27/28` and `Steps 16–23` lead sentences; `step 25` twice in the website paragraph; `step 21's own paragraph`; `see step 17`; `stryker run, step 16`; `Step 17 … Step 23 is new in CCR-…` family; `steps 17–20` and `steps 17 through 20`; `step 16 mutates`; `step 17 scopes`; the old `Step 16 is new in CCR-QD-026` (now 17).

## Comment-only checks

```
house-style (non-comment changed lines vs BASE): 0
check.yml   (non-comment changed lines vs BASE): 0
grep -c "@qadi/example-effect-ui check" scripts/check-house-style.mjs: 1
README: "twenty-eight" 0; "all twenty-nine gates, in order" 1; "examples/effect-ui-newsroom" 1
CONTRIBUTING "merge gate 27": 1
DoD: row 16 = 1, row 29 = 1, row 30 = 0, CCR-QD-514 cited
spec/README.md new CCR rows: 1 (CCR-QD-514)
```

## pnpm check:pr

Run once, exit 0 (the `EngineAgreement` flake did not occur). Last lines of `reports/119-08-check-pr.log`:

```
[run-check 18/18] pnpm surface:self-test

> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Step 15's paragraph claimed a real browser runs nowhere else**
- **Found during:** Task 1 (reading the paragraph the new one follows)
- **Issue:** "Its Playwright half is the only place in this repository where a real browser runs" is false once step 16 exists.
- **Fix:** reworded to "Its Playwright half, with step 16's below, is where a real browser runs in this repository". Prose only; no table row or gate changed.
- **Files modified:** `spec/process/definitions-of-done.md`
- **Committed in:** `f1312b1a`

**2. [Rule 3 - Blocking] The step-16 paragraph named step 14 without its command**
- **Found during:** Task 1 (`check-dod-table.mjs` reported `[stale] names gate 14, and the command in this paragraph is step 1`)
- **Fix:** named it `node scripts/check-package-install.mjs` in the sentence.
- **Committed in:** `f1312b1a`

**Total deviations:** 2 (1 bug in prose, 1 blocking). **Impact:** none on scope; no budget, rule, pinned list or test expectation changed.

## Issues Encountered

- The plan's records-rule grep (`D-[0-9]{2}|EXAPP-|QD-119|Phase 119` over added lines of the diff) prints `1`, not `0`. The hit is the whole `> | Change History | …` line of `spec/README.md`, which `spec-revise.mjs` rewrites as one line, so the pre-existing entries (one of which carries a matching token) show as added. My own entry and the CCR row contain none of the tokens. I did not rewrite the earlier history to satisfy the grep.
- `pnpm example` and `check:pr` each ran the example's vitest suite and Playwright specs: 70 tests, 18 specs, all passing every time. The unidentified single early vitest failure 119-07 saw did not recur in this plan's two runs of `pnpm example`/`check:pr` (no failing test to capture).
- ADR-QD-098 now says steps 17–24 beside "seven Stryker configurations"; the count was already behind the eight suites before this plan, and the plan fixes the range, not the prose.
- `.planning/config.json` shows as modified in the working tree from before this plan started; never staged.

## Known Stubs

None.

## Threat Flags

None. T-119-22 is mitigated by the before, classified and after lists in `reports/` and `check-dod-table.mjs`'s TABLE, REFERENCES and COUNT checks (29 steps, 221 references resolve); T-119-23 by the step-16 row and paragraph and the CCR row.

## Next Phase Readiness

Plan 09 extends CCR-QD-514's row (test file map, evidence lines) and the docs; it must reuse the id in `reports/119-08-ccr-id.txt`.

## Self-Check: PASSED

Commits `f1312b1a` and `809dfa1b` are ancestors of HEAD and each carries one `Co-Authored-By: Claude Sonnet 5.5` line; `reports/119-08-ccr-id.txt`, the three step-reference lists and `reports/119-08-check-pr.log` exist; `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` exit 0 and `pnpm check:pr` exits 0.
