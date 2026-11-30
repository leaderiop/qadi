---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 17
subsystem: spec
tags: [adr, behaviours, invariants, traceability, records-judge, dated-notes]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: "the record, the derivation, the rule and the changeset (plans 09 to 16), whose titles and declarations the records quote"
provides:
  - "ADR-QD-209, indexed, rowed and traced, with its Status pinned from its first commit"
  - "ten dated ADR-QD-209 notes on four decisions (ADR-QD-186 three, ADR-QD-140 four, ADR-QD-111 two, ADR-QD-053 one), each ADR bumped once"
  - "BEH-QD-816 to BEH-QD-818 and INV-QD-437 and INV-QD-438, BEH-QD-702 and INV-QD-391 restated in place under an amendment banner"
affects: [96-18, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: d7709e82252afaf07978faa1c8c15a8e4e4798b0
plan_head_after: 2338970bdda3381133cbc9b8ee52f31bcc1c2792
commits: 3
date: 2026-11-28

actuals:
  tokens: 36000
  tasks: 3
  commits: 3

key-files:
  created:
    - spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/186-gate-registration-is-one-keyed-reconcile.md
    - spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md
    - spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md
    - spec/decisions/053-a-gate-can-be-found.md
    - spec/behaviors/09-react.md
    - spec/invariants.md
    - spec/README.md
    - spec/traceability.md

key-decisions:
  - "BEH-QD-819 and BEH-QD-820 stay unused and are named under `Unused:` in the CCR-QD-488 row; BEH-QD-701 was re-read and not amended, because no sentence of it moved."
  - "The new behaviours are plain requirement blocks, never a `typescript` fence, because the record's module is package-private."
  - "The ADR names the earlier checks it moves by script (the two pinned checks and the two records checks of earlier changes) and states no count a review fix could change."

requirements: [GKIND-05, WX-02, WX-06]
requirements-completed: []

duration: about 1 h 15 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 17: The records of the gate-kind facts Summary

**ADR-QD-209 records where a gate kind's facts live, ten dated notes point the four decisions the move makes stale at it, three behaviours and two invariants state what is now true, and `records --close` refused each wrong text planted against it except one (a gap in the judge, below).**

Date used for every bump, note and banner: `2026-11-28` (`date +%F` at the first records commit).

## Accomplishments

- `e02b6852` `docs(96-17): record the gate-kind facts decision`: ADR-QD-209 at Revision 1.0 with the pinned Status, its `index.yaml` entry after ADR-QD-208's, the CCR-QD-488 row after CCR-QD-487's (`changeset: patch, No export changes`, `Unused: BEH-QD-819, BEH-QD-820`) and the ADR-QD-209 traceability row. README bumped to 1.422, traceability to 1.341, once each.
- `efd3b985` `docs(96-17): note the decisions the facts move amends`: ADR-QD-186 Rev 1.6 (3 notes), ADR-QD-140 Rev 1.6 (4), ADR-QD-111 Rev 1.5 (2), ADR-QD-053 Rev 1.9 (1), each opening exactly `> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).**`, each status in its document and in `index.yaml` gaining `; amended 2026-11-28 (ADR-QD-209: ...)`, the CCR row grown in place. The diff of the four ADRs from `phase_base` changes only the Revision, Status and Change History lines and adds lines.
- `2338970b` `docs(96-17): state that a kind's facts have one home`: BEH-QD-816 to BEH-QD-818 after BEH-QD-795 (`09-react.md` Rev 3.25), INV-QD-437 and INV-QD-438 after INV-QD-436 (`invariants.md` Rev 1.241), BEH-QD-702 and INV-QD-391 restated in place under one `> **Amended in CCR-QD-488 (ARCH-143, 2026-11-28).**` each, the traceability and README rows grown in place with no second bump.

## The first grep

`/usr/bin/grep` for `KIND_FACTS`, `GateIdentity`, `sameIdentity`, `wrapping identity` and `kind, atom, wraps` over `spec` at `d7709e82` (the plan's start): README (3 lines, history rows), `behaviors/09-react.md` (3, BEH-QD-701 and BEH-QD-702), ADR-QD-053 (1), ADR-QD-111 (4), ADR-QD-140 (4), ADR-QD-186 (4), `invariants.md` (3, INV-QD-391) and `traceability.md` (1). No other record names the old mechanism; BEH-QD-701 was re-read and left alone (its pinned titles are retargeted, not renamed). `spec/behaviors/28-devtools-screens.md` line 601 states the consumer-facing "enumerable and not locatable" consequence and stays.

## Checks, run after each commit

- `96-check.mjs records` (commits 1 and 2) and `records --close` (commit 3, which also runs `check-doc-examples.mjs` and `pnpm spec:verify:strict`): exit 0.
- `96-check.mjs commit "<subject>" <paths>` for each of the three subjects: exit 0, one commit, exactly those paths, the one trailer.
- `pnpm spec:verify` after commits 1 and 2 (21 pass), `node scripts/spec-revise.mjs --check`, `node scripts/check-doc-examples.mjs` (122 blocks compile): exit 0.
- `scan-forbidden`: judged 252 added source and test lines, clean. `scan-ids`: the one carried finding, `scripts/check-house-style.mjs:360` (not this plan's); every added spec line is clean.
- `96-earlier-checks.mjs` after each of the three records commits: `98 runs, all match their rows`, so the rehearsal's predictions held for the real text (no note on BEH-QD-701, one amended banner each on BEH-QD-702 and INV-QD-391, notes 3, 4, 2 and 1).
- Acceptance greps: 3 notes in ADR-QD-186, 4 in ADR-QD-140, 2 in ADR-QD-111, 1 in ADR-QD-053; `^## BEH-QD-81[678]:` 3 and `^## INV-QD-43[78]:` 2; `Amended in CCR-QD-488` appears only in BEH-QD-702 and INV-QD-391.

## The seven planted records

Scratch clone of `2338970b` made by `node <D>96-check.mjs scratch p17` (a shared clone on `arch-wave-17` with a local `arch-wave-16` and the root `node_modules` linked), each plant applied to one file, `node <D>96-check.mjs records --close < /dev/null` run from the clone, the file restored between plants. `variant` and `seen-failing` were not called.

| # | Plant | Exit | First failing text |
| - | ----- | ---- | ------------------ |
| 1 | the date of one note in ADR-QD-186 set to `2026-11-27` | 1 | `186-...md:49: the note is dated 2026-11-27, the revision 1.6 is dated 2026-11-28` |
| 2 | a note with the ADR-QD-209 opening added to ADR-QD-080 | 1 | `ADR-QD-080 carries a dated ADR-QD-209 note and is not named under amends in the Status of ADR-QD-209` |
| 3 | ADR-QD-209's Status changed by one word (`keeps` to `retains`) | 1 | `209-...md Status is not: Accepted — amends ADR-QD-053, ...` |
| 4 | a heading `## BEH-QD-819:` added | 1 | `names BEH-QD-818 after BEH-QD-819`, and `the CCR-QD-488 row names BEH-QD-819 as unused and a heading defines it` |
| 5 | a second Change History entry added to ADR-QD-209 | 1 | `209-...md gained 2 Change History entries since phase_base, not one: 1.0, 0.9` |
| 6 | BEH-QD-816's requirement block turned into a `typescript` fence importing `GateWriter.ts` | 1 | `09-react.md holds a typescript fence that imports a package-private gate module`, and `check-doc-examples.mjs exits 1` |
| 7b | every `KIND_FACTS` of INV-QD-437's section removed | 1 | `INV-QD-437 does not name KIND_FACTS, the declaration that decides it` |
| 7a | `KIND_FACTS` removed from INV-QD-437's Source line alone | **0** | not refused |

`scratch-clean --check` passes afterwards and the working tree holds no change this plan did not commit.

## Deviations from Plan

### Findings the orchestrator must know

**1. [Finding - judge gap] Plant 7 as the plan words it (`Source` with `KIND_FACTS` removed) is not refused**
- **Found during:** Task 3, the seven planted records
- **Issue:** `judgeRecordsClose` checks that a record's whole section, banner excluded, names its deciding declaration (`collapse(section).includes(decider)`), not that its Source field does. INV-QD-437 names `KIND_FACTS` in its statement, Source, Implication, Enforcement and Related, so dropping it from the Source alone leaves the section naming it, and the same holds for BEH-QD-816, BEH-QD-818 and INV-QD-438 and their deciders. Plant 7b (the whole section) is refused.
- **Not fixed here:** the plan lists `96-check.mjs` as no file of this plan, and a judge edit after the fact has its own table row, `chore(96-19): correct a phase judge after the review`. Tightening the judge to read the `**Source**:` paragraph (and a BEH's "Decided by" sentence) is that row's work; the records as written do name each declaration in the field the plan means.
- **Files modified:** none.

### Auto-fixed Issues

**2. [Rule 1 - Bug] A refused phrase and a wrong count were in my first draft of the ADR**
- **Found during:** Task 1, before the first commit
- **Issue:** `no longer` (a phrase the id scan refuses) in "an identity can no longer express a pair", and "six statements" where five are new.
- **Fix:** reworded in the same commit; no later commit touches ADR-QD-209.
- **Commit:** `e02b6852`

### Other notes

- A `node scripts/next-id.mjs --help` call, made by mistake while checking the reservation file, exited at its usage check (`2`) before it read or wrote anything; no id was allocated and `git status` showed no change. It was never run with a kind.
- The README row and the traceability Change History entry were grown in place (the plan allows the README's entry to stay when it names no documents; the traceability entry now names the rows it holds).

Total deviations: 1 finding, 1 auto-fixed (caught before any commit). Impact: none on the commits; the judge gap is carried to plan 19.

## Known Stubs

None.

## Threat Flags

None: no source, endpoint, auth path or schema changed.

## Self-Check: PASSED

- `spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md` exists; commits `e02b6852`, `efd3b985` and `2338970b` are ancestors of HEAD, each with the one trailer.
- `records --close` exits 0 on the tree; the tree holds only the owner's own uncommitted paths.
