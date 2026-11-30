---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 08
subsystem: testing
tags: [earlier-phase-checks, ledger, rehearsal, planted-clone, computed-rows, records-judges, red-evidence]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-earlier-checks.mjs with its ten computed rows and seven SUBJECT keys (plan 07), the scratch and variant modes of 97-check.mjs (plans 03 to 06)"
provides:
  - "the ledger rehearsed on a clone with every table commit that touches a file an earlier check reads planted in its own commit; one prediction falsified (seven traceability rows) and corrected in one reviewed commit"
  - "ten computed rows measured at the final planted state: exactly the ten moved, no fixed row moved, 121 of 121 matching"
  - "the ledger seen failing three ways under ## Plan 08 of 97-RED-EVIDENCE.md"
  - "a finding for plan 15: ADR-QD-020 has no Document Control table, so the plan's bump of it cannot be made, and the form that satisfies both the phase's own records judge and the ledger"
affects: [97-09, 97-12, 97-15, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 1e1f6b39
plan_head_after: e64768d6
commits: 2
correction_commit: 60c57e25
evidence_commit: e64768d6

actuals:
  tokens: 3600
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a ledger prediction tested by planting each table commit in its own clone commit, with the exact subject and the files the later plan's file list names, before the real commit exists", "a falsified row is corrected by adding the lines the measurement shows and the self-test case that pins their count, never by widening a row"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-08-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-earlier-checks.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "The behaviours commit adds seven lines to Phase 96's records row that plan 07's plant had not made: one `spec/traceability.md:<n> adds a row for <id>, which is not a reserved id` for each of BEH-QD-821 to BEH-QD-825 and INV-QD-439 and INV-QD-440, because plan 15 adds those rows to the traceability matrix in that commit. Phase 94's and Phase 93's rows do not read table rows and did not move."
  - "The plant of the move edits every file plan 12's list names (twenty source and test files, the overview, the install probe and the rows ledger), not only the three the plan's task text names, because the pinned rows of Phases 90 and 91 move by exactly the test files the move edits."

requirements-completed: []
requirements-addressed: [WX-01, WX-06]

duration: about 40 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 08: The earlier-phase rehearsal Summary

**The ledger was rehearsed on a scratch clone with ten planted commits. Nine of the ten rows held as plan 07 predicted; the tenth, Phase 96's `records` row, gained seven traceability lines the first plants had not made, and `97-earlier-checks.mjs` was corrected in one reviewed commit. The corrected ledger exits 0 at every planted state and exactly the ten computed rows moved. The ledger was then seen failing three ways.**

## Performance

- **Tasks:** 2 (the rehearsal and the evidence)
- **Commits:** `60c57e25 chore(97-08): correct the earlier-phase ledger the rehearsal falsified` and `e64768d6 docs(97-08): record the earlier-phase checks seen failing` (the `commit` judge accepts both: one trailer, the stated paths only)
- **Files:** one script edited (12 lines), the evidence file grown by one `## Plan 08` section (37 lines), this summary

## Task 1: the planted clone, the ledger after each commit

The clone was `97-check.mjs scratch rehearse --clone HEAD` (a shared clone of `1e1f6b39` on `arch-wave-17`, with its own local `arch-wave-16` and the package `node_modules` copied). Each planted commit carried its table subject byte for byte and the one trailer. After each plant I ran the ledger (`97-earlier-checks.mjs`, exit status) and `--measure` (every run as a row), and compared the measure with the one before it row by row. The plants were made in this order, which is not the landing order (the rule before the pin); the verdict did not depend on it.

| # | Planted commit | Edits | Exit | What moved (and nothing else) |
| - | -------------- | ----- | ---- | ----------------------------- |
| 0 | none (the base) | | 0 | 121 runs match |
| 1 | `SUBJECT.rule` (the tracer) | one line in `AGENTS.md`, one stub `RULES` entry in `scripts/check-house-style.mjs` | 0 | `96 rule` 0 to 1: `scripts/check-house-style.mjs has 21 RULES entries, not the base's 19 and the one new entry` and `AGENTS.md adds 2 lines against phase_base, not the one sentence of section 13`; `96 unchanged` 0 to 1: `AGENTS.md adds 2 lines against phase_base, not 1` |
| 2 | the pin, `test(97-09): pin the signature and acted rows against the port and the span` (no key) | the new `LeafRowAgreement.test.ts`, a line in `97-ROWS.md` | 0 | nothing: the measure is identical |
| 3 | `SUBJECT.move` | one occurrence of `signatureAnswerFromSignatures` renamed in `surface.test.ts`, `spec/overview.md` and `scripts/check-package-install.mjs`; a trailing comment line in each of the 20 files of plan 12's list (`SignatureMatch.ts`, `LeafNeeds.ts`, `SignatureHistory.ts`, `DecisionHistory.ts`, `PortAccess.ts`, `Walk.ts`, `index.ts`, `ScopedLeaf.ts`, `Predicate.ts`, `Remedies.ts`, the five tests, the three type tests, `fixtureJudgement.ts`, `LeafRowAgreement.test.ts`) | 0 | `90 pinned` and `90 --all-applied` +7 lines (`DecisionHistory.test.ts`, `DecisionHistory.tst.ts`, `LeafNeeds.tst.ts`, `PortRemote.test.ts`, `SignatureHistory.test.ts`, `SignatureHistory.tst.ts`, `fixtureJudgement.ts`, each `differs from its base text at line <n>`); `91 pinned` and `91 --all-applied` +9 (the same seven and `LeafNeeds.test.ts`, `PortFacts.characterisation.test.ts`); `96 unchanged` +1 (`spec/overview.md differs from phase_base`). The sources, `surface.test.ts`, the barrel and the install probe moved no row |
| 4 | `SUBJECT.changesets` | the two new changesets and a stand-in line in the pending `core-signature-answer-from-signatures.md` | 0 | `96 changesets` 0 to 1, four lines: `3 changesets are added since phase_base, not one`, the two new files each `is not .changeset/react-gate-kind-facts-beside-gate-kind.md`, and `.changeset/core-signature-answer-from-signatures.md is a .changeset/ path changed since phase_base besides the one the phase adds` |
| 5 | `SUBJECT.decision` | a stand-in ADR-QD-210 with its pinned Status, its index entry, the CCR-QD-489 README row and the ADR-QD-210 traceability row; `spec/README.md` 1.422 to 1.423 and `spec/traceability.md` 1.341 to 1.342 through `spec-revise` | 0 | `93 records` (README and traceability revision lines name `1.423` and `1.342`, size stays 8); `94 records` +2 (`defines ADR-QD-210` in the document and in the index) and the two revision lines swapped; `96 records` 0 to 1 (README and traceability each `gained 2 ... entries` and `moves its Revision ... not by one step`, `adds a row for CCR-QD-489`, `adds a row for ADR-QD-210`, the two defined-id lines) |
| 6 | `SUBJECT.amendments` | one dated note `> **Note (2026-11-28, ADR-QD-210, CCR-QD-489).**`, a `; amended 2026-11-28 (ADR-QD-210: …)` Status clause and an index clause on each of ADR-QD-020, 058, 094, 167 and 189, each bumped once by `spec-revise` except ADR-QD-020 (see the finding below); the README row grown in place | 0 | `94 records` +5 and `96 records` +5 (one `opens a dated note that is not exactly its record shape` line per decision, 020 to 189 in order); `93` unmoved |
| 7 | `SUBJECT.behaviours` | BEH-QD-821 to BEH-QD-825 after BEH-QD-717 and three amended banners in `06-services.md`, a rename line in `29-devtools-simulator.md`, INV-QD-439 and INV-QD-440 and five amended banners in `invariants.md` (INV-QD-353, 057, 354, 397, 398), the seven traceability rows, each of the three documents bumped once, README grown in place | 1, then 0 after the correction | `93 records` revision lines name `1.242` (size 8); `94 records` 50 to 72 in all (the three banners, the invariants' banners and defined ids, BEH-QD-821 to 825, INV-QD-439 and 440, the revision and dated-note lines swapped); `96 records` +24. The first run exited 1: see the falsified prediction |
| 8 | `SUBJECT.upgrade` | a stand-in section appended to the upgrade guide | 0 | nothing: the measure is identical |

Over the whole rehearsal (the base against the last state) exactly ten rows differ: `90 pinned`, `90 --all-applied`, `91 pinned`, `91 --all-applied`, `93 records`, `94 records`, `96 rule`, `96 unchanged`, `96 records` and `96 changesets`, the ten computed rows. No fixed row moved and no row appeared or vanished (121 of 121 labels in both).

### The falsified prediction, and its correction

At stage 7 the ledger exited 1 with seven `unexpected reason` lines, all in Phase 96's `records` row:
`spec/traceability.md:<n> adds a row for BEH-QD-821, which is not a reserved id`, and the same for BEH-QD-822, BEH-QD-823, BEH-QD-824, BEH-QD-825, INV-QD-439 and INV-QD-440.

- **Cause:** Phase 96's records judge prints one line for each table row a commit adds to `spec/traceability.md` whose first cell is an id it does not reserve (it does so for the ADR-QD-210 row already). Plan 15 adds those seven rows in the behaviours commit (the heading with one row for each of the five behaviours, and the §2 rows of the two invariants); plan 07's plant of that commit had not added them. Phase 94's judge reads no table row and did not move; the restated rows of existing ids (INV-QD-354, 397, 398, 057, the module-map line) are revisions of rows the base holds and print nothing.
- **Correction (`60c57e25`):** the seven lines added to the `records96` behaviours change in `97-earlier-checks.mjs`, one self-test case that pins them (each once in 96, none in 94, and 93 stays 8 lines), the count of the existing size case moved from 17 to 24, and two header lines stating the cause. Nothing was widened: the row still lists each reason, and the lines are those the measurement printed.
- **Repeated:** with the corrected script the ledger exits 0 at the final state (121 of 121), after the upgrade-guide plant (identical measure), and `--self-test` prints `self-test: 93 passed` (92 and the one new case); `oxlint` exits 0.

The other nine predictions held at their first run, including the two the orchestrator flagged: the records rows of 93 and 94 with plan 15's five notes, three banners in `06-services.md` and five in `invariants.md` (INV-QD-353 taking the same opener, as plan 15 and `records --close` require), and the 90 and 91 pinned rows with plan 12's file list.

## Task 2: the ledger seen failing three ways

Each on a fresh `scratch --clone` of `60c57e25` (the commit that holds the corrected ledger, with its own local `arch-wave-16`), the run rooted at the clone, recorded by `97-check.mjs variant --plan 08` at exit 1 under `## Plan 08` of `97-RED-EVIDENCE.md`.

| Token | Edit | Failing text |
| ----- | ---- | ------------ |
| `earlier-fixed-row` | one character removed from the comment on line 121 of `packages/core/test/PortAccess.test.ts`, committed as `test(97-99): an unrelated edit of a held comment` | the four pinned rows (`90`, `90 --all-applied`, `91`, `91 --all-applied`) each print `unexpected reason "packages/core/test/PortAccess.test.ts: differs from its base text at line 121"` |
| `earlier-computed-unkeyed` | the rehearsal's rule edit committed under `chore(97-11): keep the signature row's leaf-ness a standing rule` | the two computed rows read as moved with no key: `96-check.mjs rule: expected exit 0, got exit 1: scripts/check-house-style.mjs has 21 RULES entries, not the base's 19 and the one new entry` and `96-check.mjs unchanged: expected exit 0, got exit 1: AGENTS.md adds 2 lines against phase_base, not 1` |
| `earlier-subject` | the move row of the clone's `97-01-PLAN.md` table reworded (`the answer of a fixture judgement`) | `the subject is not in the table of 97-01-PLAN.md: refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives`, before any run |

`97-check.mjs evidence --plan 08 earlier-fixed-row earlier-computed-unkeyed earlier-subject` and the `commit` judge for each of the two commits exit 0. `scratch-clean` removed the scratch root and `scratch-clean --check` passes; the ledger on the tree exits 0 (`121 runs, all match their rows`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The ledger's `records` row of Phase 96 omitted the seven traceability rows the behaviours commit adds**
- **Found during:** Task 1, `SUBJECT.behaviours` planted with plan 15's traceability rows
- **Issue:** the prototype plant of plan 07 had not added the BEH-QD-821 to BEH-QD-825 and INV-QD-439 and INV-QD-440 rows to `spec/traceability.md`, so the row ended seven lines short of what the real commit prints.
- **Fix:** the seven lines, one self-test case and the new count in `97-earlier-checks.mjs` (above); no row widened.
- **Files modified:** `97-earlier-checks.mjs`
- **Commit:** `60c57e25`

**Total deviations:** 1 auto-fixed (Rule 1). **Impact:** none beyond the one commit the plan provides for; nothing earlier was edited and no scratch file is left.

The plan's task text names three files for the move plant (`surface.test.ts`, `spec/overview.md`, `scripts/check-package-install.mjs` with comment edits in three sources); I planted every file plan 12's list names, since plan 12's list, not the three, decides which pinned rows move. The result is the one plan 07 predicted.

## Findings the next plans must know

- **Plan 15, ADR-QD-020 cannot be bumped as the plan says.** `spec/decisions/020-decision-history-port.md` has the old header (`> **Status:** Accepted`, `> **Date:**`) and no Document Control table, so `scripts/spec-revise.mjs` refuses it (`has no Revision / Change History rows`). With the note and a Status clause but no bump, `97-check.mjs records` prints `spec/decisions/020-decision-history-port.md:<n> holds a dated note and ... was not revised since phase_base` and `the Status of ADR-QD-020 does not end with ; amended <date> (ADR-QD-210: …)`. What passed both `97-check.mjs records` and the ledger in the rehearsal: replace the two header lines with a Document Control table at `Revision 1.0`, the Status row carrying the `; amended <date> (ADR-QD-210: …)` clause, and exactly one Change History entry dated the day of the edit (`1.0 (<date>): a Document Control table, and a dated note on the move of the signature and acted rows (ADR-QD-210, CCR-QD-489)`), no `spec-revise` call. A table at 1.0 followed by a bump to 1.1 gives two entries, which `records` refuses (`gained 2 Change History entries ... not one`) and which moves the 93, 94 and 96 rows by one line each. The other four decisions (058, 094, 167, 189) have the table and bump normally. The ledger does not depend on which form plan 15 chooses (the line number is `<n>`); `records` does.
- **Plan 12:** the 90 and 91 pinned rows move by the test files of plan 12's list that those checks hold (seven and nine). A file added to that list that a pinned check also holds adds a line; the real commit is the reconciliation's input (plan 18).
- **Plan 15:** the rows of the traceability matrix for the new behaviours and invariants are counted by Phase 96's row (7 lines); a new row for any other id that is not in the reserved list prints another line. The restated rows of ids the base holds print none.
- A full run of the ledger takes about 50 s; `--measure` the same.

## Known Stubs

None. The stand-in text lives only in scratch clones that are removed.

## Threat Flags

None. No file outside `.planning/` changed in the repository; every rehearsal and variant ran in a scratch clone.

## Self-Check: PASSED

- `97-earlier-checks.mjs`, `97-RED-EVIDENCE.md` and this summary exist; `60c57e25` and `e64768d6` are ancestors of HEAD, each the only commit with its subject, each ending with the one trailer (`97-check.mjs commit` exits 0 for both).
- The ledger on the tree exits 0 (`121 runs, all match their rows`), `--self-test` prints `self-test: 93 passed`, `oxlint` exits 0, `evidence --plan 08` for the three tokens exits 0, `scratch-clean --check` passes, and no file outside the two touched is modified.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
