---
phase: QD-116-core
verified: 2026-12-03T06:55:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/QD-116-core/116-01-PLAN.md
  - .planning/phases/QD-116-core/116-01-SUMMARY.md
  - .planning/phases/QD-116-core/116-02-PLAN.md
  - .planning/phases/QD-116-core/116-02-SUMMARY.md
  - .planning/phases/QD-116-core/116-03-PLAN.md
  - .planning/phases/QD-116-core/116-03-SUMMARY.md
  - .planning/phases/QD-116-core/116-04-PLAN.md
  - .planning/phases/QD-116-core/116-04-SUMMARY.md
  - .planning/phases/QD-116-core/116-05-PLAN.md
  - .planning/phases/QD-116-core/116-05-SUMMARY.md
  - .planning/phases/QD-116-core/116-06-PLAN.md
  - .planning/phases/QD-116-core/116-06-SUMMARY.md
  - .planning/phases/QD-116-core/116-07-PLAN.md
  - .planning/phases/QD-116-core/116-07-SUMMARY.md
  - .planning/phases/QD-116-core/116-08-PLAN.md
  - .planning/phases/QD-116-core/116-08-SUMMARY.md
  - .planning/phases/QD-116-core/116-09-PLAN.md
  - .planning/phases/QD-116-core/116-09-SUMMARY.md
  - .planning/phases/QD-116-core/116-10-PLAN.md
  - .planning/phases/QD-116-core/116-10-SUMMARY.md
  - .planning/phases/QD-116-core/116-11-PLAN.md
  - .planning/phases/QD-116-core/116-11-SUMMARY.md
  - packages/core/src/AuthSubjectWire.ts
  - packages/core/src/ClientDecisionWire.ts
  - packages/core/src/DecisionOutcome.ts
  - packages/core/src/DecisionsWire.ts
  - packages/core/src/Errors.ts
  - packages/core/src/PolicyCatalog.ts
  - packages/core/src/Qadi.ts
  - packages/core/src/ResourceProjection.ts
  - packages/core/src/ResourceWire.ts
  - packages/core/src/SeededDecision.ts
  - packages/core/src/SubjectKey.ts
  - packages/react/src/SubjectPending.ts
  - packages/testing/src/SeededFixtures.ts
  - scripts/check-house-style.mjs
covered_digest: "v4:sha256:0c79d507a3688236a95ed44fbe0eaf7e5e47e834301c0540845af7e9cc11ff49"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 116: Core Verification Report

**Phase Goal:** `@qadi/core` owns everything an Effect UI binding needs: the decision readers moved out of `@qadi/react` with a covered re-check that never reads a stale or foreign allow, policy references, subject keys, resource projection, wire codecs, per-resource batch evaluation and the decisions envelope.
**Verified:** 2026-12-03
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Sink type is `EvaluationOutcome`; readers/seeds import from `@qadi/core`, react exports none; verdict table and agreement rule once in core; budgets re-keyed; fence trigger widened (CMOV-01, 02, 05) | VERIFIED | `packages/core/src/DecisionRecord.ts` exports `EvaluationOutcome`. `packages/core/src/index.ts` exports `DecisionOutcome`, `currentDecision`, `outcomeOf`, `DecisionResult`, `SeededAllow`, `SeededDeny`, `isSeeded`, `permits`, `ClientDecision`. `packages/react/src/index.ts` names none of them (diff vs the v1.14 base is 9 deletions, no re-export); grep of react `src` finds no definition of any moved name. `DECISION_READ_BUDGET` in `scripts/check-house-style.mjs` has core `DecisionOutcome.ts: 2` plus the react rows. `scripts/lib/raw-decision-read.mjs:35` matches `@qadi/(?:react\|core\|effect-ui)`. `node scripts/check-house-style.mjs`: "705 file(s) clean". |
| 2 | Covered re-check: a mismatched or keyless waiting seed reads `Pending`, a waiting client answer `Rechecking`, a failure never reads `previousSuccess`; react drops a held seed while a subject change is pending (CMOV-03, 04) | VERIFIED | `outcomeOf(result, current?)` in `DecisionOutcome.ts` runs `waitingVerdict`, whose seed arms return the verdict only if `covers(seed.subjectKey, current)` and `PENDING` otherwise; `Allow`/`Deny` arms return `RECHECKING`; `Failure` never reads `previousSuccess`. `DecisionOutcome.test.ts` holds fast-check properties over the {Initial, Success, Failure with previousSuccess} x waiting x key matrix. `awaitingSubject` in `packages/react/src/SubjectPending.ts` turns a held seed into `AsyncResult.initial(true)` while pending. Behavioural: `DecisionOutcome.test.ts`, `SubjectPending.test.ts`, `HydrationConformance.test.ts`, `QadiProvider.pending.test.tsx`, `SeededQuestion.test.ts` all passed in this run (94 tests). The owner approvals for the amended react tests are in `116-CONTEXT.md` ("Owner decisions, 2026-12-03"). |
| 3 | Tampered hash, unknown name and unknown reference fail closed; `subjectKeyOf` order-independent, attribute-sensitive, keyed differs from unkeyed, no Node built-in; projected resource decides the same as the full one (CWIRE-01, 02, 03) | VERIFIED | `PolicyCatalog.ts` `resolve` returns `Option.none()` for tamper/unknown/unkeyable; `PolicyCatalog.test.ts` has "resolves nothing for a tampered hash" and "for an unknown name". `SubjectKey.ts` has no `node:` import (grep clean; gate `no-node-builtin-import` clean) and uses `effect/crypto`; `SubjectKey.test.ts` runs properties over web-crypto layers. `ResourceProjection.test.ts` states the decision-equivalence property. All three files passed. |
| 4 | Every verdict round-trips through its codec via `untrustedDecoder`; `undefined` and `null` resources never share a key; JSON round trip identical; non-finite/non-JSON refused with a typed result; field-classification test; `decideEach` per-resource `Result`; `answerDecisions` never fails with subject key and ids; `DecisionUnavailable` is the 13th `Schema.TaggedError` with budgets and AGENTS.md rows; testing exports `makeSeededAllow`/`makeSeededDeny` (CWIRE-04..08) | VERIFIED | `ResourceWire.test.ts` covers `-0`, `NonFinite` (NaN, +/-Infinity) and a property for the round trip; `ClientDecisionWire.test.ts` has "every DecisionWireAllow/Deny field is carried or withheld, never neither" over `ALLOW_CARRIED`/`ALLOW_WITHHELD`/`DENY_*`. `UNTRUSTED_DECODE_BUDGET` has the `ClientDecisionWire.ts: 2` row and AGENTS.md §7a lists it. `Errors.ts:321` declares `DecisionUnavailable extends Schema.TaggedError` with reasons `Evaluation`/`UnknownPolicy`; `SCHEMA_ERROR_BUDGET` is 13; AGENTS.md §4 table row at line 204. `decideEach` is in `Qadi.ts`, with `decideEachSpan` declared once in `EvaluationSpan.ts` (`qadi.decideEach`); `DecideEach.test.ts` passed. `DecisionsWire.ts` exports `DECISIONS_ROUTE_PATH`, `DECISIONS_MAX_ROWS`, `answerDecisions`, `decodeDecisionsAnswer`; `DecisionsWire.test.ts` passed. `SeededFixtures.test.ts` passed (7). |
| 5 | `pnpm check:pr` exits 0 with changesets for core, react (Breaking), testing; upgrade-guide section with compiled before/after fences; overview, behaviours, invariants, ADRs updated (CWIRE-09) | VERIFIED | `reports/116-11-check.log` (full `pnpm check` on 2ab4e821, ends `exit=0`) and `reports/116-fix-check-pr.log` (`check:pr` after the five review fixes, 18 of 19 steps, ends `exit=0`). Changesets exist: `core-*` (minor), `react-decision-readers-moved`, `react-held-seed-pending`, `react-seed-records-moved` (minor), `testing-seeded-fixtures`. `upgrading.md` lines 1871-1905 carry the held-seed and moved-import sections with Before/After fences, which `spec:examples`/website fence gates compile (inside the check logs). `spec/decisions/228-...md`, `INV-QD-463` in `spec/invariants.md`, the CCR-QD-509 row, and `spec/overview.md` rows (e.g. line 379) exist. |

**Score:** 5/5 truths verified (0 present, behaviour-unverified)

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| CMOV-01 | SATISFIED | `EvaluationOutcome` in `DecisionRecord.ts`; commit 3e2e7ac2 |
| CMOV-02 | SATISFIED | core barrel exports; react barrel clean; verdict table/agreement in `SeededDecision.ts`/`ClientDecisionWire.ts` |
| CMOV-03 | SATISFIED | `outcomeOf` covered re-check plus property test |
| CMOV-04 | SATISFIED | `awaitingSubject`; amended react tests passed; ADR-QD-228 |
| CMOV-05 | SATISFIED | `DECISION_READ_BUDGET` rows; `raw-decision-read.mjs` trigger; gate clean |
| CWIRE-01 | SATISFIED | `PolicyCatalog.ts`, tests |
| CWIRE-02 | SATISFIED | `SubjectKey.ts`, tests |
| CWIRE-03 | SATISFIED | `ResourceProjection.ts`, tests |
| CWIRE-04 | SATISFIED | `ResourceWire.ts`, tests |
| CWIRE-05 | SATISFIED | `AuthSubjectWire.ts`, `ClientDecisionWire.ts`, classification test |
| CWIRE-06 | SATISFIED | `decideEach`, `decideEachSpan`, `DecideEach.test.ts` |
| CWIRE-07 | SATISFIED | `DecisionsWire.ts`, `DecisionUnavailable`, budget 13 |
| CWIRE-08 | SATISFIED | `packages/testing/src/SeededFixtures.ts`, test |
| CWIRE-09 | SATISFIED | changesets, upgrade guide, spec rows, check logs |

All 14 IDs from ROADMAP and REQUIREMENTS.md are marked Complete and each has code evidence. No orphaned requirements.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Core units for all new modules | `pnpm vitest run --project core` on 10 files (DecisionOutcome, PolicyCatalog, SubjectKey, ResourceProjection, ResourceWire, AuthSubjectWire, ClientDecisionWire, DecideEach, DecisionsWire, SeededDecision) | 150 passed | PASS |
| React held-seed and pending rules | `pnpm vitest run --project react` on 5 files | 94 passed | PASS |
| Testing fixtures | `pnpm vitest run --project testing SeededFixtures.test.ts` | 7 passed | PASS |
| House-style gate (budgets, node builtins, switches) | `node scripts/check-house-style.mjs` | 705 files clean | PASS |

### Anti-Patterns Found

None blocking. Review iteration 2 (`116-REVIEW.md`): 0 critical, 0 warning, 4 info (IN-01..IN-04, open, informational). WR-01..WR-04 fixed by a9b19aa9, d8d29894, 7caec5c8, 3feabf82, 0191454f; the working tree has no uncommitted source changes after 3feabf82.

### Caveats (not gaps)

- The full `pnpm check` including mutation ran on 2ab4e821, before the five review-fix commits. After them only `check:pr` (no mutation) was run, as AGENTS.md §15 allows outside release PRs. The mutation step will run on the release PR.
- The `check:pr` log's mtime (06:42:16) is four seconds before the 3feabf82 commit time (06:42:20); no source file has changed since (`git diff 3feabf82 HEAD` over packages, scripts, spec, .changeset, apps and AGENTS.md is empty), so the log covers the final tree.
- I did not re-run the full gate or tstyche; I rely on the logs for those, and re-ran the targeted tests above.
- IN-02, IN-03 and IN-04 are open informational findings (resource wire depth bound versus request decode, a `subjectKey` accepted on a reply row, a keyed-misconfiguration log line); none contradicts a must-have.

---

_Verified: 2026-12-03_
_Verifier: Claude (gsd-verifier)_
