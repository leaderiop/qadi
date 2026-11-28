---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 13
subsystem: testing
tags: [mutation-variants, signature, acted, remedies, isHeld, standing-rule, red-evidence, scratch-clone]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the move (plan 12, d13fe2ff): the signature and acted rows as one verdict row each, isHeld, the leaf rule; the agreement file (plan 09); 97-check.mjs variant, scratch, evidence and commit (plans 03 to 06)"
provides:
  - "ten post-move variants seen failing on scratch clones of the committed move, each a one-token edit, recorded under ## Plan 13 of 97-RED-EVIDENCE.md with the titles or clauses that went red"
affects: [97-15, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: b5b103048e69d5f8fa80ea3050f1492144009b4a
plan_head_after: c9a254d981ec495fb515021788a74f296f40e4e7
commits: 1

actuals:
  tokens: 3650
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["each variant a clone of the first clone (scratch --variant-of), so none carries another's edit", "an observed line after each result line, stating the red and green readers read from the whole run"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-13-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "A wrong shared row is caught by two independent mechanisms, the literal per-row table and the span comparison, each shown red with the other not selected; the port read and the fixture judgement both read the wrong row and agree, which is why neither agreement check could see it."

requirements-completed: []
requirements-addressed: [SROW-01, SROW-02, WX-06]

duration: 15 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 13: The moved rows seen failing across the move Summary

**After the move the walk and the fixture judgement read one row, and each way that row, `isHeld`, the standing leaf rule and `Remedies` can be wrong was shown failing on a scratch clone of the committed move: nine of the ten variants went red where the plan said, and `is-held-unknown` went red on one title in the two files named and on 18 tests in six files over the whole core project, which is a finding about where that mistake is caught.**

## Variants

Every variant is a one-token edit made by hand on a scratch clone of `b5b10304` (`p13`, then one `--variant-of` clone per edit), run with `97-check.mjs variant`, and recorded under `## Plan 13` with a non-zero exit.

| Variant | Edit (clone only) | Command | Went red | Stayed green |
| ------- | ----------------- | ------- | -------- | ------------ |
| `row-ignores-role` | `signatureOutcomeOf`: `signatureMatches(…, undefined)` for `leaf.signerRole` | the whole agreement file | the literal-table title (3 `port`, 3 `judgement` rows: a matched list, signer role different, read `Held` for `NoneMatching`) and the span comparison title (3 `held true \| span matched false` rows) | no `\| span \|` row; the other five titles |
| `row-ignores-role-literals` | the same | the literal-table title only, by `-t` | 3 `port` and 3 `judgement` rows | no `\| span \|` row, no comparison row; the two titles with the signer role absent pass (2 passed, 5 skipped) |
| `row-ignores-role-span` | the same | the span comparison title only, by `-t` | 3 `held true \| span matched false` rows | no `port`, `judgement` or `span` row |
| `row-swaps-none` | the two denial arms swapped (`length === 0` gives `NoneMatching`) | the agreement file | the literal-table title (21 `port`, 21 `judgement` rows: 9 empty, 9 unmatched, 3 matched with a role that differs) and the empty-list and unmatched title | every held row, every `span` row, the comparison |
| `is-held-unknown` | `isHeld`'s body `outcome === "Held" \|\| outcome === "Unknown"` | `LeafNeeds.test.ts` and `DecisionHistory.test.ts` | `LeafNeeds.test.ts > isHeld is true for Held only…` (1 failed, 44 passed) | `DecisionHistory.test.ts` entirely |
| `rule-leneeds-after-move` | `import { LEAF_NEEDS } from "./LeafNeeds.ts";` as line 1 of `SignatureMatch.ts` | `node scripts/check-house-style.mjs` | `[signature-row-leaf]` on line 1 | |
| `shape-leneeds-after-move` | the same | `97-check.mjs shape` | `SignatureMatch.ts has an import that is not type-only: ./LeafNeeds.ts` | |
| `remedies-held-literal` | Signature arm of `Remedies.ts`: `outcome === "Held"` for `isHeld(outcome)` | `97-check.mjs shape` | `Remedies.ts calls isHeld 2 times, not three` and `Remedies.ts compares with "Held" by hand` | the Remedies tests (86 passed): the edit changes no behaviour |
| `acted-polarity-swap` | `ACTED_ROWS`: `HasActed` is `actedRow("NotActed", "Performed")`, `HasNotActed` is `actedRow("Acted", "NotPerformed")` | the agreement file | the acted literal-table title: 8 `port` rows and 4 `judgement` rows (the `HasActed` ones) | every `Unknown` row, every `span` row, every site-without-id row, the other six titles |
| `acted-polarity-swap-types` | the same | `pnpm exec tsc -b packages/devtools/tsconfig.src.json` | `DecisionHistory.ts(439,3): error TS2375`, the narrow overload's `"Held" \| "Performed"` against `actedOutcomeFromEvents`' declared `"Held" \| "NotPerformed"` | no other file |

`97-check.mjs evidence --plan 13` over the ten tokens exits 0, `scratch-clean` removed the scratch root and `scratch-clean --check` reports it clean, and the `commit` judge accepts `c9a254d9` (the evidence file only, one trailer). No source or test file changed in the tree.

## What the variants show about the move

- A wrong shared row leaves the port read and the fixture judgement agreeing: `row-ignores-role` shows both reading `Held` for the same rows. The two checks that still tell are the literal table (a title of its own) and the span comparison (a title of its own), and each is red with the other not selected. That is the sentence "only the span differs" made visible: the span's own rows (inside the literal-table title, no title selects them alone) read the match with the signer role and stay green, with no `| span |` mismatch line in either run.
- The standing rule is double-covered: the house-style gate and the `shape` judge each refuse an import of `LeafNeeds.ts` into the leaf by separate code, and `pnpm circular`, run in the same clone, is red as well (`core/src/LeafNeeds.ts > core/src/SignatureMatch.ts`), a two-module loop since `LeafNeeds.ts` now imports the leaf directly.
- The polarity of an acted row is stated twice, in the row and in the declared return type of `actedOutcomeFromEvents`, so a swap fails the build and the literal table both.

## Deviations from Plan

### Findings (not code deviations)

**1. [Observed differs from expectation] `is-held-unknown` is not caught by `DecisionHistory.test.ts`, and the agreement file does not read `isHeld`**
- **Found during:** Task 2
- **Issue:** the plan expected the two named files to go red on the `isHeld` title and on the acted rows that deny under `Unknown`. Only the `isHeld` title went red there: `DecisionHistory.test.ts` does not call `isHeld`, and the agreement file compares outcomes without reading it.
- **Where it is caught:** the same clone run over the whole core project (`pnpm exec vitest run --project core`, exit 1) failed 18 tests in 6 files (84 passed): `Evaluate.test.ts` (an unwired port seals every wall, both polarities deny under an unwired port, `hasNotActed` is not `not(hasActed)`, the Unknown relationship answers), `LeafMatrix.test.ts`, `LeafNeeds.test.ts`, `LeafVerdict.test.ts` (both acted polarities at both scopes), `PortRemote.test.ts` and `Ports.test.ts`. An acted `Unknown` read as held is a grant under an unwired port, and the walk-level tests are what refuse it. Plan 15's mutation work should expect an `isHeld` mutant to be killed there and by the `LeafNeeds.test.ts` title, not in `DecisionHistory.test.ts`.
- **Files modified:** `97-RED-EVIDENCE.md` (the block's `observed` line says so)
- **Commit:** `c9a254d9`

**2. [Rule 3 - Blocking] The `## Plan 13` heading had to exist before `variant`**
- **Found during:** Task 1
- **Issue:** `variant` refuses without the plan heading; the plan's text only says to append it.
- **Fix:** the heading and a short paragraph were appended to the end of the evidence file before the first run.
- **Files modified:** `97-RED-EVIDENCE.md`
- **Commit:** `c9a254d9`

**3. [Observed differs from expectation, no consequence] The literal rows are one title, not two**
- **Found during:** Task 1
- **Issue:** the plan names "the port read and judgement titles"; the file holds one title for the literal rows of the port, the judgement and the span, so the selection by `-t` is that one title and the failing text names the port and judgement rows inside it. No title selects the span's own literal rows alone, so "the span's own rows stay green" is shown by the absence of any `| span |` mismatch line in the literal-title run, not by a green selection.

**Total deviations:** 1 Rule 3 (evidence heading) and 2 findings. **Impact:** none on the tree; finding 1 is for plan 15's mutation expectations.

## Known Stubs

None.

## Threat Flags

None. Only the evidence file changed; every variant ran on a scratch clone outside the repository, and the root `node_modules` was only linked.

## Self-Check: PASSED

- `97-RED-EVIDENCE.md` holds `## Plan 13` with ten `### <token>:` blocks, each with a non-zero exit and `- result: seen failing`; `97-check.mjs evidence --plan 13` exits 0 over them.
- `c9a254d9` is an ancestor of HEAD, is the only commit with its subject and holds the evidence file only (`97-check.mjs commit` exits 0).
- The tree has no change but the evidence file and this summary; no scratch directory, `.vitest/` or `.stryker-tmp/` remains.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
