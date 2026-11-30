---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 10
subsystem: testing
tags: [mutation-variants, signature, acted, remedies, red-evidence, scratch-clone]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "LeafRowAgreement.test.ts with 36 signature rows and 16 acted rows read through port, judgement and span (plan 09); 97-check.mjs variant, scratch, evidence and commit (plans 03 to 06)"
provides:
  - "nine base-row variants seen failing on the unchanged source, each a one-statement edit on a scratch clone, recorded under ## Plan 10 of 97-RED-EVIDENCE.md with the readers that went red"
affects: [97-12, 97-15, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 8ec2804a8c5bf8304678fa9ab6af0061fa5c3e71
plan_head_after: 1465e9574ad951af15c0fd71202a9e4b777d7331
commits: 1

actuals:
  tokens: 3200
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a variant clone per edit (scratch --variant-of the first clone), so no variant carries another's edit", "failing text recorded by variant (first three lines), the full red-reader breakdown recorded beside it as an observed line"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-10-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "Each block carries an `- observed:` line after its result line, stating the red and green readers read from the whole run, because `variant` stores only the first three failing lines and those name one reader."

requirements-completed: []
requirements-addressed: [SROW-01, WX-06]

duration: 12 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 10: The base rows seen failing Summary

**Each reader of the signature and acted rows (the port read, the fixture judgement, the span) and each Remedies arm was shown failing alone on the unchanged source by a one-statement edit on a scratch clone: eight of the nine variants went red on exactly the readers the plan named, and the ninth went red on different rows than named, which is a finding about where the Remedies skip is pinned.**

## Variants

| Variant | Edit (clone only) | Went red | Stayed green |
| ------- | ----------------- | -------- | ------------ |
| `sig-span-role` | `SignatureHistory.ts` `disclose`: `signatureMatches(…, undefined)` for the signer role | 3 `span` rows, 3 span-comparison rows (matched list, role different) | port, judgement |
| `sig-port-role` | `SignatureMatch.ts` `signatureAnswerOf`: `undefined` for the signer role | 3 port, 3 judgement, 3 span-comparison rows | the span's own rows |
| `sig-judgement-role` | `SignatureHistory.ts` `signatureAnswerFromSignatures`: `signatureAnswerOf(rows, leaf.meaning, undefined)` | 3 judgement rows | port, span, comparison |
| `sig-onfile-count` | `signatureAnswerOf`: `onFile: signatures.length + 1` | 9 port and 9 judgement rows, every one an empty-list row, plus the empty-list title | span, comparison, every non-empty list |
| `acted-unknown-arm` | `LeafNeeds.ts` `actedRow`: the `Unknown` arm returns `opposite` | 4 port rows (`Unknown`, both polarities, both scopes), plus the unknown-store title | judgement, span |
| `acted-polarity` | `LEAF_VERDICTS.HasNotActed: actedRow("Acted", "Performed")` | 4 port rows (`Acted` and `NotActed` answers of `HasNotActed`) | `Unknown` rows, every `HasActed` row, judgement, span |
| `remedies-acted-held` | `Remedies.ts` Acted arm: `answer !== "Acted"` | 11 tests: 6 in `Remedies.test.ts`, 4 in `RemedyActedConformance.test.ts`, 1 in `RemedyTotality.test.ts` | `RemedySignatureConformance.test.ts` |
| `remedies-signature-held` | `Remedies.ts` Signature arm: `!answer.matched` | 9 tests: 4 in `Remedies.test.ts`, 4 in `RemedySignatureConformance.test.ts`, 1 in `RemedyTotality.test.ts` | `RemedyActedConformance.test.ts` |
| `remedies-skip-reason` | `Remedies.ts` Acted arm: guard `resourceId === null` in place of `=== undefined` | 3 `RemedyActedConformance.test.ts` rows (a site whose resource has no id, whose id is not a string, with no resource) | `Remedies.test.ts` `declines an edge or an event when the check names no resource id` |

Every variant ran with `97-check.mjs variant` on a clone made by `scratch` (`p10` at HEAD, then one `--variant-of` clone per edit), exited 1, and was recorded under `## Plan 10`. `97-check.mjs evidence --plan 10` over the nine tokens exits 0, `scratch-clean` removed the scratch root and `scratch-clean --check` reports it clean, and the `commit` judge accepts `1465e957` (the evidence file only, one trailer). No source or test file changed in the tree.

## Deviations from Plan

### Findings (not code deviations)

**1. [Observed differs from expectation] `remedies-skip-reason` is caught by the conformance rows, not the literal skip-reason row**
- **Found during:** Task 2
- **Issue:** the plan expected the skip-reason row to go red. `Remedies.test.ts`'s `declines an edge or an event when the check names no resource id` stays green: its `hasActed("raised")` is Resource-scoped, so core's own refusal skips it before the guard in the Acted arm is reached. The guard is reached only by an `Any`-scope acted leaf, and only the acted conformance rows (`at a site whose resource has no id`, `… is not a string`, `… with no resource`) ask that.
- **Consequence:** the guard is pinned, but by the conformance rows alone. Plan 15's mutation work should expect that guard's mutants to be killed there and not in `Remedies.test.ts`.
- **Edit granularity:** the plan named "the skip turned into an empty remedy". No one-token edit does that without changing the arm's shape, so the edit is `undefined` to `null` in the guard (one token), which turns the refusal into a built row keyed on an undefined id. The block states the edit as made.
- **Files modified:** `97-RED-EVIDENCE.md` (the block's `observed` line says so)
- **Commit:** `1465e957`

**2. [Rule 3 - Blocking] The `## Plan 10` heading had to exist before `variant`**
- **Found during:** Task 1
- **Issue:** `variant` refuses with `has no ## Plan 10 heading: append it first`; the plan's text only says to append the heading.
- **Fix:** the heading and a short paragraph were appended to the end of the evidence file before the first run; `variant` inserted every block under it.
- **Files modified:** `97-RED-EVIDENCE.md`
- **Commit:** `1465e957`

**3. The adapters (no deviation)**
- The expectations of the other eight variants held on every reader, so the adapters of plan 09 are not wrong and no expectation line needed correcting.

**Total deviations:** 1 Rule 3 (evidence heading) and 1 finding (the skip-reason variant). **Impact:** none on the tree; the finding is for plan 15's mutation expectations.

## Known Stubs

None.

## Threat Flags

None. Only the evidence file changed; every variant ran on a scratch clone outside the repository and the root `node_modules` was only linked.

## Self-Check: PASSED

- `97-RED-EVIDENCE.md` holds `## Plan 10` with nine `### <token>:` blocks, each with a non-zero exit and `- result: seen failing`; `97-check.mjs evidence --plan 10` exits 0 over them.
- `1465e957` is an ancestor of HEAD, is the only commit with its subject and holds the evidence file only (`97-check.mjs commit` exits 0).
- The tree has no change but the evidence file and this summary; no scratch directory, `.vitest/` or `.stryker-tmp/` remains.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
