---
phase: QD-128-verification
plan: 30
subsystem: spec
tags: [spec, devtools, reconciliation, claims-ledger, gate-12]
requires:
  - phase: QD-128-verification
    provides: "plan 27's fix wave A to E (the code the spec is read against), plan 29's website page"
provides:
  - "128-claims-ledger.md: 146 claims of spec/devtools-spec/, BEH 36 and BEH 37, each true, corrected or historical"
  - "spec/devtools-spec/ and BEH 36/37 corrected to what shipped, every old sentence kept as a blockquote, CCR-QD-617"
affects: [128-31, 128-32, 128-33, 128-34, 128-35, 128-36, 128-37]
actuals:
  tokens: 38650
  tasks: 3
  commits: 5
plan_head_before: 5200529f3e789923745a12e315f9adfc13a43f06
plan_head_after: 22d3eed37bc66ac2eff4e037cc37f85200bc980c
tech-stack:
  added: []
  patterns:
    - "A claims ledger row per claim: document, line, claim, the source or test checked against, and true / corrected <commit> / historical"
    - "A table cell or a fenced REQUIREMENT block that changes keeps its old text in a `>` blockquote directly below the table or fence"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-claims-ledger.md
    - .planning/phases/QD-128-verification/128-30-base.sha
  modified:
    - spec/devtools-spec/README.md
    - spec/devtools-spec/00-overview.md
    - spec/devtools-spec/01-shell.md
    - spec/devtools-spec/02-screens.md
    - spec/behaviors/36-devtools-island.md
    - spec/behaviors/37-devtools-presets.md
    - spec/README.md
key-decisions:
  - "CCR-QD-617 (role ccr-reconcile-a) is the one CCR of plan 30; plans 31 to 36 reserve their own"
  - "The three draft documents of spec/devtools-spec carry 'N.M (draft)' revisions that scripts/spec-revise.mjs cannot read, so they were bumped by hand in the same form; README.md has no revision header and is recorded in the CCR row"
  - "A design paragraph in 02-screens.md that the built screen departs from is corrected by a departures sentence in its Built paragraph, with the design kept above and the old sentence as a blockquote"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every claim of spec/devtools-spec/ and BEH 36 and 37, each checked against code or a test"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "awk over 128-claims-ledger.md: 146 rows, six cells each; every ## BEH-QD- section of BEH 36 and 37 named in a row"
        status: pass
    human_judgment: true
    rationale: "Whether every claim was read, and read correctly, is a judgment a verifier makes by sampling rows; no gate proves completeness"
  - id: D2
    description: "Corrected documents pass gates 9 to 13 and the revision check"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "node scripts/check-devtools-claims.mjs (7 registered); bash spec/scripts/verify-traceability.sh --strict (PASS 21 FAIL 0); node scripts/check-dod-table.mjs; node scripts/check-doc-examples.mjs (182 compile); pnpm build; node scripts/check-api-surface.mjs; node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: false
duration: 17min
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 30: The spec reconciliation, part one — Summary

**`spec/devtools-spec/` and BEH 36 and 37 read claim by claim against the shipped dock: 146 claims ledgered, 34 corrected in the spec (each old sentence kept as a blockquote, CCR-QD-617), no code changed.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-15T16:16:55Z
- **Completed:** 2026-12-15T16:33:48Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- `128-claims-ledger.md` opened, C-001 checked against `TAB_ORDER` (the tracer), then C-002 to C-146.
- **`spec/devtools-spec/` (91 rows): 66 true, 20 corrected, 5 historical.** Corrected: the tab list (eleven with Access and Sandbox), the README's screen list, status sentence and stylesheet sentence (an adopted stylesheet, not inline objects); the overview's port-call join (BEH-QD-917) and obligation gate outcome, the cache's default bound, five hydration counts, `Rechecking` and `never resolved`/`NOT REACHED`, seven of nine services; the shell's toolbar contents and the lens modules (`@qadi/devtools-ui`'s `lens/`); the screens' remaining gaps, the treatment's path, the Log's and the Inspector's departures from the design, the Changes tab's place and the Guards tab's lens outliving a tab switch.
- **BEH 36 (36 rows): 27 true, 8 corrected, 1 historical.** BEH-QD-933's listing holds all eighteen options and the handle `{ configure, open, unmount }`; BEH-QD-940/941 count eleven tabs and the tablist is one of BEH-QD-1078's horizontal scrollers; BEH-QD-942's columns add `policy` and `cause` at the shipped tracks; BEH-QD-945/958 name `Restart timeline` and `Restart diagnostics` and the stop card's tabs (Changes included); BEH-QD-948's strip has its leading sandbox, faults and pause items, upstreams and pins.
- **BEH 37 (19 rows): 12 true, 6 corrected, 1 historical.** BEH-QD-959/960 state the `remedies`, `whoCan` and `whyNot` grant routes (up to seven in development, `ROUTE_ORDER`, refusals); BEH-QD-965's feed carries `sandbox`; BEH-QD-967's focus waits for the first commit (BEH-QD-1079), not ten frames; BEH-QD-969's plants are 52 (40 forms, 12 controls).
- Every claim of absence still true stays registered in the README's table (7 occurrences, unchanged); none ended, so no row was removed.

## Task Commits

1. **Task 1: tracer, the tab count** - `94d1bf6ab` (docs)
2. **Task 2: every other claim of spec/devtools-spec** - `30e9ac514` (docs, the spec), `5ef17a6a0` (docs, the ledger rows citing it)
3. **Task 3: BEH 36 and BEH 37** - `73b03d7a1` (docs, the spec), `22d3eed37` (docs, the ledger rows citing it)

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-claims-ledger.md` - the reconciliation's ledger, C-001 to C-146; plans 31 to 36 append
- `.planning/phases/QD-128-verification/128-30-base.sha` - the plan's base
- `spec/devtools-spec/README.md`, `00-overview.md` (Rev 0.13), `01-shell.md` (Rev 0.12), `02-screens.md` (Rev 0.29) - corrections with blockquotes
- `spec/behaviors/36-devtools-island.md` (Rev 1.23), `spec/behaviors/37-devtools-presets.md` (Rev 1.5) - corrections with blockquotes
- `spec/README.md` (Rev 1.705) - CCR-QD-617, opened in task 1 and extended in task 3

## Decisions Made

- CCR-QD-617 is plan 30's CCR (role `ccr-reconcile-a`), reserved with `node scripts/next-id.mjs CCR`.
- Each task's ledger rows are a second commit after the spec commit, so each `corrected` row names the commit that made the correction.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The draft documents' revisions are bumped by hand**
- **Found during:** Task 1
- **Issue:** `node scripts/spec-revise.mjs spec/devtools-spec/01-shell.md …` exits 2 ("has no Revision / Change History rows"): its pattern reads `N.M |` and the three drafts write `N.M (draft) |`, so `--check` also skips them.
- **Fix:** each draft's Revision and Change History were bumped in place in the same `N.M (draft)` form with the CCR cited, as the earlier CCR-QD-576 bumps were; `README.md` has no Document Control table, so its corrections are recorded in the CCR row only. The script was not changed (spec-only plan).
- **Files modified:** `spec/devtools-spec/00-overview.md`, `01-shell.md`, `02-screens.md`
- **Committed in:** `94d1bf6ab`, `30e9ac514`

**2. [Rule 1 - Bug] A ledger cell with `|` inside backticks split the table**
- **Found during:** Tasks 2 and 3
- **Fix:** the pipes in `Fixtures | Snapshot`, `"live" | "deterministic"`, `"bottom" | "right"`, `NoSource | InProcess | Stream` and `Read | Refused | Unreachable` are escaped; every row now has six cells.
- **Committed in:** `5ef17a6a0`, `22d3eed37`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug). **Impact on plan:** none on scope; every required gate ran green.

## Issues Encountered

- No code defect was found: every corrected claim was the spec lagging behind a later phase, never code contradicting an intended behaviour.
- `node scripts/spec-revise.mjs` cannot read a `(draft)` revision, so `--check` does not hold the three draft documents. Reported, not fixed (out of scope).

## For later plans

- Plan 35: `spec/overview.md`'s `devtoolsServer` row (carry note 128-28) is the same drift corrected here in BEH-QD-959: up to seven routes in development, and the options `remedies`, `whoCan`, `whyNot`, `policy`, `prefix`, `cors`, `reauth`, `services`.
- Plans 31 to 36 append to `128-claims-ledger.md` from C-147 and reserve their own CCR.
- Not read by this plan: `spec/devtools-spec/adr-draft-*.md` (withdrawn and partial drafts, outside the plan's file list) and `spec/behaviors/28-devtools-screens.md` (its island note's ten tabs is a known drift named in D-27, for a later plan).

## Next Phase Readiness

Ready for 128-31.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-claims-ledger.md` (146 rows), `128-30-base.sha`
- FOUND commits: `94d1bf6ab`, `30e9ac514`, `5ef17a6a0`, `73b03d7a1`, `22d3eed37`
- Gates after the last spec edit: `node scripts/check-devtools-claims.mjs` (7 claims), `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0), `node scripts/check-dod-table.mjs` (34 steps), `node scripts/check-doc-examples.mjs` (182 blocks compile), `pnpm build` (exit 0), `node scripts/check-api-surface.mjs` (1,391 exports), `node scripts/spec-revise.mjs --check` (pass). No TypeScript changed, so `pnpm typecheck` and `pnpm test:tstyche` were not required.

---
*Phase: QD-128-verification*
*Completed: 2026-12-15*
