---
phase: QD-124-explaining
plan: 01
subsystem: spec
tags: [adr, behaviours, invariants, traceability, surface-diff, devtools, explaining]

requires:
  - phase: QD-123-presets-and-production
    provides: ADR-QD-245 (the server preset, the per-route permission rule), the frozen preset pins
  - phase: QD-122-dock-island
    provides: ADR-QD-242 (the island, its closed import rows)
provides:
  - ADR-QD-246, the phase's decisions with rejected alternatives and the pre-stated surface
  - dated amendments to ADR-QD-245, ADR-QD-242 and ADR-QD-094
  - spec/behaviors/38-devtools-explaining.md (BEH-QD-972 to BEH-QD-993) and INV-QD-485 to INV-QD-489
  - the base sha, the surface snapshot and the expected surface diff in both deferral paths
affects: [QD-124 plans 02 to 28]

actuals:
  tokens: 76000
  tasks: 3
  commits: 3
plan_head_before: a3fc681ab565ca7b0fef33bcd97b4365dffbf6af
plan_head_after: a54cf4b19d734bc25a6b8dcea38dcb77d2766eaa
commits: 3

tech-stack:
  added: []
  patterns:
    - "an ADR states the surface in scripts/surface-diff.mjs compare form before the first source edit"
    - "behaviour sections written as decided carry ts fences only, so the doc-example gate compiles nothing that does not exist yet"

key-files:
  created:
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
    - spec/behaviors/38-devtools-explaining.md
    - .planning/phases/QD-124-explaining/124-01-base.sha
    - .planning/phases/QD-124-explaining/124-surface-base.json
    - .planning/phases/QD-124-explaining/124-surface-expected.txt
    - .planning/phases/QD-124-explaining/124-surface-expected-deferred.txt
  modified:
    - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/094-a-port-is-described-once.md
    - spec/decisions/index.yaml
    - spec/behaviors/index.yaml
    - spec/behaviors/37-devtools-presets.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Undisclosed is a member of the WhyNot union (a truncated trace), so the UI-SPEC's truncated-trace state is a value, not a guess"
  - "WHY_NOT_BRANCH_BOUND is 50, TIMELINE_DIFF_BOUND is 200 and TIME_TRAVEL_LOG_SIZE is 1,000, each with its reason in ADR-QD-246"
  - "devtoolsMount reads the DevtoolsTimeTravel service from its own context instead of taking a handle, so its args and their exact type pin do not change"
  - "CCR-QD-560 (behaviours) is registered in the README now, because file 38, INV and traceability cite it; CCR-QD-558 and 559 are reserved and unused until plans 27 and 25 write their rows"

requirements-completed: [DVEXP-01, DVEXP-02, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-06, DVEXP-07]

coverage:
  - id: D1
    description: "Every id reserved through scripts/next-id.mjs and ledgered, starting at ADR-QD-246, BEH-QD-972, INV-QD-485 and CCR-QD-557"
    requirement: "DVEXP-01"
    verification:
      - kind: other
        ref: "node scripts/next-id.mjs (reservations in .git/qadi-reserved-ids.json); 32 ledger rows below"
        status: pass
    human_judgment: false
  - id: D2
    description: "ADR-QD-246 and the three dated amendments, indexed and traced"
    requirement: "DVEXP-02"
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (21 PASS, 0 FAIL); node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: true
    rationale: "Whether each decision and rejected alternative is the right one is a design judgement no check reads; the owner's autonomous-mode rule accepted them in CONTEXT"
  - id: D3
    description: "Behaviours 972 to 993 and invariants 485 to 489, each traced, no typescript or tsx fence"
    requirement: "DVEXP-03"
    verification:
      - kind: other
        ref: "pnpm spec:examples (137 blocks compile); grep counts 22 BEH sections and 0 typescript or tsx fences"
        status: pass
    human_judgment: false
  - id: D4
    description: "Surface snapshot taken after a fresh pnpm build, expected diffs written (39 and 36 lines) before any packages edit"
    requirement: "DVEXP-07"
    verification:
      - kind: other
        ref: "the plan's Task 3 verify command (counts 39 and 36, the diff between the two files, spec-revise --check); git diff --name-only <base> -- packages examples scripts prints nothing"
        status: pass
    human_judgment: false

duration: 40min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 01: Spec first, the ids, ADR-QD-246 and the pre-stated surface Summary

**ADR-QD-246 states every Phase 124 decision (why-not, remedies behind their own `__remedies` route and grant, `PortReply.after`, trace, diff, raw record, views, time travel) with 22 behaviours, 5 invariants and the 39-name surface diff written before any source edit.**

## Performance

- **Duration:** about 40 min (the start time was not captured; estimated)
- **Completed:** 2026-12-07T20:13:00Z
- **Tasks:** 3
- **Files modified:** 15

## Accomplishments

- Reserved 32 ids through `scripts/next-id.mjs` and ledgered them by role (below).
- Wrote ADR-QD-246, with one subsection per area naming its Phase 124 decision, the rejected alternatives with reasons, the three bounds and the breaking shape changes the surface diff cannot see; amended ADR-QD-245, ADR-QD-242 and ADR-QD-094 with dated notes.
- Wrote `spec/behaviors/38-devtools-explaining.md` (22 sections, `ts` fences only) and INV-QD-485 to INV-QD-489, each traced in `spec/traceability.md` with its source and no test path yet (plan 25 adds them); registered CCR-QD-557 and CCR-QD-560 in `spec/README.md`.
- Took `124-surface-base.json` from a fresh `pnpm build`, wrote `124-surface-expected.txt` (39 `ADDED` lines) and `124-surface-expected-deferred.txt` (36), and pasted the 39 lines into ADR-QD-246's Surface section. No file under `packages/`, `examples/` or `scripts/` changed.

## Id ledger

| Role | Kind | Id |
| ---- | ---- | -- |
| adr-explaining | ADR | 246 |
| beh-why-not-branches | BEH | 972 |
| beh-why-not-bound | BEH | 973 |
| beh-evaluate-all | BEH | 974 |
| beh-calibration | BEH | 975 |
| beh-remedies-verified | BEH | 976 |
| beh-remedies-route | BEH | 977 |
| beh-remedies-client-grant | BEH | 978 |
| beh-port-reply-after | BEH | 979 |
| beh-port-call-outcome | BEH | 980 |
| beh-trace-view | BEH | 981 |
| beh-sequence | BEH | 982 |
| beh-diff-key | BEH | 983 |
| beh-timeline-diff | BEH | 984 |
| beh-raw-json | BEH | 985 |
| beh-log-row-ids | BEH | 986 |
| beh-inspector-views | BEH | 987 |
| beh-changes-tab | BEH | 988 |
| beh-popover-closest | BEH | 989 |
| beh-clipboard | BEH | 990 |
| beh-time-travel-layer | BEH | 991 |
| beh-page-pause | BEH | 992 |
| beh-no-second-evaluator | BEH | 993 |
| inv-remedies-absent | INV | 485 |
| inv-no-second-evaluator | INV | 486 |
| inv-raw-json-projected | INV | 487 |
| inv-calibrated-first | INV | 488 |
| inv-paused-page-inert | INV | 489 |
| ccr-adrs | CCR | 557 |
| ccr-surface | CCR | 558 |
| ccr-claims | CCR | 559 |
| ccr-behaviors | CCR | 560 |

## Task Commits

1. **Task 1: reserve every id, write ADR-QD-246 end to end with its index, traceability and CCR rows** - `9b5087329` (docs)
2. **Task 2: the three ADR amendments, the behaviour document and the five invariants** - `9db959eeb` (docs)
3. **Task 3: the surface snapshot and the pre-stated surface diff** - `a54cf4b19` (docs)

**Plan metadata:** committed with this SUMMARY (docs: complete plan).

## Files Created/Modified

- `spec/decisions/246-...-page-pause.md` - the phase ADR (Revision 1.1, with the Surface section)
- `spec/behaviors/38-devtools-explaining.md` - 22 behaviour sections, as decided
- `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` - INV-QD-485 to 489, the file-38, BEH, INV and ADR rows, CCR-QD-557 and 560
- `spec/decisions/{245,242,094}-*.md`, `spec/decisions/index.yaml`, `spec/behaviors/{index.yaml,37-devtools-presets.md}` - amendments, indexes and the next link
- `.planning/phases/QD-124-explaining/124-01-base.sha`, `124-surface-base.json`, `124-surface-expected.txt`, `124-surface-expected-deferred.txt`

## Decisions Made

See `key-decisions`. Each choice marked "decided autonomously" in CONTEXT is stated that way in the ADR.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Registered CCR-QD-560 in `spec/README.md` in this plan**
- **Found during:** Task 2
- **Issue:** the plan has traceability, invariants and file 38 cite `ccr-behaviors`, but `verify-traceability.sh` check 7 fails for a CCR cited under `spec/` that has no row in the README's Document history, and the plan assigns no README row to it.
- **Fix:** added the CCR-QD-560 row and the file-38 line in the README contents table; CCR-QD-558 and CCR-QD-559 are reserved and not cited yet, so they have no row.
- **Files modified:** `spec/README.md`
- **Committed in:** `9db959eeb`

**2. [Rule 3 - Blocking] Ordering of the surface lines**
- **Found during:** Task 3
- **Issue:** the plan lists `@qadi/http` before `@qadi/devtools-ui/effect-ui` but also says "sorted by entry"; `compare` sorts by code point.
- **Fix:** the file is sorted by code point (`@qadi/devtools`, `@qadi/devtools-ui/effect-ui`, `@qadi/http`; uppercase names before lowercase), the same lines and counts.
- **Committed in:** `a54cf4b19`

---

**Total deviations:** 2 auto-fixed (1 missing critical, 1 blocking). **Impact:** none on scope; both are mechanical consequences of the gates.

No owner-approved expectation change was needed: this plan changes no test, pin or value expectation.

## Issues Encountered

- The traceability check takes about two minutes (it checks every link against git ignore); it ran in the background.
- The plan's verify for Task 2 and 3 pass; the whole `verify-traceability.sh --strict` run was 21 PASS, 0 FAIL after Task 2. The ADR-only edit of Task 3 was checked with `spec-revise --check` and the plan's own verify command, not a second full run.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None. Behaviour and invariant sections are specified as decided and say so; their "planned" source and "not yet written" test cells in `spec/traceability.md` are filled by plan 25.

## Next Phase Readiness

Plan 02 onward may cite ADR-QD-246 and the ids above. Plan 27 compares against `124-surface-expected.txt` (time travel ships) or `124-surface-expected-deferred.txt` (plan 21's deferral). A plan that must add or rename a public name edits both files and ADR-QD-246's Surface section in the same commit.

## Self-Check: PASSED

Created files exist (ADR-QD-246, file 38, base.sha, the three surface files), commits `9b5087329`, `9db959eeb` and `a54cf4b19` are in HEAD's history, and `git diff --name-only <base> -- packages examples scripts` prints nothing.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
