---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
verified: 2026-11-29T23:50:00Z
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
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-01-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-01-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-02-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-02-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-03-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-03-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-04-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-04-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-05-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-05-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-06-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-06-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-07-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-07-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-08-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-08-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-09-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-09-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-10-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-10-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-11-PLAN.md
  - .planning/milestones/v1.13-phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-11-SUMMARY.md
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
covered_digest: "v4:sha256:af5c17aa9a929bb73625df87ebf75e8f2c856030638a7d3b99d3d98d15c342e1"
re_verification:
  date: 2026-11-29
  reason: "covered files changed by a later v1.13 phase"
  previous_status: passed
  previous_score: 5/5
  later_commits_read: "phase 108 (ADR-QD-221, CCR-QD-501): 32ea822f, c8186b38, 228c3eaf, e8a6a014, 701b5908, 72278f79, 475bfa16, f56268c4, 61523708, 2db487db, 9b91a240, da9bd261, d2391f92, 251b0177, cc784b2e and the docs/test commits between, over PortKey.ts, Question.ts, PortKey.test.ts, Question.test.ts, 21-decision-cache.md, ADR-QD-216; phase 103 (613dac2b, 1cd0ad93) and 104 (2ec269fa) over QadiAtoms.ts and check-house-style.mjs; read as git diff 9b8e00d2..HEAD"
  outcome: "all five truths still hold at HEAD; 108's newly refused shapes narrow what the question key keys, which two truths' wording now notes; no gap"
  gaps_closed: []
  gaps_remaining: []
  regressions: []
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

## Re-verification (2026-11-29)

**Reason:** covered files changed by a later v1.13 phase: phase 108 edited `packages/core/src/PortKey.ts`, `Question.ts`, `PortKey.test.ts` and `Question.test.ts` (and `21-decision-cache.md`, ADR-QD-216), phase 103 and 104 edited `packages/react/src/QadiAtoms.ts` and `scripts/check-house-style.mjs`. Diff read: `git diff 9b8e00d2..HEAD` (9b8e00d2 is the commit that wrote the first verification) over every covered file; `DecisionCache.ts`, `SharedComputation.ts`, `AuthSubject.ts`, both their tests and the bench are unchanged since.

**Outcome:** passed, 5/5. Every truth holds at HEAD. 108 moved `walkKey`/`canonicalKey` further (it added `requestKey`, `PORT_KEY_BOUND`, a walk-wide child-slot count, a size read once, and refusals for a lying length, a lying `Set`/`Map`, a `Date` that disagrees with itself and a huge bigint) and folded the question key's package-private `QuestionKeyTooLarge` into the public `KeyRefusal.TooLarge` (ADR-QD-221 amends ADR-QD-216 (b)); none of it weakens a 102 truth.

### Truths at HEAD

| # | Truth | Status | HEAD evidence |
| - | ----- | ------ | ------------- |
| 1 | Regressions RED on the base, green after (CKEY-01) | VERIFIED | The 7 RED rows are still in `packages/core/test/DecisionCache.test.ts` and unedited by 108: in-place `doc` (line 1656), reused subject `attributes` (1672), `roles` set (1689), colliding-key read count (1726), boxed numbers (1774), concurrent refused asks (1789), sequential refused asks (1821). They match the names in `102-RED-EVIDENCE.md`. Run by me: `pnpm vitest run packages/core/test/{DecisionCache,SharedComputation,Question,PortKey}.test.ts < /dev/null`: 4 files, 358 tests passed (264 at the first verification; 108 added 94 rows to `PortKey.test.ts` and `Question.test.ts`). |
| 2 | Both tables keyed on a string from the question's `canonicalKey`, native `Map`, no `Chunk`/Effect hash on the key path (CKEY-02) | VERIFIED, wording note | Storage unchanged: `DecisionCache.ts:261` `new Map<string, Map<string, Trace>>()`, `:267` `new Set<Held>()`; `SharedComputation.ts:193` `new Map<K, InFlightClaim<A, E>>()`; grep of `DecisionCache.ts`, `SharedComputation.ts`, `Question.ts`, `PortKey.ts` for `effect/(Hash\|HashMap\|MutableHashMap\|Chunk)` and `insertionOrder`: only a doc mention of `effect/HashSet` (`Question.ts:143`). The key is still `canonicalKey` of the five-part tuple: `Question.test.ts:129` "keys a question as the canonicalKey of its five-part tuple" and `:156` "agrees with the tuple's canonicalKey" (property at `:238`) pass, and `Question.ts:495-510` documents it. **Note for the wording (ADR-QD-221):** "canonicalKey of the tuple" now means "the text `canonicalKey` writes, within the bound". `questionKey` is `walkKey` under `QUESTION_KEY_BOUND` (`Question.ts:226-230`), and, being budgeted, it refuses a container whose claimed length or size is over the bound though its members would fit, and a bigint whose size alone is over the bound, where unbudgeted `canonicalKey` keys them. (A lying `Set`/`Map` size, a `Date` that disagrees with itself and a changed `length` read are refused by the shared walk, so `canonicalKey` refuses them too.) A question so refused is the uncached path of truth 3, never a wrong key. |
| 3 | A refused question runs uncached and uncoalesced, reported as `miss`; `CacheOutcome` unchanged (CKEY-03) | VERIFIED, wording note | `DecisionCache.ts:300-308`: `Result.isFailure(parts)` updates `decisionCacheLookupsTotal` with `"miss"` and returns `walk(...)` directly, bypassing `shared.run` and `remember`. Still pinned: `DecisionCache.test.ts:1774` (boxed numbers), `:1789` (two concurrent refused asks, two walks, both `miss`), `:1821` (two sequential misses), all passing. `CacheOutcome` and `EvaluationMetrics.ts` are not in the 108 diff. **Note for the wording:** the refusal's type changed. It is now the public `KeyRefusal.TooLarge { path, limit }` (`Question.ts:226`; ADR-QD-216 (b) is superseded by ADR-QD-221, `QuestionKeyTooLarge` and `QuestionKeyRefusal` are deleted), and the set of questions refused grew by 108's shapes (a claimed length or size over the bound, a bigint whose size alone is over the bound, and the shared walk's new refusals: a lying `Set`/`Map`, a `Date` that disagrees with itself, an array length that is a bigint or past 2^32 - 1). All take the same `Result.isFailure` branch. |
| 4 | Key cost measured; policy key memoised in a `const WeakMap` (CKEY-04) | PASSED (override) | Memo now at `Question.ts:224`: `const policyKeys = new WeakMap<Policy, Result.Result<string, KeyRefusal>>()`, read in `policyKeyOf` (`:236-242`, a refusal remembered too); subject and resource are never memoised (`Question.ts:245-255`). `Question.test.ts:292`, `:302`, `:318` (read once, fresh equal policy read again, refusal remembered) pass. The bound is unchanged: `export const QUESTION_KEY_BOUND = 65536` (`Question.ts:212`). Override unchanged and still applicable: ADR-QD-216 (i.1) at rev 1.4 adds Run 4, measured on the source as closed, 2 of 10 workloads over +5% (eight-attribute subject +31.0%, eight-field resource +27.1%), geomean -31.05%; the per-workload bound is still not met and the owner acceptance stands. 108 did not re-run the A/B. |
| 5 | Snapshot rule and out-of-contract stated in `Question.ts`, `21-decision-cache.md`, invariants, traceability (CKEY-05) | VERIFIED | `Question.ts:132-140` still states the snapshot rule, "changing an object while its evaluation is running is out of contract" and "a question the key refuses, or whose key would pass `QUESTION_KEY_BOUND`, is not cached". `spec/behaviors/21-decision-cache.md` BEH-QD-842/843/844 present (rev 1.14 adds that the refusal is `KeyRefusal.TooLarge` and the walk reads each size once); `spec/invariants.md:5356` INV-QD-448 present; ADR-QD-216 present (rev 1.4, status "Accepted, amended 2026-11-29 (CCR-QD-501)", with a dated amendment block). The `subjectEquivalence` doc correction that 102 made in `QadiAtoms.ts` moved with phase 103's `makeSubjectAtom` extraction: it is now `packages/react/src/SubjectAtom.ts:77-91` ("`DecisionCache`'s key agrees with on every subject it can read"), and `QadiAtoms.ts` no longer imports `subjectEquivalence`. The claim the changeset `react-subject-equivalence-doc.md` makes still holds. |

**Score:** 5/5 truths verified (one by owner override), 0 behavior-unverified.

### Checks the 108 narrowing asks for

- **Question key is `canonicalKey` of the five-part tuple under `QUESTION_KEY_BOUND` 65,536:** holds (`Question.ts:212`, `:226-255`; tests `Question.test.ts:129`, `:156`). It is the same text within the bound, with the narrowing above.
- **A refused question runs uncached and reports `miss`:** holds (`DecisionCache.ts:300-308`; tests `:1774`, `:1789`, `:1821`).
- **Policy key memoised in a `const WeakMap`:** holds (`Question.ts:224`).
- **Native-Map storage and the 7 RED rows:** hold (above).
- **Does 108's narrowing need a note on a 102 truth?** Yes, on two, and only as a note: truth 2 ("a string from `canonicalKey(question)`") and truth 3 ("a question `canonicalKey` refuses") read as if `questionKey` and unbudgeted `canonicalKey` have the same domain. At HEAD the question key refuses a superset of what unbudgeted `canonicalKey` refuses: a container whose claim is over the bound though its members fit, and a bigint over the bound by size. Truth 3's refusal type is also now the public `KeyRefusal.TooLarge`, not a package-private member. Neither changes whether the truth holds, since every extra refusal lands on the existing uncached `miss` path; both are the intended narrowing recorded in ADR-QD-221. The 102 artifact table row "`PortKey.ts`: budgeted `walkKey`, `canonicalKey` as no-budget case" still holds, and `PortKey.ts` is still out of the barrel (`packages/core/src/index.ts` has no `PortKey` export; `KeyRefusal` is the one public name, as before).

### Tests run

`pnpm vitest run packages/core/test/DecisionCache.test.ts packages/core/test/SharedComputation.test.ts packages/core/test/Question.test.ts packages/core/test/PortKey.test.ts < /dev/null`, from the repo root, after two quiet `ps` checks 3 s apart: 4 files, 358 tests, all passed. No whole suite, no Stryker, no `PortKeyAbort.test.ts` (it spawns child processes and is 108's). House-style, api-surface and typecheck were not re-run.

### Digest

`covered_digest` recomputed with `verification fingerprint` over the 38 `covered_files`. Rewritten to their archived location: the 22 phase PLAN and SUMMARY paths, `.planning/phases/QD-102-...` to `.planning/milestones/v1.13-phases/QD-102-...`. No other covered path moved; all 38 exist.

---

_Re-verified: 2026-11-29_
_Verifier: Claude (gsd-verifier)_
