---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
verified: 2026-11-28T03:58:00Z
status: passed
score: 5/5 must-haves verified
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "The key's cost is measured on the phase base and after with scripts/bench/ab.sh and analyze.mjs: no workload above +5 percent and a geometric mean of at most +2 percent (CKEY-04)"
    reason: "The A/B gate failed in all three runs on the per-workload bound (7, 3 and 6 of 10 workloads over +5%; run 3 worst +33.7%); the geometric mean passed in every run (-18.11%, -29.27%, -27.28%). Both remedies the ADR names were spent. The cost is the price of the snapshot key, because remembering the subject or resource by identity is the defect being removed. Accepted as measured, ADR-QD-216 Rev 1.1 (i.1), CCR-QD-495."
    accepted_by: "owner"
    accepted_at: "2026-11-28"
covered_files:
  - .changeset/core-decision-cache-snapshot-key.md
  - .changeset/react-subject-equivalence-doc.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-01-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-01-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-02-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-02-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-03-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-03-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-04-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-04-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-05-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-05-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-06-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-06-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-07-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-07-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-08-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-08-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-09-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-09-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-10-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-10-SUMMARY.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-11-PLAN.md
  - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-11-SUMMARY.md
  - packages/core/bench/DecisionCache.bench.ts
  - packages/core/src/AuthSubject.ts
  - packages/core/src/DecisionCache.ts
  - packages/core/src/PortKey.ts
  - packages/core/src/Question.ts
  - packages/core/src/SharedComputation.ts
  - packages/core/test/DecisionCache.test.ts
  - packages/core/test/PortKey.test.ts
  - packages/core/test/Question.test.ts
  - packages/core/test/SharedComputation.test.ts
  - packages/react/src/QadiAtoms.ts
  - scripts/check-house-style.mjs
  - spec/behaviors/21-decision-cache.md
  - spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md
covered_digest: "v4:sha256:b78f9c52c701d376c1e9309277ba4848bb3e544d496c8ea8dd6d48e51c57d64a"
---

# Phase 102: The decision cache is keyed on a snapshot - Verification Report

**Phase Goal:** `DecisionCache` and `SharedComputation`'s in-flight table are keyed on a string snapshot taken at lookup, so an object changed in place cannot serve an old answer and a flood of colliding keys cannot make a lookup slow.
**Verified:** 2026-11-28
**Status:** passed (one owner-accepted deviation, CKEY-04's speed limit)
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| #   | Truth (ROADMAP success criterion) | Status | Evidence |
| --- | --------------------------------- | ------ | -------- |
| 1 | Regressions written on the phase base are RED and green after: in-place `doc` change, reused `AuthSubject` attributes change, colliding keys not O(N) (CKEY-01) | VERIFIED | `102-RED-EVIDENCE.md` records the base run (49 tests, 7 failed) with the assertion text for 3 in-place cases, 1 collision case, 3 refused-question cases; `git diff` of `packages/core/src` empty against the base during that run. After the phase, `pnpm vitest run` over `DecisionCache`, `SharedComputation`, `Question`, `PortKey` tests: 4 files, 264 tests, all pass (run by me). Behavior-dependent truth, covered by a passing behavioral test, not presence. |
| 2 | Both tables keyed on a string from `canonicalKey(question)` in a native `Map`; `insertionOrder` `Chunk` deleted; no Effect `HashMap`/`Hash` on the key path (CKEY-02) | VERIFIED | `DecisionCache.ts`: `new Map<string, Map<string, Trace>>()` plus a native `Set<Held>` for FIFO; keys from `questionKeyParts` (`Question.ts:488`) built over `walkKey` (`PortKey.ts`), which `canonicalKey` now calls with no budget. `SharedComputation.ts`: `const inFlight = new Map<K, InFlightClaim>()`, `K extends string`, `HashMap` import removed. Grep of the four key-path files for `effect/(Hash|HashMap|MutableHashMap|Chunk)` and `insertionOrder`: no import or use (one doc-comment mention of `effect/HashSet`). |
| 3 | A question `canonicalKey` refuses runs uncached and uncoalesced, reported as existing `"miss"`; `CacheOutcome` wire schema unchanged (CKEY-03) | VERIFIED | `DecisionCache.getOrCompute`: on `Result.isFailure(parts)` it updates the `decisionCacheLookupsTotal` with `"miss"` and returns `walk(...)` directly, bypassing `shared.run` and `remember`. RED tests for boxed numbers, concurrent refused asks (two walks, `["miss","miss"]`) and two sequential misses pass now. `EvaluationMetrics.ts` and the barrel are not in the diff; `CacheOutcome` untouched. |
| 4 | Key cost measured with `ab.sh`/`analyze.mjs`, no workload above +5%, geomean at most +2%, policy key memoised in a `const WeakMap` (CKEY-04) | PASSED (override) | Memo: `const policyKeys = new WeakMap<Policy, Result<...>>()` at `Question.ts:242`, subject and resource are never memoised. Gate as measured, `102-BENCH.md` and ADR-QD-216 (i.1): three runs failed the per-workload bound (7, 3, 6 of 10 over +5%; run 3 worst +33.7% eight-attribute subject, +31.6% eight-field resource, +17.6% miss, +10.3%, +9.9%, +7.0%), geomean passed each time (-18.11%, -29.27%, -27.28%, carried by the hash-flooded hit at about -98%). Both ADR remedies were spent. Owner accepted the measured cost on 2026-11-28 (ADR-QD-216 Rev 1.1, CCR-QD-495). Reported as a deviation, not a gap. |
| 5 | `Question.ts` INV-QD-030 paragraph and `21-decision-cache.md` state the snapshot rule and that mutating during an evaluation is out of contract; invariants and traceability move (CKEY-05) | VERIFIED | `Question.ts` doc (lines ~135-141) states the snapshot rule and the out-of-contract rule; `spec/behaviors/21-decision-cache.md` has BEH-QD-842/843/844 and "out of contract"; `spec/invariants.md` has INV-QD-447/448 and "out of contract", INV-QD-030 restated; `spec/traceability.md` rows 63, 191-193 and the ADR-QD-216 row updated; ADR-QD-216 exists with index entry; website `advanced.md` and two changesets added. |

**Score:** 5/5 truths verified (one by owner override), 0 behavior-unverified

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/core/src/Question.ts` | `questionKey`, `questionKeyParts`, `QUESTION_KEY_BOUND`, policy `WeakMap`, encoder | VERIFIED | Substantive and imported by `DecisionCache.ts`. |
| `packages/core/src/PortKey.ts` | budgeted `walkKey`, `canonicalKey` as no-budget case | VERIFIED | Package-private (barrel `index.ts` and `spec/overview.md` unchanged; gate 13 passes). |
| `packages/core/src/DecisionCache.ts` | snapshot-keyed two-level native Map | VERIFIED | Wired: `questionKeyParts` -> `shared.run`. |
| `packages/core/src/SharedComputation.ts` | native `Map` in-flight table, `SharedMemory` | VERIFIED | Wired from `DecisionCache.ts`. |
| `spec/decisions/216-...md` | decision record | VERIFIED | Status Accepted, rev 1.2, records the gate failures and the owner acceptance. |
| `.changeset/core-decision-cache-snapshot-key.md`, `react-subject-equivalence-doc.md` | patch changesets | VERIFIED | Both present, patch level. |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `DecisionCache.getOrCompute` | `questionKeyParts` | called inside `Effect.suspend`, so the key is taken when the lookup runs | WIRED |
| `DecisionCache` | `SharedComputation.run` | `shared.run(success.key, walk(...), {cached, settle})` with per-ask memory | WIRED |
| `questionKeyParts` | `walkKey` | `keyPart` / encoder fallback; refusals only from the plain walk | WIRED |
| refused question | `walk` direct | `Result.isFailure` branch, `"miss"` metric | WIRED |

### Data-Flow Trace (Level 4)

Not applicable: library code, no rendered dynamic data. The key flows from live subject and resource at lookup time (no identity memo for either), asserted by the in-place regressions.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| In-place change, collision, refused-question regressions green; key agreement, bound, memo, claim-table races | `pnpm vitest run packages/core/test/{DecisionCache,SharedComputation,Question,PortKey}.test.ts < /dev/null` from repo root | 4 files, 264 tests passed | PASS |
| House-style gate | `node scripts/check-house-style.mjs` | 651 files clean | PASS |
| API-surface gate (gate 13) | `node scripts/check-api-surface.mjs` | 945 exports documented | PASS |
| Typecheck | `pnpm exec tsc -p tsconfig.json --noEmit` | no output | PASS |

The orchestrator's full `pnpm vitest run` (310 files, 7605 tests) after the review fixes was not repeated by me.

### Probe Execution

SKIPPED: the phase declares no `probe-*.sh` probes.

### Requirements Coverage

Every requirement id in the plan frontmatter appears in REQUIREMENTS.md and is accounted for; no orphaned requirement (REQUIREMENTS.md traceability maps CKEY-01..05 to Phase 102 and AX-01..08 to every phase).

| Requirement | Source Plans | Status | Evidence |
| ----------- | ------------ | ------ | -------- |
| CKEY-01 | 102-02, 102-05 | SATISFIED | RED evidence plus green tests (truth 1). |
| CKEY-02 | 102-03, 102-04, 102-05 | SATISFIED | Truth 2. |
| CKEY-03 | 102-03, 102-04, 102-05 | SATISFIED | Truth 3. |
| CKEY-04 | 102-01, 102-03, 102-04, 102-06, 102-07 | SATISFIED WITH OWNER-ACCEPTED DEVIATION | Truth 4: WeakMap memo present, measured with the A/B tooling three times, speed limit not met, owner accepted 2026-11-28. |
| CKEY-05 | 102-03, 102-05, 102-08, 102-09 | SATISFIED | Truth 5. |
| AX-01 | 102-11 | SATISFIED | `102-CLOSE.md` records `pnpm check:pr` green at close; the orchestrator re-ran the full vitest after the review fixes; I re-ran house-style, api-surface, tsc and the key-path tests. I did not re-run `pnpm check:pr` itself. |
| AX-02 | 102-01, 102-03, 102-08, 102-10 | SATISFIED | ADR-QD-216, CCR-QD-495, BEH-QD-842..844, INV-QD-447/448 reserved and recorded; no placeholder ids found in the diff. |
| AX-03 | 102-03, 102-04, 102-05, 102-11 | SATISFIED | ADR-QD-216 (j) table names each Effect keyed-state module (`Cache.ts:297`, `RcMap.ts:248`, ...) with the reason it does not fit. |
| AX-04 | 102-04, 102-05, 102-06, 102-11 | SATISFIED | My scan of added `packages/*/src` lines: no `switch (`, `Effect.fnUntraced`, `as any`, `: any`, `Stryker disable`, or column-0 `let`/`var`; `102-CLOSE.md` has the full structural scan. No budget table moved. The one gate change (`no-node-builtin-import`, commit ee6a446a) is a new rule, made at the owner's direction, with its AGENTS.md row in the same commit. |
| AX-05 | 102-01, 102-10 | SATISFIED | `102-mutation-base.json` and `102-mutation-close.json`: all four files score 100 at base and at close, 0 survived, 0 no-coverage. I did not re-run Stryker or the coverage report; the orchestrator states `compare` was re-run after the fixes. |
| AX-06 | 102-02, 102-05, 102-11 | SATISFIED | Regressions written on the base, failing text recorded in `102-RED-EVIDENCE.md`. |
| AX-07 | 102-09, 102-11 | SATISFIED | No export added or removed (`index.ts` and `spec/overview.md` unchanged, gate 13 green); patch changesets for `@qadi/core` and `@qadi/react`. |
| AX-08 | 102-02, 102-09, 102-11 | SATISFIED | My grep of added source, test, bench and feature lines for D-numbers, plan ids, phase numbers, `CKEY`, `NEXT` placeholders: none. `git status` shows only `.planning/config.json` and `.planning/state.json` uncommitted; nothing released or pushed. |

### Anti-Patterns Found

None. A grep of added lines in `packages` and `scripts` for TBD/FIXME/XXX/TODO/HACK is empty. No stubs: the encoder falls back to the plain walk, which is the refusal source.

### Human Verification Required

None. The speed-limit deviation is recorded and owner-accepted, so it needs no further decision.

### Gaps Summary

No gaps. Two residual facts for the record, both documented in the code, the changeset and the website rather than hidden:

- CKEY-04's per-workload speed limit is not met (owner-accepted). Run 3 ran on a noisy host (load 9 to 20) and was not repeated; ADR-QD-216 itself says the four smaller figures are not distinguished from noise and the two large ones (+33.7%, +31.6%) are outside it. The ADR says a later phase may revisit with a different key.
- A subject large enough to pass the 65,536-unit key bound (about two thousand 30-character permissions) is silently uncached and reports `miss`; a policy changed in place keeps its first key. Both are documented (review WR-01, WR-02, disposition: fixed) and are not goal failures.

---

_Verified: 2026-11-28_
_Verifier: Claude (gsd-verifier)_
