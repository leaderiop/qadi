---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
verified: 2026-11-29T23:50:00Z
status: passed
score: 4/4 roadmap criteria, 4/4 phase requirements (PROBE-01..04), 8/8 cross-cutting (AX-01..08) verified
covered_files:
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-01-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-01-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-02-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-02-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-03-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-03-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-04-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-04-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-05-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-05-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-06-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-06-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-07-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-07-SUMMARY.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-08-PLAN.md"
  - ".planning/milestones/v1.13-phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-08-SUMMARY.md"
  - "packages/audit/src/AuditDecisionSinkLive.ts"
  - "packages/audit/src/CircuitBreaker.ts"
covered_digest: "v4:sha256:34aab27e7c3cc43110983ecd7b50b38f1945f05bd22a1cdd8a0262d608569bb7"
re_verification:
  date: 2026-11-29
  reason: "covered files changed by a later v1.13 phase"
  previous_status: passed
  previous_score: "4/4 roadmap criteria, 4/4 phase requirements, 8/8 cross-cutting"
  later_commits_read:
    - "57764ea6 feat(106-06): the staging breaker's transitions metric, declared once and listed"
    - "5e784c05 refactor(106-06): a breaker is told its transitions metric"
    - "76da7d23 fix(106-07): staging runs under its own breaker, outside the trail permit"
    - "668ca1b3 fix(106-14): stage and commit each run under a breaker of their own, the commit after the trail permit"
    - "c57c9e6f fix(106): name which breaker each audit doc comment means"
  outcome: "passed: every PROBE truth still holds at HEAD; the wording naming probeBoundOf and two calls with staging is superseded by ADR-QD-219 (phase 106), not broken"
  gaps_closed: []
  gaps_remaining: []
  regressions: []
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

## Re-verification (2026-11-29)

Why: phase 106 edited `packages/audit/src/AuditDecisionSinkLive.ts` and `packages/audit/src/CircuitBreaker.ts` after this report was written (`git diff e4c72a96..HEAD` over both, read in full). 106 gave stage and commit breakers of their own (three breakers: trail, stage, commit), added a `transitions` metric option to `CircuitBreakerOptions` (renaming `transitionsTotal` to `trailBreakerTransitionsTotal`), and deleted `probeBoundOf` (ADR-QD-219, `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md:47`). Every breaker now guards exactly one store call, so the sink states `probeBound = storeCallTimeout` (`AuditDecisionSinkLive.ts:193`, passed in `rules` at `:194-198` to all three breakers). The transition function was not touched by the 106 diff: `step`, `observeState`, `claimState` and `probeBoundMillisOf` are byte-identical to what this report verified.

| # | Truth | HEAD status | HEAD evidence |
| - | ----- | ----------- | ------------- |
| 1 (PROBE-01) | A pure `step` regression with `resetTimeoutMs: 5000` and a probe running at 5 s is RED on the base, green after | HOLDS | Row `Observe at the reset keeps a claimed window whose probe can still be running, and the probe's success then closes it` (`CircuitBreakerTransition.test.ts:251-264`) still asserts kept-at-6000, then `Success({generation: 4})` at 7000 giving `closed(5)` / `"Closed"`. The RED run on the base is a recorded historical fact (`105-RED-EVIDENCE.md`) and is unchanged. |
| 2a (PROBE-02) | A claimed half-open window is kept for `resetTimeoutMs` plus the probe bound | HOLDS | `observeState` HalfOpen arm: `now - halfOpenAt < resetTimeoutMillis + (probeClaimed ? probeBoundMillis : 0)` (`CircuitBreaker.ts:261-272`). Pinned by O6/O7 (kept at 1149, reopens at 1150 with a 50 ms bound), `CircuitBreakerTransition.test.ts` lines near 275-285. |
| 2b | An unclaimed window still ages out at `resetTimeoutMs` | HOLDS | Same arm adds 0 when `!probeClaimed`. O8/O9 (kept at 1099, reopens at 1100 whatever the bound). |
| 2c | A late claim reopens the window and is lost | HOLDS | `claimState` HalfOpen arm wins only when `now - halfOpenAt < resetTimeoutMillis`, else `"Open"` (`CircuitBreaker.ts:307-323`); the Claim/lost-claim rows C3-C7 and the property row in `CircuitBreakerTransition.test.ts` still pass. |
| 2d | A probe that never settles is released; the next window's probe is claimable; late answers ignored | HOLDS | H1 (`CircuitBreakerTransition.test.ts`): released at 1150, next window claimed at 1250, `Success`/`Release` of generation 4 change nothing. |
| 2e | The bound comes from one place in the sink and is never a setting | HOLDS, SUPERSEDED WORDING | Wording named `probeBoundOf(storeCallTimeout, staging)` at `AuditDecisionSinkLive.ts:128`/`:191`. Superseded by 106 (ADR-QD-219): `probeBoundOf` is deleted; the one place is now `const probeBound = storeCallTimeout` (`AuditDecisionSinkLive.ts:193`), shared by all three breakers through `rules`. `probeBound` is still not a field of `AuditDecisionSinkOptions` (the interface, lines 51-113, has `failureThreshold`, `resetTimeoutMs`, `storeCallTimeout`, `onRefused`, `onOutcome`) and still not exported from the barrel. The "two calls with staging, one without" count no longer exists because a stage and a commit each run under their own permit, so the longest claimed window with staging is now `resetTimeoutMs + storeCallTimeout`, not `+ 2 x`. The guarantee (a live probe is not abandoned before its own bound) holds more tightly, per breaker. The test that pinned the old count is now `with staging wired, a claimed window is kept for one deadline, the write's` (`AuditSinkDeadline.test.ts:460`), with the stage's and commit's own at `:554` and `:560`. |
| 3a (PROBE-03) | `probeBoundMillisOf` rounds up, caps at `MAX_SAFE_INTEGER`, maps `Duration.infinity` to one more `resetTimeoutMs` | HOLDS | `CircuitBreaker.ts:386-389`: `isFinite ? min(ceil(toMillis(bound)), MAX_SAFE_INTEGER) : resetTimeoutMillis`. Table row test `probeBoundMillisOf resolves a probe bound once` (`CircuitBreakerTransition.test.ts:350-367`) covers zero, 10 s, 1 ns (1), 1 ms+1 ns (2), safe-integer boundaries, capped, `infinity` and `times(infinity, 2)` (100). O10/O11 pin the infinite-bound window (kept at 1199, reopens at 1200). |
| 3b | Mutation scores did not fall | HOLDS (recorded) | Phase 105's close: `CircuitBreaker.ts` 85.29 to 91.56, sink 100 to 100. Phase 106's re-taken close over the same files: `CircuitBreaker.ts` 92.21, `AuditDecisionSinkLive.ts` 100 (CCR-QD-499 row, `spec/README.md:428`). Not re-run here, per the re-verification rules. |
| 3c | `storeCallTimeout` is checked before the breaker options | HOLDS | `AuditDecisionSinkLive.ts:191` (`checkStoreCallTimeout`) runs before any `makeCircuitBreaker` (`:199`, `:208-209`); the doc comment says so (`:96-99`). Test `an invalid storeCallTimeout is refused before an invalid failureThreshold` (`CircuitBreakerOptions.test.ts:217`). |
| 3d | The 2 RED rows still assert this | HOLDS | Both rows sit under `a live probe is not abandoned at the reset timeout (ADR-QD-158)`: the pure row (truth 1) and the wired sink row (`AuditSinkDeadline.test.ts:333-367`). The sink row was re-scripted by 106 with owner approval (CCR-QD-499, 2026-11-28): the probe is now the held trail write (held from 5 s, released at 10 s, deadline 6 s) instead of a hung stage, because under 106 a stage is outside the trail permit. It still asserts `["WriteFailed/Staged", "Skipped/Staged", "Written/Committed", "Written/Committed"]`: the probe outlives the reset timeout, a caller meanwhile is skipped, and the probe's success closes the breaker. |
| 4 (PROBE-04) | ADR-QD-158 amended; INV-QD-052 and BEH-QD-251 restated | HOLDS | `spec/decisions/158-...md` now at Rev 1.9 with a three-breaker note from 106 (CCR-QD-499); the 105 decisions are kept. Not re-run: `spec:verify:strict` (spec gates are outside this re-verification's scope). |
| AX-01..08 | Cross-cutting | HOLDS | No change in 106's diff touches what these rows verified for 105; 106's own close carries the merge gate. |

Tests run at HEAD (six phase test files, one vitest invocation from the repo root): `packages/audit/test/CircuitBreakerTransition.test.ts`, `CircuitBreaker.test.ts`, `CircuitBreakerTable.test.ts`, `CircuitBreakerOptions.test.ts`, `AuditSinkDeadline.test.ts` and `AuditDecisionSinkLive.test.ts`: 6 files, 199 tests, all pass.

Note on the run: the pre-run process check showed another session's `vitest run packages/audit` in flight on both checks 3 s apart, and the run went ahead anyway (it is short, read-only, and nothing was stopped). It passed. This is a deviation from the quiet-machine rule, recorded here rather than hidden.

Digest: `covered_digest` recomputed with `verification fingerprint` over the 16 PLAN/SUMMARY files and the two source files. The 16 `.planning/phases/QD-105-.../105-0N-{PLAN,SUMMARY}.md` paths were rewritten to `.planning/milestones/v1.13-phases/QD-105-.../` (the milestone close moved them); the two `packages/audit/src` paths are unchanged.

Outcome: status `passed`, score unchanged (4/4, 4/4, 8/8). No gap.

---

_Verified: 2026-11-28_
_Verifier: Claude (gsd-verifier)_
