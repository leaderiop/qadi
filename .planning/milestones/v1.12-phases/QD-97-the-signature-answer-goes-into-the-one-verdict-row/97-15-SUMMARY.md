---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 15
subsystem: specification
tags: [spec, adr, behaviours, invariants, traceability, ccr]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the move (plan 12), its seen-failing proof (plan 13), the changesets (plan 14) and the standing rule (plan 11)"
provides:
  - "ADR-QD-210 at Revision 1.0, its index entry, the CCR-QD-489 row and the ADR row in the traceability"
  - "dated notes on ADR-QD-020, ADR-QD-058, ADR-QD-094, ADR-QD-167 and ADR-QD-189"
  - "BEH-QD-821 to BEH-QD-825 and INV-QD-439 and INV-QD-440, INV-QD-353 amended, seven claims restated in place"
affects: [97-16, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: eff52ae2b1fcf3e04324101654658a113293bd78
plan_head_after: be42bcba3dadeb2ebc9c7e84e7b944ff138153b7
commits: 3

actuals:
  tokens: 52000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md
  modified:
    - spec/decisions/020-decision-history-port.md
    - spec/decisions/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md
    - spec/decisions/094-a-port-is-described-once.md
    - spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md
    - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
    - spec/decisions/index.yaml
    - spec/behaviors/06-services.md
    - spec/behaviors/29-devtools-simulator.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "ADR-QD-210 records the move: the signature row in the leaf module SignatureMatch.ts, the acted rows as ACTED_ROWS beside ActedResult with no ActedMatch.ts, the fixture judgements answering the row's outcome, isHeld and LeafOutcome exported by name, and the standing rule signature-row-leaf"
  - "LEAF_VERDICTS is stated as annotated LeafVerdicts and not satisfies, in ADR-QD-210, INV-QD-353's amended block and INV-QD-439's Source"

requirements-completed: []
requirements-addressed: [SROW-04, WX-03]

duration: not measured (the run crossed a context compaction)
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 15: The decision, the dated notes and the behaviour and invariant records Summary

**The specification now records the move: ADR-QD-210 and its five dated notes, five behaviours and two invariants that state nothing outside a leaf's row decides held and that `SignatureMatch.ts` is a leaf, and seven claims restated in place.**

## Commits

| Commit | Subject | Paths |
| ------ | ------- | ----- |
| `fc5f916a` | `docs(97-15): record the signature row decision` | ADR-QD-210, `index.yaml`, `spec/README.md`, `spec/traceability.md` |
| `3a5e5528` | `docs(97-15): note the decisions the move amends` | ADR-QD-020, 058, 094, 167, 189, `index.yaml`, `spec/README.md` |
| `be42bcba` | `docs(97-15): state that nothing outside a leaf's row decides held` | `spec/behaviors/06-services.md`, `spec/behaviors/29-devtools-simulator.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` |

Each commit carries the one `Co-Authored-By: Claude Opus 5.5` trailer. The third commit was amended twice, before anything followed it, to remove two banners the earlier-phase ledger does not expect (see Deviations); `plan_head_after` is the amended hash.

## Documents and revisions

| Document | Revision | What changed |
| -------- | -------- | ------------ |
| `spec/decisions/210-...md` | 1.0 (new) | the decision, its alternatives and consequences; Status pinned |
| `spec/decisions/020-decision-history-port.md` | 1.0 | its header lines replaced by a Document Control table (it had none), one Change History entry, one dated note |
| `spec/decisions/058-...md` | 1.3 to 1.4 | dated note on the match rule and the judgements |
| `spec/decisions/094-...md` | 1.13 to 1.14 | dated note on the judgements |
| `spec/decisions/167-...md` | 1.1 to 1.2 | dated note: the rows' homes and the fixture judgements |
| `spec/decisions/189-...md` | 1.9 to 1.10 | dated note quoting the two renamed titles; the decision's text is kept as the record |
| `spec/decisions/index.yaml` | no revision | the ADR-QD-210 entry and five amended statuses |
| `spec/behaviors/06-services.md` | 1.24 to 1.25 | BEH-QD-821 to BEH-QD-825 new; BEH-QD-410, BEH-QD-716 and BEH-QD-717 restated under amended blocks |
| `spec/behaviors/29-devtools-simulator.md` | 1.32 to 1.33 | BEH-QD-718 restated |
| `spec/invariants.md` | 1.241 to 1.242 | INV-QD-439 and INV-QD-440 new; INV-QD-353 amended; INV-QD-057, INV-QD-354, INV-QD-397 and INV-QD-398 restated under amended blocks; INV-QD-426 restated |
| `spec/traceability.md` | 1.341 to 1.342 | grown in place, one history entry: the ADR row, a section 1 table, the section 2 rows, the restated rows and the new test-file row |
| `spec/README.md` | 1.422 to 1.423 | the CCR-QD-489 row, grown in place to name every changed document |

## Restatements

- **BEH-QD-410:** the requirement names `signatureOutcomeFromSignatures` and `actedOutcomeFromEvents`; an amended block says so.
- **BEH-QD-716:** the listing is rewritten in a `ts` fence to `Result.Result<SignatureOutcome, ...>` and `Result.Result<"Held" | "NotPerformed", ...>`; both requirements answer the outcome and keep the refusal, missing-id and never-throws clauses; `NoneOnFile` and `"NotPerformed"` replace the two refused answers in the prose and in two quoted titles; the two type-test titles are quoted new.
- **BEH-QD-717:** the shared-rule requirement names `signatureOutcomeOf`.
- **BEH-QD-718** (document 29): the judgements are renamed and a leaf is met when `isHeld` reads the outcome as held.
- **INV-QD-353:** an amended block naming both judgements, `signatureOutcomeOf`, `ACTED_ROWS`, `isHeld` and the `LeafVerdicts` annotation.
- **INV-QD-057, INV-QD-354, INV-QD-397, INV-QD-398:** each under an amended block; the Source names the new homes and judgements.
- **INV-QD-426:** the Source names the renamed judgements.
- **Traceability:** the module map, the INV-QD-353, INV-QD-354, INV-QD-397, INV-QD-398 and INV-QD-057 rows, the four test-file rows (`DecisionHistory.test.ts`, `DecisionHistory.tst.ts`, `SignatureHistory.test.ts`, `SignatureHistory.tst.ts`, the two renamed titles quoted), the `LeafNeeds.test.ts`, the two Remedy conformance and the core `surface.test.ts` rows; the new `LeafRowAgreement.test.ts` row. `Remedies.outcomes.test.ts` does not exist, so it has no row.

Each new record names its deciding declaration in its own field: BEH-QD-821 `signatureOutcomeOf`, BEH-QD-822 `ACTED_ROWS`, BEH-QD-823 both judgements, BEH-QD-824 `askSignature`, BEH-QD-825 `isHeld`, INV-QD-439 `signatureOutcomeOf`, `ACTED_ROWS` and `isHeld`, INV-QD-440 `SignatureMatch.ts` and `signature-row-leaf`.

## Verification

- `97-check.mjs records --close` exit 0 (after each of the last two commits); `commit` exit 0 for each of the three subjects; `scan-ids` exit 0; `scripts/spec-revise.mjs --check` exit 0.
- `pnpm spec:verify:strict` 21 of 21; `pnpm spec:examples` 122 blocks; `pnpm spec:website-examples` 79 blocks; `pnpm spec:gates` 27 steps, 194 references; `pnpm spec:claims` 8 claims; `pnpm spec:api` 946 exports.
- `97-earlier-checks.mjs` after commit 1 and after commit 2: "121 runs, all match their rows". After commit 3 it first reported two mismatches, fixed below, then "121 runs, all match their rows".
- `97-check.mjs quotes` reports exactly one line, `scripts/check-house-style.mjs:3722` (see Deferred).

## Deviations from Plan

**1. [Rule 2 - Missing critical functionality] INV-QD-426 restated**
- **Found during:** Task 3 `quotes`
- **Issue:** INV-QD-426's Source named the two old judgement names, and the plan's restate list does not include it.
- **Fix:** renamed the two names in its Source. No banner: the earlier-phase ledger expects exactly five amended banners in `invariants.md`, and a sixth made `94-check.mjs records` and `96-check.mjs records` report one reason more than their rows.
- **Files modified:** `spec/invariants.md`. **Commit:** `be42bcba`

**2. [Rule 3 - Blocking] BEH-QD-718 restated without an amended block**
- **Found during:** Task 3 earlier-checks ledger
- **Issue:** the plan says to rename in place in `29-devtools-simulator.md`, and the ledger expects no banner there; the first draft carried one, and both earlier records checks reported it.
- **Fix:** removed the block, kept the rename and the "met when `isHeld` reads the outcome as held" sentence.
- **Files modified:** `spec/behaviors/29-devtools-simulator.md`. **Commit:** `be42bcba` (amended)

**3. [Rule 3 - Blocking] The ADR row in the traceability named `SignatureAnswer`**
- **Found during:** Task 3 `quotes`
- **Issue:** the row sits outside any dated note.
- **Fix:** reworded to "the answer record type is removed (Breaking)".

**4. No plan-head ledger file was present**
- The base `eff52ae2` was taken from the parent of `fc5f916a`; `commits: 3` is `git rev-list --count` over that range.

**Total deviations:** 4. **Impact:** none on the plan's goal; two commit amendments before any later commit existed.

## Deferred

- `97-check.mjs quotes` still reports `scripts/check-house-style.mjs:3722`, which names `signatureAnswerFromSignatures` in the plan 11 self-test's planted line. Clearing it needs a source commit outside every table row, which the plan's commit judge and `stray` would refuse. No document edit can fix it. It will remain until the plan that owns that file's lines decides.

## Known Stubs

None.

## Self-Check: PASSED

- `fc5f916a`, `3a5e5528` and `be42bcba` are ancestors of HEAD.
- `spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md` exists; the five new behaviour headings and the two new invariant headings exist and `records --close` finds them.
