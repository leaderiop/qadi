---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 18
subsystem: spec
tags: [adr, records, amendments, spec-revise, scan-ids]
requires:
  - phase: QD-94 plans 12, 13, 15
    provides: the three folds and their commit shas (56f6175, 8e03b44, 6fdb878) and madge counts (246, 245, 244)
  - phase: QD-94 plans 09, 10
    provides: the predicted records versions (README 1.420, traceability 1.339)
provides:
  - ADR-QD-207 at Revision 1.0, indexed, with its CCR-QD-486 row and traceability row
  - eight dated notes on ADR-QD-161 (1), ADR-QD-190 (3), ADR-QD-202 (3) and ADR-QD-204 (1), each directly after the passage it amends
  - the four amended index statuses and Document Control status lines
  - scan-ids reading a Change History row by the entry a bump adds
affects: [QD-94 plan 19, QD-94 plan 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: d9bd618fc15cd65bfb3ef038d7bd9beb0c64cb17
plan_head_after: 55e1749460b8faaff5f955e317e324e961a53eca
commits: 3

actuals:
  tokens: 21000
  tasks: 2
  commits: 3

tech-stack:
  added: []
  patterns: ["a decision that reverses a recorded reason is a new ADR plus dated notes beside each superseded sentence, one bump per document"]

key-files:
  created:
    - spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md
  modified:
    - spec/decisions/index.yaml
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md
    - spec/decisions/190-an-audit-row-is-a-value-only-its-codec-makes.md
    - spec/decisions/202-one-admission-step-for-a-hosts-audit-batch.md
    - spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "ADR-QD-190's three notes sit at column 0, not indented inside the numbered items, because the records check counts a note by its first column; the list restarts at the next item (decided autonomously)"
  - "ADR-QD-190's third note stands after decision 5's existing amendment and says that every earlier reading of CodecMade.ts, isCodecMade and the codec's record in decisions 3 and 5 and the fourth amendment is to be read as the two new declarations (decided autonomously)"
  - "ADR-QD-204's note adds the three folds as candidates g, h and i directly after the table, continuing its lettering"
  - "The four ADRs' own Document Control Status lines mirror the index clause, as Phase 93's date-the-status fix did (decided autonomously)"
  - "The traceability ADR-QD-207 row names BEH-QD-806, BEH-QD-807, INV-QD-433 and INV-QD-434 as plain ids; plan 19 writes those statements and links them"

requirements-completed: []

duration: 20 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 18: The cycle-dodge fold decision and the notes it makes necessary Summary

ADR-QD-207 records the three folds (rows fragment, codec-made record with its one guard, unwritten row) with the madge verdict table, the `WeakSet<object>` and `effect`-set measurements, the one-copy limit and the identity pin, and eight dated notes point ADR-QD-161, ADR-QD-190, ADR-QD-202 and ADR-QD-204 at it.

## Accomplishments

- Task 1, `b588f4df` `docs(94-18): record the cycle-dodge fold decision`: ADR-QD-207 in ADR-QD-206's format (Document ID, Revision 1.0, Status `Accepted — amends ADR-QD-161, ADR-QD-190, ADR-QD-202 and ADR-QD-204; keeps ADR-QD-037 and ADR-QD-099`, Change History `1.0 (2026-11-27): new (ARCH-141, CCR-QD-486)`), with Context, Decision (three folds and their order, the module-private record, the one guard and its exact claim, the unwritten row over the real union, the identity pin, the madge table with the three shas), What enforces it, Consequences and Alternatives considered. The index entry, the CCR-QD-486 row (`changeset: patch`, `No export changes`, `Unused: BEH-QD-808, BEH-QD-809, BEH-QD-810`) and the ADR-QD-207 traceability row. README bumped once (1.419 to 1.420) and traceability once (1.338 to 1.339), as predicted.
- Task 2, `55e17494` `docs(94-18): amend the decisions the folds make false`: ADR-QD-161 1.7 (one note at decision 3, also answering its first rejected alternative), ADR-QD-190 1.9 (notes under the second amendment's decision 1, its decision 6 and the third amendment's decision 5), ADR-QD-202 1.1 (notes at decision 1, decision 6 and the record line), ADR-QD-204 1.1 (a note with candidates `g`, `h`, `i` and the shas under the verdict table). Each opens exactly `> **Note (2026-11-27, ADR-QD-207, CCR-QD-486).**`. The four index statuses and the four Document Control statuses gain `; amended 2026-11-27 (ADR-QD-207: …)`. The CCR-QD-486 row is grown in place to name the four ADRs at their revisions.
- The grep of `spec/decisions/` for `CodecMade`, `markCodecMade`, `isCodecMadeRow`, `UnwrittenRow` and `UnwrittenTag` found hits only in ADR-QD-161, ADR-QD-190 and ADR-QD-202 (plus ADR-QD-207's own account); no other decision needed a note and ADR-QD-037 has none.
- Checks after each commit: `records`, `scan-ids`, `commit` (both subjects), `trailers` (43 commits), `unchanged` (15 paths), `94-check.mjs --self-test` (570 passed), `94-earlier-checks.mjs` (82 runs, all match), `check-doc-examples.mjs` (122 blocks compile), `spec-revise --check`, `pnpm spec:verify:strict` (21 pass, 0 fail), `check-api-surface.mjs` (943), `scratch-clean --check`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `scan-ids` judged a spec document's whole Change History row**
- **Found during:** Task 1, running `94-check.mjs scan-ids` after the README bump.
- **Issue:** `spec-revise` rewrites the single `> | Change History |` line, which spans every older entry, so the whole line is an added line; README's older entries hold historic wording (a decision number and "no longer") and `scan-ids` refused them. The plan's own acceptance (`scan-ids` exits 0) and every later bump in the phase were unreachable. Phase 93's check reads only the newest entry of such a row; the phase's own `scan-ids` had no such rule.
- **Fix:** `judgeIds` in `94-check.mjs` reads a `spec/` Change History row by its first entry (before `<br>`), the entry the bump adds; the older entries are history, not added text. Three self-test cases pin it (older entries pass, the newest entry is judged, a row outside `spec/` is read whole). The self-test is 570 passed. The commit subject is listed in `STRAY_EXPLAINED` with the one path it touches, as that table's doc describes.
- **Seen failing:** a committed README newest entry naming a decision number, in a scratch clone, fails `scan-ids` (block `### scan-ids: a Change History row's newest entry names a decision number` under `## Plan 18` of `94-RED-EVIDENCE.md`); with the fix removed, the three new self-test cases fail.
- **Files modified:** `94-check.mjs`, `94-RED-EVIDENCE.md`
- **Commit:** `f8125dc9` `chore(94-18): read a Change History row by its newest entry in scan-ids` (the evidence block is in the metadata commit).

**Total deviations:** 1 auto-fixed (1 blocking). **Impact:** the phase check is now correct for the later plans that bump spec documents (19 and 22); no shipped file changed.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md` exists.
- Commits `b588f4df`, `f8125dc9` and `55e17494` are ancestors of HEAD, each ends with exactly one trailer, and `94-check.mjs commit` accepts both table subjects.
