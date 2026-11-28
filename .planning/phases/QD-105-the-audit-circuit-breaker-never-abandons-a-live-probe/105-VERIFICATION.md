---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
verified: 2026-11-28T15:45:00Z
status: passed
score: 4/4 roadmap criteria, 4/4 phase requirements (PROBE-01..04), 8/8 cross-cutting (AX-01..08) verified
covered_files:
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-01-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-01-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-02-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-02-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-03-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-03-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-04-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-04-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-05-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-05-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-06-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-06-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-07-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-07-SUMMARY.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-08-PLAN.md"
  - ".planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-08-SUMMARY.md"
  - "packages/audit/src/AuditDecisionSinkLive.ts"
  - "packages/audit/src/CircuitBreaker.ts"
covered_digest: "v4:sha256:d9a69c22b63257fa9c5422905ac967c1fada6e98b6f84e4151f8c4f8d41f99f3"
behavior_unverified: 0
overrides_applied: 0
human_verification: []
---

# Phase 105: The audit circuit breaker never abandons a live probe — Verification Report

**Phase Goal:** The breaker's transition function is correct whatever the configuration: a claimed probe is not aged out before the probe's own bound, so a healthy store that answers slowly can close the breaker.
**Verified:** 2026-11-28
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

Verified against the code and by running it, not from the SUMMARYs. The source change is small and matches the claim: `CircuitBreaker.ts` (+105/-) and `AuditDecisionSinkLive.ts` (+34/-) are the only `src` files that differ from the base `0cda2bd8`.

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | A pure regression over `step` with a clock argument, `resetTimeoutMs: 5000` and a probe still running at 5 s is RED on the base and green after (PROBE-01) | VERIFIED | Reproduced RED on the base independently (below). Green on the current tree: `pnpm vitest run packages/audit` gives 37 files, 760 tests, all pass. |
| 2 | A claimed probe is not aged out before its own bound; an unclaimed window still ages out; a probe that never settles is released; the bound comes from one place in the sink and is never a setting (PROBE-02) | VERIFIED | `observeState` HalfOpen arm ages out at `resetTimeoutMillis + (probeClaimed ? probeBoundMillis : 0)`. `claimState` applies the unclaimed limit first, so a late claim reopens the window and is lost. Tests O6–O11 (exact boundaries), C3–C7, and H1 (hung probe released at its limit, the next window's probe claimable, late answers ignored) pass. The bound is `probeBoundOf(storeCallTimeout, staging)` (`AuditDecisionSinkLive.ts:128`), called once at `:191`. `probeBound` is not a field of `AuditDecisionSinkOptions` and `probeBoundOf` is not in `index.ts`. |
| 3 | `Duration.infinity` is stated and tested, exact-boundary rows kill the mutants, `stryker.audit.mjs` re-taken with no touched file's score lower (PROBE-03) | VERIFIED | `probeBoundMillisOf` returns `resetTimeoutMillis` for a non-finite bound, so no `Infinity` reaches a sum. Tests: "with no deadline, a hung probe's window is kept one more cooldown", O10/O11, and `probeBoundMillisOf` rows for `infinity` and `times(infinity, 2)`. `105-mutation.mjs compare`: `CircuitBreaker.ts` base 85.29 → close 91.56, `AuditDecisionSinkLive.ts` 100 → 100. `fresh`: 85 added lines / 33 mutants on them / 0 open in `CircuitBreaker.ts`; 30 / 3 / 0 in the sink. `stryker.audit.mjs` mutates `packages/audit/src/**/*.ts`, so both files are covered and the config needs no edit. |
| 4 | ADR-QD-158 amended; INV-QD-052 and BEH-QD-251 restated (PROBE-04) | VERIFIED | ADR-QD-158 is at 1.7 with decisions 6 and 7, five rejected alternatives, and an "Effect modules checked" table. BEH-QD-251 and BEH-QD-379 carry the new REQUIREMENT text and amendment notes. INV-QD-052 is restated. `spec/traceability.md` and the CCR-QD-498 row are updated. `pnpm spec:verify:strict`: 21 PASS, 0 FAIL, 0 SKIP. `spec-revise --check`: clean. |

**Score:** 4/4 truths verified, 0 behavior-unverified. Every behavior-dependent truth (the age-out, claim and release transitions) is exercised by a passing test, not only present in the code.

### PROBE-01 RED, reproduced independently

I extracted the base tree (`git archive 0cda2bd8`) to a scratch directory, linked `node_modules`, and ran the regressions from the phase's own commits against the unchanged base source:

- Pure `step` row, the file at `07b16aa8` with rules `{resetTimeoutMillis: 5000, probeBoundMillis: 10_000}`: FAILS on the base. The Observe at the reset reopens the claimed window as generation 5 and `Open`, and the `Success({generation: 4})` is then dropped (the actual Open/Open/undefined sequence against the expected HalfOpen/Closed one). This matches `105-RED-EVIDENCE.md`.
- Wired sink row ("a probe still running when the reset timeout passes settles, and its success closes the breaker"): FAILS on the base with the last outcome `Skipped/Staged` where `Written/Committed` is expected.

Both pass on the current tree. The base failure is the defect described in the roadmap (the late success of the old generation is dropped, so the breaker never closes).

One minor limit: the sink row does not use "3 s per call" doubles. The shipped audit doubles have no delayed Ok, and the audit hand-layer budget forbids a hand-built port layer. The row models the same mechanism with a stage held to a 6 s deadline under `TestClock`. The pure `step` row is the literal 5000 ms case from the criterion. I accept this as faithful.

### Required Artifacts

| Artifact | Status | Details |
| -------- | ------ | ------- |
| `packages/audit/src/CircuitBreaker.ts` | VERIFIED | `Rules.probeBoundMillis`; HalfOpen age-out and claim arms; `probeBoundMillisOf` (ceil, cap at `MAX_SAFE_INTEGER`, infinite → one cooldown); `claimProbe` counts a win only when the next state is `HalfOpen` and changed. No new `as`, `!`, `any`, `switch`, `fnUntraced`, ambient clock or Stryker disable. |
| `packages/audit/src/AuditDecisionSinkLive.ts` | VERIFIED | `probeBoundOf` is the single source (two calls with staging wired, one without; the commit is outside the probe). `checkStoreCallTimeout` moved before the breaker is built, documented as a refusal-order change and tested. |
| Tests (`CircuitBreaker*.test.ts`, `AuditSinkDeadline.test.ts`) | VERIFIED | Fixtures pass `Duration.zero`, so existing expectations did not move. New rows: RED regressions, exact-boundary O6–O11, claim rows C3–C7, H1, a sequence property, `probeBoundMillisOf` and `probeBoundOf` tables, sink adapter rows. |
| `spec/decisions/158-…`, `spec/behaviors/33-audit-pipeline.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` | VERIFIED | Revisions and change-history lines agree (spec-revise clean). |
| `.changeset/audit-live-probe-not-abandoned.md` | VERIFIED | `@qadi/audit` patch, accurate: no option, export or type change, and it states the refusal-order change. |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `AuditDecisionSinkLive` | `makeCircuitBreaker` | `probeBound: probeBoundOf(storeCallTimeout, staging)` | WIRED |
| `makeCircuitBreaker` | `step` | `probeBoundMillisOf(options.probeBound, resetTimeoutMillis)` into `Rules` | WIRED |
| `step` Observe and Claim | `observeState` / `claimState` | read `rules.probeBoundMillis` and `halfOpen.probeClaimed` | WIRED |
| `admit` | `claimProbe` | a lost claim (window reopened) answers `Refused` | WIRED and tested (C4, adapter rows) |

### Data-Flow Trace

The bound flows from the user's `storeCallTimeout` (or its 5 s default) through `probeBoundOf` and `probeBoundMillisOf` into `Rules`, and is read at every Observe and Claim. It is not hardcoded and no static fallback exists. FLOWING.

### Behavioral Spot-Checks

| Behavior | Command | Result |
| -------- | ------- | ------ |
| Audit suite | `pnpm vitest run packages/audit` | 37 files, 760 tests pass |
| RED on base (pure) | scratch base tree plus `07b16aa8` test | 1 failed, as recorded |
| RED on base (sink) | scratch base tree plus current test | 1 failed, as recorded |
| Mutation compare | `105-mutation.mjs compare` | 85.29 → 91.56 and 100 → 100, none lower |
| Mutation added lines | `105-mutation.mjs fresh` | 0 open on both files |
| Spec gates | `pnpm spec:verify:strict`; `spec-revise --check` | 21 PASS 0 FAIL; clean |
| Merge gate | log `check-pr-105-postreview.log` | `GATE_EXIT=0`, 18 of 19 steps (mutation is release-PR only) |

The mutation report is recorded, not re-run. `105-mutation-close.json` post-dates the last `src` edit (`e4c72a96`; the later commits are docs only).

### Probe Execution

No probes declared or implied by this phase. Step skipped.

### Requirements Coverage

| Requirement | Status | Evidence |
| ----------- | ------ | -------- |
| PROBE-01 | SATISFIED | RED reproduced on base, green now (see above). |
| PROBE-02 | SATISFIED | Truth 2. Design B was chosen: the claimed limit is `resetTimeoutMillis + probeBoundMillis` from `halfOpenAt`, with no new state field. Because a claim is only won before the unclaimed limit, the claimed limit always lies more than `probeBoundMillis` past the claim. |
| PROBE-03 | SATISFIED | Truth 3. |
| PROBE-04 | SATISFIED | Truth 4. |
| AX-01 | SATISFIED | `check:pr` log `GATE_EXIT=0`. |
| AX-02 | SATISFIED | CCR-QD-498 reserved and used; no placeholder ids (the diff scan found none). |
| AX-03 | SATISFIED | ADR-QD-158 "Effect modules checked" table names modules with `file:line`, and says why `Duration.min`, `Number.min` and `Number.round` were not used. |
| AX-04 | SATISFIED | No forbidden construct in added `src` lines; no budget moved. |
| AX-05 | SATISFIED | Mutation scores did not fall; the audit suite is covered by the `check:pr` coverage thresholds. |
| AX-06 | SATISFIED | RED regressions written and recorded on the unchanged base before the fix (`105-RED-EVIDENCE.md`; `git diff 0cda2bd8 -- packages/audit/src` was empty at that commit). |
| AX-07 | SATISFIED | No export added (`probeBoundOf` and `probeBoundMillisOf` are not in the barrel); a patch changeset exists; gates 13 and 14 pass inside `check:pr`. |
| AX-08 | SATISFIED | No phase or plan ids in shipped source or test titles (diff scan). Only `.planning/` docs, spec, changeset, and `packages/audit` files changed. The working tree has only the two pre-existing `.planning` entries. |

No orphaned requirements: REQUIREMENTS.md maps PROBE-01..04 and AX-01..08 to Phase 105, and all are claimed by the plans.

### Anti-Patterns Found

None blocking. The scan found no `TBD`, `FIXME`, `XXX`, placeholder-id, `Stryker disable`, `switch`, `fnUntraced`, ambient clock or `console` in the added lines. The code review's iteration 2 is clean, and all four iteration-1 findings (WR-01, IN-01..03) are fixed or documented.

### Residual notes (not gaps)

- The nominal probe bound assumes an adapter that honours interruption at `storeCallTimeout`. An uninterruptible adapter can outlive it, but the claimed age-out is still the last-resort release, so the breaker cannot wedge. ADR-QD-158 records this and the rejected "no age-out while claimed" design for that reason.
- With staging wired, the longest claimed window is `resetTimeoutMs + 2 × storeCallTimeout`, which is 40 s with the defaults. This is documented in the ADR.
- A claim lost to the clock between `admit`'s two reads is documented (ADR note, `claimProbe` comment) and is deliberate.
- Phase 106 reuses the bound as a parameter. `probeBoundOf` is the single place that will change when a probe's contents change.

### Human Verification Required

None.

### Gaps Summary

No gaps. The defect is fixed in the transition function itself (not worked around by configuration), proven RED on the base and green after, bounded by one sink-owned value that is not a user setting, and recorded in the spec and the changeset.

---

_Verified: 2026-11-28_
_Verifier: Claude (gsd-verifier)_
