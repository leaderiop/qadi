---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 18
subsystem: spec
tags: [behaviors, invariants, traceability, configure-prologue, pair-writer, failure-memo, spec]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: ADR-QD-208, its six notes, the CCR-QD-487 row and the ADR-QD-208 traceability row (plan 17), and the five code commits the records state
provides:
  - BEH-QD-811 to BEH-QD-814 in spec/behaviors/28-devtools-screens.md (Rev 1.85), after BEH-QD-800
  - INV-QD-435 and INV-QD-436 in spec/invariants.md (Rev 1.240), after INV-QD-434
  - nine records restated in place, each with one amendment blockquote (BEH-QD-773, BEH-QD-745, BEH-QD-636, BEH-QD-733, BEH-QD-755, BEH-QD-616, INV-QD-403, INV-QD-404, INV-QD-420)
  - the traceability rows and test-map rows grown in place (Rev 1.340), and the CCR-QD-487 row grown in place (README Rev 1.421)
affects: [QD-95 plans 19 to 21 (the review round and the close read these records)]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: eba9a2d0cca4f265d6d272d5077569bc4588e94a
plan_head_after: 684ad7a01fbef054ac471e3eb16961480aaf4889
commits: 1

actuals:
  tokens: 70000
  tasks: 3
  commits: 1

tech-stack:
  added: []
  patterns: ["a record restated in place with one banner opening exactly the amended shape, its title kept so every link holds", "an enforcement paragraph that says no standing gate scans for the rule, as INV-QD-430 does for the join"]

key-files:
  created: []
  modified:
    - spec/behaviors/28-devtools-screens.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "BEH-QD-815 stays Unused and INV-QD-419 stays byte-identical to phase_base; the CCR-QD-487 row says both"
  - "BEH-QD-742 and BEH-QD-583 were re-read and left as they were: the one row BEH-QD-742 cites for the prologue (CP7) keeps its title and the sentence about it stays true, and BEH-QD-583 names no removed mechanism"
  - "INV-QD-436 states honestly that no test of its own pins a Failed carrying no key; Gates.ts is left as it was"

requirements: [CPRO-05, WX-02]
requirements-completed: []

duration: 15 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 18: The configure prologue's cell, the pair writer and the failure memo, stated in the spec Summary

**BEH-QD-811 to BEH-QD-814 and INV-QD-435 and INV-QD-436 state the prologue's owned cell, a nested configure, the pair writer and the per-source failure memo, nine records that named the old mechanisms are restated in place, and the traceability and change rows are grown in place.**

## Performance

- **Duration:** about 15 min
- **Started:** 2026-11-28T00:24:24Z
- **Completed:** 2026-11-28
- **Tasks:** 3
- **Files modified:** 4 under `spec/`, nothing else

## Accomplishments

- **Defined, new (date 2026-11-28, each document bumped once):**
  - BEH-QD-811 The configure prologue holds each feed's inputs (written only in `configure`, between the sameness and the steps; read only through `held()`; after close nothing past the guard runs and nothing is held; a fresh rule literal naming a writer, a reader or a closed flag is a compile error at the call).
  - BEH-QD-812 A configure nested in a step decides what each feed holds.
  - BEH-QD-813 An unchanged two-part snapshot publishes nothing and builds nothing (a third field and a key named twice are each a compile error at the call).
  - BEH-QD-814 Each gates source keeps its previous failure while its key repeats (compares the key never the reason, forgets it every read, states an unreadable key as one key).
  - INV-QD-435 A feed holds no copy of its inputs; INV-QD-436 The unchanged-pair rule and the kept-failure rule are each stated once. Both Enforcement paragraphs name the closure, the tests and the phase check's `shape` mode, and say no standing gate scans the feeds, as INV-QD-430 says for the join.
- **Restated in place, each with one blockquote opening exactly `> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).**`, no title changed:** BEH-QD-773 (requirements and Pinned by restated for the cell, "the order of the calls" dropped; title kept), BEH-QD-745, BEH-QD-636 (the CP5 and CP1 parentheticals say what the retargeted rows assert), BEH-QD-733 (its gate is the rule's sameness `(a, b) => sameFields(a, b) && watchFailure === undefined`, run by the prologue), BEH-QD-755 (the unchanged pair is `makePairWriter`), BEH-QD-616 (the failure key is `makeFailureMemo`; Pinned by adds `GatesFeed.failures.test.ts`), INV-QD-403, INV-QD-404 and INV-QD-420 (Source and Enforcement name `configure`'s own lines over the owner's `closed` and the closure-local cell, and add the `ConfigurePrologue.tst.ts` and `CH` rows).
- **Re-read:** BEH-QD-742 and BEH-QD-583 unchanged (neither names a removed mechanism); INV-QD-419's section byte-identical to `phase_base`.
- **Traceability (Rev 1.340, grown in place):** the §1 rows of BEH-QD-811 to BEH-QD-814 after BEH-QD-800's, the §2 rows of INV-QD-435 and INV-QD-436 after INV-QD-434's, the BEH-QD-773, BEH-QD-755, INV-QD-357, INV-QD-403, INV-QD-404, INV-QD-420 and ADR-QD-200 rows re-pointed, the `ConfigurePrologue.test.ts` test-map row re-pointed from the recording rule to what CP1 to CP8 assert, new test-map rows for `ConfigurePrologue.tst.ts`, `ConfigureHeld.characterisation.test.ts`, `GatesFeed.failures.test.ts` and `ExternalStore.pairWriter.test.ts`, the `ExternalStore.tst.ts` row extended, and BEH-QD-811 to BEH-QD-814 added to the Devtools Screens document line.
- **CCR-QD-487 row (README Rev 1.421, grown in place):** names `spec/behaviors/28-devtools-screens.md` Rev 1.85 and `spec/invariants.md` Rev 1.240 with every record defined, restated and re-read, and the traceability rows; `Unused: BEH-QD-815` and `INV-QD-419 re-read, unchanged` stand.
- **Unused list:** BEH-QD-815 (defines nothing, as the row says).

## Task Commits

1. **Task 1: Tracer, BEH-QD-811 and INV-QD-435 written, bumped and traced** - no commit of its own; the plan's one commit is Task 2's, and `records` read the tracer end to end before the rest was written
2. **Task 2: The remaining new records, the restatements, the re-pointed rows** - `684ad7a0` (docs)
3. **Task 3: Read the restated records against the tree and write the summary** - no commit of its own; the read found no false sentence, and this summary lands with the plan metadata

**Plan metadata:** the docs commit that holds this summary, STATE.md and ROADMAP.md.

## Files Created/Modified

- `spec/behaviors/28-devtools-screens.md` - Rev 1.85: BEH-QD-811 to BEH-QD-814 new, six behaviours restated
- `spec/invariants.md` - Rev 1.240: INV-QD-435 and INV-QD-436 new, three invariants restated
- `spec/traceability.md` - Rev 1.340 (not re-bumped): the rows above
- `spec/README.md` - Rev 1.421 (not re-bumped): the CCR-QD-487 row

## Decisions Made

- Date used for every bump and banner: **2026-11-28**, as plan 17 did.
- Banners sit as the document's earlier banners do: in the header blockquote after the Decision, Scope and Invariant lines for the behaviours that had none or a top one, after the last amended blockquote for BEH-QD-636, and before **Related** for the invariants.
- No banner contains the words of the pinned-by or enforcement label, so the earlier records check reads the real paragraph (see the deviation below).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The BEH-QD-773 banner held the words Pinned by, which 87-check.mjs records read as the pinned-by paragraph**
- **Found during:** Task 2 (the `95-earlier-checks.mjs` run after the commit printed `87-check.mjs records: expected exit 0, got exit 1: BEH-QD-773 names no test file in a Pinned by paragraph`)
- **Issue:** the banner said the record "and its Pinned by listed the order of the calls"; the orchestrator's note about plan 08 named exactly this failure, and I missed it in my own banner.
- **Fix:** reworded the banner to "and listed the order of the calls as one thing a row asserts", then amended the one plan commit in place (nothing was pushed), so the subject still appears once.
- **Files modified:** `spec/behaviors/28-devtools-screens.md`
- **Verification:** `95-earlier-checks.mjs` re-run: `90 runs, all match their rows`; `records --close` exit 0; the commit judge, `trailers` and `stray` pass on `684ad7a0`.
- **Committed in:** `684ad7a0` (the first form of the commit, `f9d91ea9`, is no longer reachable from HEAD)

**2. [Plan wording] The pair writer's rows are PW1 to PW7, not PW1 to PW6**
- **Found during:** Task 2 (reading `ExternalStore.pairWriter.test.ts`)
- **Fix:** BEH-QD-813, INV-QD-436 and the test-map row cite PW1 to PW7, as ADR-QD-208 does; `records --close` checks each row id against a title.

---

**Total deviations:** 1 auto-fixed (1 bug) and 1 wording correction against the plan's row count
**Impact on plan:** none; the commit is the planned one with the planned subject and paths.

## Issues Encountered

None beyond the banner above. `95-earlier-checks.mjs` after the commit: 90 runs, all match their rows (the `93-check.mjs records` and `94-check.mjs records` runs print the README's three and two Change History entries, as the ledger expects).

## Verification

- `95-check.mjs records` (Task 1) and `records --close` (Tasks 2 and 3, and again after the amend): exit 0, including `node scripts/check-doc-examples.mjs` and `pnpm spec:verify:strict`.
- `95-check.mjs scan-ids`, `scan-forbidden`, `commit`, `trailers` and `stray`: pass.
- Task 3's hand read: every quoted title and row range exists in the file it names (the judge reads them mechanically); each type claim says what is refused at the call (BEH-QD-811's rule literal refusals pinned by three `@ts-expect-error` titles, BEH-QD-813's third field and repeated key pinned by two); the record text names no removed mechanism outside its banner.

## Known Stubs

None.

## Threat Flags

None. Only `spec/` and `.planning/` changed; no package, lockfile or `package.json` was touched.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 19: every record the phase moves is stated or restated, traced and counted. Requirements CPRO-05 and WX-02 are not marked complete; they close at verification.
- Open for the review round, not edited here: INV-QD-436 says no test of its own pins that a public `Failed` carries no key.

## Self-Check: PASSED

- The four spec files exist and hold `## BEH-QD-811:`, `## BEH-QD-814:`, `## INV-QD-435:` and `## INV-QD-436:`; commit `684ad7a0` is an ancestor of HEAD, holds exactly the four paths and the one trailer.
- `records --close`, `scan-ids`, `scan-forbidden` and `95-earlier-checks.mjs` pass.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-28*
