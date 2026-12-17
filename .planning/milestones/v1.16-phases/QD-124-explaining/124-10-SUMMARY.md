---
phase: QD-124-explaining
plan: 10
subsystem: devtools
tags: [why-not, remedies, verification, calibration, agreement-corpus, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 09's calibrate, subPolicyAt, evaluateAllBranches and the sealed test; plan 05's whyNot reading and blockers"
provides:
  - "verifyRemedies(entry, denied, input, source): Effect<RemedyReport>, every run simulate, sequential, after calibration"
  - "planRemedies(entry, denied, input, source): { runs, causesIO } counting the calibration run, each combined fix and the what-if sweep"
  - "RemedyResult (VerifiedAllow | DoesNotSuffice { verdict } | CouldNotVerify { error }), VerifiedRemedy, RemedyReport (Verified | NotCalibrated | Refused)"
  - "whyNotText: remediesPlan, verifying, remedyResult, combinedLead, noRemedy, remediesAnnouncement"
  - "AgreementFeature gains whyNot; runners.whyNot pinned at 15 comparisons; BLOCKER_QUESTIONS in the corpus"
affects: [124-11, 124-14, 124-16, 124-18, 124-25, 124-27]

actuals:
  tokens: 13000
  tasks: 3
  commits: 7

plan_head_before: 48aed2e1b07fb53a7831a2e34002e62c954adc84
plan_head_after: 4734e17135fe0919d4a3fc439add870c4ab9103b

tech-stack:
  added: []
  patterns:
    - "a remedy is shown with the verdict its own whole-policy simulate produced: allow is VerifiedAllow, another decision DoesNotSuffice, a failed outcome CouldNotVerify with the error's tag"
    - "a branch's combined fix is remedyEdits on that branch's sub-policy (subPolicyAt by the branch's path), folded with composeEdits; labels are never matched to leaves"
    - "the agreement member records a real denial, reads whyNot, and compares every sub-run and remedy result with evaluate"

key-files:
  created:
    - packages/devtools/test/model/WhyNotRemedies.test.ts
  modified:
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/test/model/WhyNotRun.sealed.test.ts
    - packages/devtools/test/model/WhyNotText.test.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - packages/devtools/test/agreement/corpus.ts

key-decisions:
  - "planRemedies takes the TimelineEntry, not the policy: the branch sub-policies need the entry's tree (subPolicyAt walks tree and policy together), so (entry, denied, input, source) mirrors verifyRemedies; a row with no decision plans 0 runs"
  - "subPolicyAt's target is { path } rather than an InspectNode, so a branch addresses its own sub-policy without a node lookup; every existing call still type-checks"
  - "No remedy ever satisfies a DenyRowUndetermined, DenyRowMatched or NegatedHeld blocker: remedyEdits builds no edit under a deny row or a negation, and every remedy is a whole-policy run that keeps denying there, so it reads DoesNotSuffice { verdict: Deny } and cannot read VerifiedAllow. No special case exists in the code; the three blockers are pinned by tests"
  - "A branch with no buildable edit has no combined fix; its sub-sweep's skipped requirements join the whole-policy sweep's, deduped by requirement; no remedy at all is Verified with an empty list"
  - "The agreement count for whyNot is 15 (6 denied leaves, 1 negated blocker, 8 remedies over the denied corpus questions); BLOCKER_QUESTIONS (two questions) is kept out of CORPUS so the other four pinned counts do not move"

requirements-completed: [DVEXP-01, DVEXP-02]

coverage:
  - id: D1
    description: "A remedy is verified on the whole policy after calibration: the branch's combined fix and the what-if single remedies each carry the verdict of their own run; the first remedy for anyOf(admin, editor) is branch 1's fix and reads VerifiedAllow"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRemedies.test.ts#the first remedy is branch 1's fix and it reads VerifiedAllow"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every result kind is truthful and ordered: DoesNotSuffice for a remedy that leaves a requirement denied, CouldNotVerify (never DoesNotSuffice) for a run that meets a failing port, verified first then combined before single, an empty list when no edit is built"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRemedies.test.ts#verifyRemedies reports what each remedy's own run said"
        status: pass
    human_judgment: false
  - id: D3
    description: "An unreproduced recording is NotCalibrated and runs no remedy; an unavailable source and a row with no decision are Refused"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRemedies.test.ts#verifyRemedies calibrates first"
        status: pass
    human_judgment: false
  - id: D4
    description: "A deny row that could not be established, a deny row that matched and a negated requirement that held are never read as satisfied by any remedy"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRemedies.test.ts#verifyRemedies never reads a blocker as satisfied"
        status: pass
    human_judgment: false
  - id: D5
    description: "planRemedies states the runs (calibration, each combined fix, the sweep's baseline and edits) and the I/O before a verification, and equals the runs a verification makes"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRemedies.test.ts#planRemedies says what a verification would do before it does it"
        status: pass
    human_judgment: false
  - id: D6
    description: "With a real sink and cache in scope, remedy verification through a reached live port writes no record and no cache entry"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotRun.sealed.test.ts#ADR-QD-246 INV-QD-042 DVEXP-02 verifying remedies leaves the sink and the cache alone"
        status: pass
    human_judgment: false
  - id: D7
    description: "Every remedy sentence of the UI-SPEC lives beside the model, tested against the exact strings"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotText.test.ts#whyNotText, remedies"
        status: pass
    human_judgment: false
  - id: D8
    description: "Why-not's sub-runs and remedy results equal evaluate's over the whole corpus (15 comparisons pinned) and over the three blocker kinds, which is the evidence for the context-free claim"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 whyNot agrees with evaluate on every corpus question"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVEXP-01 the whyNot member reads every kind of blocker"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-07
status: complete
---

# Phase QD-124 Plan 10: Verified remedies and the whyNot agreement member Summary

**`verifyRemedies` calibrates, then runs each listed branch's combined fix and the what-if single remedies through `simulate` on the whole policy, so every remedy carries the verdict its own run produced; the agreement corpus gains a pinned `whyNot` member (15 comparisons) that checks every sub-run and remedy result against `evaluate`.**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-07T21:42Z
- **Completed:** 2026-12-07T21:55Z
- **Tasks:** 3 (7 commits: three RED or test-only, three GREEN or feature, one refactor)
- **Files modified:** 10 (1 created)

## Accomplishments

- `verifyRemedies(entry, denied, input, source)` answers `Refused` (source cannot be had, or the row has no decision), `NotCalibrated { refusal }` (nothing run, the scripted port's call count is 0), or `Verified { remedies, skipped }`. Order of work: source refusal, calibration, one combined fix per listed branch in rank order (`remedyEdits(subPolicyAt(...), input)` folded with `composeEdits`, run on the whole policy), then `whatIf(policy, input, { weakenings: false, remedies: true, source })` for the single remedies. Sequential, all `simulate`.
- `RemedyResult` is closed: `VerifiedAllow`, `DoesNotSuffice { verdict }`, `CouldNotVerify { error }`. A failed outcome is `CouldNotVerify` with the error's tag, tested with a dying attribute port; a mutation reading it as `DoesNotSuffice` turns that test red.
- The report is ordered with `effect/Order`: verified, does-not-suffice, could-not-verify; combined fixes (by branch rank) before single remedies within each class; `skipped` is every sweep's skipped requirement, deduped; no remedy at all is `Verified` with an empty list.
- The three blockers: no remedy satisfies them. `remedyEdits` builds no edit under a deny row or a negation, and each remedy runs on the whole policy, so a table with an undetermined deny row keeps denying: every permit-row remedy reads `DoesNotSuffice { verdict: "Deny" }`, never `VerifiedAllow`. Pinned for `DenyRowUndetermined`, `DenyRowMatched` and `NegatedHeld`.
- `planRemedies` counts the calibration run, each combined fix and the sweep's baseline and edits, and a test ties it to the runs a verification makes (`listed remedies + 2`).
- The sealed test runs `verifyRemedies` through a reached live port with a real `DecisionSink` log and `DecisionCache` in scope: 0 records, 0 cache entries. Setting `simulationLayer`'s `shadow` to `"none"` turns it red (2 and 5 written).
- `whyNotText` gained `remediesPlan`, `verifying`, `remedyResult`, `combinedLead`, `noRemedy`, `remediesAnnouncement`, each against the UI-SPEC string; the announcement counts each class, leaves a zero part out, and names a refusal by its title.
- `AgreementFeature` is the full union with `whyNot`; `runners.whyNot` records a real denial, reads `whyNot`, runs every denied leaf and every blocker as its own sub-policy against the recorded node, then every remedy's edited whole-policy question against its result. 15 comparisons (6 denied leaves, 1 `NegatedHeld`, 8 remedies); the other four counts (20, 59, 19, 7) did not move. Mutations (a combined fix run on the unedited input; a wrong sub-policy) turn it red.

## Task Commits

1. **Task 1 (tracer): one remedy end to end**
   - `62399d2b3` test: failing test (the types are real, `verifyRemedies` and `planRemedies` are stubs; the target fails `Refused` where `Verified` is expected)
   - `7731528c4` feat: calibrate, combined fixes, single remedies, `planRemedies`, `subPolicyAt` takes `{ path }`
2. **Task 2: every result kind, order, calibration, sealing, the sentences**
   - `51df2679e` test: the behaviours and the sealed test (see Plan-wording differences: no RED step)
   - `5b07d6bbf` test: failing test for the remedy sentences
   - `0900e9576` feat: the remedy sentences
3. **Task 3: the whyNot agreement member** - `6717d3e41` (test)
4. **Cleanup:** `4734e1713` refactor, `resultOf` module-private

**Plan metadata:** the docs commits that carry this file, STATE.md and ROADMAP.md.

## Files Created/Modified

- `packages/devtools/src/model/WhyNotRun.ts` - `verifyRemedies`, `planRemedies`, `RemedyResult`, `VerifiedRemedy`, `RemedyReport`
- `packages/devtools/src/model/WhyNot.ts` - `subPolicyAt`'s target is `{ readonly path: string }`
- `packages/devtools/src/model/WhyNotText.ts` - the remedy sentences
- `packages/devtools/test/model/WhyNotRemedies.test.ts` (new, 14 tests), `WhyNotRun.sealed.test.ts` (+1), `WhyNotText.test.ts` (+6)
- `packages/devtools/test/agreement/AgreementFeature.ts`, `runners.ts`, `Agreement.test.ts`, `corpus.ts` - the `whyNot` member, `BLOCKER_QUESTIONS`

## TDD Gate Compliance

- **RED (Task 1):** target `the first remedy is branch 1's fix and it reads VerifiedAllow` ran under the TAP reporter and failed on its planned assertion (`expected Verified, got Refused`) against the stub. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` (`target_test_failed`). Semantic assessment: the target executed; no load, syntax or fixture fault. The RED test also asserted the label `grant role admin`, the plan's informal wording; the real label is `with role admin` (`remedyEdits`' own), so that literal was corrected in the GREEN commit. The assertion was not reached at RED.
- **GREEN (Task 1):** `7731528c4`, the target passes.
- **RED (Task 2's sentences):** target `the remedies plan sentence says where the verifying runs happen` failed on string equality against empty stubs; `RED_EVIDENCE_OK`. The first attempt returned `no_target_test_failure` because the title repeated one in plan 09's block; the title was made unique before the RED commit.
- **GREEN:** `0900e9576`.
- **No RED for the behaviour tests of Task 2 and for Task 3:** they hold against Task 1's implementation, written to the whole feature. To show they can fail I mutated the source and reverted each with `git checkout -- <file>` or a saved copy: a failure read as does-not-suffice (1 red), calibration removed (1 red), the sort removed (5 red), an allow always verified (5 red), `shadow: "none"` (sealed red), a combined fix run on the unedited input (agreement red), a wrong sub-policy (agreement red).
- **No REFACTOR commit beyond `4734e1713`**, which only narrows an export.

## Decisions Made

See `key-decisions`. In short: `planRemedies` takes the entry; `subPolicyAt` takes anything with a path; blockers need no special code because a whole-policy run cannot satisfy them; the agreement count is 15 with the blocker questions held outside `CORPUS`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `planRemedies` signature**
- **Found during:** Task 1
- **Issue:** the plan gives `planRemedies(denied, policy, input, source)`. The combined fixes' count needs each branch's sub-policy, which `subPolicyAt` finds from the entry's explanation tree; a policy and a `Denied` reading alone cannot give it, and an inexact count would make `Verifying {i} of {n}` wrong.
- **Fix:** `planRemedies(entry, denied, input, source)`, mirroring `verifyRemedies`; the policy is `entry.decision.policy`.
- **Files modified:** `WhyNotRun.ts`, tests
- **Commit:** `7731528c4`

**2. [Rule 3 - Blocking] `subPolicyAt`'s target type**
- **Found during:** Task 1
- **Issue:** a branch is not an `InspectNode`, and the function reads only `target.path`.
- **Fix:** the parameter is `{ readonly path: string }`, structurally accepted by every existing call.
- **Files modified:** `WhyNot.ts`
- **Commit:** `7731528c4`

**3. [Rule 2 - Missing critical] A deny row that could not be established**
- **Found during:** Task 1 (carry note for 124-09/10)
- **Issue:** `remedyEdits` ignores an undetermined deny row, so the plan had to say what a remedy for such a table reads.
- **Fix:** nothing to special-case: each remedy is a whole-policy run, which keeps denying at that row and reads `DoesNotSuffice { verdict: "Deny" }`, never `VerifiedAllow`; the module doc states it and a test pins all three blockers.
- **Files modified:** `WhyNotRun.ts`, `WhyNotRemedies.test.ts`
- **Commit:** `7731528c4`, `51df2679e`

### Plan-wording differences, not deviations in behaviour

- **Task 2 had no RED step** for the behaviours (see TDD Gate Compliance); its sentences did.
- **The role remedy's label is `with role admin`, and an attribute remedy's is `with subject attribute dept = news`**; the plan's `grant role admin` is informal wording of the UI-SPEC, whose own examples (`grant role editor`) are the remedy's "own label".
- **A subject attribute the edit sets is read before the port**, so a combined fix that sets an attribute does not reach a failing attribute port. The `CouldNotVerify` test therefore uses the single remedy that grants the role (which does reach the port), and the combined fix reads `VerifiedAllow`. This is the evaluator's behaviour, and the agreement member confirms it matches `evaluate`.
- **`resultOf` is module-private** (the plan lists it as a function of the module, not a provided artifact).
- **The three-blocker expectation of the agreement member** is met with `BLOCKER_QUESTIONS` (a deny row that matched, one that could not be established) plus the corpus's own `not, of a held role`; `Agreement.test.ts`'s `compare` gained an optional `questions` argument (default `CORPUS`), which changes no existing count.
- **Commit 5b07d6bbf's RED holds stubs** (empty-string members), as plan 09's did: a test importing a missing symbol fails at load, which the classifier refuses.

**Total deviations:** 3 auto-fixed (2 blocking, 1 missing-critical). **Impact on plan:** the outputs are as specified; one signature differs from the plan's text.

## Owner-approved expectation changes

None. No existing RED, characterization or value-pin expectation was touched; the four existing agreement counts are unchanged.

## Issues Encountered

- A first TAP RED record was `INVALID_RED` (`no_target_test_failure`) because two tests shared a title; a unique title fixed it.
- The first run of the `CouldNotVerify` test read `VerifiedAllow` for the combined fix: a subject attribute set by an edit is read before the port, so the test targets the single role remedy instead.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or file access: every run is the existing `simulate` and `whatIf`, no policy walk identifier was added (`POLICY_WALK_BUDGET` is unchanged: `Remedies.ts` 4, `WhyNot.ts` 2).

## Flagged for later plans

- **Plan 11 (surface):** new `WhyNotRun.ts` names for the barrel with ADR-QD-246 Surface, both `124-surface-expected*.txt`, `spec/overview.md` (CCR-QD-558) and `surface.test.ts`: `verifyRemedies`, `planRemedies`, `RemedyResult` (value and type), `RemedyReport` (value and type), `VerifiedRemedy` (type). `RemedyReport.Verified` names `SkippedRemedy` (from `Remedies.ts`) in its type, so the d.ts may need it exported as a type if it is not already; `RemedyReport.NotCalibrated` names `CalibrationRefusal` (plan 09). `resultOf`, `branchFixes` and the other helpers stay private.
- **Plan 14 (session):** build the remedy run as `verifyRemedies(entry, denied, input, prepareSource(choice, { ports, capture }))` and the plan sentence as `whyNotText.remediesPlan(planRemedies(entry, denied, input, describeSource(...).source))`; `Verifying {i} of {n}` has no per-run callback, as for evaluate-all, so the session shows `verifying(0, n)` until the answer arrives; interruption discards the result. The remedy runner is called only with the grant (D-08).
- **Plans 16 and 18 (views):** draw each `VerifiedRemedy` row as: for `kind: "combined"`, the lead `whyNotText.combinedLead(branchRank)` then the composed `label`; for `single`, the `label`; then `whyNotText.remedyResult(result)` (the glyph `✓` and `!` are in the string; the ink is the view's: allow for `VerifiedAllow`, warn for `CouldNotVerify`, muted for `DoesNotSuffice`). The list is already in the model's order. Empty `remedies` reads `whyNotText.noRemedy()`; `skipped` is shown under the `no remedy could be built for` heading with the existing `skippedRemedyText`. The announcement is `remediesAnnouncement(report)`. A combined fix whose only edit equals a single remedy appears twice by design.
- **Plan 25:** BEH-QD-973/974 traceability paths: `WhyNotRemedies.test.ts`, `WhyNotRun.sealed.test.ts`, `WhyNotText.test.ts`, `Agreement.test.ts`. State: calibration gates every remedy; a failed run is `CouldNotVerify`, never `DoesNotSuffice`; no remedy is matched to a leaf by label; the three blockers are never satisfied; `verifyRemedies` and the what-if sweep share one baseline run counted in `planRemedies`; the agreement member's count is 15.
- **Plan 27:** the three agreement files are test scope; `WhyNotRun.ts` and `WhyNotText.ts` are already under `src/model/**`. Mutation was not run here.
- **Commit note:** every commit in this plan carries the Co-Authored-By trailer.

## Self-Check: PASSED

- `packages/devtools/test/model/WhyNotRemedies.test.ts` exists, and `WhyNotRun.ts`, `WhyNotText.ts`, `runners.ts` hold the new names.
- Commits `62399d2b3`, `7731528c4`, `51df2679e`, `5b07d6bbf`, `0900e9576`, `6717d3e41`, `4734e1713` are ancestors of HEAD; `git rev-list --count 48aed2e1b..HEAD` is 7.
- `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test/model packages/devtools/test/agreement`: 104 files, 2363 tests pass; `tsc -b packages/devtools` and `tsc -p tsconfig.test.json --noEmit` exit 0; `oxlint` on the touched files is silent; `node scripts/check-house-style.mjs` is clean; `pnpm circular` is clean.
- The acceptance greps hold: `weakenings: false` prints one line in `WhyNotRun.ts`; `git diff --stat` of `WhatIf.ts` and `Remedies.ts` against `124-01-base.sha` prints nothing; `"whyNot"` prints one line in `AgreementFeature.ts` and `whyNot: { runner: runners.whyNot` one in `Agreement.test.ts`; `WhyNotText.test.ts` names `✓ verified: this would allow`.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
