---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
verified: 2026-12-02T21:20:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-01-PLAN.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-01-SUMMARY.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-02-PLAN.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-02-SUMMARY.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-03-PLAN.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-03-SUMMARY.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-04-PLAN.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-04-SUMMARY.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-05-PLAN.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-05-SUMMARY.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-06-PLAN.md"
  - ".planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-06-SUMMARY.md"
  - "packages/react/test/SeedRecordAgreement.test.ts"
  - "spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md"
covered_digest: "v4:sha256:456865bf33c15fdfac4b03c1bbf48c856bd01ee7489a6ba6654087e84b7c5e09"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 113: One seed-admission rule, not two state machines Verification Report

**Phase Goal:** Whose seed a hydrated question holds is decided by one rule, the registry's subject history, with the per-question state reduced to "answered yet"; or, if re-checking ADR-QD-217's reset residual shows the two records are not redundant, the phase closes as a recorded decision saying so.
**Verified:** 2026-12-02
**Status:** passed
**Re-verification:** No, initial verification

The goal is disjunctive. The probe's verdict is NOT_REDUNDANT (branch N), so the second arm applies. Success criteria 2 and 3 open with "If the records are redundant" and are conditional. They do not apply under branch N and are not counted as gaps.

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | SC1 / SADM-01: a probe test on the phase base re-checks the reset residual and records whether the two records are redundant; a not-redundant verdict closes the phase as a recorded decision | VERIFIED | `packages/react/test/SeedRecordAgreement.test.ts` (975 lines, added by `4d6952c4`) is green: 38 of 38 run here (`pnpm exec vitest run --project react ...`). `git diff 92e75ba0 4d6952c4 -- packages/*/src` is empty, so it was committed on the unchanged source. The verdict test asserts `disagreeing` and `collisions` as literal lists (2 and 2 entries) and asserts no seed is served to another defined subject (`servedToAnother` is 0). `113-PROBE.md` frontmatter has `verdict: NOT_REDUNDANT`, `branch: N`. `113-close.mjs` reads it, and its `--self-test` printed `self-test ok 23`. |
| 2 | SC4 / SADM-04: ADR-QD-226 records the outcome with the residual's evidence and the rejected options; `MODULE_STATE_BUDGET` and the AGENTS.md §13 note move only if they move | VERIFIED | `spec/decisions/226-...md` is Rev 1.5, Accepted. Its two disagreements and two collisions match the test's literal lists verbatim (compared against lines 965-972 of the test file). It rejects three alternatives by test title. ADR-QD-217 gains Rev 1.8 with one dated note and no other text change. `git diff 92e75ba0 -- AGENTS.md scripts` is empty, so neither budget nor the §13 note moved. |
| 3 | SC2 (conditional): if redundant, the seed tests pass unedited against one rule | VERIFIED (not applicable, branch N) | Verdict is not redundant. No seed-test file changed: `git diff 92e75ba0 HEAD` outside `.planning` touches only the new probe test and spec files. |
| 4 | SC3 (conditional): if redundant, per-question state shrinks to "answered yet" and `SubjectsHeld` and the subject arms go | VERIFIED (not applicable, branch N) | `git diff 92e75ba0 -- packages/react/src packages/core/src` is empty. Plans 02-04 each ended as "not taken" (`fc0d1102`, `a18976c2`, `daa533f1`) and changed nothing. |

**Score:** 4/4 truths verified (2 applicable and 2 conditional and not applicable). 0 behavior-unverified.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/react/test/SeedRecordAgreement.test.ts` | The probe, kept | VERIFIED | Exists, substantive, green 38 of 38. No `as`, `!`, `any`, `switch`, `async`/`await`, console, clock, `Record<string, unknown>`, Stryker disable, or module-scope `let`. |
| `113-PROBE.md` | Machine-read verdict | VERIFIED | Frontmatter `verdict: NOT_REDUNDANT`, `branch: N`, `disagreeing: 2`, `collisions: 2`. |
| ADR-QD-226 | The decision | VERIFIED | Present, indexed in `spec/decisions/index.yaml`. |
| CCR-QD-506 | Register row | VERIFIED | `spec/README.md` row 443 names ADR-QD-226 Rev 1.5 and ADR-QD-217 Rev 1.8. Its "Unused:" list is BEH-QD-868 to 872 and INV-QD-459 and 460. |
| BEH-QD-845 / INV-QD-022 / traceability | Residual pinned | VERIFIED | INV-QD-022 has the dated note and Rev 1.275. BEH-QD-845 and traceability are in the diff (`spec/behaviors/19-hydration.md`, `spec/traceability.md`). |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| ADR-QD-226 lists | Probe test literals | verbatim strings | WIRED | Both disagreement lines and both collision lines are identical to the test's `toEqual` literals. |
| `113-PROBE.md` verdict | `113-close.mjs` | machine read | WIRED | Self-test 23 checks, each shown failing on its own input. |
| CCR-QD-506 unused ids | Spec text | grep | WIRED | `BEH-QD-868..872` and `INV-QD-459/460` occur only in `spec/README.md`. None is used elsewhere in spec, packages, scripts or features. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Probe green on unchanged source | `pnpm exec vitest run --project react packages/react/test/SeedRecordAgreement.test.ts < /dev/null` | 38 passed (38) | PASS |
| Source unchanged | `git diff 92e75ba0 -- packages/react/src packages/core/src AGENTS.md scripts stryker.react.mjs .changeset pnpm-lock.yaml` | empty | PASS |
| Spec gate | `pnpm spec:verify:strict < /dev/null` | `PASS: 21 FAIL: 0 SKIP: 0`, exit 0 | PASS |
| Close script's checks | `node 113-close.mjs --self-test` | `self-test ok 23` | PASS |

### Probe Execution

The probe is the phase's own deliverable and is covered in the spot-checks above. No other probes are declared.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
| ----------- | ----------- | ------ | -------- |
| SADM-01 | Probe before code, verdict recorded | SATISFIED | Truth 1. |
| SADM-02 | Seed tests pass unedited against one rule | SUPERSEDED by ADR-QD-226 | Conditional on redundancy; branch N. REQUIREMENTS.md still shows Pending, which the orchestrator updates at the close (not a gap). |
| SADM-03 | Per-question state shrinks to "answered yet" | SUPERSEDED by ADR-QD-226 | Same. |
| SADM-04 | ADR-QD-226 records the outcome | SATISFIED | Truth 2. |
| WX-01 | `pnpm check:pr` green | SATISFIED | `113-CLOSE.md` records exit 0 on `b107517e` (18 of 19 steps, mutation skipped by design). Orchestrator re-checks after the review fixes: typecheck, lint, house-style, react suite 963 of 963. Gate 10 re-run here: 21/0. Not re-run in full by me. |
| WX-02 | ADR, CCR, BEH/INV, traceability, only reserved ids; unused named | SATISFIED | ADR-QD-226, CCR-QD-506 and ARCH-151 used. Seven unused ids named in the CCR row and not used elsewhere. |
| WX-03 | overview and export gates, changeset policy | SATISFIED | No export change (`packages/*/src` diff empty), no changeset (`.changeset` diff empty), gate 13 recorded in `113-CLOSE.md` (949 exports). |
| WX-04 | No forbidden constructs | SATISFIED | Grep of the probe file finds none. No src change and no budget change. |
| WX-05 | Coverage and Stryker held | SATISFIED | Package diff is empty, so no figure can move. |
| WX-06 | Characterisation before change; RED amended only with owner approval | SATISFIED | Probe written on the unchanged base; no seed expectation edited. Four literals were recorded as the base's observed values, disclosed in ADR-QD-226 and `113-PROBE.md`. |
| WX-07 | No ids or phase numbers in titles; nothing pushed, published or merged | SATISFIED | See anti-pattern checks below. |

No orphaned requirements. All SADM and WX ids map to Phase 113.

### Anti-Patterns Found

| Check | Result |
| ----- | ------ |
| Trailers over `92e75ba0..HEAD` | 31 commits, each with exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and no other co-author line. |
| Ids or P-NN labels in the probe test | 0 matches for `P-NN`, `ADR-QD`, `BEH-QD`, `INV-QD`, `CCR-QD`, `D-NN` or phase numbers (comments and titles). |
| Pushed, published | `arch-wave-18` has no upstream and is not among `origin`'s heads; no tag contains HEAD. |
| `pnpm-lock.yaml` | Unchanged against `92e75ba0`. |
| TBD, FIXME, XXX | None found in the files this phase changed outside `.planning`. |

### Human Verification Required

None. Nothing in this phase is visual or runtime-dependent, and every truth was checked against code or a run.

### Gaps Summary

No gaps. The probe found the per-question standing and the registry's subject record not redundant on two reads, both after a `reset`, so the merge was correctly not taken. ADR-QD-226 records that with verbatim evidence that matches the test. No source changed.

Residual risks, not gaps:
- I did not re-run the full `pnpm check:pr` or `pnpm test`; I relied on `113-CLOSE.md` and the orchestrator's re-checks for those. The only changes after the close were a test file (retitles, timers, one assertion) and spec wording. The probe and gate 10 pass on HEAD.
- Untracked `113-REVIEW*.iter*.md` and `113-REVIEW-FIX.iter*.md` files sit in the phase directory, as the repo's tooling notes expect.

---

_Verified: 2026-12-02_
_Verifier: Claude (gsd-verifier)_
