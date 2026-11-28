---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
verified: 2026-11-28T17:10:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-01-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-01-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-02-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-02-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-03-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-03-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-04-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-04-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-05-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-05-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-06-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-06-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-07-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-07-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-08-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-08-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-09-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-09-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-10-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-10-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-11-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-11-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-12-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-12-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-13-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-13-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-14-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-14-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-15-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-15-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-16-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-16-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-17-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-17-SUMMARY.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-18-PLAN.md
  - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-18-SUMMARY.md
  - packages/core/src/DecisionHistory.ts
  - packages/core/src/LeafNeeds.ts
  - packages/core/src/PortAccess.ts
  - packages/core/src/ScopedLeaf.ts
  - packages/core/src/SignatureHistory.ts
  - packages/core/src/SignatureMatch.ts
  - packages/core/src/Walk.ts
  - packages/core/src/index.ts
  - packages/core/test/LeafRowAgreement.test.ts
  - packages/devtools/src/model/Remedies.ts
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - scripts/lib/signature-leaf-scan.mjs
covered_digest: "v4:sha256:d2ac5e104532245877a3917d717268b64e1a2c7303586856cbe2892286f22c85"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 97: The signature answer goes into the one verdict row - Verification Report

**Phase Goal:** The signature answer goes straight into the one verdict row, so `SignatureAnswer` stops being a pass-through, core's fixture judgements return the row's outcome, and devtools' `Remedies` reads "held" through core instead of re-deciding it, leaving nothing outside the row that decides "held".
**Verified:** 2026-11-28T17:10:00Z
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | SC1 / SROW-01: a base agreement test pins `askSignature`, the fixture judgement and the span over matched, unmatched, empty, `signerRole` present and absent, `Any` vs `Resource`; `Remedies` is characterised per outcome including skip paths | VERIFIED | `packages/core/test/LeafRowAgreement.test.ts` (387 lines) exists; `97-check.mjs base-pins-held` confirms its titles and literal expectation tables are as their birth commit (a base commit, `test(97-09)`) made them, differing only in imports and 4 adapters; `97-RED-EVIDENCE.md` + `evidence --plan 10` show each row seen failing under a planted mutation. Remedies per-outcome and skip rows are held by the 1656 passing devtools model tests. |
| 2 | SC2 / SROW-02: signature outcome and the row from `(leaf, signatures)` live in the leaf `SignatureMatch.ts`; `LEAF_VERDICTS.HasSignature` uses it; `LeafNeeds.ts` drops its `SignatureHistory.ts` import; `askSignature` returns the port's list; `SignatureAnswer` and `signatureAnswerOf` are deleted; `pnpm circular` clean | VERIFIED | `SignatureMatch.ts` exports `SignatureOutcome` and `signatureOutcomeOf(leaf, signatures)` and imports only `import type` from `Policy.ts` and `Signature.ts`. `LeafNeeds.ts:368` is `HasSignature: signatureOutcomeOf`; its import list (read) has no `SignatureHistory.ts`. `PortAccess.ts` `askSignature` ends `return yield* readScoped(signatureHistoryPort, ...)`, the raw `ReadonlyArray<Signature>`; `Walk.ts` `evaluateHasSignature` calls `LEAF_VERDICTS.HasSignature(policy, signatures)`. Grep of `packages/ scripts/ features/ apps/ .changeset/` for `SignatureAnswer\b`, `signatureAnswerOf`, `signatureAnswerFromSignatures`, `actedAnswerFromEvents` finds only the new changeset, the upgrade guide (migration text) and old CHANGELOG history. `pnpm circular`: no cycle, 244 files. |
| 3 | SC3 / SROW-03: fixture judgements return the row's outcome; `Remedies` reads "held" only through an exported core function, never as a boolean collapse (acted `Unknown` is not "not held"); acted-twin scope decided | VERIFIED | `signatureOutcomeFromSignatures` returns `Result<SignatureOutcome, ...>` via `signatureOutcomeOf(leaf, rows)`; `actedOutcomeFromEvents` returns `"Held" \| "NotPerformed"` via `ACTED_ROWS.HasActed(answer)`. `Remedies.ts` imports `isHeld` from `@qadi/core` and has three uses (`checked`, acted branch, signature branch); `/usr/bin/grep` finds no `=== "Acted"`, `.matched` or `!== "Held"` left. `isHeld` is a total guard `outcome === "Held"` over `LeafOutcome`, so `Unknown`, `Performed` and `NoneOnFile` never read as held; the acted fixture type excludes `Unknown`. Acted twin handled as CONTEXT D-01/D-03 decided: in scope, no new `ActedMatch.ts`; `ActedOutcome`, `ACTED_ROWS` (one closed record, overloaded `actedRow`) live beside `ActedResult` in `DecisionHistory.ts`, and `LEAF_VERDICTS.HasActed/HasNotActed` read it. |
| 4 | SC4 / SROW-04: Breaking changeset and upgrade-guide entry; `spec/overview.md`, `surface.test.ts`, gate 14 probe and spec quotes of the renamed titles move together | VERIFIED | `.changeset/core-signature-answer-is-the-row-outcome.md` is `"@qadi/core": minor` opening **Breaking.**; `.changeset/devtools-remedies-reads-held-from-core.md` is a devtools patch; the pending `core-signature-answer-from-signatures.md` names the new functions. `upgrading.md:1467` is a new `## 0.13:` section. `spec/overview.md` rows 276/279/292/293 name the renamed and new exports (gate 13: 946 exports documented). `surface.test.ts` lists `isHeld`, `actedOutcomeFromEvents`, `signatureOutcomeFromSignatures` and drops the two old names. `check-package-install.mjs` imports and calls the new names and `isHeld`. `97-check.mjs quotes` ok. |
| 5 | SC5 / SROW-05: ADR-QD-210 records the phase; ADR-QD-167, ADR-QD-189, INV-QD-353 amended; two mutation baselines re-taken with no fall | VERIFIED | `spec/decisions/210-...md` exists; dated notes on ADR-QD-167, 189, 058, 094, 020 and INV-QD-353 (CCR-QD-489); BEH-QD-821..825, INV-QD-439/440 and ARCH-144 are in `06-services.md`, `invariants.md`, `traceability.md`, `README.md`. `97-mutation-close.json` vs `97-mutation-base.json` and `97-REVIEW-MEASURES.md`: core row files and `Remedies.ts` have no survivor except the two named EQUIVALENT mutants (`SignatureHistory.ts:409`, `PortAccess.ts:315`); `97-mutation.mjs landed close` ok. |
| 6 | Plan truth: the rule keeps the leaf a leaf | VERIFIED | `[signature-row-leaf]` in `scripts/check-house-style.mjs` (raw, one file, allow-list, plus whole-file and syntax-tree readings via `scripts/lib/signature-leaf-scan.mjs`) with a plant-and-expect self-test; `node scripts/check-house-style.mjs`: 659 files clean. `97-check.mjs rule` and `evidence --plan 11` ok (7 planted variants seen failing). AGENTS.md section 9 carries the one sentence naming the rule. |

**Score:** 5/5 roadmap success criteria verified (6/6 including the rule truth); 0 behavior-unverified.

### Required Artifacts

| Artifact | Status | Details |
| -------- | ------ | ------- |
| `packages/core/src/SignatureMatch.ts` | VERIFIED | Substantive leaf; imported by `LeafNeeds.ts` and `SignatureHistory.ts` |
| `packages/core/src/LeafNeeds.ts` | VERIFIED | No `SignatureHistory.ts` import; `isHeld`, `LeafOutcome` public |
| `packages/core/src/DecisionHistory.ts` | VERIFIED | `ActedOutcome`, `ACTED_ROWS`, `actedOutcomeFromEvents` |
| `packages/core/src/PortAccess.ts`, `Walk.ts` | VERIFIED | Raw list returned; walk applies the row |
| `packages/devtools/src/model/Remedies.ts` | VERIFIED | Reads held only via `isHeld` |
| `packages/core/test/LeafRowAgreement.test.ts` | VERIFIED | Literal per-row expectations over three readers |
| `scripts/check-house-style.mjs` rule, `scripts/lib/signature-leaf-scan.mjs`, `scripts/check-package-install.mjs` | VERIFIED | Wired and passing |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `LeafNeeds.LEAF_VERDICTS.HasSignature` | `SignatureMatch.signatureOutcomeOf` | direct reference | WIRED |
| `Walk.evaluateHasSignature` | `askSignature` list -> `LEAF_VERDICTS.HasSignature(policy, signatures)` -> `isHeld` | call | WIRED |
| `SignatureHistory.signatureOutcomeFromSignatures` | `signatureOutcomeOf` | call | WIRED |
| `DecisionHistory.actedOutcomeFromEvents` / `LeafNeeds` | `ACTED_ROWS` | call / reference | WIRED |
| `Remedies.ts` | `@qadi/core` `isHeld` and both judgements | import (barrel `index.ts` exports `isHeld`, `LeafOutcome`, `SignatureOutcome`, `ActedOutcome`) | WIRED |
| Signature span `disclose` | `signatureMatches` | unchanged second reader (ADR-QD-109) | WIRED |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Row, port, judgement, surface tests | `pnpm exec vitest run --project core` (92 files) | 2885 passed | PASS |
| Remedies and devtools model | `pnpm exec vitest run --project devtools packages/devtools/test/model` | 1656 passed | PASS |
| Type pins | `node scripts/run-tstyche.mjs` | 87 files, 481 passed, 2 skipped (pre-existing characterisation skips) | PASS |
| House style | `node scripts/check-house-style.mjs` | 659 files clean | PASS |
| Cycles | `pnpm circular` | no cycle, 244 files | PASS |
| API surface | `node scripts/check-api-surface.mjs` | 946 exports documented | PASS |
| Phase judge | `97-check.mjs close` | 59 checks pass on one HEAD (61 commits, trailers, madge per code commit, rows, records, quotes, evidence, scan-ids, scan-forbidden, earlier-checks 121 runs) | PASS |

### Requirements Coverage

| Requirement | Status | Evidence |
| ----------- | ------ | -------- |
| SROW-01 | SATISFIED | Truth 1 |
| SROW-02 | SATISFIED | Truth 2 |
| SROW-03 | SATISFIED | Truth 3 |
| SROW-04 | SATISFIED | Truth 4 |
| SROW-05 | SATISFIED | Truth 5 |
| WX-01..07 | SATISFIED as far as checkable | `scan-ids`, `scan-forbidden`, `stryker`, `unchanged`, `trailers` ok. |

No orphaned requirements. REQUIREMENTS.md still shows SROW-01..05 as Pending, and the ROADMAP phase 97 checkbox is unchecked: the orchestrator's close step updates these.

### Anti-Patterns Found

None blocking. `/usr/bin/grep`-level scan of the phase's added source lines (`97-check.mjs scan-forbidden`: 693 lines judged) finds no `as`, `!`, `any`, `switch`, `fnUntraced`, ambient clock/console, `Record<string, unknown>`, `// Stryker disable` or module-scope `let`.

### Advisory (not blocking)

- `LeafOutcome` is public but is built from `BinaryOutcome` and `RelationshipOutcome`, which the barrel does not name (review IN-04, skipped by disposition; `.d.ts` emission and gate 14 are fine, no TS2883).
- `97-REVIEW-DISPOSITION.md` lists a few skipped info findings (iteration 3 IN-01, IN-02: a test-file header wording and where one AGENTS.md sentence sits); documentation-level only.
- Roadmap `traceability.md:568` reference was wrong (CONTEXT D-17 records the real lines); handled in the records, not a gap.
- ROADMAP.md and REQUIREMENTS.md checkboxes for Phase 97 / SROW-01..05 are still unchecked; bookkeeping for the orchestrator.

### Human Verification Required

None.

### Gaps Summary

No gaps. The signature outcome and its row live in the type-only leaf, the walk and both fixture judgements read it, `askSignature` returns the port's list, the acted twin is handled as decided, `Remedies` reads held only through `isHeld`, and the Breaking change, guide, overview, surface test, gate 14 probe, rule and spec records agree. Everything measured here was run read-only; no source, test, spec or judge was edited.

---

_Verified: 2026-11-28T17:10:00Z_
_Verifier: Claude (gsd-verifier)_
