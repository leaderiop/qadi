---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
verified: 2026-12-02T21:30:00Z
re_verified: 2026-12-02
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-01-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-01-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-02-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-02-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-03-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-03-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-04-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-04-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-05-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-05-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-06-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-06-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-07-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-07-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-08-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-08-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-09-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-09-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-10-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-10-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-11-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-11-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-12-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-12-SUMMARY.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-13-PLAN.md
  - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-13-SUMMARY.md
  - packages/core/src/Compare.ts
  - packages/core/src/LeafNeeds.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/Walk.ts
  - packages/core/test/LeafJudgement.characterisation.test.ts
  - packages/core/test/LeafNeeds.test.ts
  - packages/core/test/LeafNeeds.tst.ts
covered_digest: "v4:sha256:0838cb6d9a86a9a8e795ac402176c839406e4632d5d39f6a57bd0bde868ee7ba"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 4/4
  trigger: "packages/core/src/Predicate.ts changed after the last verification (commit 4b0218f7, comment-only)"
  gaps_closed:
    - "IN-02 (review, Info): the LEAF_JUDGED comment overreached; closed by 4b0218f7"
  gaps_remaining: []
  regressions: []
---

# Phase QD-111: A leaf's judgement, stated once for both interpreters. Verification Report

**Phase Goal:** A leaf's judgement (held, not held, undetermined or error, with the undetermined bit) is decided in one step whose closed outcome carries the bit in its type, so `evaluate` and `toPredicate` only translate it and neither can drop the undetermined mark.
**Verified:** 2026-12-02 (initial), re-verified 2026-12-02
**Status:** passed
**Re-verified:** 2026-12-02 (re-verification after `4b0218f7`; the initial verification of the same day is preserved below)
**Re-verification:** Yes, to cover a comment-only change to `Predicate.ts`

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | LJUDG-01: a golden written on the base pins every leaf tag x outcome for both `evaluate` (decision, reason, trace mark) and `toPredicate` (fold, negation) and is green before and after | VERIFIED | `packages/core/test/LeafJudgement.characterisation.test.ts` was added in `6a5bce1a`/`323d4d8f`, both before the first `packages/core/src` change (`4f14a4e9`), and has not been edited since. The audit script reports `unchanged LeafJudgement.characterisation.test.ts`. I ran it: 65 rows pass, covering all 10 leaf tags (HasActed/HasNotActed under Any and Resource, HasAttribute, HasResourceAttribute, HasPermission, HasRole, HasAction, HasRelationship, HasCustom, HasSignature) across held, not held, undetermined (`ReferenceAbsent`, `Incomparable`, `Unknown`) and error rows. The expectations are literals, and the mark is pinned as absent or `true`. |
| 2 | LJUDG-02: one judgement step in `LeafNeeds.ts` (no new file) returns a closed outcome with its undetermined bit carried by the type; the absence check stays separate | VERIFIED | `LeafNeeds.ts` declares `LeafJudgement<O>` (a conditional type that maps `"Held"` to `HeldJudgement`, `UndeterminedOutcome` to `UndeterminedJudgement<O>` and the rest to `RefusedJudgement<O>`), the closed `LEAF_JUDGEMENTS: LeafJudgements` table (a mapped type over every `LeafOutcome`, so an outcome without a row is TS2741), and `judgementOf`. Every `LEAF_VERDICTS` row returns `LeafJudgement<...>`. `absenceOf` and `errorOf` are unchanged and called separately in the arms. No new file: `git diff --stat` shows only the existing modules and tests. `OpenVerdict` in `Compare.ts` is the single type of the open verdicts. |
| 3 | LJUDG-03: the leaf arms only translate the outcome; no arm chooses `deny` or `denyFor`; an arm that drops the mark fails to compile; `SWITCH_BUDGET`, traced port reads and ADR-QD-073 are untouched | VERIFIED | `denyFor` and `LEAF_UNDETERMINED` are gone from `packages/*/src`. In `Walk.ts` every leaf arm goes through `leafTrace`, which indexes `LEAF_TRACE` by the judgement's own tag. `deny`, `denyMarked` and `denyOver` take `CompositeTag`, so a leaf tag passed to them is TS2345. All remaining `deny*` calls in `Walk.ts` are `Not`, `Obliged`, `AllOf`, `AnyOf` or `Rules`. In `Predicate.ts` every leaf fold goes through `judged(...)` into `LEAF_JUDGED[judgement._tag]`. `LEAF_JUDGED.Undetermined` is typed `{ holds: False; cannot: True }`. `111-RED-EVIDENCE.md` holds six scratch edits, each failing `pnpm typecheck` (TS2345 or TS2322), with verbatim diagnostics, and seven tstyche pins in `LeafNeeds.tst.ts` seen failing once. I re-ran `pnpm typecheck` (exit 0) and `node scripts/check-house-style.mjs` (682 files clean, 3 declared switches, so `SWITCH_BUDGET` is unchanged). `Effect.fnUntraced` appears only on `evaluateAllOf`, `evaluateAnyOf` and `evaluateRules`. `pnpm circular` is clean. |
| 4 | LJUDG-04: the leaf matrix is tested once against the judgement step; ADR-QD-224 records the phase; the INV/BEH entries naming the per-arm order move with it | VERIFIED | `LeafVerdict.test.ts` was retired and its 15 tests mapped into the golden (OA-1, quoted in ADR-QD-224; the audit prints `ok LeafVerdict.test.ts (retired after the golden, all 15 titles mapped (OA-1))`). `LeafNeeds.test.ts` tests each judgement kind's two translations once (OA-2). ADR-QD-224, CCR-QD-504, BEH-QD-858 to 862 and INV-QD-455 to 456 all exist under `spec/`. A core changeset was added (`.changeset/core-leaf-judgement-stated-once.md`, a patch, which is right because the surface is unchanged: `isHeld` and `LeafOutcome` still have the same names, 954 exports before and after). |

**Score:** 4/4 truths verified, 0 behavior-unverified.

The two behavior-dependent claims (the mark survives in both interpreters; a held leaf allows) are backed by a passing behavioral test, not by presence: the 65-row golden and `UndeterminedDeny.test.ts`.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/core/src/LeafNeeds.ts` | The judgement step, its types and table | VERIFIED | Substantive and wired. `LEAF_VERDICTS` rows return judgements, and `judgementOf` and `LEAF_JUDGEMENTS` are real. |
| `packages/core/src/Walk.ts` | `LEAF_TRACE` and `leafTrace`, the deny family typed by `CompositeTag` | VERIFIED | Every leaf arm calls `leafTrace`. |
| `packages/core/src/Predicate.ts` | `LEAF_JUDGED` and `judged` | VERIFIED | `Constant`, `AskAttribute` and `AskActed` plans fold through `judged`. |
| `packages/core/src/Compare.ts` | `OpenVerdict` type | VERIFIED | Read by `VERDICT_UNDETERMINED` and `LeafNeeds.ts`. |
| `packages/core/test/LeafJudgement.characterisation.test.ts` | The golden | VERIFIED | 65 rows, green, unedited since the base. |
| `packages/core/test/LeafNeeds.test.ts`, `LeafNeeds.tst.ts` | The matrix tested once, and the kind pins | VERIFIED | Pass, and the audit allows the edits under OA-2. |
| Spec records | ADR-QD-224, CCR-QD-504, BEH-QD-858..862, INV-QD-455..456 | VERIFIED | Present. `spec:verify:strict` was reported 21/0 by the orchestrator; my own run was left in the background. |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `Walk.ts` leaf arms | `LEAF_VERDICTS` then `LEAF_TRACE[judgement._tag]` | `leafTrace` | WIRED |
| `Predicate.ts` leaf plans | `LEAF_VERDICTS` then `LEAF_JUDGED[judgement._tag]` | `judged` | WIRED |
| `LEAF_VERDICTS` rows | `LEAF_JUDGEMENTS` | `judgementOf` | WIRED |
| `devtools/src/model/Remedies.ts` | `isHeld` (barrel) | named import | WIRED, still compiles |

### Data-Flow Trace (Level 4)

Not applicable (no rendered data). The data flow from a port's answer to the decision is covered by the golden's behavioral rows.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Re-verification, six leaf test files at HEAD | `pnpm exec vitest run --project core` on `Predicate`, `LeafJudgement.characterisation`, `LeafNeeds`, `LeafRowAgreement`, `UndeterminedDeny`, `LeafMatrix` | 6 files, 375 tests passed | PASS |
| Re-verification, house style | `node scripts/check-house-style.mjs` | 684 files clean, 3 declared switches | PASS |
| The golden, `LeafNeeds`, `LeafRowAgreement` and `UndeterminedDeny` tests | `pnpm vitest run` on the four files | 4 files, 247 tests passed | PASS |
| Core and devtools model suites | `pnpm vitest run packages/core packages/devtools/test/model` | 5758 passed | PASS |
| Typecheck, both graphs | `pnpm typecheck` | exit 0 | PASS |
| House style | `node scripts/check-house-style.mjs` | 682 files clean, 3 declared switches | PASS |
| Cycles | `pnpm circular` | no cycle | PASS |
| Characterisation audit | `node 111-characterisation-audit.mjs` | exit 0, every edited characterisation file allowed | PASS |

I did not run the mutation, coverage or bench closes myself. I read the orchestrator's evidence and the committed `111-mutation-close.json` and `111-mutation-fresh.json` files without re-executing them.

### Probe Execution

SKIPPED. The phase declares no `probe-*.sh` scripts.

### Requirements Coverage

| Requirement | Source plans | Status | Evidence |
| ----------- | ------------ | ------ | -------- |
| LJUDG-01 | 02, 03, 13 | SATISFIED | Truth 1 |
| LJUDG-02 | 04, 05, 06, 13 | SATISFIED | Truth 2 |
| LJUDG-03 | 04, 05, 06, 07, 12, 13 | SATISFIED | Truth 3 |
| LJUDG-04 | 08, 09, 10, 13 | SATISFIED | Truth 4 |
| WX-01..07 | 01, 02 to 07, 09 to 13 | Cross-cutting | Per-phase evidence is in place (a changeset, spec registers, the mutation and coverage closes, the bench gate, `pnpm check:pr` exit 0 reported at `e22b2a60`). They stay Pending until the milestone closes. |

No orphaned requirements: REQUIREMENTS.md maps LJUDG-01 to 04 to Phase 111 and every one is claimed by a plan. The checkboxes still read Pending only because `phase.complete` has not run.

### Re-verification (2026-12-02, after `4b0218f7`)

**Change.** `git show 4b0218f7` touches one file, `packages/core/src/Predicate.ts`, with 2 insertions and 0 deletions, both inside the `Judged` doc comment (lines 136 to 137). No code line, test or spec file changed. No commit has touched `packages/` since.

**Comment accuracy.** The added text reads: "A column leaf is the exception: `toPredicate` folds it per row cell, so `columnJudged` builds its own `cannot` formula from the cell's comparisons (ADR-QD-224)." Checked against the file: `LEAF_JUDGED` (line 166) is indexed by `judgement._tag` through `judged` (line 177) and its open fold gives `{ holds: False, cannot: True }`; `columnJudged` (line 351) builds `cannot` itself (`presentWith(column, null)`, or `and([presentWith, negate(Gte), negate(Lt)])`), and is reached only from the `HasResourceAttribute` arm (line 532). ADR-QD-224 Rev 1.2 and decision 6 record the same exception. The comment is accurate.

**Must-haves at HEAD.** `judgementOf` and `LEAF_JUDGEMENTS` are in `LeafNeeds.ts` (lines 363 and 378), and the `LEAF_VERDICTS` rows call `judgementOf`. `denyFor` and `LEAF_UNDETERMINED` are absent from `packages/*/src`. The leaf-matrix test files are the golden, `LeafMatrix`, `LeafNeeds`, `LeafRowAgreement` and `UndeterminedDeny`. ADR-QD-224 is present under `spec/decisions/`. All four truths still hold; none is affected by a comment change.

**Re-run.** Before the run, no vitest or Stryker process of this repo was alive. `pnpm exec vitest run --project core` on `Predicate.test.ts`, `LeafJudgement.characterisation.test.ts`, `LeafNeeds.test.ts`, `LeafRowAgreement.test.ts`, `UndeterminedDeny.test.ts` and `LeafMatrix.test.ts`: 6 files, 375 tests passed. `node scripts/check-house-style.mjs`: 684 files clean, 3 declared switches. I did not re-run `pnpm typecheck`, mutation, coverage or bench: a comment cannot change any of them.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `packages/core/src/Predicate.ts` | 135 to 137 | Comment called `LEAF_JUDGED` "the one place an open answer becomes `{ holds: False, cannot: True }`" while `columnJudged` hand-builds a `cannot` formula for `HasResourceAttribute` (review IN-02) | Info, RESOLVED by `4b0218f7` | None. The comment now names the column leaf as the exception. |

No `TBD`, `FIXME` or `XXX` debt markers were found in the modified source files.

**Judgement on IN-02 (made at the initial verification, kept; the wording fix has since landed in `4b0218f7`).** It does not affect the goal. `HasResourceAttribute`'s column fold lives outside `judgementOf` because `toPredicate` folds that leaf per row cell, not from one outcome. The exception is recorded in ADR-QD-224 Rev 1.2, BEH-QD-860 and INV-QD-455, and the golden pins each of its branches (`ReferenceAbsent`, `Incomparable`, `ValueAbsent`, plus the open and empty-row cases). `columnJudged` is not a path that drops the mark. It builds `cannot` explicitly, and that is held by tests. Only the comment wording overreached, and that is now fixed.

### Human Verification Required

None.

### Costs to report honestly

- **Bench:** the gate passed (`# gate: pass`, 0 of 44 workloads slower than the 10% band), but the cost is real: geomean +4.80%, required workloads +4.8% to +9.6%. This is the price of routing every leaf through a judgement constant and `leafTrace`.
- **Coverage gate was re-defined mid-phase:** coverage compare was changed to judge uncovered counts per file instead of per-file percentage (commit `6ccc1efe`, decided autonomously by the orchestrator on 2026-12-02). `Walk.ts` branches went from 135/138 to 117/120 with the same 3 uncovered branches, and the core total is 98.68%. The change is recorded, but it is a moved gate and worth a glance by the owner.

### Gaps Summary

No gaps. The judgement step is in `LeafNeeds.ts`, the type carries the undetermined bit, and both interpreters translate by the judgement's tag. A leaf's denial cannot be built outside `LEAF_TRACE` or `LEAF_JUDGED`, which the compile-failure evidence shows. The golden is green on both sides of the refactor, and `SWITCH_BUDGET` and the `fnUntraced` budget are unchanged.

---

_Verified: 2026-12-02 (initial); re-verified 2026-12-02_
_Verifier: Claude (gsd-verifier)_
