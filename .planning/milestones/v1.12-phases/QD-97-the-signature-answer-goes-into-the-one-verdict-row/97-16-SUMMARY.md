---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 16
subsystem: documentation
tags: [upgrade-guide, website, docs, changeset]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the move (plan 12), the changesets (plan 14) and the records (plan 15)"
provides:
  - "the 0.13 upgrade-guide section for the removed SignatureAnswer and the renamed fixture judgements, with a table and a compiled example"
affects: [97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: f1d2103e
plan_head_after: 2a98a41e
commits: 1

actuals:
  tokens: 1800
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "The two tasks' edits were made in one pass and committed once, as the plan's single commit subject requires; the tracer's verify (website example gate and heading count) ran before the table verify (site build, quotes, commit judge)."

requirements-completed: []

coverage:
  - id: D1
    description: "The upgrade guide has one new 0.13 section saying SignatureAnswer is removed and nothing replaces it, naming the renamed judgements and the four new exports, with a before-and-after table"
    requirement: SROW-04
    verification:
      - kind: other
        ref: "node scripts/check-website-doc-examples.mjs (80 blocks compile); pnpm website (45 pages built)"
        status: pass
    human_judgment: true
    rationale: "SROW-04 is a flagged assumption: whether the prose tells a host exactly what to do is judged by the review and the verifier"
  - id: D2
    description: "A compiled typescript fence reads isHeld(signatureOutcomeFromSignatures(...)) through Result.match, importing only from @qadi/core and effect"
    requirement: SROW-04
    verification:
      - kind: other
        ref: "pnpm spec:website-examples (fails with TS2552 when isHeld is misspelled in the fence, passes when restored)"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-11-28
status: complete
---

# Phase QD-97 Plan 16: the 0.13 upgrade-guide entry Summary

**One appended `## 0.13:` section tells a host that `SignatureAnswer` is gone with no replacement, names the two renamed fixture judgements and the four new exports in a before-and-after table, and reads `isHeld(signatureOutcomeFromSignatures(...))` in an example the website gate compiles.**

## Performance

- **Duration:** 14 min
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- Heading, exactly as the Breaking changeset's pointer expects: `## 0.13: SignatureAnswer is removed, and the fixture judgements answer a leaf's row outcome` (appended after the last section; nothing else in the page changed, 46 lines added).
- Table rows: `SignatureAnswer` (removed), `signatureAnswerFromSignatures` to `signatureOutcomeFromSignatures`, `actedAnswerFromEvents` to `actedOutcomeFromEvents`, how a host reads whether a leaf is held (`isHeld(outcome)`), and `isHeld`, `LeafOutcome`, `SignatureOutcome`, `ActedOutcome` (absent to exported).
- The fence builds a `hasSignature` leaf, narrows it to `HasSignature`, builds a site with `fromRoles`, and maps the result through `Result.match` (`isHeld` on success, the failure tag on failure); a closing line names the two failures (`MissingResourceId`, `SignatureHistoryUnavailable`).
- The section ends with the ADR-QD-210 link; the `Remedies` change gets no text.

## Task Commits

1. **Task 1 (tracer): heading, statement and compiled example** - `2a98a41e` (docs), one commit with task 2
2. **Task 2: table, decision link, site build, commit** - `2a98a41e` (docs)

**Plan metadata:** the commit after this summary.

## Files Created/Modified

- `apps/website/src/content/docs/docs/reference/upgrading.md` - the new 0.13 section

## Decisions Made

None - followed plan as specified.

## Verification

- `pnpm spec:website-examples`: 80 blocks compile; failing direction checked on a scratch variant of the file (`isHeld` misspelled in the fence gave TS2552 and exit 1; the file was restored byte for byte and the gate re-ran green).
- Heading count: 1. `pnpm website`: 45 pages built, exit 0. No non-ASCII character in the added lines.
- `97-check.mjs commit`: passes. `97-check.mjs scan-ids`: no id or phrase in the added lines. `97-check.mjs quotes`: reports only `scripts/check-house-style.mjs:3722`, the known item outside this plan (reported at 3721 before the review); nothing in the guide.
- No scratch output left in the tree (`.website-doc-examples`, `.stryker-tmp`, `.vitest` absent).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The `quotes` judge exits on the known `check-house-style.mjs` line, which the orchestrator listed as fixed after the review.

## Next Phase Readiness

Plans 17 and 18 remain. SROW-04 is left open for verification, as the plan requires.

## Self-Check: PASSED

- `apps/website/src/content/docs/docs/reference/upgrading.md` exists and holds the heading once; commit `2a98a41e` is an ancestor of HEAD and holds exactly that file with the one trailer.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
