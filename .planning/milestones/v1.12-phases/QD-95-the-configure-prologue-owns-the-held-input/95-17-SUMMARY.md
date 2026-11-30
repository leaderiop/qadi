---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 17
subsystem: spec
tags: [adr, decision-record, configure-prologue, pair-writer, failure-memo, spec]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the five code commits (base pins, pair writer, prologue move, gates publish, gates memo) and the measured cost, the variants and the madge verdicts the decision states
provides:
  - spec/decisions/208-the-configure-prologue-owns-the-held-input.md (ADR-QD-208, Rev 1.0), indexed, with its CCR-QD-487 row and its traceability row
  - six dated notes on ADR-QD-192 (two), ADR-QD-200 (two), ADR-QD-169 and ADR-QD-196, each ADR bumped once
affects: [QD-95 plan 18 (BEH-QD-811 to BEH-QD-814, INV-QD-435, INV-QD-436, grown in place), QD-95 plans 19 to 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 6481b114738f365af9688b2918fd220ace7cfae0
plan_head_after: 25012c24d2b9816c8854e3e38050fd4bbfdd3dc0
commits: 2

actuals:
  tokens: 74000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a decision born with its index entry, CCR row and traceability row, then dated notes on the decisions it makes stale"]

key-files:
  created:
    - spec/decisions/208-the-configure-prologue-owns-the-held-input.md
  modified:
    - spec/decisions/index.yaml
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md
    - spec/decisions/200-one-scoped-run-that-states-its-stop.md
    - spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md
    - spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md

key-decisions:
  - "ADR-QD-208 is a new decision over amendments only, so a reader finds the five-callback interface's replacement by its own number"
  - "No standing [configure-held] budget: a duplicated held copy or hand comparison crosses no trust boundary and the net and base pins catch it when behaviour changes"
  - "INV-QD-419 was re-read and left unchanged, and the decision says so beside the change row"

requirements: [CPRO-05, WX-02]
requirements-completed: []

duration: 12 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 17: The configure prologue decision and the notes on the four decisions it makes stale Summary

**ADR-QD-208 records the configure prologue's owned cell and closed guard, the pair writer with its measured cost and the per-source failure memo, born indexed, rowed and traced, with dated notes on ADR-QD-192, ADR-QD-200, ADR-QD-169 and ADR-QD-196 pointing at it.**

## Performance

- **Duration:** about 12 min
- **Completed:** 2026-11-28
- **Tasks:** 3
- **Files modified:** 8 under `spec/` (one created), nothing outside `spec/` and `.planning/`

## Accomplishments

- ADR-QD-208 (Document ID 208, Rev 1.0, dated 2026-11-28) holds the prologue interface as a `ts` listing, the owner as the run, the write order and that no finalizer moved, the pair writer with its key typing (a fresh rule literal naming `hold`, `held` or `closed`, a third snapshot field and a repeated key each a compile error at the call, and not a claim about values built elsewhere), its cost as measured (1.0 to 4.0 ns for the parts compare against 160.6 to 165.6 ns for `sameFields` over a built snapshot), the failure memo with its key-not-reason rule, its per-read forget and the measured fact about what the forget protects, the `effect` modules checked (`MutableRef`, `Ref`/`SubscriptionRef`, `Equivalence`, `Optic` rejected, `effect/Result` used), the net, the base pins and the variants that turned each red, the fate of each CP row, the earlier checks the move changes, the rejected `[configure-held]` budget, and that INV-QD-419 was re-read and left unchanged. Every rule sentence names its deciding declaration (`makeConfigure`'s returned `configure`, `makePairWriter`'s returned function, `makeFailureMemo`'s returned function).
- `index.yaml` holds the ADR-QD-208 entry after ADR-QD-207's, and the statuses of ADR-QD-192, ADR-QD-200, ADR-QD-169 and ADR-QD-196 each gain `; amended 2026-11-28 (ADR-QD-208: <clause>)`.
- The CCR-QD-487 row follows CCR-QD-486's (`changeset: patch, No export changes`, `INV-QD-419 re-read, unchanged: nothing it states moves`, `Unused: BEH-QD-815`) and names every document revised so far; `spec/README.md` is bumped once (1.421) and `spec/traceability.md` once (1.340, the ADR-QD-208 row after ADR-QD-207's). Plan 18 grows both in place.
- Six dated notes open exactly `> **Note (2026-11-28, ADR-QD-208, CCR-QD-487).**`: ADR-QD-192 under decision 2 and under the 2026-11-25 prologue amendment (Rev 1.8), ADR-QD-200 under decision 4 and at What enforces it (Rev 1.1), ADR-QD-169 under decision 3 (Rev 1.5) and ADR-QD-196 under decision 2 (Rev 1.5). Each ADR gained exactly one Change History entry; no earlier amendment, entry or row was rewritten.

## Task Commits

1. **Task 1: Tracer, ADR-QD-208 born, indexed, rowed and traced** - `5d730c9a` (docs)
2. **Task 2: The dated notes on four decisions, their statuses, and the CCR row grown** - `25012c24` (docs)
3. **Task 3: Read the records back and write the summary** - no commit of its own; the read found no sentence to fix, and this summary lands with the plan metadata

**Plan metadata:** the docs commit that holds this summary, STATE.md and ROADMAP.md.

## Files Created/Modified

- `spec/decisions/208-the-configure-prologue-owns-the-held-input.md` - the decision
- `spec/decisions/index.yaml` - the entry, and four amended statuses
- `spec/README.md` - Rev 1.421, the CCR-QD-487 row
- `spec/traceability.md` - Rev 1.340, the ADR-QD-208 row
- `spec/decisions/192-...md`, `200-...md`, `169-...md`, `196-...md` - one bump and the dated notes each

## Decisions Made

- Date used for every bump, note and status clause: **2026-11-28**.
- The grep for removed mechanisms (`rule.held`, `registryKey`, `askedKey`, `five callbacks`, `makeConfigure(rule`, `sameFields(held, wanted)`, `rule.hold`, `` `hold` ``) hit exactly the expected passages: ADR-QD-192 lines 78, 86 and 322-323 and ADR-QD-200 line 70, and one unrelated hit, ADR-QD-199's `hold`, which is the registry lease's own method and needs no note. No other decision needed one.
- The ADR names `87-check.mjs` and `92-check.mjs` as the earlier checks the move changes; `scan-ids` accepts those names.
- Plan-17 read of D-07 and D-08 over ADR-QD-208 and the six notes found each rule sentence naming its deciding declaration and each type claim stating what is refused at the call; nothing to fix.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The index status of ADR-QD-169 was overwritten once, then restored in place**
- **Found during:** Task 2 (checking the `index.yaml` diff)
- **Issue:** my helper copied the ADR document's Status cell into `index.yaml`; ADR-QD-169's index status carries a 2026-11-19 clause (ADR-QD-173) that its document's Status cell lacks, so the copy dropped it from the index.
- **Fix:** restored the clause in place before the commit; the committed diff of `index.yaml` only appends the ADR-QD-208 clauses.
- **Files modified:** `spec/decisions/index.yaml`
- **Verification:** `git diff` of the index shows four appended clauses and no removal; `records` and `spec:verify` pass.
- **Committed in:** `25012c24` (never committed in the wrong form)

---

**Total deviations:** 1 auto-fixed (1 bug, caught before commit)
**Impact on plan:** none; the commit is the planned one.

## Issues Encountered

None. `95-earlier-checks.mjs` after the commits: 90 runs, all match their rows (93-check.mjs records and 94-check.mjs records read exit 1 for the README's three and two Change History entries, as their ledger rows expect).

## Verification

- `95-check.mjs records`, `scan-ids` and `scan-forbidden`: pass after each commit.
- `95-check.mjs commit` for both subjects: pass (exact paths, one trailer).
- `node scripts/check-doc-examples.mjs`: 122 blocks compile (the `ts` listing is not compiled).
- `pnpm spec:verify`: PASS 21, FAIL 0.
- Acceptance: the note counts read 2, 2, 1 and 1 in ADR-QD-192, ADR-QD-200, ADR-QD-169 and ADR-QD-196.

## Known Stubs

None.

## Threat Flags

None. Nothing outside `spec/` and `.planning/` changed, no package was added, and `pnpm-lock.yaml`, `package.json` and `packages/devtools/package.json` are untouched.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 18: BEH-QD-811 to BEH-QD-814 and INV-QD-435 and INV-QD-436 are named by ADR-QD-208, the CCR-QD-487 row and the ADR-QD-208 traceability row as plain ids, to be defined and linked there; `Unused: BEH-QD-815` stands. Requirements CPRO-05 and WX-02 are not marked complete; they close at verification.

## Self-Check: PASSED

- `spec/decisions/208-the-configure-prologue-owns-the-held-input.md` exists; commits `5d730c9a` and `25012c24` are ancestors of HEAD, each holds exactly its table's paths and the one trailer.
- `records`, `scan-ids`, `scan-forbidden`, `spec:verify` and `check-doc-examples.mjs` exit 0.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-28*
