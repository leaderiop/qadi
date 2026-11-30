---
phase: 96
review: 96-REVIEW.md
findings:
  - id: WR-01
    iteration: 1
    severity: warning
    disposition: fixed
    title: "The react-free write-side rule had no plant-and-expect self-test, missed a template-literal specifier, and passed an empty file list"
  - id: IN-01
    iteration: 1
    severity: info
    disposition: fixed
    title: "Phase-relative wording (\"until now\") in the rule's comment"
  - id: IN-02
    iteration: 1
    severity: info
    disposition: fixed
    title: "Ragged doc-comment reflow in the GateWriter.ts header and the useGates doc"
  - id: IN-03
    iteration: 1
    severity: info
    disposition: fixed
    title: "Two implied toBeAssignableTo assertions in GateKindFacts.tst.ts; the two kind-change tests near-duplicate each other"
  - id: IN-04
    iteration: 1
    severity: info
    disposition: skipped
    title: "The element-by-kind table is a third copy of the fact table and fails as one array diff"
  - id: IN-01
    iteration: 2
    severity: info
    disposition: fixed
    title: "The rule's comment still narrated history"
  - id: IN-02
    iteration: 2
    severity: info
    disposition: fixed
    title: "The self-test did not pin raw: true or the files list, and the pattern missed a comment before the specifier"
open: 0
---

# Phase 96 — Review disposition

Three review passes under `--fix --all --auto`. Iteration 1 found 0 critical, 1 warning, 4 info; iteration 2 found 0/0/2;
iteration 3 came back clean, so the loop converged and its iteration backups were removed. All decided autonomously
2026-11-28 under the owner's rule (the most complete and clean fix, not the simplest), so `--all` put the info findings in
scope. Every fix was held to the phase's own judges: no judge or ledger edited, the two kind-change base pins byte-identical,
no test title in the three ledgered test files changed, `scripts/check-house-style.mjs` only grown against the phase base
(86 added, 0 deleted at `f7f99757`), and `AGENTS.md` still one added line.

| Iter | Finding | Severity | Disposition | Source |
|------|---------|----------|-------------|--------|
| 1 | WR-01 | warning | fixed | `7413bc20`: the pattern reads a backtick specifier; `[rule-file-missing]` refuses an empty `files` list; a standing `[react-free-write-side-self-test]` holds six refused and three allowed lines; INV-QD-438 and ADR-QD-209 describe both checks in place (no second revision). Seen failing: on a scratch clone the orchestrator dropped the backtick from the pattern and the self-test exited 1 on `` import(`react`) `` ("the rule did not refuse this line"). |
| 1 | IN-01 | info | fixed | `7413bc20`: "until now" removed, same line count; `96-check.mjs scan-ids` exits 0 again. Iteration 2 then found the sentence still narrating history (iteration 2, IN-01). |
| 1 | IN-02 | info | fixed | `f1e9f853`: the two doc comments reflowed, text unchanged; `comments --stage derived` and `shape --stage derived` pass. |
| 1 | IN-03 | info | fixed | `f1e9f853`: the two `toBeAssignableTo` assertions that `toBe<GateKind>()` implies removed, no title changed, no negative pin added. The second half (the two kind-change tests) is not changed: they are the phase's byte-locked base pins, one per direction (`base-pins-held`), and their near-duplication is deliberate. |
| 1 | IN-04 | info | skipped | An `it.each` conversion would rename test titles the phase's rows ledger holds; the element table is a deliberate independent golden beside `KIND_FACTS` and `GateKindFacts.test.ts`, as the finding itself grants. |
| 2 | IN-01 | info | fixed | `f7f99757`: the comment states the present fact ("this rule alone holds the claim that the leaf is React-free"), same line count. |
| 2 | IN-02 | info | fixed | `f7f99757`: the pattern reads a block comment between `import(` and the specifier (added to the refused list); the self-test also pins `raw: true` and the exact `files` list. Seen failing: on a scratch clone the fixer set `raw: false` and `node scripts/check-house-style.mjs` exited 1 with "[react-free-write-side-self-test] the rule is not raw, or does not list exactly GateWriter.ts." |

## Orchestrator findings outside the reviewed scope

- **The records judge read a section, not a field.** Plan 17's planted record 7 (`KIND_FACTS` removed from INV-QD-437's
  **Source** line only) passed `96-check.mjs records --close`, because `judgeRecordsClose` checks that a record's whole
  section names its deciding declaration. Corrected after the review in `1e1918c3` (the table's row
  `chore(96-19): correct a phase judge after the review`): the judge reads an invariant's `**Source**:` paragraph and a
  behavior's `Decided by` sentence, with five self-test cases (871). Seen failing on a scratch clone: with every `KIND_FACTS`
  removed from INV-QD-437's Source paragraph alone (the section still names it once), the corrected judge exits 1 with
  "INV-QD-437 does not name KIND_FACTS, the declaration that decides it" and the judge before it exits 0.
- **One mistaken command.** Plan 17's executor ran `node scripts/next-id.mjs --help` once. It exited at its usage check
  before reading or writing anything; the working tree was unchanged and no id was allocated (checked by the orchestrator
  with `git status`). Every id this phase uses is one of its reservations.

`f1e9f853` is the one review fix that touches `packages/`; its madge verdict, read from a clone of its own sha (244 files, no
cycle), is recorded in `b5acb56b` (the table row `docs(96-19): record the review fixes' madge verdicts`), and the mutation and coverage measures are
re-taken after it in `96-REVIEW-MEASURES.md` (row `docs(96-19): record the measures re-taken after the review`). The review
fixes are proven by `pnpm check:pr` at HEAD.
