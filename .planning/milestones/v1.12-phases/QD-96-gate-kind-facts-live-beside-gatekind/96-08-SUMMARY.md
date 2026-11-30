---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 08
subsystem: testing
tags: [phase-check, earlier-phase-ledger, rehearsal, planted-clone, computed-rows, records-judges]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: 96-earlier-checks.mjs with its three computed rows (plan 07), the scratch and variant modes of 96-check.mjs (plans 03 to 06)
provides:
  - the ledger rehearsed on a planted clone with every table commit that touches a file an earlier check reads, two predictions falsified and corrected in one reviewed commit
  - five computed rows (86 and 91 pinned, 91 all-applied, 93 and 94 records) keyed on five exact subjects
  - the ledger seen failing three ways under ## Plan 08
affects: [96-09, 96-14, 96-17, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: d0910305a359ca2a368922342779ae4454c6364f
plan_head_after: 1fcdf8f0
commits: 2

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a ledger prediction tested on a clone with each table commit planted in its own commit, in history order, before the real commit exists", "a falsified row is replaced by computed rows keyed on the subject that moves it, with a self-test case per subject, never widened"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-earlier-checks.mjs
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The ledger keys five subjects (the test pin, the derivation and the three records commits) and computes five rows from which of them are ancestors of HEAD; no row is widened."
  - "The records rows of 93 and 94 are computed, not fixed: their lines state the Change History counts, the revision the stale banners are read against, the dated notes and the defined ids, each from the subject that adds it."

requirements: [WX-01, WX-06]
requirements-completed: []

duration: about 1 h 30 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 08: The earlier-phase rehearsal Summary

**The ledger was rehearsed on a clone with nine planted states (the base and eight table commits). Both parts of plan 07's prediction were falsified: the pin and derivation commits move the two 91 pinned rows by `changed by` lines the prototype could not show, and the three records commits move the `93` and `94` records rows. `96-earlier-checks.mjs` now computes five rows and exits 0 at every state, the same on commits dated a day apart.**

## Accomplishments

- Commit `5aa0ab7e` (`chore(96-08)`): the correction. The ledger's header states what moves and why; `SUBJECT` gains the pin subject; `CHANGED_91` adds the `changed by` lines; `records93` and `records94` replace the two fixed rows; the self-test grows from 75 to 82 cases (the states of each records subject in every subset, the note counts, the defined ids, the revisions, both directions of a row judged in another state, no row widened).
- Commit `1fcdf8f0` (`docs(96-08)`): `96-RED-EVIDENCE.md` `## Plan 08`, three tokens seen failing.
- The tree runs the corrected ledger to exit 0 (`98 runs, all match their rows`); the rehearsal clone and the variant clone are removed (`scratch-clean --check` passes), and the local `arch-wave-16` branch of the repository was never touched.

## Task 1: the planted clone, the ledger after each commit

The clone was `git clone --shared` of `d0910305` under the scratch root, on `arch-wave-17` with a local `arch-wave-16` made from `origin/arch-wave-16`, `node_modules` linked. Each planted commit carried the table subject byte for byte and one trailer. The edits were: a new `it` in `GateWriter.reconcile.test.ts` (pin); a sentence in `AGENTS.md` and a comment in the house-style script (rule); a comment in each gate source and two new test files (facts); the three test files losing their `wraps` lines, the `["wraps", ...]` row and the renamed title (derivation); a changeset; and the three records commits shaped as plan 17 states them (ADR-QD-209 with its exact Status, its index entry, the README and traceability bumps; ten dated notes, three on ADR-QD-186, four on ADR-QD-140, two on ADR-QD-111, one on ADR-QD-053, each decision bumped once; BEH-QD-816 to BEH-QD-818 after BEH-QD-795, INV-QD-437 and INV-QD-438 after INV-QD-436, the amended banners on BEH-QD-702 and INV-QD-391 with a renamed pinned-by title, the invariants and behaviours bumped).

### What the uncorrected ledger printed (the falsified predictions)

| # | Planted commit | Exit | New lines (unexpected reasons) |
| - | -------------- | ---- | ------------------------------ |
| 0 | none (the base) | 0 | none (98 runs match) |
| 1 | the derivation alone, on the base | 1 | the prototype's three rows held; four more: `91-pinned-check.mjs` and `--all-applied` each print `GateWriter.reconcile.test.ts: changed by <sha> "<subject>", and phase 86's pinned check holds it (only "refactor(91-11): …" may)` and the same for `GateWriter.test.tsx` |
| 2 | `test(96-09)` pin | 1 | the same line for `GateWriter.reconcile.test.ts` naming the pin commit, in both 91 rows |
| 3 | `chore(96-11)` rule | 1 | nothing new |
| 4 | `refactor(96-12)` facts | 1 | nothing new |
| 5 | derivation (with the title rename), then `chore(96-16)` changeset | 1 | the derivation's lines as in 1, nothing from the changeset |
| 6 | `docs(96-17)` decision | 1 | `93 records`: README and traceability gain a fourth entry; `94 records`: the same at three, plus `ADR-QD-209 … is not a reserved id` in the decision file and in the index |
| 7 | `docs(96-17)` amendments | 1 | `94 records`: ten dated-note lines (3, 4, 2, 1 by decision) |
| 8 | `docs(96-17)` behaviours | 1 | `93` and `94 records`: invariants gain an entry and the five stale banners of an earlier phase move from revision 1.240 to 1.241; `94`: BEH-QD-816 to BEH-QD-818 and INV-QD-437 and INV-QD-438 defined, two amended banners opened |

`86-pinned-check.mjs` moved by exactly the prototype's one line, because the 86 check reports a modified file once whoever modified it and the base already reports both other files. The earlier `records` modes that read a pinned-by list (85, 87, 88, 89, 90, 91, 92) stayed at exit 0 after all three records commits, with `BEH-QD-702` quoting a renamed title and adding the two kind-change rows.

### The correction and the rehearsal repeated

The five computed rows are keyed on the exact subjects `SUBJECT.pin`, `.derive`, `.decision`, `.amendments` and `.behaviours`, all copied from the table. The corrected ledger was run from the main tree's script with the clone as the working directory, at nine states, each exit 0 with `98 runs, all match their rows`: the base, the pin, the rule, the facts, the derivation, the changeset, the decision, the amendments and the behaviours. The records commits were then planted again dated `2026-11-29` (a day after the first plant): the same lines, so no row depends on the day.

Counts the rows now state: the `94` row is 31 lines at the base, 33 with the decision, 41 with the amendments and 38 with the behaviours alone (50 with all three); the `93` row stays 8 lines.

## Task 2: the ledger seen failing three ways

`variant --plan 08` on a fresh clone with its own `arch-wave-16`, each at exit 1:

| Token | Edit | Failing text |
| ----- | ---- | ------------ |
| `earlier-fixed-row` | one character of a comment in `GateRegistry.test.tsx` under `test(96-99)` | the two 91 rows print an unexpected `changed by … "test(96-99): …"` line |
| `earlier-computed-unkeyed` | the derivation edit under a reworded subject | the 86 row and the two 91 rows print the moved lines as unexpected, the line numbers and shas included |
| `earlier-subject` | the clone's table with the derivation subject reworded | `the subject is not in the table of 96-01-PLAN.md: refactor(96-14): derive a gate's wrap fact from its kind`, before any run |

`evidence --plan 08 earlier-fixed-row earlier-computed-unkeyed earlier-subject` and `commit "docs(96-08): record the earlier-phase checks seen failing"` exit 0.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The ledger's prediction held three rows that moved by more than the prototype showed, and two rows it held fixed moved**
- **Found during:** Task 1, the derivation planted as a commit
- **Issue:** the prototype measured an uncommitted tree; a pinned check that reads `git log` names each commit that edits a file it holds, and a records check counts each entry and note a commit adds.
- **Fix:** the correction commit above; nothing widened.
- **Files modified:** `96-earlier-checks.mjs`
- **Commit:** `5aa0ab7e`

**2. [Rule 2 - Missing critical] The ledger had no key for the pin commit**
- **Found during:** Task 1, `test(96-09)` planted
- **Fix:** `SUBJECT.pin`, keyed in the same commit, with the five-subject self-test cases.
- **Commit:** `5aa0ab7e`

The plan's variant 1 names `GateRegistry.test.tsx` as held by a fixed row; the row it moves is a 91 row, now computed, so the finding is the unexpected `changed by` line and not a changed fixed row. The held file is the plan's.

## Risks and assumptions the next plans must know

- Plan 09's commit now prints the pin line in both 91 rows: the real ledger exits 0 after it only because of this correction, which landed first.
- Plan 17 may add a line the plant did not: a note on BEH-QD-701, a second amended banner, a different count of notes on a decision (the plant used the plan's 3, 4, 2 and 1). Such a line is a finding; the fix is a reviewed edit that states it, in `chore(96-19)`, never a widened row. Plan 17 must keep each amended banner free of the words `Pinned by` and `Enforcement:` ahead of the record's own paragraph (the 87 judge reads the first of either).
- The planted spec text, tests and sources are stand-ins; the rows depend on the subjects, the bumped documents, the dated-note and banner shapes, the ids and the counts, which the real commits must keep.
- A full run of the ledger takes 35 s to 90 s depending on load.

## Known Stubs

None.

## Threat Flags

None. No file outside `.planning/` changed in the repository; every rehearsal ran in a scratch clone that is gone.

## Self-Check: PASSED

- `96-earlier-checks.mjs` and `96-RED-EVIDENCE.md` exist; commits `5aa0ab7e` and `1fcdf8f0` are ancestors of HEAD, each the only commit with its subject, each ending with the one trailer (`96-check.mjs commit` exits 0 for both).
- The ledger on the tree exits 0 (98 runs), `--self-test` prints `self-test: 82 passed`, `trailers`, `stray`, `unchanged` and `scratch-clean --check` pass; the local `arch-wave-16` branch exists.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
