---
phase: QD-128-verification
plan: 01
subsystem: testing
tags: [adr, benchmark, criteria, ui-ledger, surface-snapshot, playwright, axe]

requires:
  - phase: QD-122-dock-island
    provides: ADR-QD-242's pre-registered spike criteria shape, its Measured section and the carried large-feed gap
  - phase: QD-127-beyond-the-browser
    provides: the end-state surface and the UI reviews and UI-SPECs the ledger reads
provides:
  - 128-01-base.sha, the phase's base commit (7931441274f992c8408e71432cc9b6abd2304b96)
  - 128-surface-base.json, the public surface before the phase (1396 exports over 15 entries)
  - the plain page's check-duration baseline (29 s) for D-09's four-minute budget
  - ADR-QD-251, the phase's decisions, indexed and traced (CCR-QD-580)
  - examples/plain-page/bench/feed.criteria.json, criteria F1 to F5 pre-registered before any harness
  - 128-ui-ledger.md, L-01 to L-98, with the 19 carried items mapped
affects: [128-02, 128-04, 128-25, 128-40, the UI review and its fix wave]

actuals:
  tokens: 90000
  tasks: 3
  commits: 2

plan_head_before: 7931441274f992c8408e71432cc9b6abd2304b96
plan_head_after: 7506cb440a1f49a3f52391f6feca875135fc38f1

tech-stack:
  added: []
  patterns:
    - "Criteria committed as data with their ADR before any harness file; git order is the proof"
    - "A UI ledger row is fixed only with the commit git log -S or -G names"

key-files:
  created:
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md
    - examples/plain-page/bench/feed.criteria.json
    - .planning/phases/QD-128-verification/128-01-base.sha
    - .planning/phases/QD-128-verification/128-surface-base.json
    - .planning/phases/QD-128-verification/128-ui-ledger.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "ADR-QD-251 records the phase's decisions in prose with every rejected alternative, and the criteria F1 to F5 (17 judged measures, 14 records) land in the same commit as feed.criteria.json"
  - "Owner flag 2 (the F2 to F5 bounds) is settled under the standing rule (decided autonomously); after this commit a bound changes only by a superseding ADR"
  - "A development scope (dev_backlog_5000, dev_rate_50, dev_rate_500) records every measure its production scope judges, never judged"
  - "Ledger severity spec row also covers the CONTEXT, VERIFICATION, VALIDATION and deferred-items rows that left a check to 128"

patterns-established:
  - "feed.criteria.json shape: { host, judged_on, bounds, missing, records_rule, rule, measure_names, criteria: [{ id, title, inputs, measures: [{ name, op, bound, unit, scope }] }], records: [{ criterion, name, unit, scope, recorded_not_judged, note }] }"
  - "The ADR's criteria table rows begin | F<n> |, generated from the JSON so the two agree"

requirements-completed: [DVVER-01, DVVER-02, DVVER-03, DVVER-04]

coverage:
  - id: D1
    description: "Base sha, surface snapshot and the plain page's timing baseline recorded before any edit"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 128-surface-base.json 128-surface-base.json (equal, 1396 exports over 15 entries)"
        status: pass
    human_judgment: false
  - id: D2
    description: "ADR-QD-251 and feed.criteria.json pre-registered in one commit, indexed and traced"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "Task 1 automated verify: F-row count, criteria ids and shape, spec-revise --check, verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
      - kind: other
        ref: "git log -n1 of feed.criteria.json equals that of spec/decisions/251-*.md (f606771c7)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The UI ledger: every finding of the six UI reviews and every 128 row of the UI-SPECs, with the 19 carried items mapped"
    requirement: DVVER-04
    verification:
      - kind: other
        ref: "Task 2 automated verify (98 L-rows, carried items 1 to 19 present, no bare fixed status)"
        status: pass
    human_judgment: true
    rationale: "Whether each open and recorded state is the right one is judged by the UI review (D-21, D-22), which starts from this ledger"
  - id: D4
    description: "Nothing under packages/ or scripts/ changed; under examples/ only the criteria file"
    verification:
      - kind: other
        ref: "Task 3 automated verify (empty packages and scripts diff, examples diff is feed.criteria.json only)"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 01: Records first Summary

**ADR-QD-251 and the large-feed criteria F1 to F5 committed together before any harness, the base sha and surface snapshot taken before any edit, a 29 s plain-page timing baseline, and a 98-row UI ledger that maps all 19 carried items.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-14T01:43:21Z
- **Completed:** 2026-12-14T01:53:22Z
- **Tasks:** 3
- **Files modified:** 8 (5 created, 3 modified)

## The D-09 timing baseline

`pnpm --filter @qadi/example-plain-page check` at the base commit `7931441274f992c8408e71432cc9b6abd2304b96`: **29 seconds** of
wall time (`date +%s` before 1797212618, after 1797212647), exit 0, 46 tests passed (Playwright reported 26.4 s for the test run).
This is the reference the four-minute budget of every later plan is read against. The host was shared with another worktree's work.

## The CCR ledger

| Role | Id | Reserved with | Used in |
|------|----|---------------|---------|
| `ccr-adr` | CCR-QD-580 | `node scripts/next-id.mjs CCR` | ADR-QD-251's Change History 1.0, the `spec/README.md` row (Rev 1.666), `spec/traceability.md` Rev 1.519 |

Every later plan that changes a spec document reserves its own CCR the same way. ADR-QD-251, INV-QD-517 to INV-QD-519 and
BEH-QD-1076 to BEH-QD-1079 were reserved by the discuss step; the ADR names the INV and BEH ids, which later plans write.

## Accomplishments

- `128-01-base.sha` written before any other edit; `pnpm build` then `node scripts/surface-diff.mjs snapshot` wrote
  `128-surface-base.json` (exit 0, 1396 exports over 15 entries); comparing it with itself reports equal.
- ADR-QD-251, "Verifying the devtools: keyboard journeys in two builds, axe in every root, and a pre-registered large-feed
  benchmark": sections a to n (hosts, builds, the `qadi-fixture` backlog, named waits and `e2e-waits` with `E2E_QUIET_BUDGET`, the
  journeys and production differences, joining `pnpm check`, Chromium only, axe in every root, the four corrections pointing at
  BEH-QD-1076 to BEH-QD-1079, the harness, the criteria table, the reader's `--measures`, a miss as a finding, the planner's choices),
  a `Measured` heading for plan 25 and an `Amendments` section naming ADR-QD-242 (plan 25) and ADR-QD-034 (plan 02). No phase
  decision id appears in it.
- `examples/plain-page/bench/feed.criteria.json`: F1 to F5 with D-18's inclusive bounds, 17 judged measures and 14 records
  (`recorded_not_judged: true`), the closed eight-name measure vocabulary, the inputs of D-18. The ADR's table has 31 `| F<n> |`
  rows generated from the JSON.
- `128-ui-ledger.md`: 98 rows, L-01 to L-98.

## Ledger counts

| status | rows |
|--------|------|
| fixed (with a commit) | 41 |
| open | 42 |
| recorded (with a reason) | 15 |
| total | 98 |

127-UI-REVIEW item 8 is L-91, recorded with D-24's reason; 126-UI-REVIEW item 8 is L-75, fixed `cdef658a1`. Every finding of the
six reviews appears in a source cell (122's unnumbered findings by their section; 123 top 1 to 3 and recommendations 4 to 6; 124
fixes 1 to 9 and visual checks 1 to 5; 125 fixes 1 to 10 and visual checks 1 to 5; 126 fixes 1 to 11 and visual checks 1 to 7; 127
top 1 to 3 and recommendations 4 to 8).

## Task Commits

1. **Task 1: Base sha, surface snapshot and timing baseline, then ADR-QD-251 and `feed.criteria.json`** - `f606771c7` (docs)
2. **Task 2: The UI ledger** - `7506cb440` (docs)
3. **Task 3: Confirm nothing outside the spec, the plan files and the criteria file changed** - no commit (a check; output below)

## Task 3's check

Against the base sha `7931441274f992c8408e71432cc9b6abd2304b96`, after Task 2's commit:

```
packages+scripts: []
examples: [examples/plain-page/bench/feed.criteria.json]
spec-revise: every Revision matches its newest Change History entry
T3_VERIFY=0
```

## Files Created/Modified

- `spec/decisions/251-…-pre-registered-large-feed-benchmark.md` - ADR-QD-251 (new)
- `examples/plain-page/bench/feed.criteria.json` - the pre-registered criteria F1 to F5 (new)
- `spec/decisions/index.yaml` - the ADR-QD-251 entry
- `spec/traceability.md` - the ADR-QD-251 row, no test path yet (Rev 1.519)
- `spec/README.md` - the CCR-QD-580 row (Rev 1.666)
- `.planning/phases/QD-128-verification/128-01-base.sha`, `128-surface-base.json`, `128-ui-ledger.md` (new)

## Decisions Made

- The criteria JSON keeps the spike's rule fields (`bounds`, `missing`, `records_rule`, `rule`) and adds `measure_names`, the closed
  vocabulary, so plan 02's reader can refuse an unknown measure from the file itself.
- A development scope records every measure its production scope judges (`dev_backlog_5000`: F2's; `dev_rate_50`: F1's five;
  `dev_rate_500`: F1's five and F3's), which is how "every measure at the development scopes" is read.
- L-25 (the Next lens over an empty registry) is left `open`: the owner accepted `guards 0` with an enabled Lens on 2026-12-07,
  while 128-UI-SPEC's ledger table sets 122's disabled state as its target. The review must reconcile the two (possibly an owner
  question, since it reverses an owner acceptance).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Gate 11 (`node scripts/check-dod-table.mjs`) passes with the ADR's gate references (338 resolve), gate 12
(`node scripts/check-devtools-claims.mjs`) passes, and `bash spec/scripts/verify-traceability.sh --strict` reports PASS 21, FAIL 0.
No TypeScript changed, so `pnpm typecheck` and `pnpm test:tstyche` were not needed.

## Notes for later plans

- Plan 02 writes ADR-QD-034's revision (the `--measures` note) and must keep `feed.criteria.json` unchanged; its reader should read
  `criteria[].measures` and the top-level `records` array (records carry `criterion`, `name`, `unit`, `scope`).
- Plan 25 fills ADR-QD-251's `Measured` section and writes ADR-QD-242's revision; the ADR's 31 `| F<n> |` rows equal the JSON.
- The UI review starts from `128-ui-ledger.md`; the open rows L-07, L-08, L-13, L-16 (WARNING or minor polish from 122) and L-59
  (125 fix 9) have no CONTEXT decision of their own and fall to the fix wave (D-23).

## Next Phase Readiness

Ready for plan 128-02.

## Self-Check: PASSED

- FOUND: spec/decisions/251-…md, examples/plain-page/bench/feed.criteria.json, 128-01-base.sha, 128-surface-base.json, 128-ui-ledger.md
- FOUND: f606771c7, 7506cb440 (both ancestors of HEAD)
