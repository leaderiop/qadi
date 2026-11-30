---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 12
subsystem: core
tags: [verdict-row, breaking, signature, acted, remedies, isHeld, surface, madge]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the agreement rows (plans 09 and 10), the leaf rule (plan 11), the phase judges (plans 03 to 06)"
provides:
  - "SignatureOutcome and signatureOutcomeOf, the signature leaf's row, in the leaf module SignatureMatch.ts"
  - "ActedOutcome, ACTED_ROWS and actedOutcomeFromEvents beside ActedResult in DecisionHistory.ts"
  - "askSignature answering the port's own list; signatureOutcomeFromSignatures and actedOutcomeFromEvents answering the row's outcome"
  - "isHeld, LeafOutcome, SignatureOutcome and ActedOutcome in the barrel; SignatureAnswer removed; Remedies reading held only through isHeld"
affects: [97-13, 97-14, 97-15, 97-16, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 5ee9c1a82cb70ea7bba2969f8ec6e182136907b4
plan_head_after: 861771ceb09e2ba1702798426194a95b28f0e410
commits: 2

actuals:
  tokens: 21000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a verdict row lives where its answer is made: the signature row in the leaf module, the acted rows beside ActedResult", "an overloaded row built by a private generic maker, the overloads on the returned function so a closed-world answer reads as a narrow outcome with no cast", "LEAF_VERDICTS annotated, not inferred, so its declaration names only the public row signatures"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-12-SUMMARY.md
  modified:
    - packages/core/src/SignatureMatch.ts
    - packages/core/src/LeafNeeds.ts
    - packages/core/src/SignatureHistory.ts
    - packages/core/src/DecisionHistory.ts
    - packages/core/src/PortAccess.ts
    - packages/core/src/Walk.ts
    - packages/core/src/index.ts
    - packages/core/src/ScopedLeaf.ts
    - packages/devtools/src/model/Remedies.ts
    - packages/core/test/DecisionHistory.test.ts
    - packages/core/test/SignatureHistory.test.ts
    - packages/core/test/LeafNeeds.test.ts
    - packages/core/test/PortFacts.characterisation.test.ts
    - packages/core/test/PortRemote.test.ts
    - packages/core/test/surface.test.ts
    - packages/core/test/DecisionHistory.tst.ts
    - packages/core/test/SignatureHistory.tst.ts
    - packages/core/test/LeafNeeds.tst.ts
    - packages/core/test/fixtureJudgement.ts
    - packages/core/test/LeafRowAgreement.test.ts
    - spec/overview.md
    - scripts/check-package-install.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-ROWS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-COMMITS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "LEAF_VERDICTS is annotated `: LeafVerdicts` instead of `satisfies LeafVerdicts`: with `satisfies` the inferred acted rows carry the private ActedRow interface and declaration emit refuses the exported table (TS4023); the annotation names only the public row signatures, and the key set stays exact (a missing row is TS2741, an extra one TS2353)."
  - "The three titles of the move that name the old answer were renamed with it (a refused signature row and a refused query key fail 'never NoneOnFile', replacing 'never matched: false'), each as a renamed fate in the ledger; no assertion moved value."

requirements-completed: []
requirements-addressed: [SROW-02, SROW-03, SROW-04, WX-03, WX-04]

duration: 85 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 12: The signature and acted rows are the answer a fixture judgement gives Summary

**The signature row moved into the leaf module `SignatureMatch.ts` and the acted rows beside `ActedResult`; `askSignature` answers the port's own list, both fixture judgements answer the row's outcome, `Remedies` reads held only through `isHeld`, and `SignatureAnswer` left `@qadi/core`, in one `refactor(97-12)!` commit proven by the phase judges and a madge verdict of its own sha.**

## What landed

- `SignatureMatch.ts`: `SignatureOutcome` (`Held | NoneOnFile | NoneMatching`) and `signatureOutcomeOf(leaf, signatures)`; `signatureAnswerOf` is gone, `signatureMatches` is unchanged, the module still imports only two single-line types (`signature-row-leaf` green).
- `DecisionHistory.ts`: `ActedOutcome`, the non-exported `ActedRow` interface (two call signatures), the private generic `actedRow` with the inner overloaded `row` (no cast), the exported closed record `ACTED_ROWS` (`HasActed`, `HasNotActed`, typed by `satisfies`), and `actedOutcomeFromEvents` answering `Held | NotPerformed`.
- `LeafNeeds.ts`: no import of `SignatureHistory.ts`; `HasSignature` is `(leaf, signatures) => SignatureOutcome` and `LEAF_VERDICTS.HasSignature` is `signatureOutcomeOf`; `HasActed`/`HasNotActed` read `ACTED_ROWS`; only `LeafOutcome` and `isHeld` stay declared there.
- `PortAccess.ts`/`Walk.ts`: `askSignature` returns `readScoped(...)` unwrapped; `evaluateHasSignature` calls `LEAF_VERDICTS.HasSignature(policy, signatures)`. The span's `disclose` is untouched (`qadi.matched` on the span, `onFile` on none).
- `SignatureHistory.ts`: `SignatureAnswer` deleted; `signatureOutcomeFromSignatures` keeps every guard and the never-throws paragraph and applies the row.
- `Remedies.ts`: `isHeld` imported from `@qadi/core` and called exactly three times (acted arm, signature arm, the matcher check `!isHeld(judgeMatcher(...))`); skip reasons and the `Result.mapError(..., skipReason)` paths unchanged; no comparison with `"Held"`, `"Acted"` or `"NotActed"`.
- `index.ts`, `spec/overview.md` (bumped once to 1.150), `scripts/check-package-install.mjs` (calls the two renamed functions and `isHeld` on a returned outcome), `surface.test.ts`.

## Surface delta (946)

`node scripts/check-api-surface.mjs`: 943 to 946. The surface compare against the base snapshot prints exactly nine differences (proof block of `d13fe2ff` in `97-COMMITS.md`): ADDED `ActedOutcome`, `LeafOutcome`, `SignatureOutcome` (types), ADDED `actedOutcomeFromEvents`, `isHeld`, `signatureOutcomeFromSignatures` (values), REMOVED `SignatureAnswer` (type), REMOVED `actedAnswerFromEvents`, `signatureAnswerFromSignatures` (values).

## Commits

| Commit | Subject |
| ------ | ------- |
| `d13fe2ff` | `refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives` (23 files) |
| `861771ce` | `docs(97-12): record the move's proof` (`97-COMMITS.md` block, `97-RED-EVIDENCE.md` `## Plan 12` and the madge line) |

Nothing was committed before the move; each stage's read was green before the next stage began (table in `97-RED-EVIDENCE.md`, `## Plan 12`). `Predicate.ts` was not edited: its indexed read `LEAF_VERDICTS[p.leaf._tag](answer)` type-checks unchanged, so the optional path was not taken.

## Tests edited (titles)

- `DecisionHistory.test.ts`: describe `actedAnswerFromEvents` renamed to `actedOutcomeFromEvents`; `readOf` applies `ACTED_ROWS.HasActed` to the port's answer, `Judged` is the outcome; nine titles retargeted.
- `SignatureHistory.test.ts`: describe renamed to `signatureOutcomeFromSignatures`; two titles renamed from `never matched: false` to `never NoneOnFile`; `readOf` applies `signatureOutcomeOf` to the port's list; seven titles retargeted.
- `LeafNeeds.test.ts`: `answers a relationship, a custom predicate and a signature` (retargeted, one assertion removed, below) and `does not export the table, the check or the judgements (ADR-QD-099)` (retargeted: the list drops `isHeld`).
- `PortRemote.test.ts`: `leaves a local and a served span equal apart from the interpreter` and `says a requirement that matches nothing on file did not match, on both spans` (retargeted: `answer.matched` becomes the row's outcome, `Held` and `NoneMatching`).
- `PortFacts.characterisation.test.ts`: the `{ matched: true, onFile: 1 }` expectation became the list the read returns (`manager`); no title changed (all kept).
- `surface.test.ts`: value list gains `actedOutcomeFromEvents`, `isHeld`, `signatureOutcomeFromSignatures` and loses the two old names.
- `DecisionHistory.tst.ts` and `SignatureHistory.tst.ts`: the two exact renamed titles (`actedOutcomeFromEvents answers Held or NotPerformed, or fails as the history read fails`, `signatureOutcomeFromSignatures answers a SignatureOutcome or exactly its two failures`); `LeafNeeds.tst.ts` imports `ActedOutcome` from `DecisionHistory.ts`; `fixtureJudgement.ts` doc names the new functions.
- `LeafRowAgreement.test.ts`: imports and the four adapter bodies only (`base-pins-held` green).
- No devtools test was edited.

## Reported cases

- **The one removed assertion (table four of `97-ROWS.md`):** `assert.strictEqual(LEAF_VERDICTS.HasSignature({ matched: true, onFile: 0 }), "Held")` in `answers a relationship, a custom predicate and a signature` of `LeafNeeds.test.ts`. A matched answer with nothing on file has no list; the neighbours that remain and hold the facts are the matching list (`Held`), the empty list (`NoneOnFile`) and the non-matching list (`NoneMatching`) in the same title, plus the agreement rows.
- **No literal expectation changed value.** The expectations that moved shape (`answer.matched` in `PortRemote.test.ts`, the `SIGNED` list in `PortFacts.characterisation.test.ts`, the judgement-versus-read comparisons) now hold the row's outcome of the same list; every table of `LeafRowAgreement.test.ts` is byte for byte.
- **`pnpm spec:examples`: green** (122 blocks compile) on the move commit; no compiled spec fence names a removed symbol at this point.

## Deviations from Plan

**1. [Rule 3 - Blocking] `LEAF_VERDICTS` annotated instead of `satisfies LeafVerdicts`**
- **Found during:** Task 2 (`tsc -b packages/devtools/tsconfig.src.json`)
- **Issue:** `error TS4023: Exported variable 'LEAF_VERDICTS' has or is using name 'ActedRow' from external module ... but cannot be named.` The acted rows keep their own `ActedRow<O>` type under `satisfies`, and the shape judge requires `ActedRow` not to be exported.
- **Fix:** `export const LEAF_VERDICTS: LeafVerdicts = { ... }`, with the doc saying why. Exactness is unchanged (missing row TS2741, extra TS2353, wrong shape TS2322); `LeafNeeds.tst.ts`'s pin that `typeof LEAF_VERDICTS` is assignable to `LeafVerdicts` still passes.
- **Files modified:** `packages/core/src/LeafNeeds.ts`
- **Commit:** `d13fe2ff`

**2. [Rule 1 - Staleness] Two titles named a value that no longer exists**
- **Found during:** Task 3, step 1
- **Issue:** `never matched: false` in two `SignatureHistory.test.ts` titles named a field of the removed answer.
- **Fix:** renamed to `never NoneOnFile` (renamed fates in the ledger); assertions untouched.
- **Commit:** `d13fe2ff`

**3. [Ledger] `kept` for every title of an edited file that the commit did not change**
- The ledger rule sets a fate for each base title of an edited file; the 184 unchanged-title rows are `kept`, and the 26 whose body changed are `retargeted` (20) or `renamed` (6), as `rows` read them.

**Total deviations:** 3 (one blocking fix, one staleness fix, one ledger convention). **Impact:** none on the surface or behaviour.

## Judge notes

- `97-check.mjs stray` still reports exactly `7ce8df32` (the known misreading of row 11's `AGENTS.md` path) and nothing else; no clause of `shape` disagreed with the code.
- Proof (`proof --record`): seven steps at exit 0 except the surface compare at exit 1 with exactly the nine differences; `circular --record --clone`: 244 files, no cycle, from a clone of `d13fe2ff`. `commit` judge exit 0 for both commits; `scan-ids`, `scan-forbidden`, `trailers`, `rows`, `shape`, `net-held` and `base-pins-held` exit 0 after the move commit.

## Known Stubs

None.

## Threat Flags

None. The move adds no endpoint, no auth path, no file access and no schema; `onFile` stays off the span and `isHeld` is a total guard over the closed `LeafOutcome` (an acted `Unknown` is never held).

## Self-Check: PASSED

- Files: `SignatureMatch.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`, `LeafNeeds.ts`, `Remedies.ts` and `97-12-SUMMARY.md` exist; `signatureOutcomeOf` and `ACTED_ROWS` are present in the tree.
- Commits: `d13fe2ff` and `861771ce` are ancestors of `HEAD`; the move commit holds the one trailer.
