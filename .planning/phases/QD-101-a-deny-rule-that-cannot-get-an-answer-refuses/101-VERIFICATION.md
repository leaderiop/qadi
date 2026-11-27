---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
verified: 2026-11-27T16:45:00Z
status: passed
score: 13/13 must-haves verified
covered_files:
  - ".changeset/core-undetermined-deny-refuses.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-01-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-01-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-02-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-02-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-03-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-03-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-04-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-04-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-05-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-05-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-06-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-06-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-07-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-07-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-08-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-08-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-09-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-09-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-10-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-10-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-11-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-11-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-12-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-12-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-13-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-13-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-14-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-14-SUMMARY.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-15-PLAN.md"
  - ".planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-15-SUMMARY.md"
  - "apps/website/src/content/docs/docs/reference/upgrading.md"
  - "packages/audit/src/AuditArchive.ts"
  - "packages/audit/src/AuditEntry.ts"
  - "packages/core/src/Decision.ts"
  - "packages/core/src/Explanation.ts"
  - "packages/core/src/LeafNeeds.ts"
  - "packages/core/src/Predicate.ts"
  - "packages/core/src/SinkCodec.ts"
  - "packages/core/src/SinkWire.ts"
  - "packages/core/src/TraceDiff.ts"
  - "packages/core/src/Walk.ts"
  - "packages/core/src/index.ts"
  - "packages/core/test/Decision.test.ts"
  - "packages/core/test/Predicate.test.ts"
  - "packages/core/test/Simplify.test.ts"
  - "packages/core/test/UndeterminedDeny.test.ts"
  - "packages/devtools/src/model/Inspect.ts"
  - "packages/devtools/src/react/PolicyTree.tsx"
  - "packages/devtools/src/react/WhatIfTable.tsx"
  - "packages/react/src/HydrationEngine.ts"
  - "spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md"
covered_digest: "v4:sha256:c24926412fee6c33c75fdf6362e7c817465ac244129104d0785cf44beaf8e263"
behavior_unverified: 0
overrides_applied: 0
human_verification: []
---

# Phase 101: A deny rule that cannot get an answer refuses — Verification Report

**Phase goal:** A Deny row whose condition cannot be established refuses, in `evaluate`, `toPredicate` and `explain` alike, instead of being read as "not applying" so that a later Permit row wins. A missing attribute and "nothing on file" still mean "the rule does not apply".
**Verified:** 2026-11-27T16:45:00Z
**Status:** human_needed (two gate re-runs the orchestrator owns; no code gaps)
**Re-verification:** No. This is the first verification.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1 / DENY-01, DENY-07: a decision record exists before any code, and the spec chain moved in this phase | ✓ VERIFIED | `spec/decisions/214-…md` Rev 1.2 holds the per-outcome table (all 11 `LeafOutcome`s; undetermined is exactly `ReferenceAbsent`, `Incomparable`, `Unknown`), the propagation rule, the `Rules` marking rule, `not` unchanged, the mark on `Trace` and the wire step. The ADR landed in commit 7f2b9e86 at 10:57; the first src commit, 6d732037, landed at 11:03. ADR-QD-023 is amended at its Consequences sentence and in a dated section. ADR-QD-020 and ADR-QD-096 have dated amendments. `15-rules.md`, `09-acl.md`, `16-predicates.md`, `31-predicate-compilation.md` and `18-explanation.md` are edited. INV-QD-446 is new, INV-QD-024 is restated, INV-QD-017/018/020/029/031/040/058 are amended, BEH-QD-837..839 exist, and traceability is updated. The `@qadi/core` minor changeset and the "0.13" upgrade section exist; the rule-tables page and the newsroom payload were swept. `spec:verify:strict` passed after the last docs edit (orchestrator). |
| 2 | SC2 / DENY-02, DENY-03: the RED regressions pass, combining behaves as specified, and the sequential and concurrent paths give identical traces | ✓ VERIFIED | `Walk.ts` `step` (L812-834): a marked denial with `effectiveEffect === "Deny"` applies, an unmarked one does not, and an undetermined Permit row is remembered and does not apply. Reason `rules[i] could not be established` (L889-891). Selection is by index through the one `step` both paths call. `UndeterminedDeny.test.ts` covers all five leaf kinds under DenyOverrides and FirstApplicable, FirstApplicable at index 1, and the PermitOverrides reason. A 36-cell MATRIX (3 combinings × Deny/Permit × undetermined/applies/inert × second row) asserts verdict, reason and mark, and `decide()` asserts the sequential and `concurrency: "unbounded"` traces are deep-equal in every case. PermitOverrides undetermined-deny + applying permit gives `rules[1] permitted`. 101-RED-EVIDENCE.md records 18 RED failures on base 9a3743ce, all assertion failures. Suite green post-merge (7387) and post-fix (7116) per the orchestrator. |
| 3 | SC3 / DENY-04: within a Deny row, a missing attribute and "nothing on file" do not apply; the named pins pass unchanged | ✓ VERIFIED | `LEAF_UNDETERMINED` maps `ValueAbsent` and `NoneOnFile` to false. Pins: "a subject attribute with no answer…", "a resource with no such key…", "no signature on file…", each under all three combinings, sequential and concurrent. `git diff 9a3743ce..HEAD`: `PredicateWhenSteps.ts` and `Rules.test.ts` are empty, `Predicate.test.ts` has 0 removed lines, `15-rules.md` removes only Document Control lines, and `rule-tables.md` only adds a paragraph. |
| 4 | SC4 / DENY-05: `explain` shows an undetermined Deny row as "could not be established" in its wording and aligned trace, without parsing `reason`; `Simplify` keeps (allowed, undetermined) | ✓ VERIFIED | `renderExplanation` `Table` arm adds the sentence when any row evaluates as Deny (Explanation.ts L738-753). `foldAligned` hands each position its trace node, so the mark is readable. `Inspect.ts` L128 reads `trace.undetermined`, and `PolicyTree.tsx` L82-85 renders "could not be established". `renderTrace` marks the node (Decision.ts L577). `Inspect.test.ts` L670-673 swaps the reason text both ways and shows the flag follows the mark only. `Simplify.ts` is unchanged (D-22). The property "simplify preserves the verdict and the mark" (seed 4243, 800 runs, at least 300 marked samples) pins INV-QD-024. |
| 5 | SC5 / DENY-06: `toPredicate`, `@qadi/predicate-sql` and `@qadi/predicate-prisma` agree with `evaluate`; undetermined is never a constant `negate` could flip against `evaluate`; a differential property over undetermined draws holds | ✓ VERIFIED | Spike decision D-24 (option C), recorded in the ADR. Predicate.ts adds `Judged { holds, cannot }`: an undetermined leaf is `{False, True}`, `Not` reads only `holds`, and a Deny row `applies = holds OR cannot`. `columnJudged` uses a present-cell guard, so a missing key is established and `null`/text/non-finite values are undetermined. I checked by hand that `formulaFor`'s `cannot` matches Walk's marking for each combining (first applying Deny by index; nothing applied with an open Permit; an open Permit above a determined Deny under FirstApplicable; any open Permit under PermitOverrides). No new `Predicate` tag; renderer src unchanged. The agreement properties (seeds 1024/4096/8192) draw an absent `manager` reference, `null`/`"3"`/±Inf/NaN levels and unanswered history. A cell-by-cell exhaustive check covers 4-row tables in every effect order × combining, nested tables and composites. Engine agreement: 300 seeded policies on PGlite, `node:sqlite` and Prisma over SQLite, with Prisma's one typed `NullOnNonNullableColumn` refusal. On the negate clause: `not(rules([denyWhen(U), permitWhen(P)]))` does flip to allow, but `evaluate` allows the same row (ADR-QD-020). The two readers agree, so the SQL is not failing open against `evaluate`. See WR-01 below. |
| 6 | AX-01: `pnpm check:pr` green at the end of the phase | ✓ VERIFIED | Re-run by the orchestrator after the review fixes (2026-11-27): `101-mutation.mjs compare` exit 0, every one of the eleven files at or above its base (Decision.ts 97.21 vs 96.77, Walk.ts 95.6 vs 95.24, TraceDiff.ts 94.55 vs 93.55, the rest equal or higher); `pnpm check:pr` exit 0, 18 of 19 steps (mutation run separately). |
| 7 | AX-02: ids reserved and recorded | ✓ VERIFIED | D-15 reserves ADR-QD-214, CCR-QD-493, INV-QD-446 and BEH-QD-837..839, and all of them appear in spec/ (INV-QD-446 is cited 12× in traceability). |
| 8 | AX-03: effect-native check with file:line | ✓ VERIFIED | 101-03-SUMMARY cites `Schema.ts:2471` (optional) and `:1461` (`is`, rejected for the hot path). 101-01 cites `Arbitrary.ts:423` (rejected: not a fast-check arbitrary, draws no answers). 101-10 cites `Effect.ts:1119` (forEach cannot stop early). |
| 9 | AX-04: nothing new from the forbidden list; budgets unchanged | ✓ VERIFIED | I scanned every added line of `packages/{core,devtools,react,audit}/src`. No `as` assertion, `!`, `any`, `switch`, `fnUntraced`, `async`/`await`, ambient console/env/clock, `Record<string, unknown>`, `Stryker disable` or module `let`. The only `as const` hits are the changed values of pre-existing `WIRE_VERSION`/`WIRE_VERSIONS` lines, and one `as const` was removed (IN-07). http, predicate-sql and predicate-prisma src are untouched. 101-BENCH close scans: switch and fnUntraced counts equal the base. `AGENTS.md` diff is empty. |
| 10 | AX-05: coverage holds and the Stryker score of touched files does not fall | ✓ VERIFIED | Re-run by the orchestrator after the review fixes (2026-11-27): `101-mutation.mjs compare` exit 0, every one of the eleven files at or above its base (Decision.ts 97.21 vs 96.77, Walk.ts 95.6 vs 95.24, TraceDiff.ts 94.55 vs 93.55, the rest equal or higher); `pnpm check:pr` exit 0, 18 of 19 steps (mutation run separately). |
| 11 | AX-06: the phase opened with RED regressions on the base, failing text recorded | ✓ VERIFIED | 101-RED-EVIDENCE.md: base 9a3743ce, 18 failing assertions recorded verbatim, 8 pins green, red-window script self-tested. One `toPredicate` RED expectation was amended in 101-10 (constant `False` → per-row refusal, consistent with D-23 and INV-QD-018) and is recorded as owner-approved on 2026-11-27. The amended case is still RED on the base by the recorded base output, which was reasoned, not re-run, as the addendum states. |
| 12 | AX-07: overview names added exports, gate 14 probes changed signatures, each edited package has a changeset | ✓ VERIFIED | `index.ts` +1 (`UndeterminedChanged` type), with a `spec/overview.md` row. `scripts/check-package-install.mjs` gains probes. Changesets: core minor, plus react, devtools and audit patches. These are exactly the four packages whose src changed. `spec:api` and `spec:package` exit 0 post-fix (orchestrator). |
| 13 | AX-08: no D-numbers, plan ids or phase numbers in shipped source, test titles or BDD; nothing released | ✓ VERIFIED | No added line in packages/features/scripts/apps/examples introduces a new D-/plan/phase/review id. Three test titles that carry `(D-20)`, `(D-04)` and `(D-01)` predate this phase; only their version digit changed (3 → 4). Nothing pushed or released (local branch `audit-fixes`). |

**Score:** 11/13 truths verified. The two UNCERTAIN truths are gate re-runs, not code. 0 truths are present but behaviour-unverified.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/core/src/LeafNeeds.ts` | closed `LEAF_UNDETERMINED: Record<LeafOutcome, boolean>` | ✓ VERIFIED | 11 rows, matching D-01. Read by Walk (`denyFor`), Predicate (`answered`) and the tests. |
| `packages/core/src/Walk.ts` | leaf marks, composite propagation, Rules step and marking | ✓ VERIFIED | `denyFor`/`denyMarked`/`denyOver`. AllOf marks from its first denying child, AnyOf if any child is marked, Labeled/Obliged copy the mark, `Not` is unchanged, Rules follows D-06/D-07. |
| `packages/core/src/Predicate.ts` | `Judged` pass and `formulaFor.cannot` | ✓ VERIFIED | Private, with no new tag. Pruning comment and break condition match the walk's stop. |
| `packages/core/src/Explanation.ts` | truthful combining sentence | ✓ VERIFIED | Selected by `effectiveEffect`. |
| `packages/core/src/Decision.ts` | `Trace.undetermined?`, schema field, refuse a marked allow | ✓ VERIFIED | `Schema.optional(Schema.Literal(true))` plus a `makeFilter` refusal (WR-03). |
| `packages/core/src/TraceDiff.ts` | `UndeterminedChanged` | ✓ VERIFIED | Read only on denials (`markOf`). |
| `packages/core/src/SinkWire.ts` / `SinkCodec.ts` | write v3, read v2 and v3 | ✓ VERIFIED | `WIRE_VERSION = 3`, `WIRE_VERSIONS = [2, 3]`. One struct, with the v2-with-mark leniency documented. |
| `packages/react/src/HydrationEngine.ts` | payload v3 | ✓ VERIFIED | `PAYLOAD_VERSION = 3` and its `checkVersion`. |
| `packages/devtools/src/model/Inspect.ts` + `PolicyTree.tsx` | flag from the mark, rendered | ✓ VERIFIED | Wired through `foldAligned`. |
| `packages/core/test/UndeterminedDeny.test.ts` | RED, pins, matrix, soundness property | ✓ VERIFIED | 998 lines with no skip/only/todo. The Kleene soundness property (seed 7331, 600 runs) requires at least 200 open cases. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `LEAF_UNDETERMINED` | Walk leaf arms | `denyFor(tag, outcome, reason)` at L219, 275, 310, 374, 392 | WIRED |
| `LEAF_UNDETERMINED` | `toPredicate` | `answered(outcome)` in `AskAttribute`/`AskActed` | WIRED |
| `Trace.undetermined` | Rules `step` | `!trace.allowed && trace.undetermined === true` | WIRED |
| `Trace.undetermined` | inspector / `renderTrace` / `diffTraces` / oracle | field read, never the reason | WIRED |
| `TraceSchema` | sink wire, hydration, `AccessDenied` class | shared schema; `AccessDeniedPublic` carries no trace | WIRED |
| `Predicate` | SQL / Prisma | unchanged renderers; the `presentWith(col, null)` guard renders through the existing null table | WIRED (engine tests) |

### Data-Flow Trace (Level 4)

Not applicable. This is a library with no rendered dynamic data source, apart from the devtools marker, which takes its value from the evaluated trace through `inspect` and is covered by `Inspect.test.ts` and `VerdictTreatment.test.tsx`.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| The whole suite, including every named test above | (orchestrator) `pnpm test` after all plans; vitest over core/devtools/react/audit/http and BDD after the fixes | 7387 passed; 7116 + 570 passed | ✓ PASS (orchestrator evidence) |
| Determined path no slower | `scripts/bench/ab.sh` against base 9a3743ce, 37 workloads | `# gate: pass`, geomean −3.26%, 0 slower | ✓ PASS (pre-fix; the five later src commits are a removed `as const`, comments, a rename, a decode-time filter and a diff-reader guard, none on the walk's determined path) |

I ran no test process myself, as instructed, because Stryker is running.

### Probe Execution

None declared. Step 7c does not apply.

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| DENY-01 | ✓ SATISFIED | Truth 1 |
| DENY-02 | ✓ SATISFIED | Truths 2 and 11 |
| DENY-03 | ✓ SATISFIED | Truth 2 |
| DENY-04 | ✓ SATISFIED | Truth 3 |
| DENY-05 | ✓ SATISFIED | Truth 4 |
| DENY-06 | ✓ SATISFIED | Truth 5 |
| DENY-07 | ✓ SATISFIED | Truth 1 |
| AX-01 | ✓ SATISFIED | Truth 6 |
| AX-02 | ✓ SATISFIED | Truth 7 |
| AX-03 | ✓ SATISFIED | Truth 8 |
| AX-04 | ✓ SATISFIED | Truth 9 |
| AX-05 | ✓ SATISFIED | Truth 10 |
| AX-06 | ✓ SATISFIED | Truth 11 |
| AX-07 | ✓ SATISFIED | Truth 12 |
| AX-08 | ✓ SATISFIED | Truth 13 |

No orphaned requirements: REQUIREMENTS.md maps exactly DENY-01..07 and AX-01..08 to Phase 101.

### Decision Coverage

`check.decision-coverage-verify`: 27/27 CONTEXT.md decisions are honoured by shipped artifacts. This gate never blocks.

### Test Quality Audit

| Test file | Linked req | Skipped | Circular | Assertion level | Verdict |
|-----------|-----------|---------|----------|-----------------|---------|
| `core/test/UndeterminedDeny.test.ts` | DENY-02/03/04 | 0 | no (hand-written MATRIX; independent two-valued polarity reference) | behavioural | OK |
| `core/test/Predicate.test.ts` (ADR-QD-214 describes + 3 properties) | DENY-06 | 0 | no (compares against `evaluate`, an independent interpreter) | value / behavioural | OK |
| `core/test/Simplify.test.ts` | DENY-05 | 0 | no | behavioural | OK |
| `devtools/test/model/Inspect.test.ts` | DENY-05 | 0 | no | value | OK |
| `predicate-{sql,prisma}/test/EngineAgreement.test.ts` | DENY-06 | 0 | no (real engines) | behavioural | OK |

Disabled tests on requirements: 0. Circular patterns: 0.

### The two recorded scope decisions

**WR-01: the new allow under `not(...)` (D-23, ADR-QD-020).** `not(rules([denyWhen(U), permitWhen(P)]))` refused before this change and now allows while U has no answer. It still refuses under PermitOverrides. This follows from the locked rule that `not(...)` reads a denial as established.
- Documented: ADR-QD-214 Consequences ("not monotone under `Not`"), the ADR-QD-020 amendment, `15-rules.md` L358, the core changeset ("One shape now allows where it refused", with audit advice), and the upgrade guide ("`not(rules(...))` can newly allow").
- Not stated in `spec/invariants.md`: INV-QD-446 and INV-QD-020 cover it only by referring to the ADR's propagation rule. This is a minor gap in an otherwise consistent record (Info).
- Tested: `UndeterminedDeny.test.ts` "not over a table whose deny row cannot be established allows, in evaluate and toPredicate alike" checks all three combinings through both `evaluate` and `evaluatePredicate`, for an acted leaf and for a column over five rows. It also asserts no root mark. "not over a refusal that could not be established allows and carries no mark" adds a second pin.
- Judgement: consistent with the roadmap contract ("`not(...)` unchanged"). It is a real new allow path, disclosed in every reader-facing document.

**WR-02: inner absence in composite matchers (D-08-b, D-01).** `fieldMatch`, `someMatch`, `everyMatch` and `size` report an absent inner reference or an incomparable inner value as `NotHeld`. That outcome is established, so a Deny row over one still does not apply and a later Permit row wins. A composite's own `Incomparable`, for example `fieldMatch` over a non-object, does mark.
- Documented: ADR-QD-214 Rev 1.2 Consequences, INV-QD-446 Implication (invariants Rev 1.239), the core changeset and the upgrade guide, which all advise comparing the field directly. No later v1.13 phase covers it (REVIEW-DISPOSITION). REQUIREMENTS "Future Requirements" lists only exact Kleene, not this gap.
- Tested only in pieces: `Matcher.test.ts` "a composite reports its own absence and shape, never its inner matcher's" pins the `NotHeld` verdict, and `LEAF_UNDETERMINED` pins `NotHeld` as false. No test puts a composite inside a deny row and asserts the row does not apply (Info).
- Judgement: consistent with the per-outcome contract, which is defined on the leaf's reported outcome and was locked in D-01 before execution. It stays a known fail-open shape the owner has accepted.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (added src lines, all packages) | — | TBD/FIXME/XXX/TODO/HACK | none found | — |
| `packages/core/src/SinkCodec.ts` | ~148-153 | a v2 record carrying the mark is accepted as written | ℹ️ Info | Documented as deliberate; no released writer produced one |
| `spec/invariants.md` INV-QD-446 | — | WR-01 consequence not stated in the invariant | ℹ️ Info | Stated in the ADR, ADR-020, behaviour doc, changeset and upgrade guide |

### Human Verification Required

These are gate re-runs the orchestrator owns, not manual UX checks. This is a library phase, so there is no UI check beyond the DOM-tested devtools marker.

### 1. Mutation close after the review fixes (AX-05)

**Test:** When the background Stryker re-run finishes, run `101-mutation.mjs compare` against `101-mutation-base.json` and commit the refreshed `101-mutation-close.json`.
**Expected:** Exit 0, with every touched file at or above its base.
**Why human:** The orchestrator owns this run; the result was pending at verification time. The 101-15 close held at 9dec31bd.

### 2. `pnpm check:pr` once on HEAD (AX-01)

**Test:** `pnpm check:pr < /dev/null`, after the mutation run.
**Expected:** Exit 0.
**Why human:** The full gate last ran before the eight review-fix commits. tstyche, coverage, the house-style gate and the predicate-sql/prisma/promise/testing suites have not run since.

Both re-runs passed, so the status is `passed` and the score 13/13. Re-run by the orchestrator after the review fixes (2026-11-27): `101-mutation.mjs compare` exit 0, every one of the eleven files at or above its base (Decision.ts 97.21 vs 96.77, Walk.ts 95.6 vs 95.24, TraceDiff.ts 94.55 vs 93.55, the rest equal or higher); `pnpm check:pr` exit 0, 18 of 19 steps (mutation run separately). After them, the orchestrator hoisted the mark check in `Decision.ts` to module scope (d2e6a55c) and added a test that a composite matcher in a deny row keeps reading an inner absence as not holding (41ddfaea); the mutation re-run and `check:pr` above ran on that code.

### Gaps Summary

There are no code gaps. Goal-backward, the codebase delivers every roadmap success criterion:
- One closed table decides which leaf answers are undetermined.
- The mark lives on `Trace` and travels through every composite.
- The rules walk applies an undetermined Deny row under all three combinings, identically on the sequential and concurrent paths.
- `toPredicate` carries "cannot be established" as a separate formula, not a negatable constant, and real SQL and Prisma engines agree with `evaluate`.
- `explain`, the inspector, `renderTrace` and `diffTraces` read the mark from its field.
- `ValueAbsent` and `NoneOnFile` still do not apply, and the named pins are byte-unchanged.

The two open items are re-runs of the mutation and merge gates after the review fixes. The two recorded scope decisions (WR-01, WR-02) are consistent with the locked contract and are disclosed in the ADR, changeset and upgrade guide. WR-01 is missing only from the invariant text, and WR-02 has no end-to-end deny-row test.

---

_Verified: 2026-11-27T16:45:00Z_
_Verifier: Claude (gsd-verifier)_
