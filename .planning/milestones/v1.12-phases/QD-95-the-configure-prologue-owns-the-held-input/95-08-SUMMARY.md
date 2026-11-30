---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 08
subsystem: testing
tags: [phase-check, earlier-phase-ledger, rehearsal, planted-clone, records-judges]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: 95-earlier-checks.mjs with its ten computed rows (plan 07), the scratch and variant modes of 95-check.mjs (plans 03 to 06)
provides:
  - the ledger rehearsed on a planted clone through the eight planted commits, one falsified prediction corrected (five stale banners of Phase 94 in the invariants), self-test 92 passed
  - the real cause of plan 07's 87-check.mjs records exit 1
  - the ledger seen failing three ways (ledger, computed, rehearsal) under ## Plan 08
affects: [QD-95 plans 09 to 20]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 4fba926070d8405bb22007cc7274aedddb935bfc
plan_head_after: 427fbac3aaab3b72ebd6dbbbd557b07811180eec
commits: 2
phase_check_commit: e8412b03

actuals:
  tokens: 2700
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a ledger prediction tested on a planted clone before the real commits exist", "a falsified row replaced by the measured reasons with its own self-test case, never widened"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-earlier-checks.mjs
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "the correction keys five reasons on the behaviours subject and states them exactly (note date 2026-11-27, the invariants' revision, a count of five); the rows were not widened"
  - "the real cause of the 87 finding is a restated-record banner that contains the words Pinned by or Enforcement: ahead of the real paragraph, not the shape of a real records commit"

requirements: [WX-01, WX-06]
requirements-completed: []

duration: long, across one context compaction
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 08: The earlier-phase rehearsal Summary

**The ledger was rehearsed on a `git clone --shared` clone with all eight planted commits and exited 0 after seven of them. The eighth (the behaviours commit) falsified two rows, which now state five Phase 94 banner lines exactly. `87-check.mjs records` is green on a commit shaped like the real one.**

## Accomplishments

### Task 1: the planted clone, the ledger after each commit

The clone was `<S>/rehearsal/repo` (S under `$TMPDIR/qd95`), on `arch-wave-17` with a local `arch-wave-16` (the 94 rows refuse without that branch). Each commit carried the table subject byte for byte, the one trailer, and content written from its plan's action (the prototype diff was the reference for the code moves). The scratch directory is removed.

| # | Planted commit (table subject key) | Ledger exit | What moved, as predicted |
| - | ---------------------------------- | ----------- | ------------------------ |
| 0 | none (the base) | 0 | nothing (90 runs match) |
| 1 | `test(95-09)` base pins | 0 | no row moves (`ConfigureHeld.characterisation.test.ts`, `GatesFeed.failures.test.ts`) |
| 2 | `refactor(95-11)` pair writer | 0 | the six pinned rows (87, 88, 90, 90 `--all-applied`, 91, 91 `--all-applied`) gain `ExternalStore.tst.ts: differs from its base text at line <n>` |
| 3 | `refactor(95-12)` prologue move | 0 | `87 prologue-shape` goes to exit 1 with the two `makeConfigure never calls held(` and `hold(` reasons; the five other pinned rows gain `ConfigurePrologue.test.ts`; `92 gatesfeed-body-held` gains the body reason; `feeds-supply-only-engine` and `built-feeds-once` stay exit 0 |
| 4 | `refactor(95-14)` gates publish | 0 | `92 gatesfeed-body-held` gains the `./ExternalStore.ts` import reason |
| 5 | `refactor(95-15)` memo | 0 | `92 gatesfeed-body-held` gains the new `effect/Result` import reason |
| 6 | `docs(95-17)` decision | 0 | `93 records` and `94 records` lines for the index, the matrix, the born decision |
| 7 | `docs(95-17)` amendments | 0 | `94 records` six dated-note lines |
| 8 | `docs(95-18)` behaviours | 1 (falsified), then 0 after the correction | see below |

The planted code was checked as it was written: vitest over the planted feed, prologue and pair-writer tests passed (6 files, 121 tests; 37 for the gates feed after the publish and memo commits), and `95-check.mjs shape --stage pair|prologue|publish|memo`, `comments`, `rows`, `net-held` and `records` passed on the plants. `tsc` could not be used in the clone (package libraries unbuilt, TS6305), so the planted code was not typechecked.

### The falsified prediction and its correction

The behaviours commit (the plan-18 subject) made the ledger exit 1 with ten lines the rows did not hold: five from `93-check.mjs records` and five from `94-check.mjs records`.

- **Cause:** Phase 94 wrote five amended banners in `spec/invariants.md` dated 2026-11-27. Both judges read each against that document's one revision. Once the behaviours commit bumps the invariants on a later day (2026-11-28 here), each judge prints one line per banner. Plan 07's probe ran on 2026-11-27, the same day, so it could not see them.
- **Before:** `records93` held the three `GAINED` lines (index, matrix, invariants) and `records94` held the decision, note and banner lines. Neither held a stale-banner line.
- **After:** `records93` gains `STALE_93` times five and `records94` gains `STALE_94` times five, both keyed on the behaviours subject:
  - `spec/invariants.md: the note is dated 2026-11-27, the revision 1.240 is dated <date>` (the 94 line has `:<n>` after the file).
  - The note date, the revision and the count of five are exact; only the revision's date is `<date>`.
- **Self-test:** 92 passed, from 90. One case is new, which states the five lines, no other commit printing them, a fourth or sixth failing by the count, and a row judged against the other state failing. Three existing cases changed their sizes (8, 21, 31). Four mutations (count 4, the 94 line dropped, the date 2026-11-26, the 93 filter dropped) each failed the self-test.
- **After the correction:** the ledger on the full clone exits 0 ("90 runs, all match their rows"). One run of the corrected script at the amendments state was invalid (the clone was on a detached HEAD, which the 92 and 93 checks refuse), so the corrected script was not re-run at that state; the self-test states that no other commit prints the lines.
- Commit `e8412b03`, `95-earlier-checks.mjs` only, with the one trailer.

### The three records judges after the last commit

`85-check.mjs records`, `87-check.mjs records` and `88-check.mjs records`, run with the clone as cwd, each exit 0 ("the pinned-by lists name tests that exist"). The planted commit kept each record's Pinned by paragraph, restated six behaviours (773, 745, 636, 733, 755, 616) and three invariants (403, 404, 420) with a banner each, and cited only rows that exist in the planted tests (CP1 to CP8, GF1, PW1 to PW3, CH4).

### The real cause of plan 07's `87-check.mjs records` exit 1

Plan 07 attributed it to its probe's banner text, and did not establish which part of it. Measured on the planted behaviours commit with one banner variant at a time, in BEH-QD-636's banner:

| Banner text added | `85` | `87` | `88` |
| ----------------- | ---- | ---- | ---- |
| none (the real shape) | 0 | 0 | 0 |
| contains `Pinned by` | 0 | 1: `BEH-QD-636 names no test file in a Pinned by paragraph` | 0 |
| contains `Enforcement:` | 0 | 1, the same line | 0 |
| contains lower-case `pinned by` | 0 | 0 | 0 |
| contains `**Enforcement**` (no colon) | 0 | 0 | 0 |

`87-check.mjs` takes the first `Pinned by` or `Enforcement:` in a section, up to the next blank line, as the record's pinned-by paragraph. A banner that carries either phrase ahead of the real paragraph is read as that paragraph, and it names no test file. A real records commit moves the row only if it writes one of those two phrases in a restated-record banner. 87 reads BEH-QD-636 and 745 as pinned-kept and 773 as a new behaviour; 85 and 88 read their own lists and did not move.

For plan 18 and plan 20: write the amended banner without `Pinned by` and without `Enforcement:` (a lower-case `pinned by` is safe), and keep each record's own `Pinned by` paragraph. Also, a backticked `hold` in a new test header made `95-check.mjs comments --stage prologue` fail in the plant; the header was reworded.

### Plan 07's unprobed moves

- `87-check.mjs feeds-supply-only-engine` and `built-feeds-once` stayed exit 0 after the prologue move and every later commit, so there is no call-count move to ledger (the plant adopts `makeConfigure(` in the three feeds, one call each).
- The pinned-by lists of 85, 87 and 88 stay green (above).

### Task 2: the ledger seen failing three ways

`## Plan 08` was appended to `95-RED-EVIDENCE.md`, and each variant was run with `variant --plan 08` over the ledger in the clone (exit 1 each):

- `ledger`: the clone reset to the planted pair-writer commit, then a one-line edit to `GatesFeed.ts` under a subject the table does not name; `92 gatesfeed-body-held` exits 1 where its row says 0.
- `computed`: a fresh branch at the planted base pins, the prologue subject planted as an empty commit; `87 prologue-shape` and `92 gatesfeed-body-held` expect exit 1 and got 0, and five pinned rows miss `ConfigurePrologue.test.ts`.
- `rehearsal`: the pair-writer change planted with its subject's `once` changed to `twice`; six pinned rows print `ExternalStore.tst.ts: differs from its base text` that no existing subject predicts.

`scratch-clean` removed the scratch root and `scratch-clean --check` passes; `evidence --plan 08 ledger computed rehearsal` passes; the ledger on the tree exits 0 and the self-test passes 92. Commit `427fbac3` holds `95-RED-EVIDENCE.md` only.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The rows of `93-check.mjs records` and `94-check.mjs records` omitted the five stale banners**
- **Found during:** Task 1, the behaviours commit
- **Issue:** see the falsified prediction above.
- **Fix:** the two rows now state the five lines exactly, keyed on the behaviours subject, with a self-test case.
- **Files modified:** `95-earlier-checks.mjs`
- **Commit:** e8412b03

## Risks and assumptions

- The five lines depend on the day: Phase 94's banners are dated 2026-11-27, so they appear only when the real plan-18 bump is dated another day. If the real commit lands on 2026-11-27 the five lines do not print and the ledger reports them missing; the fix then is a reviewed edit, not a widening. Plan 20 re-measures on the real commit.
- The header comment of `95-earlier-checks.mjs` states the finding in the `behaviours` row's description.
- The planted code was never typechecked, and the planted spec text (BEH-QD-811 to 814, INV-QD-435, 436) is a stand-in; the rows depend on the subjects, the bumped documents, the dated-note shapes and the ids, which the real commits must keep.
- The harness reminder named another model in the trailer; the bound trailer `Claude Opus 5.5` was used on every commit, as the dispatch requires.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `95-earlier-checks.mjs` and `95-RED-EVIDENCE.md` exist; commits `e8412b03` and `427fbac3` are ancestors of HEAD, one path each, each with the single trailer.
- No planted commit reached `arch-wave-17`; the clone and `<S>` were removed (`scratch-clean --check` passes); the local `arch-wave-16` branch is kept.
